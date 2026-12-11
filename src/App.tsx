import { useState } from "react";
import { FocusView } from "./components/FocusView";
import { IconGear, IconNow, IconPark, IconProgress, IconThreads, Logo } from "./components/Icons";
import { NowView } from "./components/NowView";
import { Onboarding } from "./components/Onboarding";
import { ParkSheet, type ParkCtx } from "./components/ParkSheet";
import { ProgressView } from "./components/ProgressView";
import { SettingsView } from "./components/SettingsView";
import { ThreadEditor } from "./components/ThreadEditor";
import { ThreadsView } from "./components/ThreadsView";
import { Toasts } from "./components/Toasts";
import type { Size, Thread } from "./core/types";
import { useHotkeys } from "./hooks/useHotkeys";
import { useRoute, type Route } from "./hooks/useRoute";
import { useStore } from "./store/StoreProvider";

const NAV: { r: Route; label: string; Icon: typeof IconNow }[] = [
  { r: "now", label: "Now", Icon: IconNow },
  { r: "threads", label: "Threads", Icon: IconThreads },
  { r: "progress", label: "Progress", Icon: IconProgress },
  { r: "settings", label: "Settings", Icon: IconGear },
];

export function App() {
  const { data, ready, dispatch } = useStore();
  const [route] = useRoute();
  const [park, setPark] = useState<ParkCtx | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const session = data.session;

  const start = (t: Thread, size: Size, step: string, windowMin: number) =>
    dispatch({ type: "startSession", session: { threadId: t.id, size, step, windowMin, startedAt: Date.now() } });

  const endSession = (kind: "done" | "interrupted") => {
    if (!session) return;
    setPark({ threadId: session.threadId, kind, minutes: (Date.now() - session.startedAt) / 6e4, step: session.step, size: session.size });
  };

  useHotkeys({ p: () => setPark({ kind: "park" }) }, ready && !session);

  if (!ready) return <main className="onb" aria-busy="true"><Logo /></main>;
  if (!data.settings.onboarded && !data.threads.length) return <Onboarding />;

  return (
    <>
      <a className="sr" href="#main">Skip to content</a>
      <header className="top">
        <div className="wrap">
          <a className="brand" href="#now" aria-label="Pickup, home"><Logo /> Pickup</a>
          <nav className="nav" aria-label="Main">
            {NAV.slice(0, 3).map(({ r, label }) => (
              <a key={r} href={`#${r}`} aria-current={route === r ? "page" : undefined}>{label}</a>
            ))}
          </nav>
          <a className="btn ghost icon gear" href="#settings" aria-label="Settings" aria-current={route === "settings" ? "page" : undefined}>
            <IconGear />
          </a>
        </div>
      </header>

      <main id="main">
        {route === "now" && <NowView onStart={start} onPark={() => setPark({ kind: "park" })} />}
        {route === "threads" && <ThreadsView onStart={start} onPark={(id) => setPark({ kind: "park", threadId: id })} onEdit={setEditing} />}
        {route === "progress" && <ProgressView />}
        {route === "settings" && <SettingsView />}
      </main>

      {!session && data.threads.some((t) => !t.archived) && (
        <button className="fab" onClick={() => setPark({ kind: "park" })} aria-label="Park a note (P)">
          <IconPark /> Park <kbd aria-hidden="true">P</kbd>
        </button>
      )}

      <nav className="tabbar" aria-label="Main">
        {NAV.map(({ r, label, Icon }) => (
          <a key={r} href={`#${r}`} aria-current={route === r ? "page" : undefined}><Icon /> {label}</a>
        ))}
      </nav>

      {session && <FocusView session={session} onEnd={endSession} />}
      <ParkSheet ctx={park} onClose={() => setPark(null)} />
      <ThreadEditor target={editing} onClose={() => setEditing(null)} />
      <Toasts />
    </>
  );
}
