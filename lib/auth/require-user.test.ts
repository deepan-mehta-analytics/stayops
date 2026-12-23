// ── Tests: who may call an API route ──────────────────────
import { vi, describe, it, expect, beforeEach } from "vitest";  // test primitives

let pass: string | undefined;                                            // the demo pass the browser sends
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (pass ? { value: pass } : undefined) }) })); // request cookies
const getUser = vi.fn();                                                 // stand-in for Supabase's user check
vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServer: async () => ({ auth: { getUser } }),                // a client with only what the helper needs
}));

import { getRequestUser, isDemoUser, requireUser, requireWriter } from "@/lib/auth/require-user"; // code under test

// ── Helper: pretend this person is signed in (or nobody) ──
function signIn(id: string | null) {
  getUser.mockResolvedValue(
    id ? { data: { user: { id, email: `${id}@example.invalid` } }, error: null } // a verified user
       : { data: { user: null }, error: new Error("Auth session missing!") },    // what Supabase says when signed out
  );
}

describe("route sign-in checks", () => {
  beforeEach(() => { pass = undefined; });                               // no demo pass

  it("requireUser returns 401 when getUser returns no user", async () => {
    signIn(null);                                                        // nobody
    const guard = await requireUser();                                   // check
    if (!("response" in guard)) throw new Error("expected a refusal");   // must not pass
    expect(guard.response.status).toBe(401);                             // not signed in
    expect(await guard.response.json()).toEqual({ error: "Please sign in first." }); // exact words
  });

  it("requireUser returns 401 when the sign-in service fails", async () => {
    getUser.mockRejectedValue(new Error("network"));                     // Supabase unreachable
    const guard = await requireUser();                                   // check
    expect("response" in guard && guard.response.status).toBe(401);      // refuse, never let through
  });

  it("requireWriter returns 401 when signed out", async () => {
    signIn(null);                                                        // nobody
    const guard = await requireWriter();                                 // check
    expect("response" in guard && guard.response.status).toBe(401);      // sign in first
  });

  it("requireWriter returns 403 for the demo user", async () => {
    signIn(null); pass = "view";                                         // a demo visitor
    const guard = await requireWriter();                                 // check
    if (!("response" in guard)) throw new Error("expected a refusal");   // must not pass
    expect(guard.response.status).toBe(403);                             // signed in, but may not write
    expect(await guard.response.json()).toEqual({ error: "You can't change anything in the demo." }); // exact words
  });

  it("requireUser lets the demo user read", async () => {
    signIn(null); pass = "view";                                         // a demo visitor
    const guard = await requireUser();                                   // check
    expect("user" in guard && guard.user.isDemo).toBe(true);             // passes, marked as demo
  });

  it("requireWriter returns the user for a real user", async () => {
    signIn("owner-id");                                                  // a real account
    const guard = await requireWriter();                                 // check
    expect("user" in guard && guard.user).toEqual({ id: "owner-id", email: "owner-id@example.invalid", isDemo: false }); // full rights
  });

  it("isDemoUser is false for nobody and for a real account", async () => {
    expect(isDemoUser(null)).toBe(false);                                // signed out is not demo
    signIn("owner-id");                                                  // a real account
    expect(isDemoUser(await getRequestUser())).toBe(false);              // not demo either
  });
});
