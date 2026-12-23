// ── Is this call really from our scheduler? ───────────────
export function isCronCall(request: Request): boolean {
  const secret = process.env.CRON_SECRET;                                // shared with Vercel Cron
  return Boolean(secret) && request.headers.get("authorization") === `Bearer ${secret}`; // no secret set up: refuse everyone
}
