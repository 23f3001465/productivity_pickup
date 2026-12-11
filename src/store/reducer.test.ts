import { describe, expect, it } from "vitest";
import { migrate, reducer } from "./reducer";
import { emptyData, newThread, type Note } from "../core/types";

const note = (threadId: string, over: Partial<Note> = {}): Note => ({
  id: "n" + Math.random(), threadId, at: 1000, text: "x", kind: "park", minutes: 0, step: "", size: "", learned: "", ...over,
});

describe("reducer", () => {
  it("keeps a single main focus", () => {
    let d = emptyData();
    const a = newThread("a", "", "", true), b = newThread("b", "", "", true);
    d = reducer(reducer(d, { type: "addThread", thread: a }), { type: "addThread", thread: b });
    expect(d.threads.filter((t) => t.focus).map((t) => t.title)).toEqual(["b"]);
    d = reducer(d, { type: "updateThread", id: a.id, patch: { focus: true } });
    expect(d.threads.filter((t) => t.focus).map((t) => t.title)).toEqual(["a"]);
  });

  it("a finished session updates pace, clears the step and ends the session", () => {
    const th = { ...newThread("a"), steps: { tiny: "t", step: "s", deep: "d" } };
    let d = reducer(emptyData(), { type: "addThread", thread: th });
    d = reducer(d, { type: "startSession", session: { threadId: th.id, size: "step", step: "s", windowMin: 30, startedAt: 0 } });
    d = reducer(d, { type: "addNote", note: note(th.id, { kind: "done", minutes: 50, size: "step", at: 5000 }) });
    const t = d.threads[0]!;
    expect(t.pace).toBe(1.3);
    expect(t.steps.step).toBe("");
    expect(t.sessions).toBe(1);
    expect(t.lastTouchedAt).toBe(5000);
    expect(d.session).toBeNull();
  });

  it("a quick park note does not end a running session", () => {
    const th = newThread("a");
    let d = reducer(emptyData(), { type: "addThread", thread: th });
    d = reducer(d, { type: "startSession", session: { threadId: th.id, size: "tiny", step: "x", windowMin: 5, startedAt: 0 } });
    d = reducer(d, { type: "addNote", note: note(th.id) });
    expect(d.session).not.toBeNull();
  });

  it("deleting a thread removes its notes and session", () => {
    const th = newThread("a");
    let d = reducer(emptyData(), { type: "addThread", thread: th });
    d = reducer(d, { type: "addNote", note: note(th.id) });
    d = reducer(d, { type: "deleteThread", id: th.id });
    expect(d.notes).toHaveLength(0);
  });

  it("applies a brief to the thread and the note", () => {
    const th = newThread("a");
    const n = note(th.id);
    let d = reducer(reducer(emptyData(), { type: "addThread", thread: th }), { type: "addNote", note: n });
    d = reducer(d, { type: "applyBrief", threadId: th.id, noteId: n.id, brief: { state: "S", steps: { tiny: "1", step: "2", deep: "3" }, question: "Q", recall: "R", learned: "L", stuck: false, unstick: "" } });
    expect(d.threads[0]!.state).toBe("S");
    expect(d.notes[0]!.learned).toBe("L");
  });
});

describe("migrate", () => {
  it("repairs partial or foreign data without throwing", () => {
    expect(migrate("nonsense").threads).toEqual([]);
    const d = migrate({ threads: [{ id: "1", title: "T", steps: { tiny: "x" } }, { nope: true }], notes: [{ id: "n", threadId: "zzz" }] });
    expect(d.threads).toHaveLength(1);
    expect(d.threads[0]!.steps).toEqual({ tiny: "x", step: "", deep: "" });
    expect(d.threads[0]!.pace).toBe(1);
    expect(d.notes).toHaveLength(0);
  });
});
