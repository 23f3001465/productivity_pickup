import { afterEach, describe, expect, it, vi } from "vitest";
import { think } from "./brain";
import { emptyData, newThread, type Note } from "../core/types";

const thread = newThread("Learn Rust");
const note: Note = { id: "n", threadId: thread.id, at: Date.now(), text: "borrow error on line 42. next: collect indices first", kind: "park", minutes: 0, step: "", size: "", learned: "" };
const settings = { ...emptyData().settings, apiKey: "sk-test" };

const reply = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

afterEach(() => vi.unstubAllGlobals());

describe("think", () => {
  it("uses the offline brain when there is no key, without calling the network", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    const r = await think(thread, note, [], { ...settings, apiKey: "" });
    expect(r.source).toBe("offline");
    expect(f).not.toHaveBeenCalled();
    expect(r.brief.steps.step).toMatch(/collect indices first/i);
  });

  it("calls the Messages API with the key and parses the brief", async () => {
    const f = reply(200, { content: [{ type: "text", text: '{"state":"S","tiny":"T","step":"P","deep":"D","question":"","recall":"R","learned":"L","stuck":false,"unstick":""}' }] });
    vi.stubGlobal("fetch", f);
    const r = await think(thread, note, [], settings);
    expect(r.source).toBe("ai");
    expect(r.brief).toMatchObject({ state: "S", steps: { tiny: "T", step: "P", deep: "D" }, recall: "R", learned: "L" });
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect((init as RequestInit).headers).toMatchObject({ "x-api-key": "sk-test", "anthropic-version": "2023-06-01" });
    expect(JSON.parse((init as RequestInit).body as string).model).toBe(settings.model);
  });

  it("falls back to offline with a clear error on a rejected key", async () => {
    vi.stubGlobal("fetch", reply(401, { error: {} }));
    const r = await think(thread, note, [], settings);
    expect(r.source).toBe("offline");
    expect(r.error?.kind).toBe("auth");
    expect(r.brief.state).not.toBe("");
  });

  it("falls back when the reply is not JSON", async () => {
    vi.stubGlobal("fetch", reply(200, { content: [{ type: "text", text: "Sorry, I can't." }] }));
    const r = await think(thread, note, [], settings);
    expect(r.source).toBe("offline");
    expect(r.error?.kind).toBe("bad_reply");
  });
});
