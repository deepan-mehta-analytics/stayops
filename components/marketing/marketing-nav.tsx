import Link from "next/link";                                             // page links
import { ViewDemoButton } from "@/components/demo/view-demo-button";     // opens the demo

// ── Menu of the landing page: stays at the top ────────────
export function MarketingNav() {
  const link = "rounded px-1 py-2 text-[#d5e6f2] transition-colors hover:text-[#5ff0c0]"; // same for every link
  return (
    <nav aria-label="Main menu" className="menu sticky top-0 z-50 border-b-[3px] border-[#ffe6c4] bg-[radial-gradient(70%_160%_at_50%_100%,#1c4664,#0c1c2c)] shadow-[0_6px_24px_rgba(214,142,40,0.32)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 sm:px-6">
        <Link href="/" className="font-[family-name:var(--font-poppins)] text-xl font-bold tracking-tight text-[#00e5a0] [text-shadow:0_0_16px_rgba(0,229,160,0.45)]">StayOps</Link>
        <div className="hidden gap-6 md:flex">
          <a href="#features" className={link}>What it finds</a>
          <a href="#how-it-works" className={link}>How it works</a>
          <a href="#lead-form" className={link}>Ask for access</a>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <Link href="/login" className={link}>Sign in</Link>
          <ViewDemoButton className="rounded-full bg-[#00e5a0] px-5 py-2 text-sm font-semibold text-[#0f172a] transition-colors hover:bg-[#5ff0c0]" />
        </div>
      </div>
    </nav>
  );
}
