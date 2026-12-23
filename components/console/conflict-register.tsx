// ── Register: what was done about each conflict ───────────
import { Check, Undo2 } from "lucide-react";                             // signs
import type { RegisterEntry } from "@/lib/conflict-register";            // one line
import { readableDates } from "@/lib/stay-calendar";                     // dates in words

const suggestion = (entry: RegisterEntry) => `${entry.suggestedBy === "ai" ? `AI${entry.aiConfidence === null ? "" : ` (${entry.aiConfidence}% sure)`}` : "Prepared example, no AI asked"}: ${entry.followed ? "followed" : "you decided differently"}`; // who suggested it

export function ConflictRegister({ entries, demo }: { entries: RegisterEntry[]; demo: boolean }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="register-title">
      <div>
        <h2 id="register-title" className="text-lg font-semibold">Register of solved conflicts</h2>
        <p className="quiet text-sm">What was done, how and why. Lines are never changed or removed: undoing adds a new line.{demo && " In the demo, your lines stay in this browser tab only."}</p>
      </div>
      {entries.length === 0 ? (
        <div className="panel p-6 text-sm">Nothing here yet. Press <strong className="font-semibold">Ask AI</strong> next to a conflict to solve the first one.</div>
      ) : (
        <ol className="panel divide-y divide-[#13425f]/15">
          {entries.map((entry) => {
            const undone = entry.event === "reopened";                   // solved or undone?
            const facts = undone ? [["What was done", entry.how]] : [["How", entry.how], ["Why", entry.why], ["Guest asked by", entry.checkedThrough ?? "Not noted"], ["Suggested by", suggestion(entry)]]; // rows
            return (
              <li key={entry.id} className="register-line flex gap-4 p-4 sm:px-5">
                <span aria-hidden className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-white ${undone ? "bg-[#7d4f0c] shadow-[0_0_14px_-2px_#d98200]" : "bg-[#0b6b4b] shadow-[0_0_14px_-2px_#00b37d]"}`}>{undone ? <Undo2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}</span>
                <div className="min-w-0 grow">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-4"><strong className="font-semibold">{undone ? "Undone" : "Solved"}</strong><time dateTime={entry.createdAt} className="quiet text-sm">{new Date(entry.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC</time></p>
                  <p className="text-sm leading-relaxed">{readableDates(entry.conflict)}</p>
                  <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm leading-relaxed sm:grid-cols-[8rem_1fr]">
                    {facts.map(([name, value]) => <div key={name} className="contents"><dt className="quiet">{name}</dt><dd className="font-medium">{readableDates(value)}</dd></div>)}
                  </dl>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
