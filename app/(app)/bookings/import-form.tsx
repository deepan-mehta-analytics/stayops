"use client";

// ── Import form — CSV and Google Sheets tabs ──────────────
import { useState } from "react";                     // React state for form and feedback

type Tab = "csv" | "sheets";                          // two supported import methods

interface ImportResult {                               // shape returned by both API routes
  inserted:     number;
  skipped:      number;
  errors:       string[];
  flagsCreated: number;
}

export function ImportForm({ readOnly = false }: { readOnly?: boolean }) {
  const [activeTab, setActiveTab] = useState<Tab>("csv");      // selected import method
  const [loading, setLoading]     = useState(false);           // request in flight
  const [result, setResult]       = useState<ImportResult | null>(null);
  const [error, setError]         = useState<string | null>(null);

  // Reset feedback when switching tabs
  function switchTab(tab: Tab) {
    setActiveTab(tab);
    setResult(null);
    setError(null);
  }

  // ── CSV submit ─────────────────────────────────────────
  async function handleCsvSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);

    const form = e.currentTarget;
    const file = (form.elements.namedItem("file") as HTMLInputElement).files?.[0];
    if (!file) { setError("Choose a CSV file first."); setLoading(false); return; }

    const body = new FormData();
    body.append("file", file);                         // attach CSV file to multipart request

    const res  = await fetch("/api/import/csv", { method: "POST", body });
    const data = await res.json() as ImportResult & { error?: string };

    if (!res.ok) { setError(data.error ?? "The bookings could not be added. Please try again."); }
    else         { setResult(data); }
    setLoading(false);
  }

  // ── Sheets submit ──────────────────────────────────────
  async function handleSheetsSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);

    const form = e.currentTarget;
    const url  = (form.elements.namedItem("sheetUrl") as HTMLInputElement).value.trim();

    const res  = await fetch("/api/import/sheets", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ url }),                // pass sheet URL to route handler
    });
    const data = await res.json() as ImportResult & { error?: string };

    if (!res.ok) { setError(data.error ?? "The bookings could not be added. Please try again."); }
    else         { setResult(data); }
    setLoading(false);
  }

  return (
    <div className="panel">

      {/* tab bar */}
      <div className="flex border-b border-[#13425f]/15">
        {(["csv", "sheets"] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => switchTab(tab)}
            className={`px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === tab
                ? "border-b-[3px] border-[#0b5f88] text-[#0b5f88] font-semibold"
                : "quiet hover:text-[#0b5f88]"
            }`}
          >
            {tab === "csv" ? "CSV file" : "Google Sheet"}
          </button>
        ))}
      </div>

      <div className="p-6">

        {/* CSV tab */}
        {activeTab === "csv" && (
          <form onSubmit={handleCsvSubmit}>
            <fieldset disabled={readOnly} title={readOnly ? "Switched off in the demo" : undefined} className="flex flex-col gap-4 disabled:opacity-60"> {/* off for demo visitors */}
            <div>
              <label className="block text-sm font-medium mb-1">Choose a CSV file</label>
              <ul className="quiet mb-3 list-disc pl-5 text-sm leading-relaxed">
                <li>Columns it must have: <code className="font-mono">property_name, channel, guest_name, check_in, check_out</code></li>
                <li>Columns you can add: <code className="font-mono">gross</code> (total price) and <code className="font-mono">fees</code> (paid to the booking site)</li>
                <li>Write dates like this: <code className="font-mono">2027-01-31</code></li>
              </ul>
              <input
                name="file"
                type="file"
                accept=".csv"
                required
                className="block w-full text-sm quiet file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-medium file:bg-[#cfdae2] file:text-[#13222e] hover:file:bg-[#bccad5] cursor-pointer"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="self-start rounded-full bg-[#0b5f88] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#084a6b] disabled:opacity-60"
            >
              {loading ? "Adding…" : "Add bookings from this file"}
            </button>
            </fieldset>
          </form>
        )}

        {/* Sheets tab */}
        {activeTab === "sheets" && (
          <form onSubmit={handleSheetsSubmit}>
            <fieldset disabled={readOnly} title={readOnly ? "Switched off in the demo" : undefined} className="flex flex-col gap-4 disabled:opacity-60"> {/* off for demo visitors */}
            <div>
              <label className="block text-sm font-medium mb-1">Link to your Google Sheet</label>
              <ul className="quiet mb-3 list-disc pl-5 text-sm leading-relaxed">
                <li>Share the sheet with the StayOps service account first.</li>
                <li>Use the same columns as in the CSV file.</li>
              </ul>
              <input
                name="sheetUrl"
                type="text"
                required
                placeholder="https://docs.google.com/spreadsheets/d/…"
                className="block w-full rounded-lg border border-[#13425f]/40 bg-white px-3 py-2 text-sm placeholder:text-[#5a6b7d]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="self-start rounded-full bg-[#0b5f88] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#084a6b] disabled:opacity-60"
            >
              {loading ? "Adding…" : "Add bookings from this sheet"}
            </button>
            </fieldset>
          </form>
        )}

        {/* Why it is switched off */}
        {readOnly && <p className="mt-4 text-sm quiet">You can&apos;t add bookings in the demo.</p>}

        {/* one database: visitors of the demo see the same list */}
        {!readOnly && (
          <ul className="mt-5 list-disc space-y-1 pl-5 text-sm leading-relaxed">
            <li>Visitors of the public demo can see every booking in this list. Don&apos;t add real guests.</li>
            <li>After you add bookings, the demo stops renewing its dates every Monday.</li>
          </ul>
        )}

        {/* Error feedback */}
        {error && (
          <div className="mt-4 p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Success feedback */}
        {result && (
          <div className="mt-4 p-3 rounded bg-green-50 border border-green-200 text-sm text-green-900">
            <p className="font-medium">Finished</p>
            <ul className="mt-1 list-disc pl-5 leading-relaxed">
              <li>{result.inserted} new bookings added</li>
              {result.skipped > 0 && <li>{result.skipped} skipped, because they were already here</li>}
              {result.flagsCreated > 0 && <li>{result.flagsCreated} new conflicts or empty nights found</li>}
              {result.errors.length > 0 && <li>{result.errors.length} rows not added:</li>}
            </ul>
            {result.errors.length > 0 && (
              <ul className="mt-1 list-disc pl-10 text-red-700">
                {result.errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
