// ── Client wrapper for the reconciliation page ────────────
"use client";                                                            // manages selectedFlag state + router.refresh()

import { useState } from "react";                                        // state hook
import { useRouter } from "next/navigation";                             // for router.refresh() after resolve
import { Zap } from "lucide-react";                                     // analyze affordance icon
import { readableDates } from "@/lib/stay-calendar";                     // dates in words
import { CONFLICT_NAMES } from "@/components/console/conflict-types";     // names people see
import { StatCard } from "@/components/console/stat-card";               // number cards
import { ConflictRegister } from "@/components/console/conflict-register"; // what was done
import { planFor, type ConflictBooking } from "@/lib/conflict-plan";    // choices
import type { Decision, RegisterEntry } from "@/lib/conflict-register"; // decision and line
import { addDemoEntry, useDemoRegister } from "@/lib/demo/demo-register"; // decisions of a demo visitor
import ConflictSlideOver from "@/components/conflict-slide-over";        // AI slide-over panel

// ── Serialised flag row ────────────────────────────────────
// Date fields are ISO strings (not Date objects) because Next.js App Router
// cannot serialise Date through the server→client boundary.
export interface FlagRow {
  id:             string;        // flag UUID
  type:           string;        // duplicate|double_book|price_mismatch|gap|orphan_night
  reason:         string | null; // rule-based reason text
  status:         string | null; // open|resolved|ignored
  bookingIds:     string[];      // involved booking UUIDs
  createdAt:      string;        // ISO 8601 string (serialised from Date server-side)
  estimatedValue: string | null; // $ value for gap flags (Drizzle numeric → string)
}

interface ReconciliationClientProps {
  conflicts:     FlagRow[]; // conflict flags, pre-sorted by severity
  opportunities: FlagRow[]; // gap flags
  orphanCount:   number;    // count of orphan_night flags
  bookings:      ConflictBooking[]; // bookings behind the conflicts
  register:      RegisterEntry[];   // what was done, newest first
  recoverable:   number;    // sum of open gap values in $ (for subtitle)
  readOnly:      boolean;   // demo visitors: look, don't change
}

// ── Badge colour map ───────────────────────────────────────
const TYPE_STYLES: Record<string, string> = {
  duplicate:      "border border-[#7d4f0c]/40 bg-[#7d4f0c]/10 text-[#6b430a]",  // yellow for duplicates
  double_book:    "border border-[#b01e60]/40 bg-[#b01e60]/10 text-[#a01a57]",        // red for double-bookings
  gap:            "border border-[#0b5f88]/40 bg-[#0b5f88]/10 text-[#0b5f88]",      // blue for opportunities
  price_mismatch: "border border-[#5b3fb0]/40 bg-[#5b3fb0]/10 text-[#5b3fb0]",  // purple for price issues
};

export default function ReconciliationClient({
  conflicts: stored, opportunities, orphanCount, bookings, register, recoverable, readOnly,
}: ReconciliationClientProps) {
  const router = useRouter();                                            // navigation helper for refresh

  const [selectedFlag, setSelectedFlag] = useState<{                   // currently selected flag for AI panel
    id: string; type: string; reason: string | null; bookingIds: string[];
  } | null>(null);

  // ── Register: from the database, and for a demo visitor also from this tab ──
  const own = useDemoRegister().filter((entry) => readOnly && stored.some((flag) => flag.id === entry.flagId)); // the demo data may have been renewed
  const entries = [...own, ...register];
  const lastOf = (id: string) => entries.find((entry) => entry.flagId === id); // newest line of a conflict
  const conflicts = stored.map((flag) => own.some((entry) => entry.flagId === flag.id) ? { ...flag, status: lastOf(flag.id)?.event === "solved" ? "resolved" : "open" } : flag);
  const openConflicts = conflicts.filter((flag) => flag.status === "open").length;
  const current = conflicts.find((flag) => flag.id === selectedFlag?.id); // the chosen one, up to date
  const lastLine = current && lastOf(current.id);

  // ── Solve or undo: demo in this tab, others on the server ──
  async function send(method: "POST" | "DELETE", body: object): Promise<string | undefined> {
    try {
      const answer = await fetch("/api/ai/resolve", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await answer.json() as { error?: string };
      if (answer.ok) router.refresh();                                   // show the new state
      return answer.ok ? undefined : data.error;
    } catch { return "This did not work. Please try again."; }           // no connection
  }
  async function solve(decision: Decision, how: string) {
    if (!readOnly) return send("POST", decision);
    addDemoEntry({ ...decision, event: "solved", conflict: current?.reason ?? "", how });
  }
  async function undo() {
    if (!current || !lastLine) return;
    if (!readOnly) return send("DELETE", { flagId: current.id });
    addDemoEntry({ ...lastLine, event: "reopened", how: "The conflict is open again", why: "The decision was undone" });
  }

  function selectFlag(flag: FlagRow) {                                  // open AI panel for this flag
    setSelectedFlag({ id: flag.id, type: flag.type, reason: flag.reason, bookingIds: flag.bookingIds });
  }

  return (
    <div className="flex flex-col gap-6 items-stretch lg:flex-row lg:items-start">                            {/* table and AI panel: side by side, or one above the other on a phone */}

      {/* ── Main content ─────────────────────────── */}
      <div className="flex flex-col gap-8 flex-1 min-w-0">             {/* flex-1 shrinks when panel is present */}

        {/* numbers */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard edge={openConflicts > 0 ? "pink" : "green"} label="Booking conflicts" value={String(openConflicts)} note={openConflicts > 0 ? "to solve" : "nothing to solve"} />
          <StatCard edge="green" label="Value of empty nights" value={`$${recoverable.toLocaleString("en-US")}`} note={`at the normal price, in ${opportunities.length} ${opportunities.length === 1 ? "gap" : "gaps"} of 2 or 3 nights`} />
          <StatCard edge="blue" label="Single empty nights" value={String(orphanCount)} note="still ahead, often too short to sell" />
        </div>

        {/* ── Conflicts section ────────────────────── */}
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">
            Conflicts to solve
          </h2>
          {conflicts.length === 0 ? (
            <div className="panel p-6">
              <p className="text-sm">No conflicts. Every booking has its own nights and a normal price.</p>
            </div>
          ) : (
            <div className="panel panel-table">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">What is wrong</th>
                    <th className="px-4 py-3 text-left font-semibold">Details</th>
                    <th className="px-4 py-3 text-left font-semibold">Status</th>
                    <th className="px-4 py-3 text-left font-semibold">Found on</th>
                    <th className="px-4 py-3 text-left font-semibold text-[#5b3fb0]">AI help</th>  {/* analyze column */}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#13425f]/15">
                  {conflicts.map((flag) => {
                    const isSelected = selectedFlag?.id === flag.id;    // highlight selected row
                    return (
                      <tr
                        key={flag.id}
                        onClick={() => selectFlag(flag)}                // whole row clickable
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-[#5b3fb0]/15"                            // violet tint when selected
                            : ""
                        }`}
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_STYLES[flag.type] ?? ""}`}>
                            {CONFLICT_NAMES[flag.type] ?? flag.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 min-w-56">{readableDates(flag.reason ?? "")}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                            flag.status === "open"
                              ? "border border-[#13425f]/30 bg-white/60"
                              : "border border-[#0b6b4b]/40 bg-[#0b6b4b]/10 text-[#0b6b4b]"
                          }`}>{flag.status === "open" ? "To do" : flag.status === "ignored" ? "Ignored" : "Solved"}</span>
                        </td>
                        <td className="px-4 py-3 quiet text-xs whitespace-nowrap">
                          {new Date(flag.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
                        </td>
                        {/* ⚡ Analyze pill — explicit AI affordance */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            onClick={(e) => { e.stopPropagation(); selectFlag(flag); }}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all duration-150 ${
                              isSelected
                                ? "bg-[#5b3fb0] text-white"                                       // selected: filled violet
                                : "bg-white/70 border border-[#5b3fb0]/50 text-[#5b3fb0] hover:bg-white hover:border-[#5b3fb0]"  // idle: white bg so Zap amber shows
                            }`}
                          >
                            <Zap className={`w-3 h-3 ${isSelected ? "text-white" : "text-[#b86e00]"}`} />
                            {isSelected ? "Chosen" : flag.status === "open" ? "Ask AI" : "See"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <ConflictRegister entries={entries} demo={readOnly} />

        {/* ── Opportunities section ────────────────── */}
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">
            Empty nights you can still sell
          </h2>
          {opportunities.length === 0 ? (
            <p className="text-sm quiet">No gaps of 2 or 3 nights ahead.</p>
          ) : (
            <div className="panel panel-table">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Details</th>
                    <th className="px-4 py-3 text-right font-semibold">Normal price</th>
                    <th className="px-4 py-3 text-left font-semibold">Found on</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#13425f]/15">
                  {opportunities.map((flag) => (
                    <tr key={flag.id}>
                      <td className="px-4 py-3 min-w-56">{readableDates(flag.reason ?? "")}</td>
                      <td className="px-4 py-3 text-right font-medium whitespace-nowrap">
                        ${Number(flag.estimatedValue ?? 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 quiet text-xs whitespace-nowrap">
                        {new Date(flag.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>

      {/* ── AI panel — always visible; shows empty state until a row is selected ── */}
      <ConflictSlideOver
        key={selectedFlag?.id ?? "empty"}                               // remount on flag change to reset internal state
        flag={selectedFlag}
        readOnly={readOnly}
        onClose={() => setSelectedFlag(null)}
        plan={current ? planFor(current.type, current.bookingIds.flatMap((id) => bookings.filter((booking) => booking.id === id))) : null}
        solved={current?.status === "resolved" && lastLine?.event === "solved" ? lastLine : null}
        onSolve={solve}
        onUndo={undo}
      />

    </div>
  );
}
