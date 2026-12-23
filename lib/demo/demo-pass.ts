// ── The read-only demo pass ───────────────────────────────
// A plain cookie, not an account: a real sign-in session would let a visitor query the
// database directly. Faking the cookie gives nothing more than pressing "View demo".
export const DEMO_COOKIE = "stayops_demo";                               // cookie name
export const DEMO_VALUE  = "view";                                       // the only accepted value

export function isDemoPass(value: string | undefined): boolean {
  return value === DEMO_VALUE;                                           // anything else is ignored
}
