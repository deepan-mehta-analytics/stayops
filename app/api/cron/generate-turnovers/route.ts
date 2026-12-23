// ── Turnover task generation cron route ───────────────────
// Triggered by Vercel Cron every day at midnight UTC (always via GET).
import { createDb } from "@/db/index";                                   // DB factory
import { isCronCall } from "@/lib/auth/is-cron-call";                     // scheduler check
import { generateTurnovers } from "@/lib/turnovers";                     // the work itself

async function run(req: Request) {
  if (!isCronCall(req)) return new Response("Unauthorized", { status: 401 }); // only the scheduler
  return Response.json(await generateTurnovers(createDb()));             // counts for the log
}

export async function GET(req: Request) {
  return run(req);                                                      // what Vercel Cron actually calls
}

export async function POST(req: Request) {
  return run(req);                                                      // kept for manual/API-based triggers
}
