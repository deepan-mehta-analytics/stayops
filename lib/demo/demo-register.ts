// ── Register of a demo visitor ────────────────────────────
// Demo visitors change nothing in the database. Their decisions stay in this browser tab.
import { useMemo, useSyncExternalStore } from "react";                   // reads outside of React
import type { RegisterEntry } from "@/lib/conflict-register";            // one line

const KEY = "stayops-demo-register";                                     // where the tab keeps it
const CHANGED = "stayops-demo-register-changed";                         // tells the page to look again

const read = () => { try { return sessionStorage.getItem(KEY) ?? "[]"; } catch { return "[]"; } }; // storage may be blocked
const watch = (look: () => void) => { window.addEventListener(CHANGED, look); return () => window.removeEventListener(CHANGED, look); };

export function addDemoEntry(entry: Omit<RegisterEntry, "id" | "createdAt">) {
  const line: RegisterEntry = { ...entry, id: crypto.randomUUID(), createdAt: new Date().toISOString() }; // now
  try { sessionStorage.setItem(KEY, JSON.stringify([line, ...JSON.parse(read())])); } catch { /* storage is blocked: nothing to keep */ }
  window.dispatchEvent(new Event(CHANGED));
}

export function useDemoRegister(): RegisterEntry[] {
  const text = useSyncExternalStore(watch, read, () => "[]");            // empty on the server
  return useMemo(() => JSON.parse(text) as RegisterEntry[], [text]);     // newest first
}
