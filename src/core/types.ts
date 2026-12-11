/** The three step sizes Pickup plans for every thread. */
export type Size = "tiny" | "step" | "deep";

export const SIZES: Record<Size, { label: string; minutes: number; hint: string }> = {
  tiny: { label: "Tiny", minutes: 5, hint: "no setup needed" },
  step: { label: "Next step", minutes: 25, hint: "one solid push" },
  deep: { label: "Deep", minutes: 60, hint: "moves the real goal" },
};

export type Steps = Record<Size, string>;

/** Something the user is going deep on. */
export interface Thread {
  id: string;
  title: string;
  /** What "better" looks like, in the user's words. */
  why: string;
  /** Where they stopped, written so they can resume cold. */
  state: string;
  steps: Steps;
  /** The open question they are carrying. */
  question: string;
  /** A 30-second recall prompt that warms the brain up before a session. */
  recall: string;
  stuck: boolean;
  unstick: string;
  focus: boolean;
  /** Learned ratio of real time to planned time (1 = on estimate). */
  pace: number;
  sessions: number;
  createdAt: number;
  lastTouchedAt: number;
  archived: boolean;
}

export type NoteKind = "park" | "done" | "interrupted";

/** A trace left whenever the user stops: planned or not. */
export interface Note {
  id: string;
  threadId: string;
  at: number;
  text: string;
  kind: NoteKind;
  minutes: number;
  step: string;
  size: Size | "";
  /** What they now understand, built or ruled out. Dead ends count. */
  learned: string;
}

/** A stray thought captured mid-session so it doesn't break focus. */
export interface Stray {
  id: string;
  at: number;
  text: string;
  done: boolean;
}

/** An in-progress focus session (persisted so a refresh doesn't lose it). */
export interface Session {
  threadId: string;
  size: Size;
  step: string;
  windowMin: number;
  startedAt: number;
}

export interface Settings {
  apiKey: string;
  model: string;
  onboarded: boolean;
}

export interface Data {
  version: 1;
  threads: Thread[];
  notes: Note[];
  strays: Stray[];
  session: Session | null;
  settings: Settings;
}

/** What the "brain" (AI or heuristic) produces from a new note. */
export interface Brief {
  state: string;
  steps: Steps;
  question: string;
  recall: string;
  learned: string;
  stuck: boolean;
  unstick: string;
}

export const DEFAULT_MODEL = "claude-sonnet-5-5";

export const emptyData = (): Data => ({
  version: 1,
  threads: [],
  notes: [],
  strays: [],
  session: null,
  settings: { apiKey: "", model: DEFAULT_MODEL, onboarded: false },
});

export const newId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function newThread(title: string, why = "", firstStep = "", focus = false): Thread {
  const now = Date.now();
  return {
    id: newId(),
    title: title.trim(),
    why: why.trim(),
    state: "",
    steps: { tiny: firstStep.trim(), step: "", deep: "" },
    question: "",
    recall: "",
    stuck: false,
    unstick: "",
    focus,
    pace: 1,
    sessions: 0,
    createdAt: now,
    lastTouchedAt: 0,
    archived: false,
  };
}
