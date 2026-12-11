import { useEffect, useRef, useState } from "react";
import { rank } from "../core/engine";
import type { NoteKind, Size } from "../core/types";
import { useDictation } from "../hooks/useDictation";
import { useStore } from "../store/StoreProvider";
import { IconMic } from "./Icons";
import { Sheet } from "./Sheet";

export interface ParkCtx {
  threadId?: string;
  kind: NoteKind;
  minutes?: number;
  step?: string;
  size?: Size;
}

const COPY: Record<NoteKind, { title: string; hint: string; ph: string }> = {
  park: {
    title: "Park a note",
    hint: "Where exactly are you, and what were you about to try? Messy is fine.",
    ph: "e.g. second half of the proof breaks at step 3, I think the induction base is wrong. next: try n=0 by hand",
  },
  done: {
    title: "Nice. What happened?",
    hint: "What did you do, what clicked, what's next? Dead ends count as progress.",
    ph: "e.g. got the cache working, turns out TTL was the issue. next: measure hit rate",
  },
  interrupted: {
    title: "Interrupted. Where were you?",
    hint: "Ten seconds now saves twenty minutes of warming up later.",
    ph: "e.g. halfway through chapter 4, about to try the exercise on lifetimes",
  },
};

export function ParkSheet({ ctx, onClose }: { ctx: ParkCtx | null; onClose: () => void }) {
  const { data, park } = useStore();
  const threads = rank(data.threads, null);
  const [threadId, setThreadId] = useState("");
  const [text, setText] = useState("");
  const ta = useRef<HTMLTextAreaElement>(null);
  const dict = useDictation((t) => setText((v) => (v ? v.replace(/\s*$/, " ") : "") + t));

  useEffect(() => {
    if (!ctx) return;
    setText("");
    setThreadId(ctx.threadId ?? data.session?.threadId ?? threads.find((t) => t.focus)?.id ?? threads[0]?.id ?? "");
    setTimeout(() => ta.current?.focus(), 30);
  }, [ctx]);

  const close = () => {
    dict.stop();
    onClose();
  };

  const save = () => {
    if (!ctx || !threadId) return;
    if (!text.trim() && ctx.kind === "park") return ta.current?.focus();
    dict.stop();
    park({ threadId, text, kind: ctx.kind, minutes: ctx.minutes, step: ctx.step, size: ctx.size });
    onClose();
  };

  const copy = COPY[ctx?.kind ?? "park"];
  const locked = !!ctx && ctx.kind !== "park";

  return (
    <Sheet open={!!ctx} onClose={close} label={copy.title}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <h2>{copy.title}</h2>
        {!threads.length ? (
          <p className="mute">Add a thread first, then you can park notes on it.</p>
        ) : (
          <>
            {!locked && threads.length > 1 && (
              <div className="chips" role="group" aria-label="Thread">
                {threads.map((t) => (
                  <button type="button" key={t.id} className="chip" aria-pressed={t.id === threadId} onClick={() => setThreadId(t.id)}>
                    {t.title}
                  </button>
                ))}
              </div>
            )}
            {locked && <p className="kick">{threads.find((t) => t.id === threadId)?.title}</p>}
            <label className="field">
              <span>{copy.hint}</span>
              <textarea
                ref={ta}
                className="textarea"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={copy.ph}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    save();
                  }
                }}
              />
            </label>
            {dict.listening && <p className="partial">{dict.partial || "Listening…"}</p>}
            <div className="row spread">
              {dict.supported ? (
                <button type="button" className="btn ghost sm mic" aria-pressed={dict.listening} onClick={dict.listening ? dict.stop : dict.start}>
                  <IconMic width={16} height={16} /> {dict.listening ? "Stop" : "Speak"}
                </button>
              ) : (
                <span className="hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> to save</span>
              )}
              <div className="row">
                <button type="button" className="btn ghost" onClick={close}>Cancel</button>
                <button className="btn rib">{locked && !text.trim() ? "Save without a note" : "Save"}</button>
              </div>
            </div>
          </>
        )}
      </form>
    </Sheet>
  );
}
