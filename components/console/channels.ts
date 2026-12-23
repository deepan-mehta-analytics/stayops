// ── Booking channels: name and colour, the same everywhere ─
export const CHANNELS: Record<string, { label: string; colour: string }> = {
  airbnb: { label: "Airbnb", colour: "#e8437f" },                        // pink
  booking: { label: "Booking.com", colour: "#12a5c9" },                  // cyan
  direct: { label: "Direct", colour: "#8f6bf0" },                        // violet
};

export function channelLook(name: string | null): { label: string; colour: string } {
  return CHANNELS[name ?? ""] ?? { label: name ?? "Unknown", colour: "#b3cbdc" }; // imported files may name others
}
