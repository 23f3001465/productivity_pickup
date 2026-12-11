import { plannedMinutes, updatePace } from "../core/engine";
import type { Brief, Data, Note, Session, Settings, Stray, Thread } from "../core/types";
import { emptyData } from "../core/types";

export type Action =
  | { type: "load"; data: Data }
  | { type: "addThread"; thread: Thread }
  | { type: "updateThread"; id: string; patch: Partial<Omit<Thread, "id">> }
  | { type: "deleteThread"; id: string }
  | { type: "startSession"; session: Session }
  | { type: "endSession" }
  | { type: "addNote"; note: Note }
  | { type: "applyBrief"; threadId: string; noteId: string; brief: Brief }
  | { type: "addStray"; stray: Stray }
  | { type: "toggleStray"; id: string }
  | { type: "deleteStray"; id: string }
  | { type: "settings"; patch: Partial<Settings> };

const mapThread = (d: Data, id: string, f: (t: Thread) => Thread): Thread[] =>
  d.threads.map((t) => (t.id === id ? f(t) : t));

/** Only one thread can be the main focus: "one deep thing" at a time. */
const singleFocus = (threads: Thread[], keepId: string): Thread[] =>
  threads.map((t) => (t.id !== keepId && t.focus ? { ...t, focus: false } : t));

export function reducer(d: Data, a: Action): Data {
  switch (a.type) {
    case "load":
      return a.data;

    case "addThread": {
      const threads = [...d.threads, a.thread];
      return { ...d, threads: a.thread.focus ? singleFocus(threads, a.thread.id) : threads };
    }

    case "updateThread": {
      const threads = mapThread(d, a.id, (t) => ({ ...t, ...a.patch }));
      return { ...d, threads: a.patch.focus ? singleFocus(threads, a.id) : threads };
    }

    case "deleteThread":
      return {
        ...d,
        threads: d.threads.filter((t) => t.id !== a.id),
        notes: d.notes.filter((n) => n.threadId !== a.id),
        session: d.session?.threadId === a.id ? null : d.session,
      };

    case "startSession":
      return { ...d, session: a.session };

    case "endSession":
      return { ...d, session: null };

    case "addNote": {
      const n = a.note;
      const threads = mapThread(d, n.threadId, (t) => {
        const next: Thread = { ...t, lastTouchedAt: n.at, steps: { ...t.steps } };
        if (n.minutes >= 1) next.sessions = t.sessions + 1;
        if (n.kind === "done" && n.size) {
          next.pace = updatePace(t.pace, n.minutes, plannedMinutes(n.size));
          next.steps[n.size] = "";
        }
        return next;
      });
      const endsSession = n.kind !== "park" && d.session?.threadId === n.threadId;
      return { ...d, threads, notes: [...d.notes, n], session: endsSession ? null : d.session };
    }

    case "applyBrief": {
      const b = a.brief;
      return {
        ...d,
        threads: mapThread(d, a.threadId, (t) => ({
          ...t,
          state: b.state,
          steps: b.steps,
          question: b.question,
          recall: b.recall,
          stuck: b.stuck,
          unstick: b.unstick,
        })),
        notes: d.notes.map((n) => (n.id === a.noteId ? { ...n, learned: b.learned } : n)),
      };
    }

    case "addStray":
      return { ...d, strays: [a.stray, ...d.strays] };

    case "toggleStray":
      return { ...d, strays: d.strays.map((s) => (s.id === a.id ? { ...s, done: !s.done } : s)) };

    case "deleteStray":
      return { ...d, strays: d.strays.filter((s) => s.id !== a.id) };

    case "settings":
      return { ...d, settings: { ...d.settings, ...a.patch } };
  }
}

/**
 * Make any stored or imported blob safe to use: fills missing fields with defaults
 * and drops anything that isn't the right shape. Never throws.
 */
export function migrate(raw: unknown): Data {
  const base = emptyData();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<Data>;
  const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const threads = arr<Thread>(r.threads)
    .filter((t) => t && typeof t.id === "string" && typeof t.title === "string")
    .map((t) => ({
      ...base_thread(),
      ...t,
      steps: { tiny: t.steps?.tiny ?? "", step: t.steps?.step ?? "", deep: t.steps?.deep ?? "" },
    }));
  const ids = new Set(threads.map((t) => t.id));
  return {
    version: 1,
    threads,
    notes: arr<Note>(r.notes).filter((n) => n && typeof n.id === "string" && ids.has(n.threadId)),
    strays: arr<Stray>(r.strays).filter((s) => s && typeof s.id === "string"),
    session: r.session && ids.has(r.session.threadId) ? r.session : null,
    settings: { ...base.settings, ...(r.settings ?? {}) },
  };
}

function base_thread(): Omit<Thread, "id" | "title"> {
  return {
    why: "",
    state: "",
    steps: { tiny: "", step: "", deep: "" },
    question: "",
    recall: "",
    stuck: false,
    unstick: "",
    focus: false,
    pace: 1,
    sessions: 0,
    createdAt: 0,
    lastTouchedAt: 0,
    archived: false,
  };
}
