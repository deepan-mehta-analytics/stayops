// ── What will happen to each row, before anything is saved ─
import type { CheckedRow } from "@/lib/import-rows";                     // one checked row
import { channelLook } from "@/components/console/channels";             // names of booking sites

const STATES = {                                                         // colour, sign and words for each answer
  ready: { colour: "#0b6b4b", sign: "✓", label: "Ready" },
  twice: { colour: "#d98200", sign: "!", label: "Booked twice" },
  known: { colour: "#5a6b7d", sign: "=", label: "Already here" },
  problem: { colour: "#b01e60", sign: "✕", label: "Can't be added" },
} as const;

export function ImportCheck({ rows }: { rows: CheckedRow[] }) {
  const groups = (Object.keys(STATES) as CheckedRow["state"][]).map((state) => ({ state, ...STATES[state], total: rows.filter((row) => row.state === state).length })); // totals
  return (
    <div>
      {/* totals */}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Result of the check">
        {groups.map((group) => (
          <li key={group.state} className="rounded-xl border bg-white/55 px-4 py-2.5" style={{ borderColor: `${group.colour}66`, borderBottom: `3px solid ${group.colour}`, opacity: group.total === 0 ? 0.55 : 1, boxShadow: group.total > 0 ? `0 8px 18px -10px ${group.colour}` : "none" }}>
            <span className="block text-2xl font-bold" style={{ color: group.colour === "#d98200" ? "#7a4b00" : group.colour }}>{group.total}</span>
            <span className="text-sm">{group.label}</span>
          </li>
        ))}
      </ul>

      {/* one tile for each row of the file */}
      <div aria-hidden className="mt-4 flex flex-wrap gap-1">
        {rows.slice(0, 300).map((row, index) => <span key={row.line} title={`Line ${row.line}: ${row.words}`} className="check-tile h-4 w-4 rounded" style={{ background: STATES[row.state].colour, boxShadow: `0 0 8px -1px ${STATES[row.state].colour}`, "--at": `${Math.min(index, 60) * 0.02}s` } as React.CSSProperties} />)}
      </div>

      {/* the rows; problems first */}
      <div className="panel-table mt-4 max-h-80 overflow-y-auto rounded-lg border border-[#13425f]/20" tabIndex={0} role="group" aria-label="Rows of the file">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="sticky top-0"><tr className="bg-[#d5dce2]"><th className="px-4 py-2 text-left font-semibold">Line</th><th className="px-4 py-2 text-left font-semibold">Guest</th><th className="px-4 py-2 text-left font-semibold">Home</th><th className="px-4 py-2 text-left font-semibold">Booked through</th><th className="px-4 py-2 text-left font-semibold">Result</th></tr></thead>
          <tbody className="divide-y divide-[#13425f]/15">
            {["problem", "twice", "ready", "known"].flatMap((state) => rows.filter((row) => row.state === state)).slice(0, 200).map((row) => (
              <tr key={row.line}>
                <td className="quiet px-4 py-2">{row.line}</td>
                <td className="px-4 py-2 font-medium">{row.row.guest_name || "Empty"}</td>
                <td className="px-4 py-2">{row.row.property_name || "Empty"}</td>
                <td className="px-4 py-2">{row.row.channel ? channelLook(row.row.channel.toLowerCase()).label : "Empty"}</td>
                <td className="px-4 py-2"><span className="flex items-start gap-2"><span aria-hidden className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[11px] font-bold leading-none text-white" style={{ background: STATES[row.state].colour }}>{STATES[row.state].sign}</span><span><strong className="font-semibold">{STATES[row.state].label}:</strong> {row.words}</span></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
