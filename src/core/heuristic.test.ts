import { describe, expect, it } from "vitest";
import { heuristicBrief, sentences } from "./heuristic";
import { newThread, type Note } from "./types";

const note = (text: string, over: Partial<Note> = {}): Note => ({
  id: Math.random().toString(), threadId: "t", at: Date.now(), text, kind: "park", minutes: 0, step: "", size: "", learned: "", ...over,
});

describe("heuristicBrief", () => {
  it("splits messy text into sentences", () => {
    expect(sentences("got the API working. next try caching\nwhy is it slow?")).toEqual([
      "got the API working.", "next try caching", "why is it slow?",
    ]);
  });

  it("finds the next step, the open question and what was learned", () => {
    const b = heuristicBrief(newThread("Backend"), note("Turns out the index was missing. Why are writes still slow? Next I'll try batching inserts."), []);
    expect(b.steps.step).toBe("Try batching inserts.");
    expect(b.question).toBe("Why are writes still slow?");
    expect(b.learned).toMatch(/index was missing/);
    expect(b.recall).toMatch(/best guess/);
    expect(b.steps.tiny).toMatch(/Why are writes still slow/);
  });

  it("clears a finished step", () => {
    const th = { ...newThread("x"), steps: { tiny: "a", step: "b", deep: "c" } };
    const b = heuristicBrief(th, note("done with it", { kind: "done", size: "deep" }), []);
    expect(b.steps.deep).toBe("");
  });

  it("flags going in circles when three notes open the same way", () => {
    const hist = [note("Recursion still confusing. tried again"), note("Recursion still confusing. watched a video")];
    const b = heuristicBrief(newThread("DSA"), note("Recursion still confusing. no luck"), hist);
    expect(b.stuck).toBe(true);
    expect(b.unstick).not.toBe("");
  });
});
