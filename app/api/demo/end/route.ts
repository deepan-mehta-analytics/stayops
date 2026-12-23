// ── "Leave demo" ──────────────────────────────────────────
import { NextResponse } from "next/server";                              // response with cookie helpers
import { DEMO_COOKIE } from "@/lib/demo/demo-pass";                      // the pass

export async function POST() {
  const response = new NextResponse(null, { status: 303, headers: { Location: "/" } }); // back to the landing page
  response.cookies.delete(DEMO_COOKIE);                                  // hand the pass back
  return response;                                                       // done
}
