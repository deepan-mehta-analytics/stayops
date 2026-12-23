// ── Streaming analysis route ──────────────────────────────
// Real accounts get a live analysis. Demo visitors get a recorded one, so they never spend money.
import { eq } from "drizzle-orm";                               // query helpers
import { z } from "zod";                                                 // input check
import { createDb } from "@/db/index";                                   // DB factory
import * as schema from "@/db/schema";                                   // table definitions
import { streamAnalysis } from "@/lib/ai-agent";                         // live agent
import { requireUser } from "@/lib/auth/require-user";                   // sign-in check
import { getConflictBookings } from "@/lib/conflict-register";           // the bookings behind it
import { planFor } from "@/lib/conflict-plan";                           // fixed rules
import recorded from "@/lib/demo/recorded-analyses.json";                // recorded runs
import { exactRecordingKey, findRecording, PREPARED, replayStream, type RecordingFile } from "@/lib/demo/recordings"; // replay

const Input = z.object({ flagId: z.uuid() });                            // what the panel sends
const HEADERS = { "Content-Type": "text/plain; charset=utf-8" };         // one JSON event on each line

export async function POST(req: Request) {
  const guard = await requireUser();                                     // who is asking?
  if ("response" in guard) return guard.response;                        // refuse before reading or spending

  const input = Input.safeParse(await req.json().catch(() => null));     // also survives an empty request
  if (!input.success) return new Response("Conflict id missing or not valid", { status: 400 }); // clear refusal

  const db = createDb();                                                 // open DB connection
  const [flag] = await db                                                // fetch the conflict
    .select()
    .from(schema.reconciliationFlags)
    .where(eq(schema.reconciliationFlags.id, input.data.flagId))
    .limit(1);
  if (!flag) return new Response("Flag not found", { status: 404 });     // it must exist

  // ── Demo visitor: replay ─────────────────────────────────
  if (guard.user.isDemo) {
    const guests = await getConflictBookings(db, flag.bookingIds);       // names find the exact recording
    const plan = planFor(flag.type, flag.bookingIds.flatMap((id) => guests.filter((guest) => guest.id === id))); // used when nothing is recorded
    const prepared = [                                                   // never looks like a real answer: the label comes first
      { type: "label" as const, text: PREPARED },
      ...(plan ? [{ type: "proposal" as const, by: "rules" as const, action: `Ask ${plan.ask.guest} first. Then: ${plan.choices.find((choice) => choice.cancel === plan.suggested)?.how}.`, reasoningSummary: plan.why, confidence: null, cancel: plan.suggested }] : []),
      { type: "done" as const },
    ];
    const found = findRecording(recorded as RecordingFile, flag.type, exactRecordingKey(flag.type, guests.map((guest) => guest.guestName))); // exact, example or nothing
    return new Response(
      replayStream(found ? [{ type: "label", text: found.label }, ...found.events] : prepared).pipeThrough(new TextEncoderStream()), // label first, sent as bytes
      { headers: HEADERS },
    );
  }

  // ── Real account: live agent ─────────────────────────────
  const stream = await streamAnalysis({ id: flag.id, type: flag.type, reason: flag.reason, bookingIds: flag.bookingIds }, db);
  return new Response(stream.pipeThrough(new TextEncoderStream()), { headers: HEADERS });
}
