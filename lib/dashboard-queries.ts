// ── Dashboard query functions ──────────────────────────────
import { type Db } from "@/db/index";                 // DB type
import * as schema from "@/db/schema";                // table definitions
import { eq, ne, and, gt, gte, lt, lte, inArray } from "drizzle-orm";  // query helpers
import { addDays } from "@/lib/stay-calendar";          // date arithmetic

// ── Rolling-window date helpers ────────────────────────────
function windowStart(): string {                       // 30 days ago as YYYY-MM-DD
  return addDays(todayStr(), -30);
}

function todayStr(): string {                          // today as YYYY-MM-DD
  return new Date().toISOString().split("T")[0];
}

function in7Days(): string {                           // 7 days from now as YYYY-MM-DD
  return addDays(todayStr(), 7);
}

// ── KPI metrics: occupancy %, ADR, revenue (rolling 30 days) ──
export async function getKpiMetrics(db: Db) {
  const start = windowStart();
  const today = todayStr();

  // Fetch all confirmed bookings that started within the 30-day window
  const bookings = await db
    .select({
      gross:    schema.bookings.gross,
      checkIn:  schema.bookings.checkIn,
      checkOut: schema.bookings.checkOut,
    })
    .from(schema.bookings)
    .where(
      and(
        ne(schema.bookings.status, "cancelled"),
        gte(schema.bookings.checkIn, start),
        lte(schema.bookings.checkIn, today)
      )
    );

  // Each night of each home counts once, also when two guests booked it
  const stays = await db
    .select({ propertyId: schema.bookings.propertyId, checkIn: schema.bookings.checkIn, checkOut: schema.bookings.checkOut })
    .from(schema.bookings)
    .where(and(ne(schema.bookings.status, "cancelled"), gt(schema.bookings.checkOut, start), lt(schema.bookings.checkIn, today))); // touches the last 30 days
  const soldNights = new Set<string>();                // home + date
  for (const stay of stays) {
    const last = stay.checkOut < today ? stay.checkOut : today; // stop at check-out or today
    for (let night = stay.checkIn > start ? stay.checkIn : start; night < last; night = addDays(night, 1)) soldNights.add(`${stay.propertyId} ${night}`);
  }

  const properties = await db
    .select({ id: schema.properties.id })
    .from(schema.properties);

  const propertyCount = properties.length;             // number of managed properties

  // Aggregate total nights and revenue across all bookings in window
  let totalNights = 0;
  let totalRevenue = 0;
  for (const b of bookings) {
    const nights = Math.round(
      (new Date(b.checkOut).getTime() - new Date(b.checkIn).getTime()) / 86_400_000
    );
    totalNights  += nights;
    totalRevenue += Number(b.gross ?? 0);
  }

  const availableNights = 30 * propertyCount;          // max occupied nights if 100% full
  const occupancy = availableNights > 0
    ? Math.round((soldNights.size / availableNights) * 100)
    : 0;

  const adr = totalNights > 0
    ? Math.round(totalRevenue / totalNights)
    : 0;

  return {
    occupancy,                                         // 0–100 %
    adr,                                               // USD per night
    revenue: Math.round(totalRevenue),                 // total gross USD
    bookingCount: bookings.length,                     // number of bookings in window
  };
}

// ── Revenue + nights by property (rolling 30 days) ─────────
export async function getRevenueByProperty(db: Db) {
  const start = windowStart();
  const today = todayStr();

  const rows = await db
    .select({
      propertyId:   schema.bookings.propertyId,
      propertyName: schema.properties.name,
      gross:        schema.bookings.gross,
      checkIn:      schema.bookings.checkIn,
      checkOut:     schema.bookings.checkOut,
    })
    .from(schema.bookings)
    .innerJoin(schema.properties, eq(schema.bookings.propertyId, schema.properties.id))
    .where(
      and(
        ne(schema.bookings.status, "cancelled"),
        gte(schema.bookings.checkIn, start),
        lte(schema.bookings.checkIn, today)
      )
    );

  // Aggregate per property in JavaScript
  const byProp = new Map<string, { name: string; revenue: number; nights: number }>();
  for (const row of rows) {
    if (!byProp.has(row.propertyId)) {
      byProp.set(row.propertyId, { name: row.propertyName, revenue: 0, nights: 0 });
    }
    const entry = byProp.get(row.propertyId)!;
    entry.revenue += Number(row.gross ?? 0);
    entry.nights  += Math.round(
      (new Date(row.checkOut).getTime() - new Date(row.checkIn).getTime()) / 86_400_000
    );
  }

  return Array.from(byProp.values())
    .map((p) => ({
      name:    p.name,
      revenue: Math.round(p.revenue),
      nights:  p.nights,
      adr:     p.nights > 0 ? Math.round(p.revenue / p.nights) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);            // highest revenue first
}

// ── Upcoming turnovers: check-outs in the next 7 days ──────
export async function getUpcomingTurnovers(db: Db) {
  const today = todayStr();
  const end   = in7Days();

  return db
    .select({
      id:           schema.bookings.id,
      propertyName: schema.properties.name,
      guestName:    schema.bookings.guestName,
      checkIn:      schema.bookings.checkIn,
      checkOut:     schema.bookings.checkOut,
      channelName:  schema.bookings.channelName,
    })
    .from(schema.bookings)
    .innerJoin(schema.properties, eq(schema.bookings.propertyId, schema.properties.id))
    .where(
      and(
        ne(schema.bookings.status, "cancelled"),
        gte(schema.bookings.checkOut, today),
        lte(schema.bookings.checkOut, end)
      )
    )
    .orderBy(schema.bookings.checkOut);                // soonest checkout first
}

// ── Count of open reconciliation flags ─────────────────────
export async function getOpenFlagCount(db: Db): Promise<number> {
  const rows = await db
    .select({ id: schema.reconciliationFlags.id })
    .from(schema.reconciliationFlags)
    .where(eq(schema.reconciliationFlags.status, "open"));
  return rows.length;                                 // total open flags including gaps and orphans
}

// ── Count of open CONFLICT flags only (excludes gap/orphan opportunities) ──
export async function getOpenConflictCount(db: Db): Promise<number> {
  const rows = await db
    .select({ id: schema.reconciliationFlags.id })    // only need IDs for counting
    .from(schema.reconciliationFlags)
    .where(
      and(
        eq(schema.reconciliationFlags.status, "open"),                           // open flags only
        inArray(schema.reconciliationFlags.type, ["duplicate", "double_book", "price_mismatch"]) // conflicts only
      )
    );
  return rows.length;                                 // number of open conflicts (not opportunities)
}

// ── Empty nights between guests that can still be sold ─────
export async function getEmptyNightsAhead(db: Db) {
  const [flags, arrivals] = await Promise.all([
    db.select().from(schema.reconciliationFlags)
      .where(and(eq(schema.reconciliationFlags.status, "open"), inArray(schema.reconciliationFlags.type, ["gap", "orphan_night"]))), // all empty nights found
    db.select({ id: schema.bookings.id }).from(schema.bookings).where(gt(schema.bookings.checkIn, todayStr())), // guests still to arrive
  ]);
  const toArrive = new Set(arrivals.map((booking) => booking.id)); // for a quick look-up
  const ahead = flags.filter((flag) => toArrive.has(flag.bookingIds[1])); // the second guest ends the empty nights
  return {
    gaps: ahead.filter((flag) => flag.type === "gap"),                   // 2 or 3 nights
    singleNights: ahead.filter((flag) => flag.type === "orphan_night").length, // 1 night
  };
}

// ── Homes and stays for the calendar drawing ───────────────
export async function getStayCalendar(db: Db, nights = 14) {
  const today = todayStr();                                              // first column
  const [homes, stays] = await Promise.all([
    db.select({ name: schema.properties.name }).from(schema.properties).orderBy(schema.properties.name), // also homes without bookings
    db
      .select({
        id:           schema.bookings.id,
        propertyName: schema.properties.name,
        guestName:    schema.bookings.guestName,
        checkIn:      schema.bookings.checkIn,
        checkOut:     schema.bookings.checkOut,
        channelName:  schema.bookings.channelName,
        gross:        schema.bookings.gross,
      })
      .from(schema.bookings)
      .innerJoin(schema.properties, eq(schema.bookings.propertyId, schema.properties.id))
      .where(
        and(
          ne(schema.bookings.status, "cancelled"),                       // cancelled stays free the night
          gt(schema.bookings.checkOut, today),                           // still here tonight, or later
          lt(schema.bookings.checkIn, addDays(today, nights))            // arrives before the last column
        )
      ),
  ]);
  return { today, homes: homes.map((home) => home.name), stays };        // ready to draw
}
