// ── Tests: numbers on the dashboard, on a real throwaway database ─
import { describe, it, expect, beforeAll } from "vitest";                // test primitives
import type { Db } from "@/db/index";                                    // DB type
import * as schema from "@/db/schema";                                   // table definitions
import { openThrowawayDatabase } from "@/e2e/throwaway-database";        // in-memory Postgres
import { getEmptyNightsAhead, getKpiMetrics } from "@/lib/dashboard-queries"; // code under test
import { runReconciliation } from "@/lib/reconciliation";                // finds the gaps
import { addDays } from "@/lib/stay-calendar";                           // date arithmetic

let db: Db;                                                              // throwaway database
const today = new Date().toISOString().slice(0, 10);                     // today

describe("dashboard numbers", () => {
  beforeAll(async () => {
    ({ db } = await openThrowawayDatabase());                            // empty tables
    const [home] = await db.insert(schema.properties).values({ name: "Test Home", baseRate: "100.00" }).returning(); // one home
    const stay = (guestName: string, from: number, to: number) => ({     // days counted from today
      propertyId: home.id, channelName: "airbnb", guestName, checkIn: addDays(today, from), checkOut: addDays(today, to),
      gross: String((to - from) * 100), nightlyRate: "100.00", status: "confirmed", sourceRowHash: guestName,
    });
    await db.insert(schema.bookings).values([
      stay("Early", -40, -27),                                           // 3 of these nights are in the last 30 days
      stay("Past", -25, -20),                                            // 5 nights, after 2 empty nights that are over
      stay("Same", -23, -20),                                            // the same nights again
      stay("Now", -2, 5),                                                // 2 nights so far
      stay("Next", 7, 9),                                                // after 2 empty nights still ahead
      stay("Later", 10, 12),                                             // after 1 empty night still ahead
    ]);
    await runReconciliation(db);                                         // find the gaps
  }, 30_000);

  it("counts each night of the last 30 days once", async () => {
    expect((await getKpiMetrics(db)).occupancy).toBe(33);                // 10 of 30 nights
  });

  it("offers only empty nights that are still ahead", async () => {
    const { gaps, singleNights } = await getEmptyNightsAhead(db);        // what can still be sold
    expect(gaps.map((gap) => gap.estimatedValue)).toEqual(["200.00"]);   // not the gap that is over
    expect(singleNights).toBe(1);                                        // before the last guest
  });
});
