// ── Number card, used on every console page ───────────────
import type { CSSProperties } from "react";                              // style type

export const EDGE = {
  blue: "#0b5f88",                                                       // nights and bookings
  violet: "#5b3fb0",                                                     // price
  green: "#0b6b4b",                                                      // money, and "all clear"
  pink: "#b01e60",                                                       // needs action
} as const;

export function StatCard({ label, value, note, edge }: { label: string; value: string; note: string; edge: keyof typeof EDGE }) {
  return (
    <div className="panel h-full p-5" style={{ "--edge": EDGE[edge] } as CSSProperties}>
      <p className="text-sm font-medium">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight" style={{ color: EDGE[edge] }}>{value}</p>
      <p className="quiet mt-1 text-sm">{note}</p>
    </div>
  );
}
