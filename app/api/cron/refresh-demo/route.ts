// ── Weekly demo refresh ───────────────────────────────────
// Rebuilds the demo bookings around today's date. Keeps leads and reports.
import { createDb } from "@/db/index";                                   // DB factory
import { isCronCall } from "@/lib/auth/is-cron-call";                    // scheduler check
import { rebuildDemoData } from "@/lib/demo/demo-data";                  // the work itself

export async function GET(request: Request) {
  if (!isCronCall(request)) return new Response("Unauthorized", { status: 401 }); // only the scheduler
  try {
    const counts = await rebuildDemoData(createDb());                    // all or nothing
    console.log("demo-refresh ok", JSON.stringify(counts));              // easy to find in the logs
    return Response.json(counts);                                        // what was built
  } catch (error) {
    console.error("demo-refresh failed", error);                         // easy to find in the logs
    return Response.json({ error: "Demo refresh failed" }, { status: 500 }); // the scheduler shows a failure
  }
}
