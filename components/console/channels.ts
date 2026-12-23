// ── Booking channels: name and colour, the same everywhere ─
export const CHANNELS: Record<string, { label: string; colour: string }> = {
  airbnb: { label: "Airbnb", colour: "#e8437f" },                        // pink
  booking: { label: "Booking.com", colour: "#12a5c9" },                  // cyan
  direct: { label: "Direct", colour: "#8f6bf0" },                        // violet
};

export function channelLook(name: string | null): { label: string; colour: string } {
  return CHANNELS[name ?? ""] ?? { label: name ?? "Unknown", colour: "#b3cbdc" }; // imported files may name others
}

export function lightBar(colour: string): React.CSSProperties {          // a bar that seems lit from inside
  return { background: `linear-gradient(180deg, color-mix(in srgb, ${colour} 72%, #fff), ${colour} 45%)`, boxShadow: `0 0 14px -2px ${colour}` };
}

export const count = (number: number, word: string) => `${number.toLocaleString("en-US")} ${word}${number === 1 ? "" : "s"}`; // "1 night", "2 nights"
export const dollars = (amount: number) => `$${Math.round(amount).toLocaleString("en-US")}`; // "$1,200"
