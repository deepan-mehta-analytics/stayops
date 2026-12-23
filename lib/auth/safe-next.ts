// ── Where to go after sign-in: only pages of this site ────
const HERE = "http://this-site.invalid";                                 // stands for our own address

export function safeNext(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/")) return "/dashboard"; // missing, or a full address
  const url = URL.parse(next, HERE);                                     // read it the way a browser does
  const path = url ? url.pathname + url.search : "//";                   // unreadable counts as unsafe
  return url?.origin === HERE && !path.startsWith("//") ? path : "/dashboard"; // never another site
}
