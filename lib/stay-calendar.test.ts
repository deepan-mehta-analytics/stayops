// ── Tests: calendar layout ────────────────────────────────
import { describe, it, expect } from "vitest";                           // test primitives
import { addDays, layOutStays, nightsOf, readableDates, sharedNights, shortDate, weekday, type Stay } from "@/lib/stay-calendar";   // code under test

const stay = (id: string, checkIn: string, checkOut: string): Stay => ({ id, propertyName: "Cabin", guestName: id, checkIn, checkOut, channelName: "airbnb" }); // a booking

describe("readableDates", () => {
  it("writes date pairs in words that stay on one line, and leaves other text alone", () => {
    expect(readableDates("Double-booked: Ann (2027-01-12→2027-01-17) on Cabin")).toBe("Double-booked: Ann (12\u00a0Jan to 17\u00a0Jan\u00a02027) on Cabin"); // a pair
    expect(readableDates("2027-02-16")).toBe("16\u00a0Feb\u00a02027"); // one date
    expect(readableDates("$225/night is 50% above base rate $150")).toBe("$225/night is 50% above base rate $150"); // no dates
  });
});

describe("layOutStays", () => {
  it("cuts stays at today and at the last night", () => {
    const [row] = layOutStays(["Cabin"], [stay("a", "2026-12-20", "2026-12-26"), stay("b", "2027-01-05", "2027-01-20")], "2026-12-24", 14); // starts before, ends after
    expect(row.stays.map(({ from, to }) => [from, to])).toEqual([[0, 2], [12, 14]]); // columns inside the calendar
    expect(row.freeNights).toBe(10);                                     // 14 minus 2 minus 2
  });

  it("puts bookings that share nights on two lines and names the nights", () => {
    const [row] = layOutStays(["Cabin"], [stay("a", "2026-12-24", "2026-12-28"), stay("b", "2026-12-27", "2026-12-30")], "2026-12-24", 14); // one shared night
    expect(row.lanes).toBe(2);                                           // two lines
    expect(row.clashNights).toEqual([3]);                                // the night of 27 December
  });

  it("does not call a same-day change of guests a clash", () => {
    const [row] = layOutStays(["Cabin"], [stay("a", "2026-12-24", "2026-12-26"), stay("b", "2026-12-26", "2026-12-28")], "2026-12-24", 14); // out and in on one day
    expect(row.lanes).toBe(1);                                           // one line is enough
    expect(row.clashNights).toEqual([]);                                 // nothing shared
  });

  it("shows a home without bookings as free, and adds days across a new year", () => {
    expect(layOutStays(["Cabin"], [], "2026-12-24", 14)[0]).toMatchObject({ freeNights: 14, lanes: 1 }); // empty home
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");                 // new year
  });
});

describe("facts for the calendar's cards", () => {
  const stay = (id: string, checkIn: string, checkOut: string, propertyName = "Cabin"): Stay => ({ id, propertyName, guestName: id, checkIn, checkOut, channelName: "airbnb" }); // one booking
  const ann = stay("ann", "2027-01-01", "2027-01-05");                   // four nights

  it("finds who shares nights, and how many", () => {
    const others = [ann, stay("ben", "2027-01-03", "2027-01-08"), stay("cat", "2027-01-05", "2027-01-06"), stay("dan", "2027-01-01", "2027-01-05", "Villa")]; // same home, next guest, other home
    expect(sharedNights(ann, others).map(({ other, nights }) => [other.id, nights])).toEqual([["ben", 2]]); // only Ben
  });

  it("puts empty nights in a row together", () => {
    const [cabin] = layOutStays(["Cabin"], [stay("a", "2027-01-02", "2027-01-03"), stay("b", "2027-01-05", "2027-01-06")], "2027-01-01", 6); // nights 1 and 4 are taken
    expect(cabin.freeRuns).toEqual([{ from: 0, to: 1 }, { from: 2, to: 4 }, { from: 5, to: 6 }]); // 1, 2 and 1 night
  });

  it("writes days the same way everywhere", () => {
    expect([shortDate("2027-09-04"), weekday("2027-09-04"), nightsOf(ann)]).toEqual(["4 Sep", "Sat", 4]); // date, day, length
  });
});
