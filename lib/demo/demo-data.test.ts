// ── Tests: weekly demo refresh, on a real throwaway database ─
import { describe, it, expect, beforeAll, vi, afterEach } from "vitest"; // test primitives
import { eq } from "drizzle-orm";                                        // query helper
import type { Db } from "@/db/index";                                    // DB type
import * as schema from "@/db/schema";                                   // table definitions
import { openThrowawayDatabase } from "@/e2e/throwaway-database";        // in-memory Postgres
import { rebuildDemoData, type DemoCounts } from "@/lib/demo/demo-data"; // code under test
import { getKpiMetrics, getUpcomingTurnovers } from "@/lib/dashboard-queries"; // what visitors see
import { processImportRows } from "@/lib/import-pipeline";               // a real import
import { isCronCall } from "@/lib/auth/is-cron-call";                    // scheduler check

let db: Db;                                                              // throwaway database
let first: DemoCounts;                                                   // counts of the first refresh

describe("rebuildDemoData", () => {
  beforeAll(async () => {
    ({ db } = await openThrowawayDatabase());                            // empty tables
    await db.insert(schema.leads).values({ contact: "visitor@example.invalid" }); // a real enquiry
    await db.insert(schema.reports).values({ period: "2026-W51", summaryMd: "report" }); // a weekly report
    first = await rebuildDemoData(db);                                   // refresh once
  }, 30_000);

  it("builds four homes, about 86 bookings and every kind of conflict", async () => {
    expect(first.properties).toBe(4);                                    // four homes
    expect(first.bookings).toBeGreaterThan(70);                          // a full calendar
    const flags = await db.select().from(schema.reconciliationFlags);    // conflicts found
    for (const type of ["duplicate", "double_book", "price_mismatch"]) expect(flags.filter((f) => f.type === type)).toHaveLength(2); // two of each
    expect(flags.filter((f) => f.type === "gap").length).toBeGreaterThan(0); // and gaps to sell
  });

  it("gives the dashboard current numbers", async () => {
    const kpi = await getKpiMetrics(db);                                 // the cards
    expect(kpi.occupancy).toBeGreaterThan(30);                           // homes are in use
    expect(kpi.occupancy).toBeLessThanOrEqual(100);                      // and never more than full
    expect(kpi.revenue).toBeGreaterThan(0);                              // money came in
    expect((await getUpcomingTurnovers(db)).length).toBeGreaterThan(0);  // someone leaves this week
    expect(first.turnovers).toBeGreaterThan(0);                          // so cleaning is planned
  });

  it("a second refresh replaces the bookings and leaves leads and reports untouched", async () => {
    const second = await rebuildDemoData(db);                            // next Monday
    expect(second.bookings).toBe(first.bookings);                        // same size, not doubled
    expect(await db.$count(schema.bookings)).toBe(first.bookings);       // nothing left over
    expect((await db.select().from(schema.leads)).map((lead) => lead.contact)).toEqual(["visitor@example.invalid"]); // enquiry kept
    expect((await db.select().from(schema.reports)).map((report) => report.period)).toEqual(["2026-W51"]); // report kept
  });

  it("refuses, and changes nothing, when someone imported a booking into a demo home", async () => {
    const [home] = await db.select().from(schema.properties).limit(1);   // a demo home
    const result = await processImportRows([{ property_name: home.name, channel: "airbnb", guest_name: "Real Guest", check_in: "2027-06-01", check_out: "2027-06-04" }], db); // a real import
    expect(result.inserted).toBe(1);                                     // saved
    await expect(rebuildDemoData(db)).rejects.toThrow("imported bookings"); // stop
    expect((await db.select().from(schema.bookings)).some((booking) => booking.guestName === "Real Guest")).toBe(true); // guest still there
    await db.delete(schema.reconciliationFlags);                         // tidy up for the next test
    await db.delete(schema.bookings).where(eq(schema.bookings.guestName, "Real Guest")); // remove the import
  });

  it("refuses, and changes nothing, when a real home is in the database", async () => {
    await db.insert(schema.properties).values({ name: "My Real House", baseRate: "100.00" }); // not a demo home
    await expect(rebuildDemoData(db)).rejects.toThrow("non-demo");       // stop
    expect(await db.$count(schema.bookings)).toBe(first.bookings);       // bookings still there
    expect(await db.$count(schema.properties)).toBe(5);                  // homes still there
  });
});

describe("isCronCall", () => {
  afterEach(() => vi.unstubAllEnvs());                                   // leave no settings behind
  const call = (value?: string) => new Request("http://localhost", value ? { headers: { authorization: value } } : undefined); // a call with or without a key

  it("accepts only the right key, and nobody when no key is set", () => {
    vi.stubEnv("CRON_SECRET", "test-key");                               // a made-up key
    expect(isCronCall(call("Bearer test-key"))).toBe(true);              // the scheduler
    expect(isCronCall(call("Bearer other"))).toBe(false);                // wrong key
    expect(isCronCall(call())).toBe(false);                              // no key
    vi.stubEnv("CRON_SECRET", undefined);                                // forgotten in the settings
    expect(isCronCall(call("Bearer undefined"))).toBe(false);            // used to be let in
  });
});
