import { useState } from "react";
import { activity } from "../core/engine";
import { digest, digestMarkdown } from "../core/progress";
import { shortDay } from "../core/time";
import { useStore } from "../store/StoreProvider";
import { Spark } from "./Spark";

/**
 * Progress as understanding, not ticks: what you now know, built or ruled out.
 * Made to be shown to someone (a mentor, manager, team) or to your future self.
 */
export function ProgressView() {
  const { data, toast } = useStore();
  const [days, setDays] = useState<7 | 30>(7);
  const ds = digest(data.threads, data.notes, days);
  const md = digestMarkdown(ds, days);
  const totalInsights = ds.reduce((s, d) => s + d.insights.length, 0);
  const totalMin = ds.reduce((s, d) => s + d.minutes, 0);
  const today = Date.now();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(md);
      toast({ text: "Copied. Paste it anywhere: Slack, email, notes." });
    } catch {
      toast({ text: "Couldn't copy. Select the text below instead.", tone: "bad" });
    }
  };

  return (
    <section className="section">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2>What actually moved</h2>
            <p className="mute">
              {ds.length
                ? `${totalInsights} ${totalInsights === 1 ? "insight" : "insights"} across ${ds.length} ${ds.length === 1 ? "thread" : "threads"}${totalMin ? `, ${totalMin} focused minutes` : ""}. Dead ends count.`
                : "Real progress is rarely steady. This page shows it anyway."}
            </p>
          </div>
          <div className="row">
            <div className="chips" role="group" aria-label="Period">
              <button className="chip" aria-pressed={days === 7} onClick={() => setDays(7)}>7 days</button>
              <button className="chip" aria-pressed={days === 30} onClick={() => setDays(30)}>30 days</button>
            </div>
            <button className="btn" onClick={copy} disabled={!ds.length}>Copy summary</button>
          </div>
        </div>

        {!ds.length && (
          <p className="empty">
            Nothing logged in the last {days} days. Park a note after your next session, even a two-line one, and it will show up here as progress.
          </p>
        )}

        <div className="prog">
          {ds.map((d) => (
            <article key={d.thread.id} className="prog-card">
              <header>
                <h3>{d.thread.title}</h3>
                <span className="meta">
                  {d.notes} {d.notes === 1 ? "note" : "notes"}
                  {d.minutes > 0 && ` · ${d.minutes} focused min`}
                  {d.deadEnds > 0 && ` · ${d.deadEnds} dead ${d.deadEnds === 1 ? "end" : "ends"} ruled out`}
                </span>
              </header>
              <div>
                <Spark big values={activity(data.notes, d.thread.id, 14)} label={`Activity over 14 days for ${d.thread.title}`} />
                <div className="strip-labels" style={{ marginTop: 6 }}>
                  <span>{shortDay(today - 13 * 864e5)}</span>
                  <span>today</span>
                </div>
              </div>
              {d.insights.length ? (
                <ul className="insights">
                  {d.insights.map((i) => (
                    <li key={`${i.at}-${i.text}`}>
                      <time>{shortDay(i.at)}</time>
                      <span>{i.text}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mute">Kept the thread alive. Insights appear when your notes say what you figured out.</p>
              )}
              {d.thread.state && (
                <div className="brief">
                  <p className="kick">Where it stands</p>
                  <p className="serif">{d.thread.state}</p>
                </div>
              )}
            </article>
          ))}
        </div>

        {ds.length > 0 && (
          <details style={{ marginTop: 24 }}>
            <summary className="mute" style={{ cursor: "pointer", minHeight: 44 }}>Preview the copied summary</summary>
            <pre className="md">{md}</pre>
          </details>
        )}
      </div>
    </section>
  );
}
