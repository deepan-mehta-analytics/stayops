// ── Ask the guest, decide, let the AI cancel ──────────────
"use client";                                                            // the person chooses here
import { useState } from "react";                                        // choices
import { Bot, Check, Copy } from "lucide-react";                         // signs
import { asDone, type Plan } from "@/lib/conflict-plan";                         // possible choices
import type { Decision } from "@/lib/conflict-register";                 // what is sent
import { readableDates } from "@/lib/stay-calendar";                     // dates in words

type Proposal = { action: string; confidence: number | null; reasoningSummary: string; by: "ai" | "rules"; cancel?: string | null }; // the suggestion
const field = "w-full rounded-lg border border-[#96c8eb]/50 bg-[#0a1826] px-3 py-2 text-sm text-white"; // inputs on the dark card

export function ConflictDecision({ flagId, plan, proposal, demo, onSolve }: { flagId: string; plan: Plan; proposal: Proposal; demo: boolean; onSolve: (decision: Decision, how: string) => Promise<string | undefined> }) {
  const suggested = plan.choices.findIndex((choice) => choice.cancel === proposal.cancel); // -1: the suggestion names no booking of this conflict
  const [way, setWay] = useState("");                                    // how the guest was asked
  const [picked, setPicked] = useState(suggested);                       // chosen line
  const [ownReason, setOwnReason] = useState("");                        // only when deciding differently
  const [copied, setCopied] = useState(false);                           // message copied
  const [busy, setBusy] = useState(false);                               // being done
  const [problem, setProblem] = useState("");                            // refused

  const followed = picked >= 0 && picked === suggested;                  // as suggested?
  const choice = plan.choices[picked];
  const ready = way !== "" && choice && (followed || ownReason.trim() !== ""); // nothing without a check and a reason
  const missing = way === "" ? "First choose how you asked the guest." : !choice ? "Choose what to do." : "Write down why you decide differently.";

  const solve = async () => {
    setBusy(true); setProblem("");
    await new Promise((resolve) => setTimeout(resolve, 900));            // long enough to see what happens
    const refused = await onSolve({ flagId, cancel: choice.cancel, why: followed ? proposal.reasoningSummary : ownReason.trim(), checkedThrough: way, suggestedBy: proposal.by, followed, aiConfidence: proposal.confidence }, asDone(choice));
    if (refused) { setProblem(refused); setBusy(false); }                // otherwise this card is replaced
  };

  return (
    <fieldset disabled={busy} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold text-[#ffe6c4]">1. Ask {plan.ask.guest}</p>
        <blockquote className="rounded-lg border border-[#96c8eb]/40 bg-[#0a1826] p-3 text-sm leading-relaxed">{readableDates(plan.ask.message)}</blockquote>
        <button type="button" onClick={() => { void navigator.clipboard?.writeText(readableDates(plan.ask.message)).then(() => setCopied(true)); }} className="flex cursor-pointer items-center gap-2 self-start text-sm underline underline-offset-2 hover:no-underline"><Copy aria-hidden className="h-3.5 w-3.5" />{copied ? "Copied" : "Copy this message"}</button>
        <label className="text-sm">How did you ask?
          <select value={way} onChange={(event) => setWay(event.target.value)} className={`${field} mt-1`}>
            <option value="" disabled>Choose</option>
            {plan.ask.ways.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>

      <div role="radiogroup" aria-labelledby="decide" className="flex flex-col gap-2">
        <p id="decide" className="text-sm font-bold text-[#ffe6c4]">2. Decide</p>
        {plan.choices.map((option, index) => (
          <label key={option.how} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm leading-relaxed transition-shadow ${picked === index ? "border-[#ffe6c4] bg-[#ffe6c4]/10 shadow-[0_0_18px_-4px_#ffd696]" : "border-[#96c8eb]/40 hover:border-[#96c8eb]"}`}>
            <input type="radio" name="choice" checked={picked === index} onChange={() => setPicked(index)} className="mt-1 accent-[#ffd696]" />
            <span>{readableDates(option.how)}{index === suggested && <strong className="block font-semibold text-[#ffe6c4]">Suggested</strong>}</span>
          </label>
        ))}
        {picked >= 0 && !followed && <label className="text-sm">Why do you decide this?<textarea value={ownReason} onChange={(event) => setOwnReason(event.target.value)} rows={2} maxLength={2000} className={`${field} mt-1`} /></label>}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold text-[#ffe6c4]">3. Finish</p>
        <button type="button" onClick={solve} disabled={!ready} className={`flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#00e5a0] px-4 py-2.5 text-sm font-semibold text-[#0f172a] transition hover:bg-[#5ff0c0] hover:shadow-[0_0_22px_-2px_#00e5a0] disabled:pointer-events-none ${busy ? "animate-pulse" : "disabled:opacity-50"}`}>
          {choice && choice.cancel === null ? <Check aria-hidden className="h-4 w-4" /> : <Bot aria-hidden className="h-4 w-4" />}
          {choice && choice.cancel === null ? (busy ? "Closing…" : "Close the conflict") : busy ? "The AI is cancelling…" : "Let the AI cancel it (simulation)"}
        </button>
        {!ready && <p className="text-sm text-[#ffcb8f]">{missing}</p>}
        {problem && <p role="alert" className="text-sm text-[#ffb3b3]">{problem}</p>}
        <ul className="quiet list-disc space-y-1 pl-5 text-sm leading-relaxed">
          <li>Nothing is sent to a booking site or to the guest. Cancel there yourself.</li>
          <li>{demo ? "In the demo only this page changes, and only for you." : "The booking leaves the list and the calendar in StayOps. You can undo it."}</li>
        </ul>
      </div>
    </fieldset>
  );
}
