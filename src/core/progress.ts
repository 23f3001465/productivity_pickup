import type { Note, Thread } from "./types";
import { notesOf } from "./engine";

const DAY = 864e5;

export interface ThreadDigest {
  thread: Thread;
  notes: number;
  minutes: number;
  insights: { at: number; text: string }[];
  deadEnds: number;
}

/** What actually changed in the last `days` days, per thread. Understanding, not ticks. */
export function digest(threads: Thread[], notes: Note[], days = 7, now = Date.now()): ThreadDigest[] {
  const since = now - days * DAY;
  return threads
    .filter((t) => !t.archived)
    .map((thread) => {
      const recent = notesOf(notes, thread.id).filter((n) => n.at >= since);
      return {
        thread,
        notes: recent.length,
        minutes: Math.round(recent.reduce((s, n) => s + n.minutes, 0)),
        insights: recent.filter((n) => n.learned).map((n) => ({ at: n.at, text: n.learned })),
        deadEnds: recent.filter((n) => /ruled out|doesn'?t work|didn'?t work|dead end/i.test(n.learned)).length,
      };
    })
    .filter((d) => d.notes > 0);
}

/** A shareable Markdown summary for a manager, mentor, team or your future self. */
export function digestMarkdown(ds: ThreadDigest[], days = 7): string {
  if (!ds.length) return `Nothing logged in the last ${days} days yet.`;
  const out = [`## What moved in the last ${days} days`, ""];
  for (const d of ds) {
    const meta = [`${d.notes} ${d.notes === 1 ? "note" : "notes"}`];
    if (d.minutes) meta.push(`${d.minutes} focused min`);
    out.push(`### ${d.thread.title}`, `_${meta.join(" · ")}_`, "");
    if (d.insights.length) for (const i of d.insights) out.push(`- ${i.text}`);
    else out.push("- Kept the thread alive");
    if (d.thread.state) out.push("", `**Where it stands:** ${d.thread.state}`);
    if (d.thread.question) out.push(`**Open question:** ${d.thread.question}`);
    out.push("");
  }
  return out.join("\n").trimEnd() + "\n";
}
