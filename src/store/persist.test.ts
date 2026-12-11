import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { exportJson, importJson, loadData, saveData } from "./persist";
import { emptyData, newThread } from "../core/types";

describe("persist", () => {
  it("round-trips through IndexedDB", async () => {
    const d = { ...emptyData(), threads: [newThread("Keep me")] };
    await saveData(d);
    const back = await loadData();
    expect(back.threads[0]!.title).toBe("Keep me");
  });

  it("never exports the API key, and keeps the current key on import", () => {
    const d = { ...emptyData(), threads: [newThread("x")], settings: { ...emptyData().settings, apiKey: "sk-secret" } };
    const json = exportJson(d);
    expect(json).not.toContain("sk-secret");
    const back = importJson(json, { ...d.settings, apiKey: "sk-mine" });
    expect(back.settings.apiKey).toBe("sk-mine");
    expect(() => importJson("{}", d.settings)).toThrow(/no Pickup threads/);
  });
});
