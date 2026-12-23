// ── Finding, sorting and saving bookings ──────────────────
import { nightsOf, type Stay } from "@/lib/stay-calendar";               // one booking, its length

export type ListedBooking = Stay & { twice: boolean };                   // shares nights with another booking?
export type SortKey = "propertyName" | "guestName" | "checkIn" | "channelName" | "gross"; // columns that can sort
export type Wish = { words: string; period: "ahead" | "past" | "all"; home: string; site: string; onlyTwice: boolean; sortBy: SortKey; upward: boolean }; // what the visitor wants to see

const daysFrom = (from: string, to: string) => nightsOf({ checkIn: from, checkOut: to }); // days between two dates

// Where is this booking today? In a word for the code, and in words for people.
export function momentOf(stay: { checkIn: string; checkOut: string }, today: string): { when: "now" | "later" | "past"; words: string } {
  if (stay.checkOut < today) {                                           // gone
    const days = daysFrom(stay.checkOut, today);
    return { when: "past", words: days === 1 ? "Left yesterday" : `Left ${days} days ago` };
  }
  if (stay.checkIn > today) {                                            // not here yet
    const days = daysFrom(today, stay.checkIn);
    return { when: "later", words: days === 1 ? "Arrives tomorrow" : `Arrives in ${days} days` };
  }
  if (stay.checkOut === today) return { when: "now", words: "Leaves today" };
  if (stay.checkIn === today) return { when: "now", words: "Arrives today" };
  return { when: "now", words: `Here now, night ${daysFrom(stay.checkIn, today) + 1} of ${nightsOf(stay)}` };
}

export function chooseBookings(bookings: ListedBooking[], wish: Wish, today: string): ListedBooking[] {
  const words = wish.words.toLowerCase().split(/\s+/).filter(Boolean);   // every word must be found
  const compare = (a: ListedBooking, b: ListedBooking) => wish.sortBy === "gross"
    ? Number(a.gross ?? 0) - Number(b.gross ?? 0)                        // as numbers
    : (a[wish.sortBy] ?? "").localeCompare(b[wish.sortBy] ?? "");        // as text; dates sort right this way too
  return bookings
    .filter((booking) => words.every((word) => `${booking.guestName} ${booking.propertyName}`.toLowerCase().includes(word)))
    .filter((booking) => wish.period === "all" || (booking.checkOut < today) === (wish.period === "past"))
    .filter((booking) => (!wish.home || booking.propertyName === wish.home) && (!wish.site || booking.channelName === wish.site))
    .filter((booking) => !wish.onlyTwice || booking.twice)
    .sort((a, b) => (wish.upward ? compare(a, b) : compare(b, a)) || a.checkIn.localeCompare(b.checkIn)); // equal: earliest first
}

// The same columns as the import, so the file can be read back.
export function toCsv(bookings: ListedBooking[]): string {
  const cell = (value: string) => {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;        // a spreadsheet must not run a name as a formula
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe; // quotes only where needed
  };
  return [
    "property_name,channel,guest_name,check_in,check_out,gross",         // headings
    ...bookings.map((b) => [b.propertyName, b.channelName ?? "", b.guestName, b.checkIn, b.checkOut, b.gross ?? ""].map(cell).join(",")),
  ].join("\r\n");
}
