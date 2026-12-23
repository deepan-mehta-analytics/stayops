// ── What can be done about a conflict ─────────────────────
// Fixed rules, no AI: the choices, a suggestion with its reason, and a message for the guest.
import { channelLook, dollars } from "@/components/console/channels";    // names of booking sites, prices
import { nightsOf } from "@/lib/stay-calendar";                          // length of a stay

export type ConflictBooking = { id: string; guestName: string; propertyName: string; checkIn: string; checkOut: string; channelName: string | null; gross: string | null }; // one booking of a conflict
export type Choice = { cancel: string | null; how: string };             // booking to cancel, or none
export type Plan = { choices: Choice[]; suggested: string | null; why: string; ask: { guest: string; ways: string[]; message: string } }; // everything the panel shows

const SITE_ORDER = ["airbnb", "direct", "booking", "vrbo"];              // for double entries: the first one stays
const rank = (booking: ConflictBooking) => { const place = SITE_ORDER.indexOf(booking.channelName ?? ""); return place < 0 ? SITE_ORDER.length : place; }; // unknown sites last
const site = (booking: ConflictBooking) => channelLook(booking.channelName).label; // "Airbnb"
const through = (booking: ConflictBooking) => booking.channelName === "direct" ? "direct booking" : `${site(booking)} booking`; // "Airbnb booking"
const dates = (booking: ConflictBooking) => `${booking.checkIn}→${booking.checkOut}`; // pages turn this into words
const cancel = (booking: ConflictBooking): Choice => ({ cancel: booking.id, how: `Cancel the ${through(booking)} of ${booking.guestName} (${dates(booking)})` });

export const asDone = (choice: Choice) => choice.how.replace(/^Keep/, "Kept").replace(/^Cancel (.*)$/, "Cancelled $1 (simulation)"); // words for the register

export function planFor(type: string, bookings: ConflictBooking[]): Plan | null {
  const [first, second] = bookings;                                      // one or two bookings
  if (!first || (type !== "price_mismatch" && !second)) return null;     // a booking is gone
  const ways = (booking: ConflictBooking) => [...(booking.channelName === "direct" ? [] : [`${site(booking)} messages`]), "Phone", "Email"]; // how to reach the guest
  const home = first.propertyName;

  if (type === "duplicate") {
    const [keep, drop] = [...bookings].sort((a, b) => rank(a) - rank(b)); // the site that comes first stays
    return {
      choices: [cancel(drop), cancel(keep), { cancel: null, how: "Keep both: they are two different stays" }],
      suggested: drop.id,
      why: `Both entries have the same guest, home and nights. The ${through(keep)} stays, because ${site(keep)} comes before ${site(drop)} in your order of booking sites.`,
      ask: { guest: drop.guestName, ways: ways(drop), message: `Hello ${drop.guestName}, we have your stay at ${home} (${dates(drop)}) two times: through ${site(keep)} and through ${site(drop)}. Is it one stay? Then we cancel the ${through(drop)} and keep the other one.` },
    };
  }

  if (type === "double_book") {
    const [drop, keep] = [...bookings].sort((a, b) => nightsOf(a) - nightsOf(b) || Number(a.gross) - Number(b.gross) || b.checkIn.localeCompare(a.checkIn)); // shorter, then cheaper, then later stay
    const reason = nightsOf(drop) !== nightsOf(keep) ? "is shorter" : Number(drop.gross) !== Number(keep.gross) ? "has the lower price" : "starts later, so this guest has more time to find another home"; // which rule decided
    return {
      choices: [cancel(drop), cancel(keep), { cancel: null, how: `Keep both: ${drop.guestName} gets other nights or another home` }],
      suggested: drop.id,
      why: `Only one guest can stay. The booking of ${drop.guestName} ${reason}.`,
      ask: { guest: drop.guestName, ways: ways(drop), message: `Hello ${drop.guestName}, we are sorry: ${home} was booked twice for part of your stay (${dates(drop)}). Can you come on other nights, or stay in another of our homes? If not, we cancel your booking and you get your money back.` },
    };
  }

  if (type === "price_mismatch") return {
    choices: [{ cancel: null, how: "Keep the booking: this price was agreed" }, cancel(first)],
    suggested: null,
    why: "An unusual price can be right, for example after a discount or for a holiday. Ask before you cancel anything.",
    ask: { guest: first.guestName, ways: ways(first), message: `Hello ${first.guestName}, we are checking your stay at ${home} (${dates(first)}). The total price is ${dollars(Number(first.gross))}. Is this the price you agreed to?` },
  };
  return null;                                                           // empty nights are not solved here
}
