# Contributing to Pickup

Thanks for helping. Pickup exists for people whose days are fragmented, so every change should make it **faster to resume** or **lighter to use**, never heavier.

## Ground rules

- **One problem, solved well.** Pickup keeps the thread of deep work. Features that turn it into a general to-do app, calendar or habit tracker will likely be declined. Open an issue first if you're unsure.
- **Nothing should take more than 10 seconds** in the middle of someone's day.
- **No guilt mechanics.** No streaks, no red "missed" days.
- **Local-first.** Don't add a backend dependency to core features. AI must stay optional, with the offline fallback working.

## Setup

```bash
npm install
npm run dev
```

Before opening a PR:

```bash
npm run typecheck && npm test && npm run build
```

CI runs the same three commands.

## Where things go

- Decision logic (what to suggest, sizing, pace, warmth, digests) → `src/core/`, as pure functions **with tests**.
- State changes → a new `Action` in `src/store/reducer.ts`, with a test.
- AI prompt or parsing → `src/ai/`. Keep `toBrief()` strict: a bad reply must never erase user data.
- UI → `src/components/`. Use the existing tokens in `src/styles/global.css`. Every control needs a visible focus state and a 44 px touch target.

## Commit style

Short, imperative subject lines: `Add low-energy sizing to focus mode`.
