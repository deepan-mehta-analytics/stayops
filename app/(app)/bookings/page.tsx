// ── Bookings page — list + import ─────────────────────────
export const dynamic = "force-dynamic";               // always render fresh — new bookings added via import
import { createDb } from "@/db/index";                // DB factory
import { channelLook } from "@/components/console/channels"; // channel names
import { readableDates } from "@/lib/stay-calendar"; // dates in words
import * as schema from "@/db/schema";                // table definitions
import { eq, ne, desc } from "drizzle-orm";           // query helpers
import { ImportForm } from "./import-form";            // client-side import form
import { getRequestUser, isDemoUser } from "@/lib/auth/require-user"; // who is looking?

// ── Bookings table — server component ─────────────────────
async function BookingsTable() {
  const db = createDb();

  const bookings = await db
    .select({
      id:           schema.bookings.id,
      propertyName: schema.properties.name,
      guestName:    schema.bookings.guestName,
      checkIn:      schema.bookings.checkIn,
      checkOut:     schema.bookings.checkOut,
      channelName:  schema.bookings.channelName,
      gross:        schema.bookings.gross,
      status:       schema.bookings.status,
    })
    .from(schema.bookings)
    .innerJoin(schema.properties, eq(schema.bookings.propertyId, schema.properties.id))
    .where(ne(schema.bookings.status, "cancelled"))
    .orderBy(desc(schema.bookings.checkIn))
    .limit(100);                                       // cap at 100 rows for demo performance

  return (
    <div className="panel panel-table">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="px-4 py-3 text-left font-semibold">Home</th>
            <th className="px-4 py-3 text-left font-semibold">Guest</th>
            <th className="px-4 py-3 text-left font-semibold">Check-in</th>
            <th className="px-4 py-3 text-left font-semibold">Check-out</th>
            <th className="px-4 py-3 text-left font-semibold">Booked through</th>
            <th className="px-4 py-3 text-right font-semibold">Total price</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#13425f]/15">
          {bookings.map((b) => (
            <tr key={b.id}>
              <td className="px-4 py-3 font-medium">{b.propertyName}</td>
              <td className="px-4 py-3">{b.guestName}</td>
              <td className="px-4 py-3">{readableDates(b.checkIn)}</td>
              <td className="px-4 py-3">{readableDates(b.checkOut)}</td>
              <td className="px-4 py-3 quiet">{channelLook(b.channelName).label}</td>
              <td className="px-4 py-3 text-right">${Number(b.gross ?? 0).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-4 py-2 border-t border-[#13425f]/15 text-sm quiet">
        The {bookings.length} bookings with the latest arrival dates
      </div>
    </div>
  );
}

// ── Page — server component ────────────────────────────────
export default async function BookingsPage() {
  const demo = isDemoUser(await getRequestUser());     // demo visitors may not import

  return (
    <div className="flex flex-col gap-8">

      {/* page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bookings</h1>
        <p className="mt-1 text-sm quiet">
          Every booking in one list. Add more from a file or a Google Sheet.
        </p>
      </div>

      {/* import section */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Add bookings</h2>
        <ImportForm readOnly={demo} />
      </div>

      {/* bookings list */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Your bookings</h2>
        <BookingsTable />
      </div>

    </div>
  );
}
