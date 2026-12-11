import { describe, expect, it } from "vitest";
import { extractJson, toBrief } from "./parse";
import { buildPrompt } from "./prompt";
import { newThread } from "../core/types";

const prev = { state: "old state", steps: { tiny: "t0", step: "s0", deep: "d0" } };

describe("parse", () => {
  it("extracts JSON from fenced or chatty replies", () => {
    expect(extractJson('Sure!\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(() => extractJson("no json here")).toThrow();
  });

  it("keeps previous values when fields are missing or wrong type", () => {
    const b = toBrief({ state: "", tiny: 5, step: "new step", stuck: "yes", unstick: "x" }, prev);
    expect(b.state).toBe("old state");
    expect(b.steps).toEqual({ tiny: "t0", step: "new step", deep: "d0" });
    expect(b.stuck).toBe(false);
    expect(b.unstick).toBe("");
  });

  it("survives garbage", () => {
    expect(toBrief(null, prev).state).toBe("old state");
  });
});

describe("prompt", () => {
  it("includes the thread, history and what was just done", () => {
    const th = { ...newThread("Learn Rust", "ship a CLI"), state: "on chapter 4" };
    const p = buildPrompt(th, { id: "n", threadId: th.id, at: Date.now(), text: "borrow checker!!", kind: "done", minutes: 31, step: "read ch4", size: "step", learned: "" }, []);
    expect(p).toContain("Learn Rust");
    expect(p).toContain("ship a CLI");
    expect(p).toContain("just finished: read ch4 (31 min)");
    expect(p).toContain("borrow checker!!");
  });
});
