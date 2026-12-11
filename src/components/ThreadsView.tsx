import { useState } from "react";
import { activity, notesOf, temperature } from "../core/engine";
import { SIZES, type Size, type Thread } from "../core/types";
import { ago, when } from "../core/time";
import { useStore } from "../store/StoreProvider";
import { Ribbon } from "./Icons";
import { tempColor } from "./NowView";
import { Spark } from "./Spark";

interface Props {
  onStart: (t: Thread, size: Size, step: string, windowMin: number) => void;
  onPark: (threadId: string) => void;
  onEdit: (id: string) => void;
}

export function ThreadsView({ onStart, onPark, onEdit }: Props) {
  const { data } = useStore();
  const live = data.threads
    .filter((t) => !t.archived)
    .sort((a, b) => Number(b.focus) - Number(a.focus) || b.lastTouchedAt - a.lastTouchedAt);
  const archived = data.threads.filter((t) => t.archived);

  return (
    <section className="section">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2>Your threads</h2>
            <p className="mute">The few things you're going deep on. The ribbon shows how warm each one is.</p>
          </div>
          <button className="btn" onClick={() => onEdit("new")}>Add thread</button>
        </div>
        {!live.length && <p className="empty">No threads yet. Add the thing you're trying to get good at. Two or three is plenty: depth needs room.</p>}
        <div className="grid">
          {live.map((t) => (
            <ThreadCard key={t.id} t={t} onStart={onStart} onPark={onPark} onEdit={onEdit} />
          ))}
        </div>
        {archived.length > 0 && (
          <details style={{ marginTop: 28 }}>
            <summary className="mute" style={{ cursor: "pointer", minHeight: 44 }}>Archived ({archived.length})</summary>
            <div className="grid" style={{ marginTop: 12 }}>
              {archived.map((t) => (
                <ThreadCard key={t.id} t={t} onStart={onStart} onPark={onPark} onEdit={onEdit} />
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

function ThreadCard({ t, onStart, onPark, onEdit }: { t: Thread } & Props) {
  const { data, thinking } = useStore();
  const [open, setOpen] = useState(false);
  const temp = temperature(t);
  const notes = notesOf(data.notes, t.id);
  const days = Math.floor((Date.now() - t.lastTouchedAt) / 864e5);
  const act = activity(data.notes, t.id, 14);

  return (
    <article className="thread">
      <Ribbon color={tempColor(temp)} />
      <div className="tags">
        {t.focus && <span className="tag focus">Main focus</span>}
        {temp === "warm" && <span className="tag warm">Warm</span>}
        {temp === "cooling" && <span className="tag cooling">Cooling · {days}d</span>}
        {temp === "cold" && <span className="tag cold">Gone cold · {days}d</span>}
        {temp === "new" && <span className="tag">New</span>}
        {t.stuck && <span className="tag stuck">Going in circles</span>}
        {thinking.has(t.id) && <span className="tag busy">Updating next steps…</span>}
      </div>
      <h3>{t.title}</h3>
      {t.why && <p className="meta">Better means: {t.why}</p>}
      <p className="serif">{t.state || "No notes yet."}</p>
      {t.question && <p className="q small"><b>Open question:</b> {t.question}</p>}
      {t.stuck && t.unstick && <p className="un small"><b>Try instead:</b> {t.unstick}</p>}
      {(["tiny", "step", "deep"] as Size[]).some((k) => t.steps[k]) && (
        <ul className="steps">
          {(["tiny", "step", "deep"] as Size[])
            .filter((k) => t.steps[k])
            .map((k) => (
              <li key={k}>
                <small>{SIZES[k].label} · {SIZES[k].minutes}m</small>
                <span>{t.steps[k]}</span>
                {!t.archived && (
                  <button className="btn ghost sm" onClick={() => onStart(t, k, t.steps[k], SIZES[k].minutes)} aria-label={`Start: ${t.steps[k]}`}>
                    Start
                  </button>
                )}
              </li>
            ))}
        </ul>
      )}
      <div>
        <Spark values={act} label={`Activity over the last 14 days for ${t.title}`} />
        <p className="meta" style={{ marginTop: 6 }}>
          Last picked up {ago(t.lastTouchedAt)} · {t.sessions} {t.sessions === 1 ? "session" : "sessions"}
          {t.pace !== 1 && ` · your pace here: ${t.pace.toFixed(1)}× the estimate`}
        </p>
      </div>
      <div className="row">
        {!t.archived && <button className="btn sm" onClick={() => onPark(t.id)}>Park a note</button>}
        <button className="btn ghost sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          Trail ({notes.length})
        </button>
        <button className="btn ghost sm" onClick={() => onEdit(t.id)}>Edit</button>
      </div>
      {open && (
        <div className="trail">
          {!notes.length && <p className="mute small">Nothing yet. Your notes will build a trail here.</p>}
          {[...notes].reverse().map((n) => (
            <div key={n.id} className={`item ${n.learned ? "has-insight" : ""}`}>
              <time>
                {when(n.at)}
                {n.minutes >= 1 && ` · ${Math.round(n.minutes)} min`}
                {n.kind === "interrupted" && " · interrupted"}
                {n.kind === "done" && " · finished a step"}
              </time>
              {n.text}
              {n.learned && <div className="insight">↳ {n.learned}</div>}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
