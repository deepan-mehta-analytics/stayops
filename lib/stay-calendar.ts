// ── Stays laid out on a calendar of the next nights ───────
export type Stay = { id: string; propertyName: string; guestName: string; checkIn: string; checkOut: string; channelName: string | null; gross?: string | null }; // one booking
export type PlacedStay = Stay & { from: number; to: number; lane: number }; // first and last column, and line in the row
export type HomeRow = { name: string; stays: PlacedStay[]; lanes: number; freeNights: number; freeRuns: { from: number; to: number }[]; clashNights: number[] }; // one home

const DAY = 86_400_000;                                                  // milliseconds in a day

export function addDays(day: string, count: number): string {            // "2026-12-24" plus some days
  return new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]; // fixed, so server and browser always agree

export function shortDate(day: string): string {                         // "2026-12-24" becomes "24 Dec"
  return `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
}

export function weekday(day: string): string {                           // "2026-12-24" becomes "Thu"
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(day).getUTCDay()];
}

export function nightsOf(stay: { checkIn: string; checkOut: string }): number { // length of a stay
  return Math.round((Date.parse(stay.checkOut) - Date.parse(stay.checkIn)) / DAY);
}

// Other bookings of the same home that share nights with this one, and how many nights.
export function sharedNights(stay: Stay, stays: Stay[]): { other: Stay; nights: number }[] {
  return stays
    .filter((other) => other.id !== stay.id && other.propertyName === stay.propertyName) // same home
    .map((other) => ({ other, nights: nightsOf({
      checkIn: stay.checkIn > other.checkIn ? stay.checkIn : other.checkIn, // the later arrival
      checkOut: stay.checkOut < other.checkOut ? stay.checkOut : other.checkOut, // the earlier departure
    }) }))
    .filter((shared) => shared.nights > 0);                              // really the same nights
}

// "2027-01-12→2027-01-17" becomes "12 Jan to 17 Jan 2027" and "2027-02-16" becomes "16 Feb 2027", with spaces that never break over two lines.
export function readableDates(text: string): string {
  const write = (day: string, year: boolean) => (year ? `${shortDate(day)} ${day.slice(0, 4)}` : shortDate(day)).replaceAll(" ", "\u00a0"); // keep together
  return text.replace(/(\d{4}-\d{2}-\d{2})\s*→\s*(\d{4}-\d{2}-\d{2})/g, (_, from: string, to: string) =>
    `${write(from, false)} to ${write(to, true)}`) // first date without the year
    .replace(/\d{4}-\d{2}-\d{2}/g, (day) => write(day, true)); // dates on their own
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
    const freeRuns: { from: number; to: number }[] = [];                 // empty nights in a row
    guestsPerNight.forEach((count, night) => {
      if (count > 0) return;                                             // someone is there
      const last = freeRuns.at(-1);                                      // the run before
      if (last?.to === night) last.to++; else freeRuns.push({ from: night, to: night + 1 }); // longer, or a new one
    });
    return {
      name,
      stays: placed,
      lanes: Math.max(1, laneEnds.length),                               // an empty home still has one line
      freeNights: guestsPerNight.filter((count) => count === 0).length,  // nobody booked
      freeRuns,
      clashNights: guestsPerNight.flatMap((count, night) => (count > 1 ? [night] : [])), // booked twice
    };
  });
}
