// ── Tests: importing bookings, on a real throwaway database ─
import { describe, it, expect, beforeAll } from "vitest";                // test primitives
import type { Db } from "@/db/index";                                    // DB type
import * as schema from "@/db/schema";                                   // table definitions
import { openThrowawayDatabase } from "@/e2e/throwaway-database";        // in-memory Postgres
import { processImportRows } from "@/lib/import-pipeline";              // code under test
import type { ImportRow } from "@/lib/import-rows";                      // one booking

let db: Db;                                                              // throwaway database
const row = (changes: Partial<ImportRow>): ImportRow => ({               // a good row, with one change
  property_name: "Test Home", channel: "airbnb", guest_name: "Ann", check_in: "2027-01-10", check_out: "2027-01-12", ...changes,
});

describe("processImportRows", () => {
  beforeAll(async () => {
    ({ db } = await openThrowawayDatabase());                            // empty tables
    await db.insert(schema.properties).values({ name: "Test Home", baseRate: "100.00" }); // one home
  }, 30_000);

  it.each([
    ["a price with signs", { gross: "$1,200" }, "price"],
    ["a price below zero", { gross: "-5" }, "price"],
    ["a fee in words", { fees: "ten" }, "price"],
    ["leaving before arriving", { check_out: "2027-01-08" }, "check_out"],
    ["leaving on the same day", { check_out: "2027-01-10" }, "check_out"],
    ["a date in another order", { check_in: "10/01/2027" }, "2027-01-31"],
    ["a day that does not exist", { check_in: "2027-02-31", check_out: "2027-03-05" }, "2027-01-31"],
  ])("refuses %s and says why", async (_, changes, hint) => {
    const result = await processImportRows([row(changes)], db);          // one bad row
    expect(result.inserted).toBe(0);                                     // not saved
    expect(result.errors[0]).toContain(hint);                            // the reason
    expect(await db.$count(schema.bookings)).toBe(0);                    // nothing stored
  });

  it("saves good rows, also without a price, and skips them the second time", async () => {
    const rows = [row({ gross: "250.50", fees: "0" }), row({ guest_name: "Ben", check_in: "2027-01-12", check_out: "2027-01-14", gross: "" })]; // with and without
    expect(await processImportRows(rows, db)).toMatchObject({ inserted: 2, skipped: 0, errors: [] }); // both saved
    expect((await db.select().from(schema.bookings)).map((booking) => [booking.gross, booking.fees])).toEqual([["250.50", "0.00"], ["200.00", "6.00"]]); // the normal price fills the empty one
    expect(await processImportRows(rows, db)).toMatchObject({ inserted: 0, skipped: 2 }); // already there
  });
});
