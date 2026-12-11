import type { Brief, Note, Settings, Thread } from "../core/types";
import { heuristicBrief } from "../core/heuristic";
import { AIError, complete } from "./anthropic";
import { buildPrompt, SYSTEM } from "./prompt";
import { extractJson, toBrief } from "./parse";

export interface ThinkResult {
  brief: Brief;
  source: "ai" | "offline";
  error?: AIError;
}

/**
 * Turn a new note into a brief. Uses Claude when the user has added a key,
 * and always falls back to the offline heuristic so nothing is ever lost.
 */
export async function think(
  thread: Thread,
  note: Note,
  history: Note[],
  settings: Settings,
): Promise<ThinkResult> {
  const offline = heuristicBrief(thread, note, history);
  if (!settings.apiKey) return { brief: offline, source: "offline" };
  try {
    const text = await complete({
      apiKey: settings.apiKey,
      model: settings.model,
      system: SYSTEM,
      prompt: buildPrompt(thread, note, history),
    });
    const brief = toBrief(extractJson(text), { state: offline.state, steps: offline.steps });
    return { brief, source: "ai" };
  } catch (e) {
    const error = e instanceof AIError ? e : new AIError("The AI reply couldn't be read.", "bad_reply");
    return { brief: offline, source: "offline", error };
  }
}

/** Cheap check used by Settings → "Test key". */
export async function testKey(settings: Settings): Promise<void> {
  await complete({
    apiKey: settings.apiKey,
    model: settings.model,
    system: "Reply with the single word: ok",
    prompt: "ping",
    maxTokens: 5,
    timeoutMs: 15000,
  });
}
