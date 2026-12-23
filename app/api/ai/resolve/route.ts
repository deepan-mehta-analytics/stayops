// ── Solve a conflict, or undo it ──────────────────────────
import { requireWriter } from "@/lib/auth/require-user";                 // sign-in check
import { createDb } from "@/db/index";                                   // DB factory
import { Decision, reopenConflict, solveConflict } from "@/lib/conflict-register"; // does the work

const answer = (result: { error?: string }) => Response.json(result, { status: result.error ? 409 : 200 }); // refused or done

export async function POST(req: Request) {
  const guard = await requireWriter();                                   // who is asking?
  if ("response" in guard) return guard.response;                        // refuse before reading, writing or spending
  const input = Decision.safeParse(await req.json().catch(() => null));  // also survives an empty request
  if (!input.success) return Response.json({ error: "Something is missing in this decision." }, { status: 400 });
  return answer(await solveConflict(createDb(), input.data, guard.user.id));
}

export async function DELETE(req: Request) {
  const guard = await requireWriter();                                   // same rule for undoing
  if ("response" in guard) return guard.response;
  const input = Decision.pick({ flagId: true }).safeParse(await req.json().catch(() => null)); // which conflict?
  if (!input.success) return Response.json({ error: "Conflict id missing or not valid." }, { status: 400 });
  return answer(await reopenConflict(createDb(), input.data.flagId, guard.user.id));
}
