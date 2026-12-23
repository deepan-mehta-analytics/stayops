// ── Stays laid out on a calendar of the next nights ───────
export type Stay = { id: string; propertyName: string; guestName: string; checkIn: string; checkOut: string; channelName: string | null }; // one booking
export type PlacedStay = Stay & { from: number; to: number; lane: number }; // first and last column, and line in the row
export type HomeRow = { name: string; stays: PlacedStay[]; lanes: number; freeNights: number; clashNights: number[] }; // one home

const DAY = 86_400_000;                                                  // milliseconds in a day

export function addDays(day: string, count: number): string {            // "2026-12-24" plus some days
  return new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);
}

// "2027-01-12→2027-01-17" becomes "12 Jan to 17 Jan 2027" and "2027-02-16" becomes "16 Feb 2027", with spaces that never break over two lines.
export function readableDates(text: string): string {
  const write = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" }).replaceAll(" ", "\u00a0"); // same day for everyone
  return text.replace(/(\d{4}-\d{2}-\d{2})\s*→\s*(\d{4}-\d{2}-\d{2})/g, (_, from: string, to: string) =>
    `${write(from, { day: "numeric", month: "short" })} to ${write(to, { day: "numeric", month: "short", year: "numeric" })}`) // first date without the year
    .replace(/\d{4}-\d{2}-\d{2}/g, (day) => write(day, { day: "numeric", month: "short", year: "numeric" })); // dates on their own
}

export function layOutStays(homes: string[], stays: Stay[], today: string, nights: number): HomeRow[] {
  return homes.map((name) => {
    const laneEnds: number[] = [];                                       // where each line is free again
    const guestsPerNight = Array<number>(nights).fill(0);                // how many bookings share a night
    const placed = stays
      .filter((stay) => stay.propertyName === name)                      // this home only
      .map((stay) => ({
        ...stay,
        from: Math.max(0, Math.round((Date.parse(stay.checkIn) - Date.parse(today)) / DAY)), // cut at today
        to: Math.min(nights, Math.round((Date.parse(stay.checkOut) - Date.parse(today)) / DAY)), // cut at the last night
      }))
      .filter((stay) => stay.to > stay.from)                             // outside the calendar
      .sort((a, b) => a.from - b.from)                                   // earliest first
      .map((stay) => {
        const free = laneEnds.findIndex((end) => end <= stay.from);      // a line with room
        const lane = free === -1 ? laneEnds.length : free;               // or a new line below
        laneEnds[lane] = stay.to;                                        // now taken until check-out
        for (let night = stay.from; night < stay.to; night++) guestsPerNight[night]++; // count the nights
        return { ...stay, lane };
      });
    return {
      name,
      stays: placed,
      lanes: Math.max(1, laneEnds.length),                               // an empty home still has one line
      freeNights: guestsPerNight.filter((count) => count === 0).length,  // nobody booked
      clashNights: guestsPerNight.flatMap((count, night) => (count > 1 ? [night] : [])), // booked twice
    };
  });
}
