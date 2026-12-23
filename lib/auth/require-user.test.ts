// ── Tests: who may call an API route ──────────────────────
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";  // test primitives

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
  beforeEach(() => vi.stubEnv("DEMO_USER_ID", "demo-id"));               // the demo account's ID
  afterEach(() => vi.unstubAllEnvs());                                   // leave no settings behind

  it("requireUser returns 401 when getUser returns no user", async () => {
    signIn(null);                                                        // nobody
    const guard = await requireUser();                                   // check
    if (!("response" in guard)) throw new Error("expected a refusal");   // must not pass
    expect(guard.response.status).toBe(401);                             // not signed in
    expect(await guard.response.json()).toEqual({ error: "Sign in required" }); // exact words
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
    signIn("demo-id");                                                   // the demo account
    const guard = await requireWriter();                                 // check
    if (!("response" in guard)) throw new Error("expected a refusal");   // must not pass
    expect(guard.response.status).toBe(403);                             // signed in, but may not write
    expect(await guard.response.json()).toEqual({ error: "Demo is read-only" }); // exact words
  });

  it("requireUser lets the demo user read", async () => {
    signIn("demo-id");                                                   // the demo account
    const guard = await requireUser();                                   // check
    expect("user" in guard && guard.user.isDemo).toBe(true);             // passes, marked as demo
  });

  it("requireWriter returns the user for a real user", async () => {
    signIn("owner-id");                                                  // a real account
    const guard = await requireWriter();                                 // check
    expect("user" in guard && guard.user).toEqual({ id: "owner-id", email: "owner-id@example.invalid", isDemo: false }); // full rights
  });

  it("isDemo is false when DEMO_USER_ID is unset or empty", async () => {
    signIn("owner-id");                                                  // a real account
    for (const value of [undefined, ""]) {                               // both kinds of "not set"
      vi.stubEnv("DEMO_USER_ID", value);                                 // no demo account configured
      expect(isDemoUser(await getRequestUser())).toBe(false);            // nobody is demo
    }
    expect(isDemoUser(null)).toBe(false);                                // signed out is not demo either
  });
});
