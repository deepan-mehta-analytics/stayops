// ── "View demo" ───────────────────────────────────────────
import { NextResponse } from "next/server";                              // response with cookie helpers
import { getRequestUser } from "@/lib/auth/require-user";                // who is asking?
import { DEMO_COOKIE, DEMO_VALUE } from "@/lib/demo/demo-pass";          // the pass

export async function POST() {
  const response = new NextResponse(null, { status: 303, headers: { Location: "/dashboard" } }); // open the console
  const user = await getRequestUser().catch(() => null);                 // sign-in service down: the demo still works
  if (user && !user.isDemo) return response;                             // signed-in people keep their own account
  response.cookies.set(DEMO_COOKIE, DEMO_VALUE, {                        // ends when the browser closes
    httpOnly: true,                                                      // scripts can't read it
    sameSite: "lax",                                                     // other sites' forms can't use it
    secure: process.env.NODE_ENV === "production",                       // https only once deployed
    path: "/",                                                           // whole site
  });
  return response;                                                       // on to the dashboard
}
