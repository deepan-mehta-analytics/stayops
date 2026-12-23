// ── Tests: where to go after sign-in ──────────────────────
import { describe, it, expect } from "vitest";                           // test primitives
import { safeNext } from "@/lib/auth/safe-next";                         // code under test

describe("safeNext", () => {
  it("keeps pages of this site", () => {
    expect(safeNext("/bookings?page=2")).toBe("/bookings?page=2");       // own page
  });
  it.each([undefined, "", "https://bad.site", "//bad.site", "/\\bad.site", "/\t/bad.site", "/.//bad.site", "javascript:alert(1)", ["/a", "/b"]])("sends %j to the dashboard", (next) => {
    expect(safeNext(next)).toBe("/dashboard");                           // never to another site
  });
});
