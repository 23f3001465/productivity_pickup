import type { Note, Thread } from "../core/types";

const fmt = (ts: number) =>
  new Date(ts).toLocaleString("en", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export const SYSTEM = `You help one person keep the thread of deep work while their day is full of routines and interruptions. They get unpredictable gaps of 5 to 60+ minutes. From their messy notes you write what they need to resume cold, plus next steps in three sizes. You are concrete, brief and use their own words. You never give generic productivity advice. You reply with a single JSON object and nothing else.`;

export function buildPrompt(thread: Thread, note: Note, history: Note[]): string {
  const hist = history
    .slice(-6)
    .map((n) => `- ${fmt(n.at)}${n.kind !== "park" ? ` (${n.kind})` : ""}: ${n.text}`)
    .join("\n");

  const did = note.step
    ? `They ${note.kind === "done" ? "just finished" : "were interrupted while doing"}: ${note.step} (${Math.round(note.minutes)} min)\n`
    : "";

  return `Thread: ${thread.title}
What "better" means to them: ${thread.why || "(not given)"}
Previous "where I am": ${thread.state || "(none)"}
Previous steps: tiny=${thread.steps.tiny || "-"} | step=${thread.steps.step || "-"} | deep=${thread.steps.deep || "-"}
Earlier notes, oldest first:
${hist || "(none)"}
${did}New note: ${note.text}

Return a JSON object with exactly these keys:
"state": 1-2 sentences in second person saying exactly where they stopped and what they were thinking, concrete enough to resume with no warm-up.
"tiny": a step for about 5 minutes needing no setup (reread X, sketch Y, answer one question).
"step": the next step for about 25 minutes.
"deep": the next step for 60+ minutes that most moves the real goal.
"question": the single open question they are carrying, or "".
"recall": a one-line question they answer from memory in 30 seconds before starting, to load the context back into their head (about what they did last time, not trivia), or "".
"learned": one short line on what they now understand, built, or ruled out because of this note (dead ends count), or "" if nothing new.
"stuck": true only if the notes show them circling the same obstacle across 3 or more notes, else false.
"unstick": if stuck, one genuinely different approach to try, else "".
Every step starts with a verb, is under 20 words, uses their terms and is specific.`;
}
