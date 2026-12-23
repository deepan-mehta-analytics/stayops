// ── Notice about names of other companies ─────────────────
// Shown on every page that names them.
export function CompanyNotice({ demo = false }: { demo?: boolean }) {
  return (
    <ul className="quiet list-disc space-y-1 pl-5 text-sm leading-relaxed">
      <li>Airbnb, Booking.com, MakeMyTrip, Google Sheets, Slack, Claude and other names belong to their owners.</li>
      <li>StayOps is an independent project. These companies did not make, sponsor or approve it.</li>
      {demo && <li>All guests, homes, bookings and prices in this demo are made up.</li>}
    </ul>
  );
}
