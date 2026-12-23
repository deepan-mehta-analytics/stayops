"use client";                                         // needed for hooks
import Link from "next/link";
import { usePathname } from "next/navigation";         // detect active route
import { AlertTriangle, BarChart3, CalendarDays, LayoutDashboard } from "lucide-react"; // one picture for each page
import { SignOutButton } from "@/components/auth/sign-out-button"; // sign-out button

// ── Nav link definitions ───────────────────────────────────
const links = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard }, // dashboard at /dashboard
  { href: "/bookings", label: "Bookings", Icon: CalendarDays }, // booking list and import
  { href: "/reconciliation", label: "Conflicts", Icon: AlertTriangle }, // conflict flags + AI resolve
  { href: "/reports", label: "Reports", Icon: BarChart3 }, // SQL revenue reports
];

// ── Menu bar ──────────────────────────────────────────────
export function Nav({ demo = false }: { demo?: boolean }) {
  const pathname = usePathname();                      // current page

  return (
    <nav
      aria-label="Main menu"
      className="menu border-b-[3px] border-[#ffe6c4] bg-[radial-gradient(70%_160%_at_50%_100%,#1c4664,#0c1c2c)] shadow-[0_6px_24px_rgba(214,142,40,0.32)]" // same look as the sign-in card
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center gap-x-8 sm:h-16">

        {/* name of the app, links to the landing page */}
        <Link href="/" className="py-3 text-xl font-bold tracking-tight text-[#00e5a0] [text-shadow:0_0_16px_rgba(0,229,160,0.45)] shrink-0">
          StayOps
        </Link>

        {/* pages: own row on a phone, beside the name on a wide screen */}
        <div className="order-last grid w-full grid-cols-4 sm:order-none sm:flex sm:h-full sm:w-auto sm:gap-1">
          {links.map(({ href, label, Icon }) => {
            const isActive = pathname.startsWith(href);        // sub-pages count too
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}   // read aloud as "current page"
                className={`relative flex flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] transition-colors duration-150 sm:flex-row sm:gap-2 sm:px-4 sm:text-base ${
                  isActive
                    ? "bg-[linear-gradient(to_top,rgba(255,230,196,0.26),transparent)] font-semibold text-[#ffe6c4] after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-t after:bg-white after:shadow-[0_0_14px_4px_rgba(255,230,196,0.75)]" // current page
                    : "text-[#d5e6f2] hover:bg-[linear-gradient(to_top,rgba(95,240,192,0.16),transparent)] hover:text-[#5ff0c0]" // other pages
                }`}
              >
                <Icon className="h-5 w-5 sm:h-[18px] sm:w-[18px]" aria-hidden />
                {label}
              </Link>
            );
          })}
        </div>

        {/* demo visitors use "Leave demo" instead */}
        {!demo && <SignOutButton className="ml-auto rounded-full text-[#d5e6f2] ring-1 ring-[#d5e6f2]/50 transition-colors duration-150 hover:bg-red-500/15 hover:text-red-200 hover:ring-red-300/70" />}
      </div>
    </nav>
  );
}
