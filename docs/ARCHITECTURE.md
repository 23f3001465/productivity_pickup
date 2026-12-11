# Architecture

Pickup is a local-first single-page app: React 19 + TypeScript + Vite, no backend.
The design goal is that **everything that decides what you should do next is a small pure function** you can read and test, and the UI is a thin layer over it.

```
┌────────────────────── components/ (React) ───────────────────────┐
│  Now · Focus mode · Park sheet · Threads · Progress · Settings   │
└───────────────┬───────────────────────────────┬──────────────────┘
                │ dispatch(Action)              │ park(note)
        ┌───────▼────────┐              ┌───────▼────────┐
        │ store/reducer  │◄─applyBrief──│   ai/brain     │
        │  (pure)        │              │ AI → fallback  │
        └───────┬────────┘              └───────┬────────┘
                │                               │
        ┌───────▼────────┐              ┌───────▼────────┐
        │ store/persist  │              │ core/heuristic │  (offline brain)
        │ IndexedDB      │              │ core/engine    │  (rank, size, pace, warmth)
        └────────────────┘              └────────────────┘
```

## Data model (`src/core/types.ts`)

| Type | What it is |
| --- | --- |
| `Thread` | Something you're going deep on: `state` (where you stopped), `steps` (`tiny`/`step`/`deep`), `question`, `recall`, `stuck`/`unstick`, `focus`, learned `pace`, `lastTouchedAt` |
| `Note` | A trace left whenever you stop: `kind` (`park`/`done`/`interrupted`), `minutes`, the `step` you were on, and `learned` (filled by the brain) |
| `Stray` | A one-line thought parked mid-session |
| `Session` | The running focus session (persisted, so a refresh doesn't lose it) |

All state is one `Data` object, changed only through `store/reducer.ts`. `migrate()` repairs anything loaded or imported, so a corrupt or old file can never crash the app.

## The decisions (`src/core/engine.ts`)

**Sizing a gap.** `sizeFor(window, pace, lowEnergy)` divides the window by the thread's learned pace, halves it for low energy, and maps `<12 min → tiny`, `<45 → step`, else `deep`. If that size has no step, `stepFor` falls back to the nearest size, then to a generic re-entry step.

**Choosing a thread.** `rank()` scores each live thread:

```
score = 4 · isMainFocus
      + 4 · (1 − warmth)            warmth halves every 3 days untouched
      + 1 · (stuck and gap ≤ 15 min) short gaps suit thinking, not doing
      − 0.8 · (touched < 1 hour ago) don't loop on one thread all day
```

*Something else* steps through the ranked list. Every pick shows its reasons in plain words (`reasons()`), so the choice never feels arbitrary.

**Learning pace.** When you finish a step, `updatePace` blends the real/planned ratio into the thread's pace (EMA, α = 0.3, clamped 0.5–3). Interrupted sessions don't count: an interruption isn't slowness.

## The brain (`src/ai`, `src/core/heuristic.ts`)

When a note is saved:

1. The reducer records it immediately (touch time, sessions, pace, clears a finished step). The UI never waits on the network.
2. `think()` builds a prompt with the thread, its previous state and steps, the last 6 notes and the new note, and asks Claude for a strict JSON brief.
3. `toBrief()` validates every field. Anything missing or malformed keeps the previous value, so a bad reply can't wipe a thread.
4. On any failure (no key, offline, 401, 429, unparsable reply), the **offline heuristic** produces the brief instead: sentence splitting plus cue words (`next`, `try`, `turns out`, `ruled out`, `?`) and "same opening across 3 notes" for stuck detection.

## Persistence (`src/store/persist.ts`)

- One IndexedDB record, saved 250 ms after each change and flushed when the tab is hidden. Falls back to `localStorage` where IndexedDB is blocked.
- `BroadcastChannel` reloads other open tabs after a save, so two windows don't overwrite each other.
- Export/import is plain JSON. The API key is stripped on export and kept on import.

## Offline / PWA

`public/sw.js` caches built assets cache-first and pages network-first, so the app opens with no signal. AI calls are never cached.

## Testing

`npm test` runs Vitest over the pure modules: ranking, sizing, pace, warmth, activity buckets, the offline brain, reply parsing, prompt contents, reducer transitions, migration, the progress digest, and an IndexedDB round trip (via `fake-indexeddb`).
