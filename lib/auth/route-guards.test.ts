// ── Tests: every route that writes or costs money is guarded ─
import { vi, describe, it, expect, beforeEach } from "vitest";           // test primitives
import { existsSync, readFileSync, readdirSync } from "node:fs";         // look at the real route files
import { join } from "node:path";                                        // file paths

vi.mock("@/lib/auth/require-user", () => ({ requireUser: vi.fn(), requireWriter: vi.fn() })); // tests decide who is asking
vi.mock("@/db/index", () => ({ createDb: vi.fn() }));                    // must never be reached
vi.mock("@/lib/ai-agent", () => ({ streamAnalysis: vi.fn() })); // no paid call in tests

import { requireUser, requireWriter } from "@/lib/auth/require-user";    // mocked checks
import { createDb } from "@/db/index";                                   // mocked database
import { streamAnalysis } from "@/lib/ai-agent";                         // mocked AI

const refuse = (status: number) => ({ response: Response.json({ error: "refused" }, { status }) }); // a refusal
const request = () => new Request("http://localhost/api", { method: "POST", body: "{}" }); // any request

// ── The routes that write ─────────────────────────────────
const WRITERS = {
  "ai/resolve":    () => import("@/app/api/ai/resolve/route"),           // accept a proposal
  "ai/feedback":   () => import("@/app/api/ai/feedback/route"),          // thumbs up or down
  "import/csv":    () => import("@/app/api/import/csv/route"),           // import bookings from a file
  "import/sheets": () => import("@/app/api/import/sheets/route"),        // import bookings from Google Sheets
};

describe("guarded API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();                                                  // forget earlier calls
    vi.mocked(createDb).mockImplementation(() => { throw new Error("database reached"); }); // loud if a guard is missing
  });

  for (const [name, load] of Object.entries(WRITERS)) {                  // the same three promises for each
    for (const [who, status] of [["signed out", 401], ["for demo user", 403]] as const) { // both refusals
      it(`${name} returns ${status} ${who} and does not call the DB`, async () => {
        vi.mocked(requireWriter).mockResolvedValue(refuse(status));      // refuse
        const response = await (await load()).POST(request());           // call the route
        expect(response.status).toBe(status);                            // the refusal is passed on
        expect(createDb).not.toHaveBeenCalled();                         // nothing read or written
      });
    }
  }

  it("undoing a decision is guarded too", async () => {
    vi.mocked(requireWriter).mockResolvedValue(refuse(403));             // demo visitor
    const { DELETE } = await import("@/app/api/ai/resolve/route");       // the undo
    expect((await DELETE(request())).status).toBe(403);                  // refused
    expect(createDb).not.toHaveBeenCalled();                             // nothing changed
  });

  it("ai/analyze spends nothing when refused", async () => {
    vi.mocked(requireUser).mockResolvedValue(refuse(401));               // a stranger (demo visitors: see recordings.test.ts)
    const { POST } = await import("@/app/api/ai/analyze/route");         // the route that costs money
    expect((await POST(request())).status).toBe(401);                    // refused
    expect(createDb).not.toHaveBeenCalled();                             // nothing read
    expect(streamAnalysis).not.toHaveBeenCalled();                       // nothing spent
  });

  it("the unused reconcile route is gone", () => {
    expect(existsSync("app/api/reconcile/route.ts")).toBe(false);        // nothing in the app called it
  });

  it("every API route has a check, so a new one can't be forgotten", () => {
    const PUBLIC = ["leads", "demo/start", "demo/end"].map((name) => join("app", "api", name, "route.ts")); // open on purpose: contact form, demo pass
    const routes = readdirSync("app/api", { recursive: true, encoding: "utf8" }).filter((f) => /route\.tsx?$/.test(f)).map((f) => join("app", "api", f)); // all route files
    expect(routes.length).toBeGreaterThan(5);                            // the search itself works
    const open = routes.filter((f) => !PUBLIC.includes(f) && !/requireUser\(|requireWriter\(|isCronCall\(/.test(readFileSync(f, "utf8"))); // no check inside
    expect(open).toEqual([]);                                            // none
  });
});
