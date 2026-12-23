import { Suspense }        from "react";                                 // PostHogProvider reads the address in the browser
import { CompanyNotice }   from "@/components/company-notice";           // whose names these are
import { StayCalendar }    from "@/components/console/stay-calendar";    // the same calendar as in the app
import { ViewDemoButton }  from "@/components/demo/view-demo-button";    // opens the demo
import { ConflictExamples } from "@/components/marketing/conflict-examples"; // four problems, drawn
import { exampleStays, EXAMPLE_HOMES } from "@/components/marketing/example-stays"; // made-up bookings
import { HowItWorks }      from "@/components/marketing/how-it-works";   // three steps
import { LeadForm }        from "@/components/marketing/lead-form";      // contact form
import { MarketingNav }    from "@/components/marketing/marketing-nav";  // menu
import { PostHogProvider } from "@/components/marketing/posthog-provider"; // visitor statistics
import { PropertyBanner }  from "@/components/marketing/property-banner"; // photos

// ── Landing page ──────────────────────────────────────────
export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ utm_source?: string; utm_medium?: string; utm_campaign?: string }>; // campaign names in the address
}) {
  const params = await searchParams;                                     // must be awaited
  const today = new Date().toISOString().slice(0, 10);                   // the example starts today

  return (
    <Suspense fallback={null}>
      <PostHogProvider>
        <MarketingNav />
        <PropertyBanner />

        <main className="mx-auto flex max-w-6xl flex-col gap-20 px-4 pb-20 sm:px-6">

          {/* What it does, and a look at it */}
          <section className="pt-6">
            <div className="grid items-end gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
              <h1 className="font-[family-name:var(--font-poppins)] text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Find double bookings before your guests do
              </h1>
              <div className="flex flex-col gap-5">
                <p className="quiet text-lg leading-relaxed">
                  StayOps puts your bookings from Airbnb, Booking.com and direct guests in one list. You see which nights were booked twice, and which are still empty.
                </p>
                <div className="flex flex-wrap gap-3">
                  <ViewDemoButton className="rounded-full bg-[#00e5a0] px-6 py-3 font-semibold text-[#0f172a] transition-colors hover:bg-[#5ff0c0]" />
                  <a href="#lead-form" className="rounded-full border-2 border-[#0b5f88] px-6 py-2.5 font-semibold text-[#0b5f88] transition-colors hover:bg-[#0b5f88] hover:text-white">Ask for access</a>
                </div>
              </div>
            </div>
            <div className="mt-8"><StayCalendar homes={EXAMPLE_HOMES} stays={exampleStays(today)} today={today} /></div>
            <p className="quiet mt-3 text-sm">An example with made-up bookings. The demo has more, and you don&apos;t need an account.</p>
          </section>

          <ConflictExamples />
          <HowItWorks />

          {/* Contact form */}
          <section id="lead-form" className="mx-auto w-full max-w-xl scroll-mt-24">
            <LeadForm utmSource={params.utm_source} utmMedium={params.utm_medium} utmCampaign={params.utm_campaign} />
          </section>
        </main>

        <footer className="border-t border-[#13425f]/20 px-6 py-6">
          <div className="mx-auto mb-6 max-w-6xl"><CompanyNotice /></div>
          <div className="quiet mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm sm:flex-row">
            <span>© 2026 Deepan Mehta. All rights reserved.</span>
            <span className="flex gap-6">
              <a href="https://github.com/deepan-mehta-analytics/stayops" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:no-underline">Code on GitHub</a>
              <span>Built with Claude Code</span>
            </span>
          </div>
        </footer>
      </PostHogProvider>
    </Suspense>
  );
}
