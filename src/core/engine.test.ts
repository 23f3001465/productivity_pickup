import { describe, expect, it } from "vitest";
import { activity, rank, reasons, sizeFor, stepFor, temperature, updatePace, warmth, RE_ENTRY_STEP } from "./engine";
import { newThread, type Note, type Thread } from "./types";

const DAY = 864e5;
const NOW = new Date("2026-12-10T12:00:00").getTime();
const t = (over: Partial<Thread> = {}): Thread => ({ ...newThread("x"), createdAt: NOW - 10 * DAY, ...over });

describe("sizeFor", () => {
  it("maps windows to sizes", () => {
    expect(sizeFor(5)).toBe("tiny");
    expect(sizeFor(15)).toBe("step");
    expect(sizeFor(30)).toBe("step");
    expect(sizeFor(60)).toBe("deep");
  });
  it("sizes down for slow pace and low energy", () => {
    expect(sizeFor(60, 2)).toBe("step");
    expect(sizeFor(15, 1, true)).toBe("tiny");
  });
  it("clamps very fast pace so 5 minutes never becomes deep work", () => {
    expect(sizeFor(5, 0.1)).toBe("tiny");
  });
});

describe("stepFor", () => {
  it("falls back to nearby sizes, then to a re-entry step", () => {
    expect(stepFor(t({ steps: { tiny: "", step: "S", deep: "" } }), "deep")).toEqual({ size: "step", text: "S" });
    expect(stepFor(t({ steps: { tiny: "T", step: "", deep: "" } }), "step")).toEqual({ size: "tiny", text: "T" });
    expect(stepFor(t(), "tiny").text).toBe(RE_ENTRY_STEP);
  });
});

describe("warmth", () => {
  it("halves every three days", () => {
    expect(warmth(t({ lastTouchedAt: NOW }), NOW)).toBeCloseTo(1);
    expect(warmth(t({ lastTouchedAt: NOW - 3 * DAY }), NOW)).toBeCloseTo(0.5);
    expect(temperature(t({ lastTouchedAt: NOW - 8 * DAY }), NOW)).toBe("cold");
    expect(temperature(t(), NOW)).toBe("new");
  });
});

describe("rank", () => {
  it("puts focus first, then cold threads, and skips archived", () => {
    const warm = t({ id: "warm", lastTouchedAt: NOW - 2 * 36e5 });
    const cold = t({ id: "cold", lastTouchedAt: NOW - 9 * DAY });
    const focus = t({ id: "focus", focus: true, lastTouchedAt: NOW - 2 * 36e5 });
    const gone = t({ id: "gone", archived: true });
    expect(rank([warm, cold, focus, gone], 30, NOW).map((x) => x.id)).toEqual(["focus", "cold", "warm"]);
  });
  it("pushes back a thread touched in the last hour", () => {
    const a = t({ id: "a", lastTouchedAt: NOW - 10 * 6e4 });
    const b = t({ id: "b", lastTouchedAt: NOW - 3 * 36e5 });
    expect(rank([a, b], 30, NOW)[0]!.id).toBe("b");
  });
});

describe("reasons", () => {
  it("explains the pick in plain words", () => {
    const r = reasons(t({ focus: true, pace: 1.6, lastTouchedAt: NOW - 4 * DAY }), "step", true, NOW);
    expect(r.join(" | ")).toMatch(/main focus.*4 days.*1\.6×.*low energy/i);
  });
});

describe("updatePace", () => {
  it("moves toward the real ratio and stays clamped", () => {
    expect(updatePace(1, 50, 25)).toBe(1.3);
    expect(updatePace(1, 0.5, 25)).toBe(1);
    let p = 1;
    for (let i = 0; i < 50; i++) p = updatePace(p, 1000, 5);
    expect(p).toBe(3);
  });
});

describe("activity", () => {
  it("buckets minutes per day", () => {
    const n = (at: number, minutes: number): Note => ({ id: String(at), threadId: "x", at, text: "", kind: "park", minutes, step: "", size: "", learned: "" });
    const a = activity([n(NOW, 20), n(NOW - DAY, 0), n(NOW - 30 * DAY, 99)], "x", 14, NOW);
    expect(a).toHaveLength(14);
    expect(a[13]).toBe(20);
    expect(a[12]).toBe(1);
    expect(a.reduce((s, v) => s + v, 0)).toBe(21);
  });
});
