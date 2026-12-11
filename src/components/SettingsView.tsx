import { useRef, useState } from "react";
import { testKey } from "../ai/brain";
import { AIError } from "../ai/anthropic";
import { DEFAULT_MODEL, emptyData } from "../core/types";
import { exportJson, importJson } from "../store/persist";
import { useStore } from "../store/StoreProvider";

export function SettingsView() {
  const { data, dispatch, toast } = useStore();
  const s = data.settings;
  const [key, setKey] = useState(s.apiKey);
  const [model, setModel] = useState(s.model);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const saveAi = async () => {
    const patch = { apiKey: key.trim(), model: model.trim() || DEFAULT_MODEL };
    dispatch({ type: "settings", patch });
    if (!patch.apiKey) {
      setStatus({ ok: true, text: "AI is off. Pickup will use its offline suggestions." });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      await testKey({ ...s, ...patch });
      setStatus({ ok: true, text: "Connected. Your next notes will get AI-written next steps." });
    } catch (e) {
      setStatus({ ok: false, text: e instanceof AIError ? e.message : "Couldn't check the key." });
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const blob = new Blob([exportJson(data)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pickup-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const d = importJson(await f.text(), s);
      dispatch({ type: "load", data: d });
      toast({ text: `Imported ${d.threads.length} threads and ${d.notes.length} notes.` });
    } catch (e) {
      toast({ text: e instanceof Error ? e.message : "That file couldn't be read.", tone: "bad" });
    }
    if (file.current) file.current.value = "";
  };

  return (
    <section className="section">
      <div className="wrap settings">
        <h2>Settings</h2>

        <div className="panel">
          <h3>AI next steps <span className="mute small">(optional)</span></h3>
          <p className="mute">
            Without AI, Pickup pulls your next step and open question out of your notes with simple rules. With an Anthropic API key,
            Claude reads your notes and writes a resume-cold summary, three sized next steps, a warm-up question, and spots when you're going in circles.
          </p>
          <p className="small mute">
            Your key is stored only in this browser and sent only to api.anthropic.com. Get one at{" "}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">console.anthropic.com</a>.
          </p>
          <label className="field">
            Anthropic API key
            <input className="input" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="sk-ant-…" />
          </label>
          <label className="field">
            Model
            <input className="input" value={model} onChange={(e) => setModel(e.target.value)} placeholder={DEFAULT_MODEL} />
          </label>
          <div className="row">
            <button className="btn rib" onClick={saveAi} disabled={busy}>{busy ? "Checking…" : "Save and test"}</button>
            {s.apiKey && (
              <button className="btn ghost" onClick={() => { setKey(""); dispatch({ type: "settings", patch: { apiKey: "" } }); setStatus({ ok: true, text: "Key removed." }); }}>
                Remove key
              </button>
            )}
          </div>
          {status && <p className={`status ${status.ok ? "ok" : "bad"}`} role="status">{status.text}</p>}
        </div>

        <div className="panel">
          <h3>Your data</h3>
          <p className="mute">Everything lives in this browser, on this device. Nothing is uploaded. Back it up or move it to another device with a file.</p>
          <div className="row">
            <button className="btn" onClick={download}>Export backup</button>
            <button className="btn ghost" onClick={() => file.current?.click()}>Import backup</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
          </div>
          <p className="small mute">Importing replaces what's here. Your API key is never included in exports.</p>
          <div>
            <button
              className="btn ghost sm"
              style={{ color: "var(--rib)" }}
              onClick={() => {
                if (!armed) return setArmed(true);
                dispatch({ type: "load", data: { ...emptyData(), settings: { ...s, onboarded: false } } });
                setArmed(false);
              }}
              onBlur={() => setArmed(false)}
            >
              {armed ? "Tap again: erase everything" : "Erase all data"}
            </button>
          </div>
        </div>

        <div className="panel">
          <h3>Keyboard shortcuts</h3>
          <div className="keys">
            <kbd>1</kbd><span>to <kbd>4</kbd>: pick 5, 15, 30 or 60+ minutes</span>
            <kbd>Enter</kbd><span>Start the suggested step</span>
            <kbd>S</kbd><span>Something else</span>
            <kbd>L</kbd><span>Toggle low energy</span>
            <kbd>P</kbd><span>Park a note from anywhere</span>
            <kbd>Ctrl+Enter</kbd><span>Save a note</span>
            <kbd>Esc</kbd><span>Close a sheet</span>
          </div>
        </div>
      </div>
    </section>
  );
}
