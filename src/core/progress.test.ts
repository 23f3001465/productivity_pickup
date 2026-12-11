import { describe, expect, it } from "vitest";
import { digest, digestMarkdown } from "./progress";
import { newThread, type Note } from "./types";

describe("digest", () => {
  it("summarises insights per thread for the week", () => {
    const now = Date.now();
    const th = { ...newThread("System design"), state: "Designing the chat fan-out" };
    const n = (learned: string, at = now, minutes = 20): Note => ({ id: learned + at, threadId: th.id, at, text: "x", kind: "done", minutes, step: "", size: "step", learned });
    const ds = digest([th], [n("Push beats pull for small groups"), n("Ruled out: one queue per user"), n("old", now - 30 * 864e5)], 7, now);
    expect(ds).toHaveLength(1);
    expect(ds[0]!.minutes).toBe(40);
    expect(ds[0]!.deadEnds).toBe(1);
    const md = digestMarkdown(ds);
    expect(md).toContain("### System design");
    expect(md).toContain("- Push beats pull for small groups");
    expect(md).not.toContain("old");
    expect(md).toContain("Designing the chat fan-out");
  });
  it("handles an empty week", () => {
    expect(digestMarkdown([])).toMatch(/Nothing logged/);
  });
});
