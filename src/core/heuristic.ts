import type { Brief, Note, Thread } from "./types";

/**
 * Offline brain: turns a messy note into a usable brief with no AI at all.
 * It is deliberately simple and predictable. The AI brain improves on it, but
 * Pickup must stay useful without a network or an API key.
 */

const NEXT = /\b(next|then|tomorrow|todo|to do|try|need to|should|gonna|going to|plan to|want to|will)\b/i;
const LEARNED = /\b(learn(t|ed)|reali[sz]ed|figured|understand|works now|got it|turns out|found that|so it's|because|ruled out|doesn'?t work|didn'?t work)\b/i;

export function sentences(text: string): string[] {
  return text
    .replace(/[ \t]+/g, " ")
    .split(/(?<=[.!?])\s+|\n+|;\s*|\s+-\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

const cap = (s: string): string => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const clip = (s: string, n: number): string => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const LEAD = /^(and |so |then |next,? |next i'?ll |i'?ll |i need to |need to |i should |should |i want to |gonna |i'?m going to |try to |todo:? )/i;
function stripLead(s: string): string {
  let prev = "";
  while (prev !== s) {
    prev = s;
    s = s.replace(LEAD, "");
  }
  return s;
}

export function heuristicBrief(thread: Thread, note: Note, history: Note[]): Brief {
  const parts = sentences(note.text);
  const nextIdx = parts.findIndex((s) => NEXT.test(s));
  const next = nextIdx >= 0 ? parts[nextIdx]! : "";
  const question = parts.find((s) => s.endsWith("?")) ?? "";
  const learned = parts.find((s) => LEARNED.test(s) && s !== next) ?? "";
  const stateParts = parts.filter((s) => s !== next).slice(0, 2);

  const steps = { ...thread.steps };
  if (note.kind === "done" && note.size) steps[note.size] = "";
  if (next) steps.step = clip(cap(stripLead(next)), 140);
  if (!steps.tiny) {
    steps.tiny = question
      ? `Spend five minutes on: ${clip(question, 110)}`
      : "Reread your last note and write the one next thing to try.";
  }

  // Stuck: the same question (or near-identical note opening) across the last 3 notes.
  const recent = [...history.slice(-2), note];
  const key = (n: Note) => sentences(n.text)[0]?.toLowerCase().slice(0, 40) ?? "";
  const stuck =
    recent.length >= 3 && new Set(recent.map(key)).size === 1 && key(note).length > 0;

  return {
    state: clip(stateParts.join(" ") || note.text.trim(), 300),
    steps,
    question: clip(question, 200),
    recall: question ? `Before you start: what's your best guess at "${clip(question, 90)}"` : "",
    learned: clip(learned, 160),
    stuck,
    unstick: stuck ? "Explain the problem out loud in three sentences, then try the smallest version of it." : "",
  };
}
