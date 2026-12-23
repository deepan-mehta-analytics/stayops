// ── Tests: checking a file before it is saved ─────────────
import { describe, it, expect } from "vitest";                           // test primitives
import { checkFile, exampleRows, readCsv, type ImportRow } from "@/lib/import-rows"; // code under test
import type { Stay } from "@/lib/stay-calendar";                         // one booking

const homes = [{ name: "Beach House", baseRate: "100.00" }];             // one home
const known: Stay[] = [{ id: "1", propertyName: "Beach House", guestName: "Ann", checkIn: "2027-01-10", checkOut: "2027-01-13", channelName: "airbnb" }]; // already saved
const row = (changes: Partial<ImportRow>): ImportRow => ({ property_name: "beach house", channel: "Airbnb", guest_name: "Ben", check_in: "2027-02-01", check_out: "2027-02-04", ...changes }); // a good row
const states = (rows: ImportRow[]) => checkFile(rows, homes, known).map((result) => result.state); // short form

describe("readCsv", () => {
  it("reads other spellings of the headings and removes spaces", () => {
    const { rows } = readCsv("Property Name,Channel,Guest Name,CheckIn,Check Out,gross\nBeach House, airbnb ,Ben,2027-02-01,2027-02-04,300\n\n");
    expect(rows).toEqual([{ property_name: "Beach House", channel: "airbnb", guest_name: "Ben", check_in: "2027-02-01", check_out: "2027-02-04", gross: "300", fees: undefined }]);
  });
  it("says which column is missing, and when there is nothing to read", () => {
    expect(readCsv("property_name,channel,guest_name,check_in\nA,b,c,d").error).toContain("check_out"); // by name
    expect(readCsv("property_name,channel,guest_name,check_in,check_out\n").error).toContain("no bookings"); // headings only
    expect(readCsv("").error).toBeTruthy();                              // empty file
  });
});

describe("checkFile", () => {
  it("knows good rows, saved ones, double bookings and mistakes", () => {
    expect(states([row({}), row({ guest_name: "Ann", check_in: "2027-01-10", check_out: "2027-01-13" }), row({ guest_name: "Cat", check_in: "2027-01-12", check_out: "2027-01-15" }), row({ gross: "$5" }), row({ property_name: "Barn" })]))
      .toEqual(["ready", "known", "twice", "problem", "problem"]);       // one of each
  });
  it("also compares the rows with each other", () => {
    expect(states([row({}), row({}), row({ guest_name: "Dan" })])).toEqual(["ready", "known", "twice"]); // same row again, other guest
  });
  it("explains itself", () => {
    const [good, twice] = checkFile([row({}), row({ guest_name: "Cat", check_in: "2027-01-12", check_out: "2027-01-15" })], homes, known);
    expect(good.words).toBe("3 nights, $300");                           // normal price of the home
    expect(twice.words).toBe("1 night also booked by Ann");              // who is there
    expect(good.line).toBe(2);                                           // line in the file
  });
});

describe("exampleRows", () => {
  it("shows every kind of answer", () => {
    expect(new Set(states(exampleRows(homes, known, "2027-01-01")))).toEqual(new Set(["ready", "known", "twice", "problem"]));
  });
});
