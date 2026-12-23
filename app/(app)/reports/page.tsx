// ── Reports page — all-time booking summary ────────────────
export const dynamic = "force-dynamic";               // always query live DB — reports reflect current data
import { createDb } from "@/db/index";                // DB factory
import * as schema from "@/db/schema";                // table definitions
import { eq, ne } from "drizzle-orm";                 // query helpers
import { StatCard } from "@/components/console/stat-card"; // number cards
import { BookingBars } from "@/components/console/booking-bars"; // one bar for each booking
import { channelLook } from "@/components/console/channels"; // channel names

export default async function ReportsPage() {
  const db = createDb();

  // Fetch all non-cancelled bookings with property name
  const all = await db
    .select({
      id:           schema.bookings.id,
      guestName:    schema.bookings.guestName,
      gross:        schema.bookings.gross,
      channelName:  schema.bookings.channelName,
      propertyName: schema.properties.name,
      checkIn:      schema.bookings.checkIn,
      checkOut:     schema.bookings.checkOut,
    })
    .from(schema.bookings)
    .innerJoin(schema.properties, eq(schema.bookings.propertyId, schema.properties.id))
    .where(ne(schema.bookings.status, "cancelled"));

  const totalRevenue = all.reduce((sum, b) => sum + Number(b.gross ?? 0), 0); // all-time gross

  // ── Aggregate by channel ──────────────────────────────
  const byChannel = new Map<string, { bookings: number; revenue: number; nights: number }>();
  for (const b of all) {
    const ch = b.channelName ?? "unknown";
    if (!byChannel.has(ch)) byChannel.set(ch, { bookings: 0, revenue: 0, nights: 0 });
    const entry = byChannel.get(ch)!;
    entry.bookings++;
    entry.revenue += Number(b.gross ?? 0);
    entry.nights  += Math.round(
      (new Date(b.checkOut).getTime() - new Date(b.checkIn).getTime()) / 86_400_000
    );
  }

  // ── Aggregate by property ─────────────────────────────
  const byProperty = new Map<string, { bookings: number; revenue: number; nights: number }>();
  for (const b of all) {
    if (!byProperty.has(b.propertyName)) byProperty.set(b.propertyName, { bookings: 0, revenue: 0, nights: 0 });
    const entry = byProperty.get(b.propertyName)!;
    entry.bookings++;
    entry.revenue += Number(b.gross ?? 0);
    entry.nights  += Math.round(
      (new Date(b.checkOut).getTime() - new Date(b.checkIn).getTime()) / 86_400_000
    );
  }

  const totalNights = [...byProperty.values()].reduce((sum, home) => sum + home.nights, 0); // nights sold

  return (
    <div className="flex flex-col gap-8">

      {/* page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="mt-1 text-sm quiet">All bookings, past and future. Cancelled bookings are left out.</p>
      </div>

      {/* totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard edge="blue" label="Bookings" value={all.length.toLocaleString("en-US")} note={`${totalNights.toLocaleString("en-US")} nights`} />
        <StatCard edge="violet" label="Average price per night" value={`$${totalNights > 0 ? Math.round(totalRevenue / totalNights) : 0}`} note="paid by guests" />
        <StatCard edge="green" label="Revenue" value={`$${Math.round(totalRevenue).toLocaleString("en-US")}`} note="before fees to booking sites" />
      </div>

      {/* drawing: homes and booking sites */}
      {all.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Where do the bookings for each home come from?</h2>
          <BookingBars stays={all.map((b) => ({ id: b.id, propertyName: b.propertyName, channelName: b.channelName, guestName: b.guestName, checkIn: b.checkIn, checkOut: b.checkOut, gross: b.gross }))} />
        </div>
      )}

      {/* Revenue by channel */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Revenue for each booking site</h2>
        <div className="panel panel-table">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Booked through</th>
                <th className="px-4 py-3 text-right font-semibold">Bookings</th>
                <th className="px-4 py-3 text-right font-semibold">Nights</th>
                <th className="px-4 py-3 text-right font-semibold">Revenue</th>
                <th className="px-4 py-3 text-right font-semibold">Share of revenue</th>
                <th className="px-4 py-3 text-right font-semibold">Price per night</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#13425f]/15">
              {[...byChannel.entries()]
                .sort((a, b) => b[1].revenue - a[1].revenue)
                .map(([ch, data]) => (
                <tr key={ch}>
                  <td className="px-4 py-3 font-medium">{channelLook(ch).label}</td>
                  <td className="px-4 py-3 text-right">{data.bookings}</td>
                  <td className="px-4 py-3 text-right">{data.nights}</td>
                  <td className="px-4 py-3 text-right">${Math.round(data.revenue).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right quiet">
                    {totalRevenue > 0 ? Math.round((data.revenue / totalRevenue) * 100) : 0}%
                  </td>
                  <td className="px-4 py-3 text-right">
                    ${data.nights > 0 ? Math.round(data.revenue / data.nights) : 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Revenue by property */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Revenue for each home</h2>
        <div className="panel panel-table">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Home</th>
                <th className="px-4 py-3 text-right font-semibold">Bookings</th>
                <th className="px-4 py-3 text-right font-semibold">Nights</th>
                <th className="px-4 py-3 text-right font-semibold">Revenue</th>
                <th className="px-4 py-3 text-right font-semibold">Share of revenue</th>
                <th className="px-4 py-3 text-right font-semibold">Price per night</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#13425f]/15">
              {[...byProperty.entries()]
                .sort((a, b) => b[1].revenue - a[1].revenue)
                .map(([prop, data]) => (
                <tr key={prop}>
                  <td className="px-4 py-3 font-medium">{prop}</td>
                  <td className="px-4 py-3 text-right">{data.bookings}</td>
                  <td className="px-4 py-3 text-right">{data.nights}</td>
                  <td className="px-4 py-3 text-right">${Math.round(data.revenue).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right quiet">
                    {totalRevenue > 0 ? Math.round((data.revenue / totalRevenue) * 100) : 0}%
                  </td>
                  <td className="px-4 py-3 text-right">
                    ${data.nights > 0 ? Math.round(data.revenue / data.nights) : 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
