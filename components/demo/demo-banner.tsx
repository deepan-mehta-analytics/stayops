// ── Demo banner — shown above every console page ──────────
export function DemoBanner() {
  return (
    <div role="status" className="bg-[#ffe6c4] text-[#4a2c00] text-sm"> {/* notice */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2"> {/* same width as the page */}
        <span>This is a demo. You can look at everything, but you can&apos;t change anything.</span> {/* AI answers carry their own label */}
        <form method="post" action="/api/demo/end">                      {/* hands the pass back */}
          <button type="submit" className="font-semibold underline underline-offset-2 hover:no-underline cursor-pointer">Leave demo</button>
        </form>
      </div>
    </div>
  );
}
