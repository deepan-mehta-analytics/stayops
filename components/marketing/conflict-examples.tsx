// ── The four problems StayOps looks for, each with a small drawing ─
import type { CSSProperties, ReactNode } from "react";                   // types
import { channelLook } from "@/components/console/channels";             // colours of the booking sites

const AIRBNB = channelLook("airbnb").colour;                             // same colours as in the calendar
const BOOKING = channelLook("booking").colour;
const DIRECT = channelLook("direct").colour;
const MARK = "#ffe6c4";                                                  // marks the problem
const TWICE = "#ffb020";                                                 // booked twice, as in the calendar

const Bar = ({ x, y, width, colour }: { x: number; y: number; width: number; colour: string }) =>
  <rect x={x} y={y} width={width} height="18" rx="5" fill={colour} />;   // one booking

const PROBLEMS: { title: string; text: string; edge: string; drawing: ReactNode }[] = [
  {
    title: "Double-booked", edge: "#b01e60",
    text: "Two guests have the same nights in the same home.",
    drawing: <><Bar x={16} y={24} width={120} colour={AIRBNB} /><Bar x={104} y={48} width={120} colour={BOOKING} /><rect x="104" y="16" width="32" height="58" rx="5" fill={TWICE} fillOpacity=".18" stroke={TWICE} strokeWidth="2" /></>,
  },
  {
    title: "Entered twice", edge: "#7d4f0c",
    text: "One guest is in your list two times for the same nights.",
    drawing: <><Bar x={50} y={24} width={140} colour={AIRBNB} /><Bar x={50} y={48} width={140} colour={BOOKING} /><rect x="42" y="16" width="156" height="58" rx="5" fill="none" stroke={TWICE} strokeWidth="2" /></>,
  },
  {
    title: "Unusual price", edge: "#5b3fb0",
    text: "A guest pays over 25% more or less than your normal price.",
    drawing: <><line x1="16" x2="224" y1="58" y2="58" stroke="#b3cbdc" strokeWidth="2" strokeDasharray="5 5" />{[40, 80, 160, 200].map((x) => <circle key={x} cx={x} cy="58" r="7" fill={DIRECT} />)}<line x1="120" x2="120" y1="32" y2="58" stroke={MARK} strokeWidth="2" /><circle cx="120" cy="24" r="8" fill={DIRECT} stroke={MARK} strokeWidth="3" /></>,
  },
  {
    title: "Empty nights", edge: "#0b5f88",
    text: "Two or three nights are free between guests. You see what they are worth.",
    drawing: <><Bar x={16} y={36} width={76} colour={DIRECT} /><Bar x={152} y={36} width={72} colour={AIRBNB} /><rect x="97" y="28" width="50" height="34" rx="5" fill="none" stroke={MARK} strokeWidth="2" strokeDasharray="5 4" /></>,
  },
];

export function ConflictExamples() {
  return (
    <section id="features" className="scroll-mt-24">
      <h2 className="font-[family-name:var(--font-poppins)] text-3xl font-semibold tracking-tight">What StayOps finds in your bookings</h2>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PROBLEMS.map((problem) => (
          <li key={problem.title} className="panel p-4" style={{ "--edge": problem.edge } as CSSProperties}>
            <svg viewBox="0 0 240 90" className="window w-full" aria-hidden>{problem.drawing}</svg>
            <h3 className="mt-4 text-lg font-semibold" style={{ color: problem.edge }}>{problem.title}</h3>
            <p className="mt-1 leading-relaxed">{problem.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
