// ── The list of bookings: search, filter, sort and save ───
"use client";                                                            // reacts while typing
import Link from "next/link";                                            // to the conflicts
import { useState } from "react";                                        // what the visitor chose
import { Download, Search } from "lucide-react";                         // small pictures
import { chooseBookings, momentOf, toCsv, type ListedBooking, type SortKey, type Wish } from "@/lib/booking-list"; // finding and sorting
import { nightsOf, readableDates } from "@/lib/stay-calendar";           // dates in words
import { channelLook, count, dollars, lightBar } from "./channels";       // names and colours

const STEP = 12;                                                         // rows shown at a time
const START: Wish = { words: "", period: "ahead", home: "", site: "", onlyTwice: false, sortBy: "checkIn", upward: true }; // next arrivals first
const PERIODS = [["ahead", "Now and coming up"], ["past", "Past"], ["all", "All"]] as const; // switch
const COLUMNS: { key: SortKey; label: string; right?: boolean }[] = [
  { key: "guestName", label: "Guest" }, { key: "propertyName", label: "Home" }, { key: "checkIn", label: "Stay" }, { key: "channelName", label: "Booked through" }, { key: "gross", label: "Price", right: true },
];

// One dot for each night: filled = over, bright = tonight, ring = still to come.
function NightDots({ booking, today }: { booking: ListedBooking; today: string }) {
  const nights = nightsOf(booking);                                      // length
  if (nights > 10) return null;                                          // too many dots to count
  const over = Math.max(0, Math.min(nights, nightsOf({ checkIn: booking.checkIn, checkOut: today }))); // nights behind us
  const tonight = booking.checkIn <= today && today < booking.checkOut ? over : -1; // which dot is tonight
  const colour = channelLook(booking.channelName).colour;                // colour of the site
  return (
    <span aria-hidden className="flex gap-1">
      {Array.from({ length: nights }, (_, night) => (
        <span key={night} className={`h-2.5 w-2.5 rounded-full border-2 ${night === tonight ? "tonight-dot" : ""}`} style={{ borderColor: colour, background: night < over || night === tonight ? colour : "transparent" }} />
      ))}
    </span>
  );
}

export function BookingList({ bookings, today }: { bookings: ListedBooking[]; today: string }) {
  const [wish, setWish] = useState(START);                               // filters and order
  const [shown, setShown] = useState(STEP);                              // how many rows
  const change = (changes: Partial<Wish>) => { setWish({ ...wish, ...changes }); setShown(STEP); }; // start at the top again

  const found = chooseBookings(bookings, wish, today);                   // the answer
  const inPeriod = (period: Wish["period"]) => chooseBookings(bookings, { ...wish, period }, today).length; // numbers on the switch
  const homes = [...new Set(bookings.map((booking) => booking.propertyName))].sort(); // choices
  const sites = [...new Set(bookings.flatMap((booking) => booking.channelName ?? []))].sort();
  const twice = chooseBookings(bookings, { ...wish, onlyTwice: true }, today).length; // problems in this view
  const nights = found.reduce((sum, booking) => sum + nightsOf(booking), 0); // totals below the filters
  const money = found.reduce((sum, booking) => sum + Number(booking.gross ?? 0), 0);
  const filtered = Boolean(wish.words || wish.home || wish.site || wish.onlyTwice); // anything to clear?

  const save = () => {                                                   // the list as a file
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff", toCsv(found)], { type: "text/csv" })); // the mark keeps accents right in Excel
    link.download = `bookings-${today}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);                                      // free the memory
  };
  const followLight = (event: React.PointerEvent<HTMLElement>) => {      // a soft light under the mouse
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mouse-x", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--mouse-y", `${event.clientY - box.top}px`);
  };
  const chip = (on: boolean) => `flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-shadow hover:shadow-[0_0_14px_-2px_#0b5f88] ${on ? "border-[#0b5f88] bg-[#0b5f88] text-white" : "border-[#13425f]/35 bg-white/50"}`; // round button

  return (
    <div className="panel overflow-hidden" onPointerMove={followLight}>

      {/* search and filters */}
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap gap-3">
          <label className="relative min-w-52 grow">
            <span className="sr-only">Search for a guest or a home</span>
            <Search aria-hidden className="quiet absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input type="search" value={wish.words} onChange={(event) => change({ words: event.target.value })} placeholder="Search for a guest or a home" className="h-10 w-full rounded-lg border border-[#13425f]/35 bg-white/70 pl-9 pr-3 text-sm placeholder:text-[#3b4e64]" />
          </label>
          <select aria-label="Home" value={wish.home} onChange={(event) => change({ home: event.target.value })} className="h-10 rounded-lg border border-[#13425f]/35 bg-white/70 px-3 text-sm">
            <option value="">All homes</option>
            {homes.map((home) => <option key={home}>{home}</option>)}
          </select>
          <button type="button" onClick={save} disabled={found.length === 0} className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#0b5f88] px-3.5 text-sm font-semibold text-[#0b5f88] transition-colors hover:bg-[#0b5f88] hover:text-white disabled:pointer-events-none disabled:opacity-50">
            <Download aria-hidden className="h-4 w-4" />Save this list (CSV)
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {PERIODS.map(([period, label]) => (
            <button key={period} type="button" aria-pressed={wish.period === period} onClick={() => change({ period, sortBy: "checkIn", upward: period !== "past" })} className={chip(wish.period === period)}>
              {label} <span className="font-normal">{inPeriod(period)}</span>
            </button>
          ))}
          <span aria-hidden className="mx-1 hidden w-px bg-[#13425f]/25 sm:block" />
          {sites.map((site) => (
            <button key={site} type="button" aria-pressed={wish.site === site} onClick={() => change({ site: wish.site === site ? "" : site })} className={chip(wish.site === site)}>
              <span aria-hidden className="h-2.5 w-4 rounded" style={lightBar(channelLook(site).colour)} />{channelLook(site).label}
            </button>
          ))}
          {(twice > 0 || wish.onlyTwice) && (
            <button type="button" aria-pressed={wish.onlyTwice} onClick={() => change({ onlyTwice: !wish.onlyTwice })} className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-full border-2 border-[#d98200] px-3.5 text-sm font-semibold text-[#5c3600] transition-shadow hover:shadow-[0_0_16px_-1px_#ffb020] ${wish.onlyTwice ? "bg-[#ffb020]" : "bg-[#ffb020]/20"}`}>
              Booked twice <span className="font-normal">{twice}</span>
            </button>
          )}
        </div>
        <p aria-live="polite" className="text-sm">
          <strong>{count(found.length, "booking")}</strong>, {count(nights, "night")}, {dollars(money)}
          {filtered && <button type="button" onClick={() => change({ words: "", home: "", site: "", onlyTwice: false })} className="ml-3 cursor-pointer font-semibold text-[#0b5f88] underline">Show all again</button>}
        </p>
      </div>

      {/* bookings */}
      {found.length === 0 ? (
        <p className="border-t border-[#13425f]/15 px-5 py-10 text-center">No bookings found. Try another word, or fewer filters.</p>
      ) : (
        <div className="panel-table" tabIndex={0} role="group" aria-label="List of bookings">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr>
                {COLUMNS.map(({ key, label, right }) => (
                  <th key={key} aria-sort={wish.sortBy === key ? (wish.upward ? "ascending" : "descending") : undefined} className={`px-5 py-1.5 font-semibold ${right ? "text-right" : "text-left"}`}>
                    <button type="button" onClick={() => change({ sortBy: key, upward: wish.sortBy === key ? !wish.upward : key !== "gross" })} className="min-h-8 cursor-pointer font-semibold hover:underline">
                      {label} <span aria-hidden className={wish.sortBy === key ? "text-[#0b5f88]" : "opacity-30"}>{wish.sortBy === key && !wish.upward ? "▼" : "▲"}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#13425f]/15">
              {found.slice(0, shown).map((booking, row) => {
                const moment = momentOf(booking, today);                 // here, later or gone
                const look = channelLook(booking.channelName);           // name and colour
                return (
                  <tr key={booking.id} className="booking-row" style={{ "--site": look.colour, "--at": `${(row % STEP) * 0.035}s` } as React.CSSProperties}>
                    <td className="px-5 py-3">
                      <span className="block font-semibold">{booking.guestName}</span>
                      <span className={moment.when === "now" ? "font-semibold text-[#0b6b4b]" : "quiet"}>{moment.words}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="block">{booking.propertyName}</span>
                      {booking.twice && <Link href="/reconciliation" className="mt-0.5 inline-block rounded-full bg-[#ffb020]/35 px-2 text-xs font-semibold text-[#5c3600] underline-offset-2 hover:underline">Booked twice: see conflicts</Link>}
                    </td>
                    <td className="px-5 py-3">
                      <span className="block">{readableDates(`${booking.checkIn}→${booking.checkOut}`)}</span>
                      <span className="quiet mt-1 flex items-center gap-2">{count(nightsOf(booking), "night")}<NightDots booking={booking} today={today} /></span>
                    </td>
                    <td className="px-5 py-3"><span className="flex items-center gap-2"><span aria-hidden className="h-3 w-6 rounded" style={lightBar(look.colour)} />{look.label}</span></td>
                    <td className="px-5 py-3 text-right">
                      <span className="block font-semibold">{dollars(Number(booking.gross ?? 0))}</span>
                      <span className="quiet">{dollars(Number(booking.gross ?? 0) / Math.max(1, nightsOf(booking)))} per night</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {found.length > shown && (
        <button type="button" onClick={() => setShown(shown + STEP)} className="w-full cursor-pointer border-t border-[#13425f]/15 py-3 text-sm font-semibold text-[#0b5f88] transition-colors hover:bg-[#0b5f88]/10">
          Show {Math.min(STEP, found.length - shown)} more of {found.length}
        </button>
      )}
    </div>
  );
}
