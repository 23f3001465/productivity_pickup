import type { Brief, Steps } from "../core/types";

const str = (v: unknown, max = 400): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Pull the first JSON object out of a model reply (tolerates code fences and chatter). */
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object in reply");
  return JSON.parse(text.slice(start, end + 1));
}

/**
 * Validate a model reply into a Brief. Anything missing or malformed falls back to
 * the previous values, so a bad reply can never wipe out the user's thread.
 */
export function toBrief(raw: unknown, prev: { state: string; steps: Steps }): Brief {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const stuck = r.stuck === true;
  return {
    state: str(r.state) || prev.state,
    steps: {
      tiny: str(r.tiny, 200) || prev.steps.tiny,
      step: str(r.step, 200) || prev.steps.step,
      deep: str(r.deep, 200) || prev.steps.deep,
    },
    question: str(r.question, 200),
    recall: str(r.recall, 200),
    learned: str(r.learned, 200),
    stuck,
    unstick: stuck ? str(r.unstick, 200) : "",
  };
}
