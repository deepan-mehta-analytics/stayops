// ── AI slide-over panel ────────────────────────────────────
"use client";                                                            // client component — manages stream state

import { useState } from "react";                                        // local state hook
import type { StreamEvent } from "@/lib/ai-agent";                       // events sent by /api/ai/analyze (type only)
import { CONFLICT_NAMES } from "@/components/console/conflict-types";     // names people see
import { readableDates } from "@/lib/stay-calendar";                     // dates in words
import { Check, Sparkles, Undo2 } from "lucide-react";                   // signs
import { ConflictDecision } from "@/components/conflict-decision";       // ask, decide, cancel
import type { Plan } from "@/lib/conflict-plan";                         // possible choices
import type { Decision, RegisterEntry } from "@/lib/conflict-register";  // decision and line

// ── Types ─────────────────────────────────────────────────
type PanelState = "idle" | "streaming" | "proposal" | "finished";       // finished = ended without a proposal

export interface ConflictSlideOverProps {
  flag: {                                                                // flag to analyse (null = closed)
    id: string;                                                          // flag UUID
    type: string;                                                        // conflict type
    reason: string | null;                                               // rule-based reason text
    bookingIds: string[];                                                // involved booking UUIDs
  } | null;
  plan: Plan | null;                                                     // choices for this conflict
  solved: RegisterEntry | null;                                          // what was done, when it is solved
  onClose: () => void;                                                   // called when dismissed
  onSolve: (decision: Decision, how: string) => Promise<string | undefined>; // gives a text when refused
  onUndo: () => Promise<string | undefined>;                             // same
  readOnly?: boolean;                                                    // demo: decisions stay in this tab
}

// ── What the AI is doing, in words ─────────────────────────
const TOOL_NAMES: Record<string, string> = {
  get_booking_details: "Reading the booking",
  get_property_info: "Reading the home and its normal price",
  propose_resolution: "Writing a suggestion",
};

// ── Confidence badge colour ────────────────────────────────
function confidenceClass(confidence: number): string {                  // returns Tailwind class string
  if (confidence >= 90) return "bg-[#5ff0c0]/15 text-[#5ff0c0] border border-[#5ff0c0]/60";         // high confidence — mint
  if (confidence >= 70) return "bg-[#ffb45c]/15 text-[#ffcb8f] border border-[#ffb45c]/60";           // medium confidence — amber
  return "bg-[#ff8a8a]/15 text-[#ffb3b3] border border-[#ff8a8a]/60";                                      // low confidence — red
}

// ── Component ─────────────────────────────────────────────
export default function ConflictSlideOver({ flag, plan, solved, onClose, onSolve, onUndo, readOnly = false }: ConflictSlideOverProps) {
  const [panelState, setPanelState] = useState<PanelState>("idle");     // current panel state
  const [streamText, setStreamText] = useState("");                      // accumulated Claude reasoning text
  const [label,      setLabel]      = useState("");                      // "recorded run" notice
  const [problem,    setProblem]    = useState("");                      // what went wrong
  const [toolChips,  setToolChips]  = useState<string[]>([]);           // tool call chip labels
  const [proposal,   setProposal]   = useState<{                        // final proposal from Claude
    action: string;                                                      // proposed action text
    confidence: number | null;                                           // 0–100, none for a prepared example
    reasoningSummary: string;                                            // brief reasoning
    by: "ai" | "rules";                                                  // who suggests
    cancel?: string | null;                                              // booking to cancel
  } | null>(null);

  // ── Empty state — no flag selected yet ────────────────
  if (!flag) {
    return (
      <div
        className="window w-full lg:w-96 lg:sticky lg:top-4 flex-shrink-0 flex flex-col p-5 gap-4"
      >
        <p className="text-base font-semibold text-[#ffe6c4]">AI help</p>
        <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
          <div className="w-12 h-12 rounded-full bg-[#a98bff]/15 border border-[#a98bff]/60 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-[#cbb9ff]" />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">Choose a conflict</p>
            <p className="quiet text-sm leading-relaxed">
              Press <span className="font-semibold text-[#cbb9ff]">Ask AI</span> next to a conflict. The AI reads the bookings and suggests what to do.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentFlag = flag;                                              // non-nullable alias after guard

  // ── Start streaming analysis ───────────────────────────
  async function handleAnalyze() {
    setPanelState("streaming");                                          // transition to streaming state
    setStreamText("");                                                   // clear previous reasoning
    setToolChips([]);                                                    // clear previous chips
    setProposal(null);                                                   // clear previous proposal
    setLabel("");                                                        // clear previous notice
    setProblem("");                                                      // clear previous problem

    try {
      const res = await fetch("/api/ai/analyze", {                      // call the streaming route
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ flagId: currentFlag.id }),             // send flag ID
      });
      if (!res.ok || !res.body) throw new Error(String(res.status));     // refused or not found

      const reader  = res.body.pipeThrough(new TextDecoderStream()).getReader(); // read as text
      let   buffer  = "";                                                // incomplete line
      let   answered = false;                                            // has a proposal arrived?

      while (true) {
        const { done, value } = await reader.read();                    // next piece
        if (done) break;                                                 // stream ended
        const lines = (buffer + value).split("\n");                      // one event on each line
        buffer = lines.pop() ?? "";                                      // keep the unfinished last line
        for (const line of lines) {
          if (!line.trim()) continue;                                    // skip blank lines
          const event = JSON.parse(line) as StreamEvent;                 // one event
          if (event.type === "label") setLabel(event.text);              // recorded run: say so
          if (event.type === "text") setStreamText((prev) => prev + event.content); // add to the reasoning
          if (event.type === "tool_call_start") setToolChips((prev) => [...prev, TOOL_NAMES[event.name] ?? event.name]); // what the agent looks up
          if (event.type === "proposal") {
            answered = true;                                             // the answer is here
            setProposal({ action: event.action, confidence: event.confidence, reasoningSummary: event.reasoningSummary, by: event.by ?? "ai", cancel: event.cancel });
            setPanelState("proposal");                                   // show it
          }
        }
      }
      if (!answered) setPanelState("finished");                          // ended without an answer
    } catch {
      setProblem("The AI could not answer. Please try again in a few minutes.");        // refused, or the connection broke
      setPanelState("finished");                                         // never leave "thinking" on the screen
    }
  }

  // ── Undo ───────────────────────────────────────────────
  async function handleUndo() {
    setProblem((await onUndo()) ?? "");                                  // says why if it can't
    setPanelState("idle");                                               // start again
    setProposal(null);
    setLabel("");
  }

  // ── Dismiss with feedback ──────────────────────────────
  async function handleFeedback(feedback: "correct" | "wrong") {
    await fetch("/api/ai/feedback", {                                    // call the feedback route
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ flagId: currentFlag.id, userFeedback: feedback }), // send feedback label
    });
    onClose();                                                           // close without resolving
  }

  // ── Solved: show what was done ─────────────────────────
  if (solved) {
    return (
      <div role="status" className="window w-full lg:w-96 lg:sticky lg:top-4 flex-shrink-0 flex flex-col items-start gap-4 p-5 order-first lg:order-none">
        <span aria-hidden className="solved-sign grid h-12 w-12 place-items-center rounded-full bg-[#00e5a0] text-[#0f172a] shadow-[0_0_26px_2px_rgba(0,229,160,0.6)]"><Check className="h-6 w-6" /></span>
        <p className="text-lg font-semibold text-[#ffe6c4]">Solved and written in the register</p>
        <p className="text-sm leading-relaxed">{readableDates(solved.how)}</p>
        {problem && <p role="alert" className="text-sm text-[#ffb3b3]">{problem}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleUndo} className="flex cursor-pointer items-center gap-2 rounded-full border border-[#96c8eb]/50 px-4 py-2 text-sm hover:bg-white/10"><Undo2 aria-hidden className="h-4 w-4" />Undo</button>
          <button type="button" onClick={onClose} className="cursor-pointer rounded-full border border-[#96c8eb]/50 px-4 py-2 text-sm hover:bg-white/10">Choose another conflict</button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="window w-full lg:w-96 lg:sticky lg:top-4 flex-shrink-0 flex flex-col p-5 gap-4 order-first lg:order-none lg:overflow-y-auto lg:max-h-[calc(100vh-2rem)]"  // fixed-width scrollable panel
    >

      {/* ── State 1: Idle ───────────────────────────── */}
      {panelState === "idle" && (
        <>
          <p className="text-base font-semibold text-[#ffe6c4]">AI help</p>
          <p className="text-sm font-semibold">{CONFLICT_NAMES[flag.type] ?? flag.type}</p>  {/* humanise type */}
          <div className="rounded-lg border border-[#96c8eb]/40 bg-[#0a1826] p-3 text-sm leading-relaxed">
            {readableDates(flag.reason ?? "No details were saved for this conflict.")}          {/* show existing reason */}
          </div>
          {process.env.NEXT_PUBLIC_ENABLE_AI_AGENT === "true" && (      /* feature flag gate */
            <button
              onClick={handleAnalyze}                                    // trigger stream
              className="w-full rounded-full bg-[#a98bff] py-2.5 text-sm font-semibold text-[#0c1c2c] hover:bg-[#c3adff] cursor-pointer transition-colors"
            >
              Ask AI now
            </button>
          )}
        </>
      )}

      {/* ── Recorded run: always said first ─────────── */}
      {panelState === "finished" && <p className="text-base font-semibold text-[#ffe6c4]">AI help</p>}
      {label && <p className="rounded-lg border border-[#ffe6c4]/70 bg-[#ffe6c4]/10 p-3 text-sm text-[#ffe6c4]">{label}</p>}

      {/* ── Ended without a proposal ─────────────────── */}
      {panelState === "finished" && (
        <>
          {streamText && <p className="text-sm leading-relaxed">{streamText}</p>}
          {problem && <p role="alert" className="text-sm text-[#ffb3b3]">{problem}</p>}
          <button onClick={onClose} className="self-start rounded-full border border-[#96c8eb]/50 px-4 py-2 text-sm hover:bg-white/10 cursor-pointer">Choose another conflict</button>
        </>
      )}

      {/* ── State 2: Streaming ──────────────────────── */}
      {panelState === "streaming" && (
        <>
          <div className="flex items-center gap-2">                      {/* header + dots */}
            <p className="text-base font-semibold text-[#ffe6c4]">The AI is working</p>
            <span className="flex gap-1">                               {/* pulsing dots */}
              <span className="w-1.5 h-1.5 rounded-full bg-[#a98bff] animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#a98bff]/70 animate-pulse [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#a98bff]/40 animate-pulse [animation-delay:0.4s]" />
            </span>
          </div>
          {toolChips.map((chip, i) => (                                  /* tool call chips */
            <span
              key={i}                                                    // index stable (chips only accumulate)
              className="rounded px-2 py-1 text-xs bg-[#a98bff]/15 border border-[#a98bff]/60 text-[#d9ccff]"
            >
              {chip}
            </span>
          ))}
          <div className="rounded-lg border border-[#96c8eb]/40 bg-[#0a1826] p-3 text-sm leading-relaxed min-h-[80px]">
            {streamText}
            <span className="border-r border-[#a98bff] animate-pulse ml-0.5">&nbsp;</span>  {/* blinking cursor */}
          </div>
        </>
      )}

      {/* ── State 3: Proposal ready ──────────────────── */}
      {panelState === "proposal" && proposal && (
        <>
          <p className="text-base font-semibold text-[#ffe6c4]">{proposal.by === "ai" ? "What the AI suggests" : "What we suggest"}</p>
          {streamText && <p className="max-h-40 overflow-y-auto rounded-lg border border-[#96c8eb]/40 bg-[#0a1826] p-3 text-sm leading-relaxed">{streamText}</p>}
          {proposal.confidence !== null && (                            /* only a real AI has a number */
            <span className={`self-start rounded-full px-2 py-0.5 text-xs font-semibold ${confidenceClass(proposal.confidence)}`}>The AI is {proposal.confidence}% sure</span>
          )}
          {proposal.confidence !== null && proposal.confidence < 70 && <p className="text-sm text-[#ffb3b3]">The AI is not sure. Check the bookings yourself first.</p>}
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed marker:text-[#ffe6c4]">
            <li>{readableDates(proposal.action)}</li>
            <li><strong className="font-semibold">Why:</strong> {readableDates(proposal.reasoningSummary)}</li>
          </ul>
          {plan ? <ConflictDecision flagId={flag.id} plan={plan} proposal={proposal} demo={readOnly} onSolve={onSolve} /> : <p className="text-sm">A booking of this conflict no longer exists.</p>}
          {!readOnly && proposal.by === "ai" && (                        /* rate the answer without solving */
            <div className="flex items-center gap-2 border-t border-[#96c8eb]/30 pt-4 text-sm">
              <span className="mr-auto">Was the AI right?</span>
              <button type="button" onClick={() => handleFeedback("correct")} title="The AI was right" aria-label="The AI was right" className="cursor-pointer rounded-full border border-[#96c8eb]/50 px-4 py-1.5 hover:bg-white/10">👍</button>
              <button type="button" onClick={() => handleFeedback("wrong")} title="The AI was wrong" aria-label="The AI was wrong" className="cursor-pointer rounded-full border border-[#96c8eb]/50 px-4 py-1.5 hover:bg-white/10">👎</button>
            </div>
          )}
        </>
      )}

    </div>
  );
}
