// ── Reading and checking rows of an import ────────────────
// Used by the form, before saving, and by the server: both follow the same rules.
import Papa from "papaparse";                                            // CSV reader
import { addDays, nightsOf, sharedNights, type Stay } from "@/lib/stay-calendar"; // dates

export interface ImportRow {                                             // one booking from a file or a sheet
  property_name: string;                                                 // name of the home, capitals don't matter
  channel: string;                                                       // "airbnb", "booking", "direct" or another name
  guest_name: string;
  check_in: string;                                                      // YYYY-MM-DD
  check_out: string;                                                     // YYYY-MM-DD
  gross?: string | number;                                               // total price, may be empty
  fees?: string | number;                                                // paid to the booking site, may be empty
}
export type Home = { name: string; baseRate: string | null };            // a home and its normal price
export type CheckedRow = { line: number; row: ImportRow; state: "ready" | "twice" | "known" | "problem"; words: string }; // what will happen to a row

const NEEDED = ["property_name", "channel", "guest_name", "check_in", "check_out"]; // columns that must be there

export function readCsv(text: string): { rows: ImportRow[]; error?: string } {
  const { data, errors, meta } = Papa.parse<Record<string, string>>(text, {
    header: true, skipEmptyLines: true,                                  // names in the first line
    transformHeader: (name) => name.trim().toLowerCase().replaceAll(" ", "_").replace(/^check(in|out)$/, "check_$1"), // "Check In" and "checkin" are fine too
    transform: (value) => value.trim(),                                  // no spaces around values
  });
  const missing = NEEDED.filter((name) => !meta.fields?.includes(name)); // columns not found
  if (missing.length > 0) return { rows: [], error: `These columns are missing in the first line: ${missing.join(", ")}.` };
  if (errors.length > 0) return { rows: [], error: `Line ${(errors[0].row ?? 0) + 2} could not be read. Does it have as many commas as the first line?` };
  if (data.length === 0) return { rows: [], error: "There are no bookings in this file." };
  return { rows: data.map((row) => ({ property_name: row.property_name, channel: row.channel, guest_name: row.guest_name, check_in: row.check_in, check_out: row.check_out, gross: row.gross, fees: row.fees })) };
}

// The rules for one row. Gives the amounts to save, or says what is wrong.
export function checkRow<H extends Home>(row: ImportRow, homes: Map<string, H>): { problem: string } | { home: H; nights: number; gross: number; fees: number } {
  if (!row.property_name || !row.channel || !row.guest_name || !row.check_in || !row.check_out) return { problem: "one of these is empty: property_name, channel, guest_name, check_in, check_out" };
  const home = homes.get(row.property_name.toLowerCase());               // capitals don't matter
  if (!home) return { problem: `there is no home called "${row.property_name}". Check the spelling` };
  const isDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day); // a real day: 31 February would turn into 3 March
  if (!isDay(row.check_in) || !isDay(row.check_out)) return { problem: "write both dates like 2027-01-31" };
  const nights = nightsOf({ checkIn: row.check_in, checkOut: row.check_out }); // length of the stay
  if (nights < 1) return { problem: "check_out must be after check_in" };
  const amount = (value: string | number | undefined, empty: number) => String(value ?? "").trim() === "" ? empty : Number(value); // empty cell: use the normal amount
  const gross = amount(row.gross, Number(home.baseRate) * nights);       // normal price × nights
  const fees = amount(row.fees, gross * 0.03);                           // 3% for the booking site
  if (![gross, fees].every((value) => Number.isFinite(value) && value >= 0)) return { problem: "write the price and the fees as plain numbers, like 1200.50" };
  return { home, nights, gross, fees };
}

// What would happen to every row, without saving anything.
export function checkFile(rows: ImportRow[], homes: Home[], saved: Stay[]): CheckedRow[] {
  const byName = new Map(homes.map((home) => [home.name.toLowerCase(), home])); // quick look-up
  const key = (stay: Omit<Stay, "id">) => [stay.guestName, stay.propertyName, stay.checkIn, stay.checkOut, stay.channelName?.toLowerCase()].join("|"); // same booking?
  const all = [...saved];                                                // grows with the rows of the file
  const keys = new Set(saved.map(key));
  return rows.map((row, index) => {
    const line = index + 2;                                              // line 1 has the headings
    const checked = checkRow(row, byName);                               // the rules
    if ("problem" in checked) return { line, row, state: "problem", words: checked.problem };
    const stay: Stay = { id: `line ${line}`, propertyName: checked.home.name, guestName: row.guest_name, checkIn: row.check_in, checkOut: row.check_out, channelName: row.channel };
    if (keys.has(key(stay))) return { line, row, state: "known", words: "already in your list, will be skipped" };
    const [clash] = sharedNights(stay, all);                             // somebody there already?
    all.push(stay);
    keys.add(key(stay));
    const nights = (number: number) => `${number} night${number === 1 ? "" : "s"}`; // one or more
    return clash
      ? { line, row, state: "twice", words: `${nights(clash.nights)} also booked by ${clash.other.guestName}` }
      : { line, row, state: "ready", words: `${nights(checked.nights)}, $${Math.round(checked.gross).toLocaleString("en-US")}` };
  });
}

// Made-up rows that show every kind of answer.
export function exampleRows(homes: Home[], saved: Stay[], today: string): ImportRow[] {
  const home = homes[0]?.name ?? "Beach House";                          // a home that exists
  const row = (guest_name: string, from: number, to: number, gross = ""): ImportRow => ({ property_name: home, channel: "airbnb", guest_name, check_in: addDays(today, from), check_out: addDays(today, to), gross });
  const next = saved.find((stay) => stay.checkIn > today && stay.channelName) ?? saved.find((stay) => stay.channelName); // a saved booking to compare with
  const same = next && { property_name: next.propertyName, check_in: next.checkIn, check_out: next.checkOut, channel: next.channelName ?? "" }; // its nights
  return [
    row("Example Guest", 400, 403), row("Example Family", 405, 410, "950"), // fine
    ...(same ? [{ ...same, guest_name: next.guestName }, { ...same, guest_name: "Second Guest" }] : []), // already here, and booked twice
    row("Wrong Price", 412, 414, "$300"), row("Wrong Dates", 418, 416),  // mistakes
  ];
}
