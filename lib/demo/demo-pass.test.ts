// ── Tests: the read-only demo pass ────────────────────────
import { vi, describe, it, expect, beforeEach } from "vitest";           // test primitives
import { NextRequest } from "next/server";                               // request type the proxy expects

let signedIn: { id: string; email: string } | null = null;               // who Supabase says is signed in
let demoCookie: string | undefined;                                      // the pass the browser sends
const auth = { getUser: async () => ({ data: { user: signedIn } }) };    // Supabase stand-in
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServer: async () => ({ auth }) })); // server client
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth }) })); // proxy client
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (demoCookie ? { value: demoCookie } : undefined) }) })); // request cookies

import { getRequestUser, requireWriter } from "@/lib/auth/require-user"; // sign-in checks
import { POST as start } from "@/app/api/demo/start/route";              // "View demo"
import { POST as end } from "@/app/api/demo/end/route";                  // "Leave demo"
import { proxy } from "@/proxy";                                         // page guard

const visit = (path: string, cookie?: string) =>                         // open a page
  proxy(new NextRequest(`http://localhost${path}`, cookie ? { headers: { cookie } } : undefined)); // with or without a pass

describe("demo pass", () => {
  beforeEach(() => { signedIn = null; demoCookie = undefined; });        // start as a stranger

  it("View demo sets a pass scripts can't read and opens the dashboard", async () => {
    const response = await start();                                      // press the button
    expect(response.status).toBe(303);                                   // go on with a normal page load
    expect(response.headers.get("location")).toBe("/dashboard");         // to the console
    const cookie = response.headers.get("set-cookie") ?? "";             // the pass itself
    expect(cookie).toMatch(/^stayops_demo=view;/);                       // its name and value
    expect(cookie).toMatch(/HttpOnly/i);                                 // hidden from scripts
    expect(cookie).toMatch(/SameSite=lax/i);                             // not sent by other sites' forms
  });

  it("a signed-in person who presses View demo stays themselves", async () => {
    signedIn = { id: "owner", email: "owner@example.invalid" };          // real account
    const response = await start();                                      // press the button
    expect(response.headers.get("location")).toBe("/dashboard");         // straight to their console
    expect(response.headers.get("set-cookie")).toBeNull();               // no demo pass
  });

  it("Leave demo removes the pass and returns to the landing page", async () => {
    const response = await end();                                        // press the button
    expect(response.headers.get("location")).toBe("/");                  // landing page
    expect(response.headers.get("set-cookie")).toMatch(/stayops_demo=;.*(Max-Age=0|1970)/i); // pass expired
  });

  it("the pass allows looking, never writing", async () => {
    demoCookie = "view";                                                 // demo visitor
    expect(await getRequestUser()).toEqual({ id: "demo", email: null, isDemo: true }); // recognised as demo
    const guard = await requireWriter();                                 // try to change data
    if (!("response" in guard)) throw new Error("expected a refusal");   // must not pass
    expect(guard.response.status).toBe(403);                             // refused
    expect(await guard.response.json()).toEqual({ error: "You can't change anything in the demo." }); // exact words
  });

  it("a real account beats a leftover pass", async () => {
    demoCookie = "view";                                                 // old pass still in the browser
    signedIn = { id: "owner", email: "owner@example.invalid" };          // but signed in
    expect((await getRequestUser())?.isDemo).toBe(false);                // full rights
  });

  it("any other cookie value is not a pass", async () => {
    demoCookie = "owner";                                                // made-up value
    expect(await getRequestUser()).toBeNull();                           // still a stranger
    expect((await visit("/dashboard", "stayops_demo=owner")).headers.get("location")).toContain("/login"); // sent to sign in
  });

  it("pages open with a pass and stay closed without one", async () => {
    for (const path of ["/dashboard", "/bookings", "/reconciliation", "/reports"]) { // every console page
      expect((await visit(path)).headers.get("location")).toContain("/login"); // stranger: sign in
      expect((await visit(path, "stayops_demo=view")).headers.get("location")).toBeNull(); // demo: let in
    }
    expect((await visit("/login", "stayops_demo=view")).headers.get("location")).toBeNull(); // demo may still sign in for real
  });
});
