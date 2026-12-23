// ── Drawing: who stays where in the next 14 nights ────────
// Answers at a glance: which nights are free, and which are booked twice?
"use client";                                                            // cards on pointing
import { addDays, layOutStays, nightsOf, readableDates, sharedNights, shortDate, weekday, type Stay } from "@/lib/stay-calendar"; // positions and dates
import { channelLook, count, dollars, lightBar } from "./channels";       // names and colours
import { HoverCard, useHoverCard } from "./hover-card";                  // the card

const NIGHTS = 14;                                                       // two weeks
const LANE = 34;                                                         // height of one line of bookings
const TWICE = "#ffb020";                                                 // orange: booked twice, and nothing else
const FRAME = "border-[#ffb020]";                                        // the same orange for frames

type Choice = { stay?: Stay; home?: string; site?: string | null };      // a booking, a home or a booking site

export function StayCalendar({ homes, stays, today }: { homes: string[]; stays: Stay[]; today: string }) {
  const { shown, pointAt } = useHoverCard<Choice>();                     // what is pointed at
  const rows = layOutStays(homes, stays, today, NIGHTS);                 // bookings on lines
  const days = Array.from({ length: NIGHTS }, (_, index) => addDays(today, index)); // the columns
  const sites = [...new Set(stays.map((stay) => stay.channelName))];     // for the colour key
  const percent = (night: number) => `${(night / NIGHTS) * 100}%`;       // column to position
  const choice = shown?.choice;                                          // short name
  const partners = choice?.stay ? sharedNights(choice.stay, stays) : []; // who has the same nights
  const lit = (stay: Stay) => !choice                                    // part of the choice?
    || (choice.stay ? stay.id === choice.stay.id || partners.some(({ other }) => other.id === stay.id)
      : choice.home ? stay.propertyName === choice.home : stay.channelName === choice.site);
  const dayLit = (day: string) => Boolean(choice?.stay && day >= choice.stay.checkIn && day < choice.stay.checkOut); // a night of this booking?

  const stayFacts = (stay: Stay) => [                                    // everything about one booking
    `${stay.propertyName}, booked through ${channelLook(stay.channelName).label}`,
    `${readableDates(`${stay.checkIn}→${stay.checkOut}`)}, ${count(nightsOf(stay), "night")}`,
    ...(stay.gross ? [`Price: ${dollars(Number(stay.gross))}`] : []),
    ...sharedNights(stay, stays).map(({ other, nights }) => `Booked twice: ${count(nights, "night")} also booked by ${other.guestName} through ${channelLook(other.channelName).label}`),
  ];
  const homeFacts = (name: string) => rows.filter((row) => row.name === name).flatMap((row) => [ // everything about one home
    `${count(row.stays.length, "booking")} in the next ${NIGHTS} nights`,
    `${count(row.freeNights, "night")} still free${row.freeRuns.length > 0 ? `: ${row.freeRuns.map((run) => run.to - run.from === 1 ? shortDate(days[run.from]) : `${shortDate(days[run.from])} to ${shortDate(days[run.to - 1])}`).join(", ")}` : ""}`,
    ...(row.clashNights.length > 0 ? [`${count(row.clashNights.length, "night")} booked twice`] : []),
  ]);
  const siteFacts = (site: string | null) => {                           // everything about one booking site
    const list = rows.flatMap((row) => row.stays).filter((stay) => stay.channelName === site); // its bookings
    return [`${count(list.length, "booking")} in the next ${NIGHTS} nights`, `In ${count(new Set(list.map((stay) => stay.propertyName)).size, "home")}`];
  };
  const card = !choice ? null                                            // words of the card
    : choice.stay ? { title: choice.stay.guestName, colour: partners.length > 0 ? TWICE : channelLook(choice.stay.channelName).colour, facts: stayFacts(choice.stay) }
    : choice.home ? { title: choice.home, colour: "#ffe6c4", facts: homeFacts(choice.home) }
    : { title: channelLook(choice.site ?? null).label, colour: channelLook(choice.site ?? null).colour, facts: siteFacts(choice.site ?? null) };

  return (
    <div className="window overflow-x-auto p-4 sm:p-5" tabIndex={0} role="group" aria-label="Calendar of the next 14 nights">
      <div className="relative min-w-[820px]">

        {/* what the colours mean */}
        <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {sites.map((site) => (
            <li key={site ?? "unknown"}>
              <button type="button" {...pointAt({ site })} aria-label={`${channelLook(site).label}: ${siteFacts(site).join(". ")}`} className="flex items-center gap-2">
                <span className="h-3 w-6 rounded" style={lightBar(channelLook(site).colour)} />{channelLook(site).label}
              </button>
            </li>
          ))}
          <li className="flex items-center gap-2"><span className={`h-3.5 w-6 rounded border-2 ${FRAME}`} />Same night booked twice</li>
          <li className="flex items-center gap-2"><span className="h-3 w-6 rounded border border-dashed border-white/50" />Free</li>
          <li className="flex items-center gap-2"><span className="h-3 w-6 rounded bg-white/15" />Friday and Saturday night</li>
        </ul>

        <div className="relative">
          {/* weekends, and today as a line of light */}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[10rem] right-0">
            {days.map((day, index) => ["Fri", "Sat"].includes(weekday(day)) && <span key={day} className="absolute inset-y-0 bg-white/[0.06]" style={{ left: percent(index), width: percent(1) }} />)}
            <span className="absolute inset-y-0 -left-px w-0.5 bg-[#ffe6c4] shadow-[0_0_16px_3px_rgba(255,214,150,0.55)]" />
          </div>

          {/* dates */}
          <div className="relative grid grid-cols-[10rem_1fr] pb-2 text-xs">
            <span />
            <div className="grid" style={{ gridTemplateColumns: `repeat(${NIGHTS}, 1fr)` }}>
              {days.map((day, index) => (
                <span key={day} className={`rounded-r-md py-1 pl-1.5 leading-tight transition-colors ${index === 0 ? "bg-[#ffe6c4] font-semibold text-[#2a1a05]" : dayLit(day) ? "bg-white/20 font-semibold" : "quiet"}`}>
                  {index === 0 ? "Today" : weekday(day)}<br />{shortDate(day)}
                </span>
              ))}
            </div>
          </div>

          {/* one row for each home */}
          {rows.map((row) => (
            <div key={row.name} data-card-outside className="relative grid grid-cols-[10rem_1fr] items-center border-t border-white/12 bg-gradient-to-b from-white/[0.05] to-transparent py-2.5">
              <button type="button" {...pointAt({ home: row.name })} aria-label={`${row.name}: ${homeFacts(row.name).join(". ")}`} className="pr-3 text-left">
                <span className="block font-semibold">{row.name}</span>
                <span className="quiet block text-xs">{row.freeNights} of {NIGHTS} nights free</span>
                {row.clashNights.length > 0 && <span className="block text-xs font-semibold text-[#ffc45c]">{count(row.clashNights.length, "night")} booked twice</span>}
              </button>
              <div className="relative" style={{ height: row.lanes * LANE, backgroundImage: "linear-gradient(90deg, rgb(255 255 255 / 0.08) 1px, transparent 1px)", backgroundSize: `${100 / NIGHTS}% 100%` }}>
                {row.freeRuns.map((run) => (                             /* nights still for sale */
                  <span key={run.from} className="quiet absolute top-1/2 flex h-6 -translate-y-1/2 items-center justify-center rounded-md border border-dashed border-white/35 text-xs" style={{ left: `calc(${percent(run.from)} + 5px)`, width: `calc(${percent(run.to - run.from)} - 10px)` }}>
                    {run.to - run.from === 1 ? "Free" : `${run.to - run.from} nights free`}
                  </span>
                ))}
                {row.clashNights.map((night) => (                        /* frame around nights in a row */
                  <span
                    key={night}
                    className={`clash-frame absolute -inset-y-0.5 border-y-2 ${FRAME} bg-[#ffb020]/20 ${row.clashNights.includes(night - 1) ? "" : "rounded-l-lg border-l-2"} ${row.clashNights.includes(night + 1) ? "" : "rounded-r-lg border-r-2"}`}
                    style={{ left: percent(night), width: percent(1) }}
                  />
                ))}
                {row.stays.map((stay) => (
                  <button
                    key={stay.id}
                    type="button"
                    {...pointAt({ stay })}
                    aria-label={`${stay.guestName}: ${stayFacts(stay).join(". ")}`}
                    data-dim={!lit(stay)}
                    className={`chart-bar absolute flex items-center gap-2 px-2.5 text-left text-xs font-semibold text-[#050d16] ${stay.checkIn < today ? "" : "rounded-l-lg"} ${stay.checkOut > addDays(today, NIGHTS) ? "" : "rounded-r-lg"}`} // a straight end goes on outside the calendar
                    style={{
                      left: `calc(${percent(stay.from)} + 4px)`,
                      width: `calc(${percent(stay.to - stay.from)} - 8px)`,
                      top: stay.lane * LANE + 4,
                      height: LANE - 8,
                      "--at": `${(stay.from / NIGHTS) * 1.1}s`,          // when the light passes
                      ...lightBar(channelLook(stay.channelName).colour),
                    } as React.CSSProperties}
                  >
                    <span className="truncate">{stay.guestName}</span>
                    {stay.to - stay.from > 2 && <span className="ml-auto whitespace-nowrap font-normal">{count(nightsOf(stay), "night")}</span>}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[10rem] right-0 overflow-hidden"><span className="chart-beam" /></div>
        </div>
      </div>
      {shown && card && <HoverCard box={shown.box} {...card} />}
    </div>
  );
}
