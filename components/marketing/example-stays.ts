// ── Made-up bookings for the example on the landing page ──
import { addDays, type Stay } from "@/lib/stay-calendar";                // dates

export const EXAMPLE_HOMES = ["Beach villa", "City apartment", "Mountain cabin"]; // rows

const EXAMPLES: [home: number, guest: string, from: number, to: number, channel: string][] = [ // days counted from today
  [0, "Priya Shah", 0, 3, "airbnb"], [0, "Tom Brown", 4, 8, "booking"], [0, "Zoe Turner", 7, 11, "direct"], // one night booked twice
  [1, "Owen Clark", 0, 2, "booking"], [1, "Lisa Chen", 2, 6, "airbnb"], [1, "Ryan Murphy", 9, 14, "airbnb"], // three empty nights
  [2, "Maya Patel", 1, 5, "direct"], [2, "Dan Martinez", 6, 10, "airbnb"], [2, "Dan Martinez", 6, 10, "booking"], // entered twice
];

export function exampleStays(today: string): Stay[] {
  return EXAMPLES.map(([home, guestName, from, to, channelName], index) => ({
    id: String(index), propertyName: EXAMPLE_HOMES[home], guestName, channelName, // who and where
    checkIn: addDays(today, from), checkOut: addDays(today, to),         // always near today
  }));
}
