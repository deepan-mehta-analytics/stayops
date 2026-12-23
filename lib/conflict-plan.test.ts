// ── Tests: choices for a conflict ─────────────────────────
import { describe, it, expect } from "vitest";                           // test primitives
import { planFor, type ConflictBooking } from "@/lib/conflict-plan";     // code under test

const booking = (id: string, changes: Partial<ConflictBooking> = {}): ConflictBooking => ({ id, guestName: "Ann", propertyName: "Beach House", checkIn: "2027-01-10", checkOut: "2027-01-13", channelName: "airbnb", gross: "300.00", ...changes }); // a stay

describe("planFor", () => {
  it("keeps the entry of the site that comes first, in any order", () => {
    const pair = [booking("a"), booking("b", { channelName: "booking" })];
    expect(planFor("duplicate", pair)?.suggested).toBe("b");             // Airbnb stays
    expect(planFor("duplicate", [...pair].reverse())?.suggested).toBe("b"); // same answer
    expect(planFor("duplicate", pair)?.ask.ways).toEqual(["Booking.com messages", "Phone", "Email"]);
  });
  it("suggests the shorter, then cheaper, then later stay when two guests share nights", () => {
    const long = booking("a", { checkOut: "2027-01-15" });
    expect(planFor("double_book", [long, booking("b", { guestName: "Ben" })])?.suggested).toBe("b"); // 3 nights against 5
    expect(planFor("double_book", [booking("a", { gross: "200.00" }), booking("b", { guestName: "Ben" })])?.suggested).toBe("a"); // cheaper
    expect(planFor("double_book", [booking("a"), booking("b", { guestName: "Ben", checkIn: "2027-01-12", checkOut: "2027-01-15" })])?.why).toContain("starts later");
  });
  it("never suggests to cancel because of a price", () => {
    const plan = planFor("price_mismatch", [booking("a", { channelName: "direct" })]);
    expect(plan?.suggested).toBeNull();                                  // ask first
    expect(plan?.ask.ways).toEqual(["Phone", "Email"]);                  // no booking site to write through
  });
  it("gives nothing when a booking is gone or nothing has to be solved", () => {
    expect(planFor("duplicate", [booking("a")])).toBeNull();
    expect(planFor("gap", [booking("a"), booking("b")])).toBeNull();
  });
});
