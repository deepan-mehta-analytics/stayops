// ── KPI Dashboard ──────────────────────────────────────────
export const dynamic = "force-dynamic";               // always render on demand — never cache stale DB data
import { createDb } from "@/db/index";                // DB factory
import {
  getKpiMetrics,
  getRevenueByProperty,
  getUpcomingTurnovers,
  getOpenConflictCount,
  getStayCalendar,
} from "@/lib/dashboard-queries";                    // pre-built query functions
import { StatCard } from "@/components/console/stat-card"; // number cards
import { StayCalendar } from "@/components/console/stay-calendar"; // the next 14 nights
import { channelLook } from "@/components/console/channels"; // channel names
import { readableDates } from "@/lib/stay-calendar"; // dates in words
import Link from "next/link";                         // client-side navigation

// ── Server component — fetches all dashboard data ─────────
export default async function DashboardPage() {
  const db = createDb();                               // server-side DB connection

  // Fetch all data sources in parallel
  const [kpi, byProperty, turnovers, calendar, openConflicts] = await Promise.all([
    getKpiMetrics(db),
    getRevenueByProperty(db),
    getUpcomingTurnovers(db),
    getStayCalendar(db),                  // homes and stays for the drawing
    getOpenConflictCount(db),             // conflicts only — gaps/orphans never redden the dashboard
  ]);

  return (
    <div className="flex flex-col gap-8">

      {/* page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm quiet">Your homes today</p>
      </div>

      {/* KPI stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard edge="blue" label="Nights sold" value={`${kpi.occupancy}%`} note="of all nights, last 30 days" />
        <StatCard edge="violet" label="Average price per night" value={`$${kpi.adr.toLocaleString("en-US")}`} note="for arrivals in the last 30 days" />
        <StatCard edge="green" label="Revenue" value={`$${kpi.revenue.toLocaleString("en-US")}`} note={`from ${kpi.bookingCount} arrivals in the last 30 days`} />
        <Link href="/reconciliation" className="block rounded-2xl">
          <StatCard
            edge={openConflicts > 0 ? "pink" : "green"}
            label="Booking conflicts"
            value={String(openConflicts)}
            note={openConflicts > 0 ? "to solve. Open the list" : "Nothing to solve"}
          />
        </Link>
      </div>

      {/* Calendar of the next 14 nights */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Who stays where, next 14 nights</h2>
        <StayCalendar homes={calendar.homes} stays={calendar.stays} today={calendar.today} />
      </div>

      {/* Revenue by property table */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Revenue for each home, arrivals in the last 30 days</h2>
        {byProperty.length === 0 ? (
          <p className="text-sm quiet">No guests arrived in the last 30 days.</p>
        ) : (
          <div className="panel panel-table">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Home</th>
                  <th className="px-4 py-3 text-right font-semibold">Revenue</th>
                  <th className="px-4 py-3 text-right font-semibold">Nights</th>
                  <th className="px-4 py-3 text-right font-semibold">Price per night</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#13425f]/15">
                {byProperty.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-3 font-medium">{row.name}</td>
                    <td className="px-4 py-3 text-right">${row.revenue.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{row.nights}</td>
                    <td className="px-4 py-3 text-right">${row.adr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upcoming turnovers table */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Guests leaving in the next 7 days</h2>
        {turnovers.length === 0 ? (
          <p className="text-sm quiet">Nobody leaves in the next 7 days.</p>
        ) : (
          <div className="panel panel-table">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Home</th>
                  <th className="px-4 py-3 text-left font-semibold">Guest</th>
                  <th className="px-4 py-3 text-left font-semibold">Check-out</th>
                  <th className="px-4 py-3 text-left font-semibold">Booked through</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#13425f]/15">
                {turnovers.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-medium">{t.propertyName}</td>
                    <td className="px-4 py-3">{t.guestName}</td>
                    <td className="px-4 py-3">{readableDates(t.checkOut)}</td>
                    <td className="px-4 py-3 quiet">{channelLook(t.channelName).label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
