// ── Tests: finding and sorting bookings ───────────────────
import { describe, it, expect } from "vitest";                           // test primitives
import { chooseBookings, momentOf, toCsv, type ListedBooking, type Wish } from "@/lib/booking-list"; // code under test

const TODAY = "2027-01-10";                                              // fixed day
const stay = (guestName: string, checkIn: string, checkOut: string, more: Partial<ListedBooking> = {}): ListedBooking =>
  ({ id: guestName, propertyName: "Cabin", guestName, checkIn, checkOut, channelName: "airbnb", gross: "100", twice: false, ...more }); // a booking
const list = [
  stay("Ann", "2027-01-01", "2027-01-05"),                               // gone
  stay("Ben", "2027-01-08", "2027-01-12", { gross: "900" }),             // here
  stay("Cat", "2027-01-20", "2027-01-22", { propertyName: "Villa", twice: true }), // later
  stay("Dan", "2027-01-06", "2027-01-10", { channelName: "direct" }),    // leaves today
];
const wish: Wish = { words: "", period: "all", home: "", site: "", onlyTwice: false, sortBy: "checkIn", upward: true }; // everything
const names = (changes: Partial<Wish>) => chooseBookings(list, { ...wish, ...changes }, TODAY).map((booking) => booking.guestName); // who is left

describe("momentOf", () => {
  it.each([
    ["2027-01-10", "2027-01-12", "now", "Arrives today"], ["2027-01-08", "2027-01-12", "now", "Here now, night 3 of 4"],
    ["2027-01-06", "2027-01-10", "now", "Leaves today"], ["2027-01-11", "2027-01-12", "later", "Arrives tomorrow"],
    ["2027-01-20", "2027-01-22", "later", "Arrives in 10 days"], ["2027-01-06", "2027-01-09", "past", "Left yesterday"], ["2027-01-01", "2027-01-05", "past", "Left 5 days ago"],
  ])("%s to %s is %s: %s", (checkIn, checkOut, when, words) => {
    expect(momentOf({ checkIn, checkOut }, TODAY)).toEqual({ when, words }); // state in words
  });
});

describe("chooseBookings", () => {
  it("finds words in the guest and the home, in any letters", () => {
    expect(names({ words: " bEn " })).toEqual(["Ben"]);                  // guest
    expect(names({ words: "villa cat" })).toEqual(["Cat"]);              // both
  });
  it("filters by period, home, site and booked twice", () => {
    expect(names({ period: "ahead" })).toEqual(["Dan", "Ben", "Cat"]);   // here or later
    expect(names({ period: "past" })).toEqual(["Ann"]);                  // gone
    expect(names({ home: "Villa" })).toEqual(["Cat"]);                   // one home
    expect(names({ site: "direct" })).toEqual(["Dan"]);                  // one site
    expect(names({ onlyTwice: true })).toEqual(["Cat"]);                 // problems
  });
  it("sorts prices as numbers, both ways", () => {
    expect(names({ sortBy: "gross", upward: false })[0]).toBe("Ben");    // 900 before 100
    expect(names({ sortBy: "guestName" })).toEqual(["Ann", "Ben", "Cat", "Dan"]); // by name
  });
});

describe("toCsv", () => {
  it("writes the columns of the import, and makes names safe for a spreadsheet", () => {
    expect(toCsv([stay('=1+1, "Eve"', "2027-01-01", "2027-01-05")]).split("\r\n")).toEqual([
      "property_name,channel,guest_name,check_in,check_out,gross", `Cabin,airbnb,"'=1+1, ""Eve""",2027-01-01,2027-01-05,100`,
    ]);
  });
});
