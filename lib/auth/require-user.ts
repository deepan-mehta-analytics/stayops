// ── Who may call an API route ─────────────────────────────
// proxy.ts skips /api/*, so every route that writes data or costs money checks here.
import { cookies } from "next/headers";                                  // the request's cookies
import { DEMO_COOKIE, isDemoPass } from "@/lib/demo/demo-pass";          // the read-only demo pass
import { getSupabaseServer } from "@/lib/supabase/server";               // Supabase client tied to the request cookies

// ── Types ─────────────────────────────────────────────────
export type RequestUser = { id: string; email: string | null; isDemo: boolean }; // the signed-in person
export type Guard = { user: RequestUser } | { response: Response };      // either let through or a ready refusal

// ── Who is asking? ────────────────────────────────────────
export async function getRequestUser(): Promise<RequestUser | null> {
  const supabase = await getSupabaseServer();                            // client for this request
  const { data: { user } } = await supabase.auth.getUser();              // verified by Supabase, never just read from the cookie
  if (user) return { id: user.id, email: user.email ?? null, isDemo: false }; // a real account always wins
  const pass = (await cookies()).get(DEMO_COOKIE)?.value;                // did they press "View demo"?
  return isDemoPass(pass) ? { id: "demo", email: null, isDemo: true } : null; // demo visitor, or nobody
}

export function isDemoUser(user: RequestUser | null): boolean {
  return user?.isDemo ?? false;                                          // signed out counts as "not demo"
}

// ── Must be signed in ─────────────────────────────────────
export async function requireUser(): Promise<Guard> {
  const user = await getRequestUser().catch((error) => {                 // sign-in service unreachable
    console.error("[auth] user check failed:", error);                   // leave a trace for the owner
    return null;                                                         // refuse rather than let through
  });
  if (!user) return { response: Response.json({ error: "Please sign in first." }, { status: 401 }) }; // not signed in
  return { user };                                                       // let through
}

// ── Must be signed in and allowed to change data ──────────
export async function requireWriter(): Promise<Guard> {
  const guard = await requireUser();                                     // first: signed in at all?
  if ("response" in guard) return guard;                                 // pass the refusal on
  if (guard.user.isDemo) return { response: Response.json({ error: "You can't change anything in the demo." }, { status: 403 }) }; // demo may only look
  return guard;                                                          // let through
}
