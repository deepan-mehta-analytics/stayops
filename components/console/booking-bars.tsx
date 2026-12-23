// ── Drawing: where do the bookings for each home come from? ─
// Each bar is one booking. A longer bar means more nights.
"use client";                                                            // cards on pointing
import { nightsOf, readableDates, type Stay } from "@/lib/stay-calendar"; // dates in words
import { channelLook, count, dollars, lightBar } from "./channels";       // names and colours
import { HoverCard, useHoverCard } from "./hover-card";                  // the card

type Choice = { site?: string; home?: string; stay?: Stay };             // a site, a home or one booking

const siteOf = (stay: Stay) => stay.channelName ?? "unknown";            // imported files may leave it out
const money = (stays: Stay[]) => dollars(stays.reduce((sum, stay) => sum + Number(stay.gross ?? 0), 0)); // added up
const nights = (stays: Stay[]) => stays.reduce((sum, stay) => sum + nightsOf(stay), 0); // added up
const byBookings = (stays: Stay[], nameOf: (stay: Stay) => string) =>    // most bookings first, then by name
  [...Map.groupBy(stays, nameOf)].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

export function BookingBars({ stays }: { stays: Stay[] }) {
  const { shown, pointAt } = useHoverCard<Choice>();                     // what is pointed at
  const sites = byBookings(stays, siteOf);                               // columns
  const homes = byBookings(stays, (stay) => stay.propertyName);          // rows
  const cells = homes.flatMap(([, list]) => sites.map(([site]) => list.filter((stay) => siteOf(stay) === site))); // every box
  const most = Math.max(1, ...cells.map(nights));                        // the longest row of bars fills its box
  const choice = shown?.choice;                                          // short name
  const lit = (stay: Stay) => !choice || (choice.stay ? choice.stay.id === stay.id : choice.site ? siteOf(stay) === choice.site : stay.propertyName === choice.home); // part of the choice?
  const summary = (list: Stay[]) => [`${count(list.length, "booking")}, ${count(nights(list), "night")}`, `Revenue: ${money(list)}`]; // first facts
  const siteFacts = (site: string, list: Stay[]) => [...summary(list), `${Math.round((list.length / stays.length) * 100)}% of all bookings come from ${channelLook(site).label}`];
  const homeFacts = (list: Stay[]) => [...summary(list), ...byBookings(list, siteOf).map(([site, part]) => `${channelLook(site).label}: ${count(part.length, "booking")}, ${money(part)}`)];
  const stayFacts = (stay: Stay) => [stay.propertyName, `${readableDates(`${stay.checkIn}→${stay.checkOut}`)}, ${count(nightsOf(stay), "night")}`, `Booked through ${channelLook(stay.channelName).label}`, `Price: ${money([stay])}`];
  const card = !choice ? null                                            // words of the card
    : choice.stay ? { title: choice.stay.guestName, colour: channelLook(choice.stay.channelName).colour, facts: stayFacts(choice.stay) }
    : choice.site ? { title: channelLook(choice.site).label, colour: channelLook(choice.site).colour, facts: siteFacts(choice.site, stays.filter(lit)) }
    : { title: choice.home ?? "", colour: "#ffe6c4", facts: homeFacts(stays.filter(lit)) };

  return (
    <div className="window overflow-x-auto p-4 sm:p-5" tabIndex={0} role="group" aria-label="Bookings of each home from each site">
      <p className="quiet mb-4 text-sm">Each bar is one booking. A longer bar means more nights.</p>
      <div className="grid min-w-[720px]" style={{ gridTemplateColumns: `10rem repeat(${sites.length}, minmax(0, 1fr))` }}>

        {/* booking sites */}
        <span />
        {sites.map(([site, list]) => (
          <button key={site} type="button" {...pointAt({ site })} aria-label={`${channelLook(site).label}: ${siteFacts(site, list).join(". ")}`} className="mx-3 border-b-[3px] pb-2 text-left" style={{ borderColor: channelLook(site).colour, boxShadow: `0 12px 14px -13px ${channelLook(site).colour}` }}>
            <span className="block font-semibold">{channelLook(site).label}</span>
            <span className="quiet block text-sm">{count(list.length, "booking")}, {money(list)}</span>
          </button>
        ))}

        {/* one row for each home */}
        {homes.map(([home, list], row) => (
          <div key={home} className="contents">
            <button type="button" {...pointAt({ home })} aria-label={`${home}: ${homeFacts(list).join(". ")}`} className={`flex flex-col justify-center py-4 pr-3 text-left ${row > 0 ? "border-t border-white/12" : ""}`}>
              <span className="font-semibold">{home}</span>
              <span className="quiet text-sm">{count(list.length, "booking")}</span>
            </button>
            {sites.map(([site], column) => {
              const cell = cells[row * sites.length + column];           // bookings of this home from this site
              return (
                <div key={site} className={`px-3 py-4 ${row > 0 ? "border-t border-white/12" : ""}`} style={{ backgroundColor: `color-mix(in srgb, ${channelLook(site).colour} 7%, transparent)` }}>
                  <p className="mb-2 flex items-baseline justify-between"><span className="text-2xl font-semibold leading-none">{cell.length}</span><span className="quiet text-sm">{money(cell)}</span></p>
                  <div className="flex h-5">
                    {cell.toSorted((a, b) => a.checkIn.localeCompare(b.checkIn)).map((stay) => ( /* earliest first */
                      <button key={stay.id} type="button" {...pointAt({ stay })} aria-label={`${stay.guestName}: ${stayFacts(stay).join(". ")}`} className="chart-bar h-full px-[1.5px]" data-dim={!lit(stay)} style={{ width: `${(nightsOf(stay) / most) * 100}%`, "--at": `${column * 0.25 + row * 0.08}s` } as React.CSSProperties}>
                        <span className="block h-full rounded-[5px]" style={lightBar(channelLook(site).colour)} />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {shown && card && <HoverCard box={shown.box} {...card} />}
    </div>
  );
}
