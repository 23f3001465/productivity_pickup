import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { think } from "../ai/brain";
import { notesOf } from "../core/engine";
import { emptyData, newId, type Data, type Note, type NoteKind, type Size } from "../core/types";
import { loadData, saveData } from "./persist";
import { reducer, type Action } from "./reducer";

export interface Toast {
  id: string;
  text: string;
  tone?: "bad";
  action?: { label: string; run: () => void };
}

export interface ParkInput {
  threadId: string;
  text: string;
  kind: NoteKind;
  minutes?: number;
  step?: string;
  size?: Size | "";
}

interface Store {
  data: Data;
  ready: boolean;
  dispatch: (a: Action) => void;
  thinking: ReadonlySet<string>;
  park: (p: ParkInput) => void;
  toasts: Toast[];
  toast: (t: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}

const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("pickup") : null;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, emptyData);
  const [ready, setReady] = useState(false);
  const [thinking, setThinking] = useState<Set<string>>(new Set());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const ref = useRef(data);
  ref.current = data;
  const skipSave = useRef(false);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = newId();
    setToasts((xs) => [...xs.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((xs) => xs.filter((x) => x.id !== id)), t.action ? 6000 : 3500);
  }, []);
  const dismiss = useCallback((id: string) => setToasts((xs) => xs.filter((x) => x.id !== id)), []);

  // Load once, and reload when another tab saves (keeps phone-sized windows and desktop tabs in sync).
  useEffect(() => {
    loadData().then((d) => {
      skipSave.current = true;
      dispatch({ type: "load", data: d });
      setReady(true);
    });
    if (!channel) return;
    const onMsg = () =>
      loadData().then((d) => {
        skipSave.current = true;
        dispatch({ type: "load", data: d });
      });
    channel.addEventListener("message", onMsg);
    return () => channel.removeEventListener("message", onMsg);
  }, []);

  // Debounced save after every change, flushed when the tab is hidden.
  useEffect(() => {
    if (!ready) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const save = () =>
      saveData(ref.current)
        .then(() => channel?.postMessage("saved"))
        .catch(() => toast({ text: "Couldn't save on this device. Is storage full?", tone: "bad" }));
    const t = setTimeout(save, 250);
    const onHide = () => document.visibilityState === "hidden" && save();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [data, ready, toast]);

  const park = useCallback(
    (p: ParkInput) => {
      const before = ref.current;
      const fallbackText =
        p.kind === "done" ? `Finished: ${p.step || "a session"}` : p.kind === "interrupted" ? `Interrupted during: ${p.step || "a session"}` : "";
      const text = p.text.trim() || fallbackText;
      if (!text) return;
      const note: Note = {
        id: newId(),
        threadId: p.threadId,
        at: Date.now(),
        text,
        kind: p.kind,
        minutes: p.minutes ?? 0,
        step: p.step ?? "",
        size: p.size ?? "",
        learned: "",
      };
      const history = notesOf(before.notes, p.threadId);
      const after = reducer(before, { type: "addNote", note });
      const thread = after.threads.find((t) => t.id === p.threadId);
      if (!thread) return;
      dispatch({ type: "addNote", note });
      if (navigator.vibrate) navigator.vibrate(12);

      setThinking((s) => new Set(s).add(thread.id));
      toast({ text: before.settings.apiKey ? "Saved. Working out your next steps…" : "Saved. Thread kept." });
      think(thread, note, history, before.settings).then((r) => {
        dispatch({ type: "applyBrief", threadId: thread.id, noteId: note.id, brief: r.brief });
        setThinking((s) => {
          const n = new Set(s);
          n.delete(thread.id);
          return n;
        });
        if (r.error) toast({ text: `${r.error.message} Used offline suggestions instead.`, tone: "bad" });
        else if (r.source === "ai") toast({ text: "Next steps are ready." });
      });
    },
    [toast],
  );

  const value = useMemo<Store>(
    () => ({ data, ready, dispatch, thinking, park, toasts, toast, dismiss }),
    [data, ready, thinking, park, toasts, toast, dismiss],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
