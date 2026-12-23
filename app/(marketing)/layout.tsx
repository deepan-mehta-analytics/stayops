import type { Metadata } from "next";                           // Next.js metadata type
import { CornerLight } from "@/components/console/corner-light"; // effect on cards
import { Poppins } from "next/font/google";                    // Poppins via next/font (self-hosted at build)

// ── Poppins — headings only; body inherits Geist from root layout ──
const poppins = Poppins({
  variable:  "--font-poppins",                                  // CSS variable for Tailwind utility
  subsets:   ["latin"],                                         // latin subset only
  weight:    ["400", "600", "700", "800"],                     // regular, semibold, bold, extrabold
  display:   "swap",                                            // prevent invisible text during load
});

// ── Marketing page metadata ───────────────────────────────
export const metadata: Metadata = {
  title:       "StayOps: find double bookings before your guests do",  // OG + browser tab
  description: "Your bookings from Airbnb, Booking.com and direct guests in one list. See which nights were booked twice and which are still empty.",
  openGraph: {
    title:       "StayOps: find double bookings before your guests do",
    description: "See which nights were booked twice and which are still empty.",
    url:         "https://stayops-five.vercel.app",
    type:        "website",
    siteName:    "StayOps",
  },
  twitter: {
    card:  "summary_large_image",                              // large image card on Twitter/X
    title: "StayOps: find double bookings before your guests do",
  },
};

// ── Marketing layout — light-only, no op nav ─────────────
export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`${poppins.variable} console min-h-screen`}>
      <CornerLight />                                           {/* effect only */}
      {children}
    </div>
  );
}
