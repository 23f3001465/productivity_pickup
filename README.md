<div align="center">

<img src="public/icon.svg" width="72" alt="" />

# Pickup

**Keep the thread of deep work when your day keeps breaking it.**

Park a 10-second note when you're pulled away. When a gap opens up, tap how long you have and get one next step that fits, plus exactly where you left off.

Local-first · works offline · installable · AI optional · MIT

<img src="docs/screenshots/now.png" alt="Pickup's home screen: pick how much time you have, get one sized step and a note on where you left off" width="860" />

</div>

---

## The problem

Most people who want to get *good* at something don't lack motivation. They lack **unbroken time**. Routines take big chunks of the day, and the rest arrives in unpredictable pieces: 7 minutes here, 25 there, an hour if you're lucky.

Deep work doesn't die from the interruption. It dies in the **restart**: *where was I, what was I about to try, is it even worth starting with only 15 minutes?* By the time you've reloaded the context, the gap is gone. Do that a few times a day and a hard skill never compounds.

To-do apps and habit trackers don't fix this. They track *boxes ticked*. Real progress (understanding something, ruling out a dead end) is uneven and invisible, so trackers make your best days look like zeros.

## What Pickup does

| When… | You do | Pickup does |
| --- | --- | --- |
| **You're pulled away** | Park a messy note, typed or spoken, in ~10 s | Turns it into a resume-cold summary, an open question, and next steps in three sizes |
| **A gap appears** | Tap **5 / 15 / 30 / 60+** minutes | Picks the right thread and the step that fits the gap. One move, not a list |
| **You start** | Answer a 30-second warm-up question from memory | Full-screen focus mode with a timer and a place to park stray thoughts |
| **You stop** | Tap *Done* or *Interrupted* and add a line | Learns your real pace, notices when you're going in circles |
| **Someone asks "how's it going?"** | Open *Progress* | Shows what you figured out, built or ruled out. Copy it as Markdown |

### Designed around the hard parts

- **Sized steps, not tasks.** Each thread always has a *tiny* (5 min), *next* (25 min) and *deep* (60 min) step ready, so no gap is too short to use.
- **It learns your pace.** If steps in one area keep taking 1.6× longer than planned, Pickup quietly gives you smaller ones there.
- **Recall warm-up.** Sessions open with a question about where you left off. Retrieving context from memory loads it back faster and deeper than rereading.
- **Stuck detection.** Circling the same obstacle across 3+ notes? Pickup says so and suggests a genuinely different approach.
- **Threads cool down, visibly.** Each thread's bookmark ribbon fades from red to amber to slate as it goes untouched. Cold threads get priority before they're lost.
- **One main focus.** You can have several threads, but only one is *the* deep thing. Pickup protects it.
- **Stray-thought parking.** Something pops into your head mid-session? Park it in one line without leaving focus mode.
- **Progress as understanding.** The week's summary lists insights and dead ends ruled out, not streaks. Gaps are normal; nothing shames you for them.
- **Low-energy mode.** Tired? Flip one switch and everything sizes down.

## Screens

| Focus mode | Park a note | Threads | Progress |
| --- | --- | --- | --- |
| <img src="docs/screenshots/focus.png" alt="Focus mode with step, timer ring and stray-thought parking" /> | <img src="docs/screenshots/park.png" alt="Park a note sheet" /> | <img src="docs/screenshots/threads.png" alt="Thread cards with warmth ribbons and sized steps" /> | <img src="docs/screenshots/progress.png" alt="Progress page listing insights per thread" /> |

<img src="docs/screenshots/mobile-dark.png" alt="Phone layout in dark mode" width="260" align="right" />

Dark mode, a phone layout (bottom tab bar, one-thumb *Park* button) and keyboard shortcuts are built in. The 30-second recall warm-up that opens every session is in [`docs/screenshots/focus-warmup.png`](docs/screenshots/focus-warmup.png).

<br clear="right" />

## Quick start

```bash
git clone https://github.com/<you>/pickup.git
cd pickup
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

```bash
npm test           # unit tests (Vitest)
npm run typecheck  # strict TypeScript
npm run build      # production build in dist/
npm run preview    # serve the production build
```

Requires Node 20.19+ (see `.nvmrc`).

**Want to see it full of data?** Open **Settings → Import backup** and choose [`docs/demo-data.json`](docs/demo-data.json): three threads and two weeks of notes, which is handy for demos.

### Deploy

The build is a static site with relative paths, so it runs from any host or sub-path.

- **GitHub Pages:** push to `main`. `.github/workflows/deploy-pages.yml` builds and publishes it (enable Pages → *GitHub Actions* in repo settings).
- **Netlify / Vercel / Cloudflare Pages:** build command `npm run build`, output directory `dist`.

Once it's open, use *Install* / *Add to Home Screen* to get it as an app that works offline.

## AI (optional)

Pickup works fully **without AI**: an offline rule-based "brain" pulls the next step, open question and insight out of your notes.

Add an Anthropic API key in **Settings** for much better results. Claude then reads your recent notes and writes:
a 1–2 sentence *resume-cold* summary · tiny / next / deep steps in your own terms · a recall warm-up question · what you learned or ruled out · whether you're going in circles, and what to try instead.

- Your key is stored **only in your browser** and sent **only to `api.anthropic.com`**.
- If a request fails (offline, bad key, rate limit), Pickup falls back to the offline brain. A note is never lost.
- The model is configurable (default `claude-sonnet-5-5`).

## Privacy

There is no backend and no account. All data lives in your browser's IndexedDB. **Export backup** / **Import backup** in Settings move it between devices; exports never include your API key.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1`–`4` | Pick 5 / 15 / 30 / 60+ minutes |
| `Enter` | Start the suggested step |
| `S` | Something else |
| `L` | Toggle low energy |
| `P` | Park a note from anywhere |
| `Ctrl/⌘ + Enter` | Save a note |
| `Esc` | Close a sheet |

## How it works

```
src/
  core/        pure logic, no React: types, ranking, pace, warmth, offline brain, progress digest
  ai/          Anthropic client, prompt, strict reply parsing, brain = AI with offline fallback
  store/       reducer (all state changes), IndexedDB persistence, React provider
  hooks/       dictation (Web Speech API), hash router, hotkeys, ticking clock
  components/  Now, Focus mode, Park sheet, Threads, Progress, Settings, Onboarding
```

Everything that decides *what you should do next* lives in `src/core` as small, pure, tested functions. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model and the ranking and pacing logic.

## Roadmap

- Optional end-to-end-encrypted sync between devices
- Calendar awareness: suggest a size from your actual free slot
- Local models (WebGPU) as a private AI option
- Share a read-only progress page with a mentor

Ideas and PRs welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
