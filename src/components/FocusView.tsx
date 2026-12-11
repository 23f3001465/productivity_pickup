import { useEffect, useRef, useState } from "react";
import { notesOf } from "../core/engine";
import { newId, SIZES, type Session } from "../core/types";
import { ago, mmss } from "../core/time";
import { useNow } from "../hooks/useNow";
import { useStore } from "../store/StoreProvider";
import { IconClose } from "./Icons";

interface Props {
  session: Session;
  onEnd: (kind: "done" | "interrupted") => void;
}

/**
 * Full-screen focus mode. Starts with a 30-second recall warm-up (retrieving
 * context from memory loads it back far better than rereading), then the step,
 * a timer, and a place to park stray thoughts without leaving.
 */
export function FocusView({ session, onEnd }: Props) {
  const { data, dispatch, toast } = useStore();
  const now = useNow(1000);
  const thread = data.threads.find((t) => t.id === session.threadId);
  const [warm, setWarm] = useState(() => !!thread?.recall && now - session.startedAt < 60000);
  const [stray, setStray] = useState("");
  const [armed, setArmed] = useState(false);
  const headRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headRef.current?.focus(), [warm]);
  useEffect(() => {
    const prev = document.title;
    document.title = `${mmss((now - session.startedAt) / 1000)} · ${thread?.title ?? "Focus"}`;
    return () => { document.title = prev; };
  }, [now, session.startedAt, thread?.title]);

  if (!thread) return null;
  const last = notesOf(data.notes, thread.id).slice(-1)[0];
  const sec = (now - session.startedAt) / 1000;
  const limit = session.windowMin * 60;
  const over = sec > limit;
  const frac = Math.min(1, sec / limit);
  const R = 46, C = 2 * Math.PI * R;

  const parkStray = (e: React.FormEvent) => {
    e.preventDefault();
    const text = stray.trim();
    if (!text) return;
    dispatch({ type: "addStray", stray: { id: newId(), at: Date.now(), text, done: false } });
    setStray("");
    toast({ text: "Parked for later. Back to it." });
  };

  return (
    <div className="fm" role="dialog" aria-modal="true" aria-label={`Focus session: ${thread.title}`}>
      <div className="focus-top">
        <p className="kick">{thread.title} · {SIZES[session.size].label} · {session.windowMin} min window</p>
        <button
          className="btn ghost sm"
          onClick={() => (armed ? dispatch({ type: "endSession" }) : setArmed(true))}
          onBlur={() => setArmed(false)}
        >
          <IconClose width={16} height={16} /> {armed ? "Tap again to discard" : "Discard"}
        </button>
      </div>

      <div className="focus-main">
        <div>
          {warm ? (
            <div className="recall">
              <p className="kick">30-second warm-up · answer from memory, don't look</p>
              <h1 className="focus-step" tabIndex={-1} ref={headRef} style={{ margin: 0 }}>{thread.recall}</h1>
              <div className="row"><button className="btn light" onClick={() => setWarm(false)}>Got it, show my step</button></div>
            </div>
          ) : (
            <>
              <p className="kick">Do this now</p>
              <h1 className="focus-step" tabIndex={-1} ref={headRef}>{session.step}</h1>
              <div className="context">
                <p className="kick">Where you left off</p>
                <p className="serif">{thread.state || "Fresh start. No notes yet."}</p>
                {thread.question && <p><b>Open question:</b> {thread.question}</p>}
                {last && !last.text.startsWith(thread.state.slice(0, 40).replace(/…$/, "")) && (
                  <>
                    <p className="kick" style={{ marginTop: 8 }}>Your last note, {ago(last.at, now)}</p>
                    <p className="serif">{last.text.slice(0, 360)}</p>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        <div className="ring-wrap">
          <div className="ring" role="timer" aria-label={`${mmss(sec)} elapsed of ${session.windowMin} minutes`}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="5" />
              <circle
                cx="50" cy="50" r={R} fill="none" stroke={over ? "var(--cooling)" : "var(--rib)"} strokeWidth="5"
                strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)}
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <div className="time">
              <b>{mmss(sec)}</b>
              <span>{over ? `${mmss(sec - limit)} past your window` : `of ${session.windowMin} min`}</span>
            </div>
          </div>
          <div className="row" style={{ justifyContent: "center" }}>
            <button className="btn rib lg" onClick={() => onEnd("done")}>Done</button>
            <button className="btn ghost lg" onClick={() => onEnd("interrupted")}>Interrupted</button>
          </div>
        </div>
      </div>

      <div className="focus-bottom">
        <div className="wrap2">
          <form className="stray-in" onSubmit={parkStray}>
            <label className="sr" htmlFor="stray">Park a stray thought</label>
            <input id="stray" value={stray} onChange={(e) => setStray(e.target.value)} placeholder="Something else popped into your head? Park it here and keep going" maxLength={200} />
            <button className="btn light sm" disabled={!stray.trim()}>Park</button>
          </form>
        </div>
      </div>
    </div>
  );
}
