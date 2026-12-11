import { SIZES, type Note, type Size, type Thread } from "./types";

const DAY = 864e5;

/** The time windows offered on the home screen. */
export const WINDOWS = [
  { min: 5, label: "quick gap" },
  { min: 15, label: "short slot" },
  { min: 30, label: "real session" },
  { min: 60, label: "deep block" },
] as const;

export const daysSince = (ts: number, now = Date.now()): number =>
  ts ? (now - ts) / DAY : Infinity;

/**
 * Warmth of a thread: 1 right after you touched it, halving every 3 days.
 * Untouched threads start at 0.5 so a brand new thread isn't treated as "cold".
 */
export function warmth(t: Thread, now = Date.now()): number {
  if (!t.lastTouchedAt) return 0.5;
  return Math.pow(0.5, daysSince(t.lastTouchedAt, now) / 3);
}

export type Temp = "warm" | "cooling" | "cold" | "new";
export function temperature(t: Thread, now = Date.now()): Temp {
  if (!t.lastTouchedAt) return "new";
  const w = warmth(t, now);
  return w > 0.6 ? "warm" : w > 0.3 ? "cooling" : "cold";
}

/**
 * Which step size fits a time window for this thread.
 * The window is divided by the thread's learned pace (so slow areas get smaller steps)
 * and halved when energy is low.
 */
export function sizeFor(windowMin: number, pace = 1, lowEnergy = false): Size {
  let effective = windowMin / Math.max(0.5, pace);
  if (lowEnergy) effective /= 2;
  if (effective < 12) return "tiny";
  if (effective < 45) return "step";
  return "deep";
}

export const RE_ENTRY_STEP = "Reread where you left off, then write down the one next thing to try.";

/** The best available step for a size, falling back to nearby sizes. */
export function stepFor(t: Thread, size: Size): { size: Size; text: string } {
  const order: Record<Size, Size[]> = {
    tiny: ["tiny", "step"],
    step: ["step", "tiny"],
    deep: ["deep", "step", "tiny"],
  };
  for (const k of order[size]) if (t.steps[k]) return { size: k, text: t.steps[k] };
  return { size: "tiny", text: RE_ENTRY_STEP };
}

/**
 * Order threads by what deserves this gap.
 * Focus thread first, then threads going cold, with a nudge toward stuck threads
 * in short gaps (short gaps are good for thinking, not doing). Something you touched
 * in the last hour is pushed back so you don't loop on one thread all day.
 */
export function rank(threads: Thread[], windowMin: number | null, now = Date.now()): Thread[] {
  return threads
    .filter((t) => !t.archived)
    .map((t) => {
      let score = t.focus ? 4 : 0;
      score += (1 - warmth(t, now)) * 4;
      if (t.stuck && windowMin !== null && windowMin <= 15) score += 1;
      if (t.lastTouchedAt && now - t.lastTouchedAt < DAY / 24) score -= 0.8;
      return { t, score };
    })
    .sort((a, b) => b.score - a.score || a.t.createdAt - b.t.createdAt)
    .map((x) => x.t);
}

/** Plain-language reasons for a pick, so the choice never feels arbitrary. */
export function reasons(t: Thread, size: Size, lowEnergy: boolean, now = Date.now()): string[] {
  const r: string[] = [];
  const d = daysSince(t.lastTouchedAt, now);
  if (t.focus) r.push("Your main focus");
  if (t.lastTouchedAt && d >= 3) r.push(`untouched for ${Math.floor(d)} days, before it goes cold`);
  if (t.pace > 1.2) r.push(`sized down: steps here take you ${t.pace.toFixed(1)}× longer`);
  if (lowEnergy) r.push("low energy, so a lighter step");
  if (t.stuck && size === "tiny") r.push("short gaps are good for thinking about where you're stuck");
  return r;
}

/** Exponential moving average of real/planned time, clamped to a sane range. */
export function updatePace(pace: number, actualMin: number, plannedMin: number): number {
  if (actualMin < 1 || plannedMin <= 0) return pace;
  const ratio = actualMin / plannedMin;
  const next = 0.7 * pace + 0.3 * ratio;
  return Math.round(Math.min(3, Math.max(0.5, next)) * 100) / 100;
}

export const plannedMinutes = (size: Size): number => SIZES[size].minutes;

/** Notes for one thread, oldest first. */
export const notesOf = (notes: Note[], threadId: string): Note[] =>
  notes.filter((n) => n.threadId === threadId).sort((a, b) => a.at - b.at);

/** Activity per day for the last `days` days (index 0 = oldest), in focused minutes (+1 per note). */
export function activity(notes: Note[], threadId: string, days = 14, now = Date.now()): number[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const origin = start.getTime() - (days - 1) * DAY;
  const out = new Array<number>(days).fill(0);
  for (const n of notes) {
    if (n.threadId !== threadId || n.at < origin) continue;
    const i = Math.floor((n.at - origin) / DAY);
    if (i >= 0 && i < days) out[i] = (out[i] ?? 0) + Math.max(1, Math.round(n.minutes));
  }
  return out;
}
