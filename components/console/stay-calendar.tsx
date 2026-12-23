// ── Drawing: who stays where in the next 14 nights ────────
// Answers at a glance: which nights are free, and which are booked twice?
import { readableDates, addDays, layOutStays, type Stay } from "@/lib/stay-calendar";   // positions
import { channelLook } from "./channels";                                // colours

const NIGHTS = 14;                                                       // two weeks
const LANE = 30;                                                         // height of one line of bookings

const dayName = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" }); // same day for everyone

export function StayCalendar({ homes, stays, today }: { homes: string[]; stays: Stay[]; today: string }) {
  const rows = layOutStays(homes, stays, today, NIGHTS);                 // bookings on lines
  const days = Array.from({ length: NIGHTS }, (_, index) => addDays(today, index)); // the columns
  const channels = [...new Set(stays.map((stay) => stay.channelName))].map(channelLook); // for the colour key
  const percent = (night: number) => `${(night / NIGHTS) * 100}%`;       // column to position

  return (
    <div className="window overflow-x-auto p-4 sm:p-5" tabIndex={0} role="group" aria-label="Calendar of the next 14 nights">
      <div className="min-w-[760px]">

        {/* colour key */}
        <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {channels.map((channel) => (
            <li key={channel.label} className="flex items-center gap-2">
              <span className="h-3 w-5 rounded" style={{ background: channel.colour }} />{channel.label}
            </li>
          ))}
          <li className="flex items-center gap-2"><span className="h-3 w-5 rounded border-2 border-[#ffe6c4]" />Same night booked twice</li>
        </ul>

        {/* dates */}
        <div className="grid grid-cols-[10rem_1fr] border-b border-white/15 pb-1 text-xs">
          <span />
          <div className="grid" style={{ gridTemplateColumns: `repeat(${NIGHTS}, 1fr)` }}>
            {days.map((day, index) => (
              <span key={day} className={`pl-1 leading-tight ${index === 0 ? "font-semibold text-[#ffe6c4]" : "quiet"}`}>
                {index === 0 ? "Today" : dayName(day, { weekday: "short" })}<br />{dayName(day, { day: "numeric", month: "short" })}
              </span>
            ))}
          </div>
        </div>

        {/* one row for each home */}
        {rows.map((row) => (
          <div key={row.name} className="grid grid-cols-[10rem_1fr] items-center border-b border-white/10 py-2 last:border-0">
            <div className="pr-3">
              <p className="text-sm font-semibold">{row.name}</p>
              <p className="quiet text-xs">{row.freeNights} of {NIGHTS} nights free</p>
              {row.clashNights.length > 0 && <p className="text-xs font-semibold text-[#ffe6c4]">{row.clashNights.length} night{row.clashNights.length === 1 ? "" : "s"} booked twice</p>}
            </div>
            <div
              className="relative"
              style={{
                height: row.lanes * LANE,
                backgroundImage: "linear-gradient(90deg, rgb(255 255 255 / 0.1) 1px, transparent 1px)",
                backgroundSize: `${100 / NIGHTS}% 100%`,
              }}
            >
              {row.clashNights.map((night) => (                          /* frame around nights in a row */
                <span
                  key={night}
                  className={`absolute inset-y-0 border-y-2 border-[#ffe6c4] bg-[#ffe6c4]/15 ${row.clashNights.includes(night - 1) ? "" : "rounded-l-lg border-l-2"} ${row.clashNights.includes(night + 1) ? "" : "rounded-r-lg border-r-2"}`}
                  style={{ left: percent(night), width: percent(1) }}
                />
              ))}
              {row.stays.map((stay) => (
                <span
                  key={stay.id}
                  title={`${stay.guestName}, ${readableDates(`${stay.checkIn}→${stay.checkOut}`)}, ${channelLook(stay.channelName).label}`}
                  className="absolute flex items-center truncate rounded-md px-2 text-xs font-semibold text-[#050d16]"
                  style={{
                    left: `calc(${percent(stay.from)} + 2px)`,
                    width: `calc(${percent(stay.to - stay.from)} - 4px)`,
                    top: stay.lane * LANE + 3,
                    height: LANE - 6,
                    background: channelLook(stay.channelName).colour,
                  }}
                >
                  <span className="truncate">{stay.guestName}</span>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
