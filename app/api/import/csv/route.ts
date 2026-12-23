// ── CSV import route ───────────────────────────────────────
import { NextResponse } from "next/server";           // Next.js response helper
import { requireWriter } from "@/lib/auth/require-user";                 // sign-in check
import { createDb } from "@/db/index";                // DB factory
import { processImportRows } from "@/lib/import-pipeline"; // shared pipeline
import { readCsv } from "@/lib/import-rows";          // reads the file, same as in the form

export async function POST(request: Request) {
  const guard = await requireWriter();                                   // who is asking?
  if ("response" in guard) return guard.response;                        // refuse before reading, writing or spending

  try {
    // Parse multipart form data to extract the uploaded file
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Choose a CSV file first." }, { status: 400 });
    }

    const text = await file.text();                    // read file bytes as UTF-8 string

    const { rows, error } = readCsv(text);             // rows, or what is wrong with the file
    if (error) return NextResponse.json({ error }, { status: 400 });

    const db = createDb();
    const result = await processImportRows(rows, db);  // dedup, insert, reconcile

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("[import/csv] error:", err);
    return NextResponse.json(
      { error: "The bookings could not be added. Please try again.", detail: String(err) },
      { status: 500 }
    );
  }
}
