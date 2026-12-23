// ── "View demo" button — a plain form, so it works without scripts ─
export function ViewDemoButton({ className }: { className?: string }) {
  return (
    <form method="post" action="/api/demo/start">                        {/* sets the pass, then opens the console */}
      <button type="submit" className={`cursor-pointer ${className ?? ""}`}>View demo</button>
    </form>
  );
}
