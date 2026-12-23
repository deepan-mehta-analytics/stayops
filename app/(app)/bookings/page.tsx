// ── Bookings page — list + import ─────────────────────────
export const dynamic = "force-dynamic";               // always render fresh — new bookings added via import
import { createDb } from "@/db/index";                // DB factory
import { BookingList } from "@/components/console/booking-list"; // search, filters, rows
import { sharedNights } from "@/lib/stay-calendar";   // finds double bookings
import * as schema from "@/db/schema";                // table definitions
import { eq, ne, desc } from "drizzle-orm";           // query helpers
import { ImportForm } from "./import-form";            // client-side import form
import { getRequestUser, isDemoUser } from "@/lib/auth/require-user"; // who is looking?

const LIMIT = 1000;                                   // enough for years, and still quick

// ── Page — server component ────────────────────────────────
export default async function BookingsPage() {
  const db = createDb();                               // shared connection
  const [user, homes, bookings] = await Promise.all([
    getRequestUser(),                                  // demo visitors may not import
    db.select({ name: schema.properties.name, baseRate: schema.properties.baseRate }).from(schema.properties).orderBy(schema.properties.name), // to check a file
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
      .where(ne(schema.bookings.status, "cancelled"))
      .orderBy(desc(schema.bookings.checkIn))
      .limit(LIMIT),                                   // latest arrivals
  ]);
  const today = new Date().toISOString().slice(0, 10); // the same day for server and browser
  const listed = bookings.map((booking) => ({ ...booking, twice: sharedNights(booking, bookings).length > 0 })); // mark double bookings

  return (
    <div className="flex flex-col gap-8">

      {/* page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bookings</h1>
        <p className="mt-1 text-sm quiet">
          Every booking in one list. Add more from a file or a Google Sheet.
        </p>
      </div>

      {/* bookings list */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Your bookings</h2>
        <BookingList bookings={listed} today={today} />
        {bookings.length === LIMIT && <p className="quiet mt-2 text-sm">Only the {LIMIT} bookings with the latest arrival dates are in this list.</p>}
      </div>

      {/* import section */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Add bookings</h2>
        <ImportForm readOnly={isDemoUser(user)} homes={homes} saved={bookings} today={today} />
      </div>

    </div>
  );
}
