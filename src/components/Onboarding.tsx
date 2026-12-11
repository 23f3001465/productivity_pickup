import { useState } from "react";
import { newThread } from "../core/types";
import { useStore } from "../store/StoreProvider";
import { Logo } from "./Icons";

/** Three short screens. Under a minute, then you're using it. */
export function Onboarding() {
  const { dispatch } = useStore();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [first, setFirst] = useState("");

  const finish = () => {
    if (title.trim()) dispatch({ type: "addThread", thread: newThread(title, why, first, true) });
    dispatch({ type: "settings", patch: { onboarded: true } });
  };

  return (
    <main className="onb">
      <div className="onb-card">
        <div className="row spread">
          <span className="row" style={{ fontWeight: 700, fontSize: 20 }}><Logo /> Pickup</span>
          <div className="dots" aria-label={`Step ${step + 1} of 3`}>{[0, 1, 2].map((i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
        </div>

        {step === 0 && (
          <>
            <h1>Keep the thread when your day keeps breaking it.</h1>
            <p className="lede">Routines, surprises, other people's plans. Deep work dies in the restart, not the interruption. Pickup makes restarting instant.</p>
            <ol className="loop">
              <li><span className="n">1</span><div><b>Got pulled away?</b><span>Park a 10-second note. Type it or say it.</span></div></li>
              <li><span className="n">2</span><div><b>Got a gap?</b><span>Tap how long you have. Get one step that fits and where you left off.</span></div></li>
              <li><span className="n">3</span><div><b>See real progress</b><span>What you figured out, built or ruled out, not boxes ticked.</span></div></li>
            </ol>
            <div className="row">
              <button className="btn rib lg" onClick={() => setStep(1)}>Set up in 30 seconds</button>
              <button className="btn ghost" onClick={finish}>Skip</button>
            </div>
          </>
        )}

        {step === 1 && (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (title.trim()) setStep(2); }}>
            <h1>What do you want to go deep on?</h1>
            <p className="lede">Pick the one that matters most right now. You can add others later.</p>
            <label className="field">
              <span className="sr">Thread</span>
              <input className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Get really good at DSA" maxLength={120} />
            </label>
            <label className="field">
              <span>What would "better" look like? <small>(optional)</small></span>
              <input className="input" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. Solve medium problems in 25 minutes without hints" maxLength={240} />
            </label>
            <div className="row">
              <button className="btn rib lg" disabled={!title.trim()}>Next</button>
              <button type="button" className="btn ghost" onClick={() => setStep(0)}>Back</button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); finish(); }}>
            <h1>What's a tiny first step?</h1>
            <p className="lede">Something you could do in a 5-minute gap today. Small is the point.</p>
            <input className="input" autoFocus value={first} onChange={(e) => setFirst(e.target.value)} placeholder="e.g. Reread my notes on recursion and write one question" maxLength={200} aria-label="First step" />
            <div className="row">
              <button className="btn rib lg">Start using Pickup</button>
              <button type="button" className="btn ghost" onClick={() => setStep(1)}>Back</button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
