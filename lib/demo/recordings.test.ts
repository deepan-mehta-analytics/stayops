// ── Tests: demo visitors get recordings, never a live run ─
import { vi, describe, it, expect } from "vitest";                       // test primitives

vi.mock("@/lib/ai-agent", () => ({ streamAnalysis: vi.fn() }));          // a live run would cost money
vi.mock("@/lib/conflict-register", () => ({ getConflictBookings: vi.fn(async () => []) })); // no bookings needed
vi.mock("@/lib/auth/require-user", async (original) => ({ ...(await original<object>()), requireUser: vi.fn() })); // tests decide who is asking
vi.mock("@/db/index", () => ({ createDb: vi.fn() }));                    // tests decide what is stored

import { POST } from "@/app/api/ai/analyze/route";                       // the route
import { createDb, type Db } from "@/db/index";                          // mocked database
import { streamAnalysis, type StreamEvent } from "@/lib/ai-agent";       // mocked AI
import { requireUser } from "@/lib/auth/require-user";                   // mocked check
import { exactRecordingKey, findRecording, PREPARED, replayStream, type RecordingFile } from "@/lib/demo/recordings"; // code under test

const run: StreamEvent[] = [{ type: "text", content: "Both guests overlap." }, { type: "proposal", action: "Call the owner", confidence: 65, reasoningSummary: "Overlap" }, { type: "done" }]; // made-up test events
const file: RecordingFile = { byType: { double_book: run }, exact: { "double_book|Carol|David": [{ type: "done" }] } }; // one of each

const flagStored = (type: string) => vi.mocked(createDb).mockReturnValue({ // a database holding one conflict
  select: () => ({ from: () => ({ where: () => Object.assign(Promise.resolve([{ guestName: "Carol" }]), { limit: async () => [{ id: "f1", type, reason: null, bookingIds: ["b1"] }] }) }) }),
} as unknown as Db);
const ask = () => POST(new Request("http://localhost/api/ai/analyze", { method: "POST", body: JSON.stringify({ flagId: "00000000-0000-4000-8000-000000000000" }) })); // press Analyze

describe("recordings", () => {
  it("prefers the exact recording over the type example", () => {
    const found = findRecording(file, "double_book", exactRecordingKey("double_book", ["David", "Carol"])); // names in another order
    expect(found).toEqual({ events: [{ type: "done" }], label: "Recorded answer: this is what the real AI said about this conflict." });
  });

  it("falls back to the type example and says it is an example", () => {
    expect(findRecording(file, "double_book", "double_book|Someone")?.label).toBe("Recorded example: this is what the real AI said about another double booking.");
  });

  it("finds nothing for a type without a recording", () => {
    expect(findRecording(file, "gap", null)).toBeNull();                 // never invent one
  });

  it("replays every event, one on each line, ending with done", async () => {
    const lines = (await new Response(replayStream(run, 0).pipeThrough(new TextEncoderStream())).text()).trim().split("\n"); // read it all
    expect(lines.map((line) => JSON.parse(line))).toEqual(run);          // nothing lost or changed
  });
});

describe("analyze route", () => {
  it("never starts a live run for a demo visitor", async () => {
    vi.mocked(requireUser).mockResolvedValue({ user: { id: "demo", email: null, isDemo: true } }); // demo visitor
    flagStored("unknown_type");                                          // nothing recorded for this
    const events = (await (await ask()).text()).trim().split("\n").map((line) => JSON.parse(line)); // what the panel receives
    expect(events).toEqual([{ type: "label", text: PREPARED }, { type: "done" }]); // an honest message
    expect(streamAnalysis).not.toHaveBeenCalled();                       // nothing spent
  });

  it("still runs live for a real account", async () => {
    vi.mocked(requireUser).mockResolvedValue({ user: { id: "u1", email: "owner@example.invalid", isDemo: false } }); // real account
    flagStored("double_book");                                           // a conflict
    vi.mocked(streamAnalysis).mockResolvedValue(replayStream([{ type: "done" }], 0)); // pretend answer
    expect((await ask()).status).toBe(200);                              // answered
    expect(streamAnalysis).toHaveBeenCalledOnce();                       // by the live agent
  });

  it("refuses a request without a valid conflict id", async () => {
    vi.mocked(requireUser).mockResolvedValue({ user: { id: "u1", email: null, isDemo: false } }); // signed in
    for (const body of ["", "{}", '{"flagId":"x"}']) {                   // empty, missing, wrong
      expect((await POST(new Request("http://localhost", { method: "POST", body }))).status).toBe(400); // clear refusal
    }
  });
});
