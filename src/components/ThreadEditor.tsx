import { useEffect, useState } from "react";
import { newThread } from "../core/types";
import { useStore } from "../store/StoreProvider";
import { Sheet } from "./Sheet";

/** `target`: null = closed, "new" = create, otherwise a thread id to edit. */
export function ThreadEditor({ target, onClose }: { target: string | null; onClose: () => void }) {
  const { data, dispatch, toast } = useStore();
  const t = target && target !== "new" ? data.threads.find((x) => x.id === target) : undefined;
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [step, setStep] = useState("");
  const [focus, setFocus] = useState(false);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!target) return;
    setTitle(t?.title ?? "");
    setWhy(t?.why ?? "");
    setStep(t?.steps.tiny ?? "");
    setFocus(t ? t.focus : !data.threads.some((x) => x.focus && !x.archived));
    setArmed(false);
  }, [target]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (t) {
      dispatch({ type: "updateThread", id: t.id, patch: { title: title.trim(), why: why.trim(), focus, steps: { ...t.steps, tiny: step.trim() || t.steps.tiny } } });
    } else {
      dispatch({ type: "addThread", thread: newThread(title, why, step, focus) });
    }
    onClose();
  };

  return (
    <Sheet open={!!target} onClose={onClose} label={t ? "Edit thread" : "New thread"}>
      <form className="stack" onSubmit={save}>
        <h2>{t ? "Edit thread" : "New thread"}</h2>
        <label className="field">
          What are you going deep on?
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} autoFocus placeholder="e.g. Learn system design properly" />
        </label>
        <label className="field">
          <span>What would "better" look like? <small>(optional, but it makes suggestions sharper)</small></span>
          <input className="input" value={why} onChange={(e) => setWhy(e.target.value)} maxLength={240} placeholder="e.g. Design a chat app end to end and defend every choice" />
        </label>
        <label className="field">
          <span>A small first step <small>(optional)</small></span>
          <input className="input" value={step} onChange={(e) => setStep(e.target.value)} maxLength={200} placeholder="e.g. Watch one 15-min intro and write 3 questions" />
        </label>
        <label className="check">
          <input type="checkbox" checked={focus} onChange={(e) => setFocus(e.target.checked)} />
          This is my main focus right now
        </label>
        <div className="row spread">
          {t ? (
            <div className="row">
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  dispatch({ type: "updateThread", id: t.id, patch: { archived: !t.archived, focus: false } });
                  toast({ text: t.archived ? "Back on the shelf." : "Archived. It won't be suggested.", action: { label: "Undo", run: () => dispatch({ type: "updateThread", id: t.id, patch: { archived: t.archived } }) } });
                  onClose();
                }}
              >
                {t.archived ? "Unarchive" : "Archive"}
              </button>
              <button
                type="button"
                className="btn ghost sm"
                style={{ color: "var(--rib)" }}
                onClick={() => {
                  if (!armed) return setArmed(true);
                  dispatch({ type: "deleteThread", id: t.id });
                  onClose();
                }}
              >
                {armed ? "Tap again: delete forever" : "Delete"}
              </button>
            </div>
          ) : <span />}
          <div className="row">
            <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
            <button className="btn rib">Save</button>
          </div>
        </div>
      </form>
    </Sheet>
  );
}
