// ── Three steps, and what else is in the app ──────────────
const STEPS = [
  { title: "Add your bookings", points: ["Upload a CSV file, or paste the link to a Google Sheet.", "Add the same file again at any time. Nothing is saved twice."] },
  { title: "StayOps checks them", points: ["Every booking is compared with the others in the same home.", "You get a list of what to solve, with names and dates."] },
  { title: "Ask AI, then you decide", points: ["The AI reads the bookings and suggests what to do.", "It also says how sure it is, from 0 to 100%."] },
];

const ALSO = [
  "Nights sold, average price per night and revenue for the last 30 days",
  "Guests leaving in the next 7 days, so you can plan the cleaning",
  "Revenue for each home and each booking site",
  "A summary written by AI every Monday, sent to Slack if you use it",
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24">
      <h2 className="font-[family-name:var(--font-poppins)] text-3xl font-semibold tracking-tight">How it works</h2>
      <ol className="mt-8 grid gap-8 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="border-t-[3px] border-[#0b5f88] pt-4">
            <h3 className="flex items-baseline gap-3 text-lg font-semibold"><span className="text-3xl font-bold text-[#0b5f88]">{index + 1}</span>{step.title}</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed">
              {step.points.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </li>
        ))}
      </ol>
      <div className="panel mt-10 p-6">
        <h3 className="text-lg font-semibold">You also see</h3>
        <ul className="mt-3 grid list-disc gap-x-12 gap-y-2 pl-5 leading-relaxed md:grid-cols-2">
          {ALSO.map((point) => <li key={point}>{point}</li>)}
        </ul>
      </div>
    </section>
  );
}
