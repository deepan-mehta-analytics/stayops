// ── Notice about names of other companies ─────────────────
// Shown on every page that names them.
import { Info } from "lucide-react";                                     // sign beside the heading

export function CompanyNotice({ demo = false }: { demo?: boolean }) {
  return (
    <aside aria-labelledby="company-notice" className="window flex gap-4 p-5 sm:items-center sm:gap-5 sm:px-6">
      <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#ffe6c4] text-[#2a1a05] shadow-[0_0_22px_3px_rgba(255,214,150,0.5)]"><Info className="h-6 w-6" /></span>
      <div>
        <h2 id="company-notice" className="text-lg font-semibold text-[#ffe6c4]">Please note</h2>
        <ul className="mt-1.5 list-disc space-y-1.5 pl-5 leading-relaxed marker:text-[#ffe6c4]">
          <li><strong className="font-semibold">StayOps is an independent project.</strong> The companies named here did not make, sponsor or approve it.</li>
          <li>Airbnb, Booking.com, MakeMyTrip, Google Sheets, Slack, Claude and other names belong to their owners.</li>
          {demo && <li><strong className="font-semibold">Everything in this demo is made up:</strong> guests, homes, bookings and prices.</li>}
        </ul>
      </div>
    </aside>
  );
}
