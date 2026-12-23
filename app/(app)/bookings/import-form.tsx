// ── Add bookings: choose a file, check it, save it ────────
"use client";                                                            // works while the visitor chooses
import { useRef, useState } from "react";                                // what was chosen
import { useRouter } from "next/navigation";                             // to show new bookings
import { FileUp, Link2 } from "lucide-react";                            // small pictures
import { checkFile, exampleRows, readCsv, type CheckedRow, type Home } from "@/lib/import-rows"; // reading and checking
import type { Stay } from "@/lib/stay-calendar";                         // one booking
import { count } from "@/components/console/channels";                   // "1 booking", "2 bookings"
import { ImportCheck } from "./import-check";                            // the answer

interface ImportResult { inserted: number; skipped: number; errors: string[]; flagsCreated: number } // answer of the server
type Chosen = { name: string; file: File | null; rows: CheckedRow[] };   // no file: the example

const MAX_BYTES = 4_000_000;                                             // the server takes no more
const TROUBLE = "The bookings could not be added. Please try again.";    // when nothing better is known
const button = "cursor-pointer rounded-full bg-[#0b5f88] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#084a6b] hover:shadow-[0_0_20px_-3px_#0b8fc9] disabled:pointer-events-none disabled:opacity-50"; // main button
const second = "cursor-pointer rounded-full border border-[#0b5f88] px-4 py-2 text-sm font-semibold text-[#0b5f88] transition-colors hover:bg-[#0b5f88] hover:text-white"; // other buttons

export function ImportForm({ readOnly, homes, saved, today }: { readOnly: boolean; homes: Home[]; saved: Stay[]; today: string }) {
  const router = useRouter();                                            // to load the list again
  const picker = useRef<HTMLInputElement>(null);                         // the hidden file button
  const [tab, setTab] = useState<"csv" | "sheets">("csv");               // file or sheet
  const [chosen, setChosen] = useState<Chosen | null>(null);             // checked file
  const [over, setOver] = useState(false);                               // a file hangs above the field
  const [busy, setBusy] = useState(false);                               // saving
  const [result, setResult] = useState<ImportResult | null>(null);       // saved
  const [error, setError] = useState<string | null>(null);               // what went wrong

  const clear = () => { setChosen(null); setResult(null); setError(null); }; // start again

  // ── Step 1 and 2: choose and check, only in this browser ──
  const check = async (file: File | undefined) => {
    clear();
    if (!file) return;                                                   // cancelled
    if (file.size > MAX_BYTES) { setError("This file is larger than 4 MB. Split it into smaller files."); return; }
    const { rows, error: wrong } = readCsv(await file.text());           // read it here
    if (wrong) setError(wrong); else setChosen({ name: file.name, file, rows: checkFile(rows, homes, saved) });
  };
  const showExample = () => { clear(); setChosen({ name: "Example with made-up bookings", file: null, rows: checkFile(exampleRows(homes, saved, today), homes, saved) }); };

  // ── Step 3: save ──────────────────────────────────────────
  const send = async (path: string, request: RequestInit) => {
    setBusy(true); setError(null); setResult(null);
    try {
      const answer = await fetch(path, { method: "POST", ...request });  // the server checks again
      const data = await answer.json() as ImportResult & { error?: string };
      if (answer.ok) { setResult(data); setChosen(null); router.refresh(); } else setError(data.error ?? TROUBLE); // new bookings appear in the list
    } catch { setError(TROUBLE); }                                       // no connection
    setBusy(false);
  };
  const saveFile = () => {
    if (!chosen?.file) return;                                           // the example is never saved
    const body = new FormData();
    body.append("file", chosen.file);
    void send("/api/import/csv", { body });
  };
  const saveSheet = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const url = String(new FormData(event.currentTarget).get("sheetUrl")).trim(); // the link
    void send("/api/import/sheets", { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
  };

  const good = chosen?.rows.filter((row) => row.state === "ready" || row.state === "twice").length ?? 0; // rows that can be added
  const step = result ? 3 : chosen ? 2 : 1;                              // where are we?

  return (
    <div className="panel overflow-hidden">

      {/* file or sheet */}
      <div className="flex flex-wrap items-center border-b border-[#13425f]/15">
        {([["csv", "CSV file"], ["sheets", "Google Sheet"]] as const).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => { setTab(key); clear(); }} className={`cursor-pointer border-b-[3px] px-5 py-3 text-sm transition-colors ${tab === key ? "border-[#0b5f88] font-semibold text-[#0b5f88]" : "quiet border-transparent font-medium hover:text-[#0b5f88]"}`}>{label}</button>
        ))}
        {tab === "csv" && (
          <ol className="ml-auto hidden items-center gap-2 px-5 text-sm sm:flex">
            {["Choose", "Check", "Add"].map((name, index) => (
              <li key={name} aria-current={step === index + 1 ? "step" : undefined} className={`flex items-center gap-2 ${step === index + 1 ? "font-semibold" : "quiet"}`}>
                {index > 0 && <span aria-hidden className={`h-0.5 w-8 rounded ${step > index ? "bg-[#0b5f88] shadow-[0_0_8px_#0b8fc9]" : "bg-[#13425f]/25"}`} />}
                <span aria-hidden className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold transition-shadow ${step >= index + 1 ? "bg-[#0b5f88] text-white" : "border border-[#13425f]/40"} ${step === index + 1 ? "shadow-[0_0_0_3px_#ffe6c4,0_0_14px_3px_rgba(214,142,40,0.7)]" : ""}`}>{index + 1}</span>{name}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="p-5 sm:p-6">
        {/* choose a file */}
        {tab === "csv" && !chosen && (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
            <div
              onDragOver={(event) => { event.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(event) => { event.preventDefault(); setOver(false); void check(event.dataTransfer.files[0]); }}
              className={`drop-field flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center ${over ? "drop-over" : ""}`}
            >
              <FileUp aria-hidden className="h-9 w-9 text-[#0b5f88]" />
              <p className="font-semibold">{over ? "Let go to check the file" : "Drop your CSV file here"}</p>
              <input ref={picker} type="file" accept=".csv,text/csv" aria-label="CSV file" className="sr-only" tabIndex={-1} onChange={(event) => { void check(event.target.files?.[0]); event.target.value = ""; }} />
              <button type="button" onClick={() => picker.current?.click()} className={button}>Choose a file</button>
              <p className="quiet text-sm">It is only checked. Nothing is saved yet.</p>
            </div>
            <div className="text-sm leading-relaxed">
              <h3 className="text-base font-semibold">What the file needs</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>These columns: {["property_name", "channel", "guest_name", "check_in", "check_out"].map((name) => <code key={name} className="mr-1 inline-block rounded bg-[#0b5f88]/12 px-1.5 font-mono text-[13px]">{name}</code>)}</li>
                <li>If you like, also: <code className="rounded bg-[#13425f]/10 px-1.5 font-mono text-[13px]">gross</code> (total price) and <code className="rounded bg-[#13425f]/10 px-1.5 font-mono text-[13px]">fees</code> (paid to the booking site)</li>
                <li>Dates like <code className="font-mono text-[13px]">2027-01-31</code></li>
                <li>Names of homes as in your list: {homes.slice(0, 6).map((home) => home.name).join(", ")}{homes.length > 6 ? " and others" : ""}</li>
              </ul>
              <button type="button" onClick={showExample} className={`${second} mt-4`}>Show me an example</button>
            </div>
          </div>
        )}

        {/* the check */}
        {tab === "csv" && chosen && (
          <div>
            <p className="mb-4"><strong className="font-semibold">{chosen.name}</strong>: {count(chosen.rows.length, "row")}. Nothing is saved yet.</p>
            <ImportCheck rows={chosen.rows} />
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" onClick={saveFile} disabled={readOnly || busy || !chosen.file || good === 0} className={button}>{busy ? "Adding…" : `Add ${count(good, "booking")}`}</button>
              <button type="button" onClick={clear} disabled={busy} className={second}>Choose another file</button>
              {!readOnly && !chosen.file && <span className="quiet text-sm">The example can&apos;t be added.</span>}
            </div>
          </div>
        )}

        {/* Google Sheet */}
        {tab === "sheets" && (
          <form onSubmit={saveSheet}>
            <fieldset disabled={readOnly || busy} className="disabled:opacity-60">
              <label htmlFor="sheet-link" className="font-semibold">Link to your Google Sheet</label>
              <ul className="mb-3 mt-1 list-disc pl-5 text-sm leading-relaxed">
                <li>Share the sheet with the StayOps service account first.</li>
                <li>Use the same columns as in the CSV file.</li>
              </ul>
              <div className="flex flex-wrap gap-3">
                <span className="relative min-w-60 grow">
                  <Link2 aria-hidden className="quiet absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                  <input id="sheet-link" name="sheetUrl" type="url" required placeholder="https://docs.google.com/spreadsheets/d/…" className="h-11 w-full rounded-lg border border-[#13425f]/40 bg-white/70 pl-9 pr-3 text-sm placeholder:text-[#4b5d70]" />
                </span>
                <button type="submit" className={button}>{busy ? "Adding…" : "Add bookings from this sheet"}</button>
              </div>
            </fieldset>
          </form>
        )}

        {/* saved, or not */}
        <div aria-live="polite">
          {error && <p className="mt-5 rounded-lg border-l-4 border-[#b01e60] bg-[#b01e60]/10 px-4 py-3 text-sm">{error}</p>}
          {result && (
            <div className="mt-5 rounded-lg border-l-4 border-[#0b6b4b] bg-[#0b6b4b]/10 px-4 py-3 text-sm leading-relaxed">
              <p className="text-base font-semibold">{count(result.inserted, "new booking")} added</p>
              <ul className="list-disc pl-5">
                {result.skipped > 0 && <li>{result.skipped} skipped, because they were already here</li>}
                {result.flagsCreated > 0 && <li>{result.flagsCreated} new conflicts or empty nights found</li>}
                {result.errors.map((problem) => <li key={problem}>{problem}</li>)}
              </ul>
            </div>
          )}
        </div>

        {/* who can see it */}
        <ul className="mt-5 list-disc space-y-1 border-t border-[#13425f]/15 pl-5 pt-4 text-sm leading-relaxed">
          {readOnly ? <><li>In the demo you can check a file, but not add it.</li><li>The check runs in your browser. Your file is not sent anywhere.</li></> : <>
            <li>Visitors of the public demo can see every booking in this list. Don&apos;t add real guests.</li>
            <li>After you add bookings, the demo stops renewing its dates every Monday.</li></>}
        </ul>
      </div>
    </div>
  );
}
