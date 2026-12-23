// ── Recorded AI analyses for demo visitors ────────────────
// Demo visitors never start a live (paid) analysis. They see a recorded run, and are told so.
import type { StreamEvent } from "@/lib/ai-agent";                       // same events as a live run

export type RecordingFile = { byType: Record<string, StreamEvent[]>; exact: Record<string, StreamEvent[]> }; // one example per type, and runs of one exact conflict

export const PREPARED = "Prepared example: this suggestion follows fixed rules. No AI was asked."; // shown when no real answer is recorded

const TYPE_NAMES: Record<string, string> = {                             // words for the label
  duplicate: "another booking that was entered twice",
  double_book: "another double booking",
  gap: "other empty nights",
  price_mismatch: "another unusual price",
};

export function exactRecordingKey(flagType: string, guestNames: string[]): string {
  return `${flagType}|${[...guestNames].sort().join("|")}`;              // same key in any order
}

export function findRecording(file: RecordingFile, flagType: string, exactKey: string | null): { events: StreamEvent[]; label: string } | null {
  const exact = exactKey ? file.exact[exactKey] : undefined;             // this very conflict
  if (exact) return { events: exact, label: "Recorded answer: this is what the real AI said about this conflict." };
  const example = file.byType[flagType];                                 // another conflict of the same type
  if (example) return { events: example, label: `Recorded example: this is what the real AI said about ${TYPE_NAMES[flagType] ?? "a similar conflict"}.` };
  return null;                                                           // nothing recorded: the page says so
}

export function replayStream(events: StreamEvent[], delayMs = 40): ReadableStream<string> {
  let next = 0;                                                          // position in the recording
  return new ReadableStream<string>({
    async pull(controller) {                                             // asked for more, stops when the visitor leaves
      if (next === events.length) return controller.close();             // finished
      const event = events[next++];                                      // the next event
      if (event.type === "text") await new Promise((resolve) => setTimeout(resolve, delayMs)); // speed of a live answer
      controller.enqueue(JSON.stringify(event) + "\n");                  // one event on each line
    },
  });
}
