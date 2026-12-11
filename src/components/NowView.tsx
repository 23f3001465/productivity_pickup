import { useState } from "react";
import { rank, reasons, sizeFor, stepFor, temperature, WINDOWS, type Temp } from "../core/engine";
import { newThread, SIZES, type Size, type Thread } from "../core/types";
import { ago } from "../core/time";
import { useHotkeys } from "../hooks/useHotkeys";
import { useStore } from "../store/StoreProvider";
import { IconPlay, IconShuffle, Ribbon } from "./Icons";

export const tempColor = (t: Temp): string =>
  t === "cold" ? "var(--cold)" : t === "cooling" ? "var(--cooling)" : "var(--warm)";

interface Props {
  onStart: (t: Thread, size: Size, step: string, windowMin: number) => void;
  onPark: () => void;
}

export function NowView({ onStart, onPark }: Props) {
  const { data, dispatch } = useStore();
  const [win, setWin] = useState<number | null>(null);
  const [low, setLow] = useState(false);
  const [skip, setSkip] = useState(0);
  const [drop, setDrop] = useState(0);

  const list = rank(data.threads, win);
  const pick = list.length ? list[skip % list.length]! : null;
  const chosen = pick && win ? stepFor(pick, sizeFor(win, pick.pace, low)) : null;

  const choose = (m: number) => {
    setWin((w) => (w === m ? null : m));
    setSkip(0);
    setDrop((d) => d + 1);
  };
  const next = () => {
    setSkip((s) => s + 1);
    setDrop((d) => d + 1);
  };
  const start = () => pick && chosen && win && onStart(pick, chosen.size, chosen.text, win);

  useHotkeys({
    "1": () => choose(5),
    "2": () => choose(15),
    "3": () => choose(30),
    "4": () => choose(60),
    enter: start,
    s: () => win && list.length > 1 && next(),
    l: () => setLow((v) => !v),
  });

  const strays = data.strays.filter((s) => !s.done);

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>How much time do you have right now?</h1>
            <p className="lede">
              Your day keeps breaking the thread. Pickup holds it, so even a 5-minute gap moves the deep work forward.
            </p>
            <div className="wins" role="group" aria-label="Time available">
              {WINDOWS.map((w, i) => (
                <button key={w.min} className="win" aria-pressed={win === w.min} onClick={() => choose(w.min)}>
                  <b>{w.min}<small>{w.min === 60 ? "min+" : "min"}</small></b>
                  <span>{w.label}</span>
                  <kbd aria-hidden="true">{i + 1}</kbd>
                </button>
              ))}
            </div>
            <div className="opts">
              <label className="toggle">
                <input type="checkbox" checked={low} onChange={(e) => { setLow(e.target.checked); setDrop((d) => d + 1); }} />
                <i />
                Low energy
              </label>
              <button className="btn ghost sm" onClick={onPark}>Interrupted? Park a note</button>
            </div>
          </div>

          <article className="card" aria-live="polite">
            <Ribbon key={drop} drop color={pick ? tempColor(temperature(pick)) : undefined} />
            {!list.length ? (
              <QuickAdd onAdd={(title) => dispatch({ type: "addThread", thread: newThread(title, "", "", true) })} />
            ) : !win || !pick || !chosen ? (
              <>
                <p className="kick">Bookmarked</p>
                <p className="move">Tap how long you've got. You'll get one move that fits.</p>
                <p className="mute">No planning, no list to scan. Just the next thing, plus a note on where you left off so you skip the warm-up.</p>
                {pick && (
                  <div className="brief">
                    <p className="kick">{pick.title} · last picked up {ago(pick.lastTouchedAt)}</p>
                    <p className="serif">{pick.state || "No notes yet. Your first session starts fresh."}</p>
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="kick">
                  {pick.title} · {SIZES[chosen.size].label} · about {SIZES[chosen.size].minutes} min
                </p>
                <p className="move">{chosen.text}</p>
                {reasons(pick, chosen.size, low).length > 0 && (
                  <p className="why">{cap(reasons(pick, chosen.size, low).join(" · "))}</p>
                )}
                <div className="row">
                  <button className="btn rib lg" onClick={start}>
                    <IconPlay width={16} height={16} /> Start
                  </button>
                  {list.length > 1 && (
                    <button className="btn ghost" onClick={next}>
                      <IconShuffle width={18} height={18} /> Something else
                    </button>
                  )}
                </div>
                <div className="brief">
                  <p className="kick">Where you left off</p>
                  <p className="serif">{pick.state || "No notes yet. This is a fresh start."}</p>
                  {pick.question && <p className="q"><b>Open question:</b> {pick.question}</p>}
                  {pick.stuck && pick.unstick && <p className="un"><b>Going in circles? Try:</b> {pick.unstick}</p>}
                </div>
                <p className="hint hint-keys">
                  <kbd>Enter</kbd> start · <kbd>S</kbd> something else · <kbd>L</kbd> low energy
                </p>
              </>
            )}
          </article>
        </div>
      </section>


      {list.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>On the shelf</h2>
                <p className="mute">Every thread, bookmarked where you left it. The ribbon fades as a thread goes cold.</p>
              </div>
              <a className="btn ghost sm" href="#threads">All threads</a>
            </div>
            <div className="shelf">
              {[...list].sort((a, b) => Number(b.focus) - Number(a.focus) || b.lastTouchedAt - a.lastTouchedAt).map((t) => (
                <a key={t.id} href="#threads">
                  <Ribbon color={tempColor(temperature(t))} />
                  <span className="kick">{t.focus ? "Main focus · " : ""}{t.lastTouchedAt ? `picked up ${ago(t.lastTouchedAt)}` : "not started"}</span>
                  <b>{t.title}</b>
                  <span className="serif">{t.state || "No notes yet."}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {strays.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Parked thoughts</h2>
                <p className="mute">Things that popped up mid-session. Deal with them when you choose to.</p>
              </div>
            </div>
            <div className="strays">
              {data.strays.slice(0, 30).map((s) => (
                <div key={s.id} className={`stray ${s.done ? "done" : ""}`}>
                  <input type="checkbox" checked={s.done} onChange={() => dispatch({ type: "toggleStray", id: s.id })} aria-label={`Mark "${s.text}" handled`} />
                  <span>{s.text}</span>
                  <button className="link" onClick={() => dispatch({ type: "deleteStray", id: s.id })}>Remove</button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

function QuickAdd({ onAdd }: { onAdd: (title: string) => void }) {
  const [v, setV] = useState("");
  return (
    <div className="empty-card">
      <p className="kick">Start here</p>
      <p className="move">What's the one thing you want to go deep on?</p>
      <p className="mute">One line is enough. You can add details later.</p>
      <form
        className="quick-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (v.trim()) onAdd(v.trim());
          setV("");
        }}
      >
        <input className="input" value={v} onChange={(e) => setV(e.target.value)} placeholder="e.g. Get really good at system design" aria-label="Thread name" maxLength={120} />
        <button className="btn rib">Add</button>
      </form>
    </div>
  );
}
