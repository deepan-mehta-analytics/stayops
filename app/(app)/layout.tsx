import { Poppins } from "next/font/google";                    // Poppins — brand font matching landing page
import { Nav } from "@/components/nav";                        // operator navigation bar
import { CompanyNotice } from "@/components/company-notice";    // whose names these are
import { CornerLight } from "@/components/console/corner-light"; // effect on cards
import { DemoBanner } from "@/components/demo/demo-banner";    // "Demo mode" notice
import { getRequestUser, isDemoUser } from "@/lib/auth/require-user"; // who is looking?

// ── Poppins font — same typeface as the marketing landing page ─────────────
const poppins = Poppins({
  variable: "--font-poppins",                                  // CSS variable consumed by Tailwind
  subsets:  ["latin"],                                         // latin only; no unused glyph sets
  weight:   ["400", "600", "700"],                            // regular, semibold, bold
  display:  "swap",                                            // prevent invisible text during font load
});

// ── Operator console layout — applies Nav + Poppins to all (app) routes ─────
// ThemeProvider removed: this console is always-light; CSS vars live in :root
// and need no runtime class toggle. Removing it eliminates the React 19
// script-tag warning caused by next-themes' FOUC-prevention inline script.
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const demo = isDemoUser(await getRequestUser());               // demo visitor or real account

  return (
    <div className={`${poppins.variable} console min-h-screen font-[family-name:var(--font-poppins)]`}>
      {demo && <DemoBanner />}                                   {/* only for demo visitors */}
      <CornerLight />                                            {/* effect only, draws nothing */}
      <Nav demo={demo} />                                        {/* persistent operator navigation bar */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}                                               {/* page content injected by Next.js router */}
      </main>
      <footer className="border-t border-[#13425f]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5"><CompanyNotice demo={demo} /></div>
      </footer>
    </div>
  );
}
