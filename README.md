# My 2027 Planner

A private, single-file life planner for 2027. Open `planner.html` in any modern browser. No internet, build step, or server is required.

## Open it

- Double-click `planner.html`, or drag it into a browser window.
- Works offline. All data stays in this browser (localStorage key `planner2027:v1`).
- Supported browsers: current Chrome, Edge, Firefox, Safari. Uses `color-mix`, `:has`, and `backdrop-filter`.

## Screens

- **Today** — day progress ring, schedule, to-do, habits, water, sleep, move, reading, check-in, win, intention, week glance, quit streaks, goals, notes, and a top-priority field.
- **Week** — seven-day columns, smart entry (`Gym Tue 7pm`, `Dentist 4pm`), drag and drop to move events, edit with scope (this / this and following / all), and a move dialog.
- **Habits** — daily/weekly/monthly habits, streaks, starter ideas, archive.
- **Goals** — progress, steps, filters, completion animation.
- **Year** — 365-day grid with tooltips and month averages.
- **Life Wheel** — radar of 8 life areas, sliders, snapshots and overlay.
- **Me** — profile, appearance (8 looks × light/dark + custom editor), targets, cards, preferences, data tools.

## Data and safety

- Autosave about 300 ms after a change.
- Safety snapshots: up to 3, at most one automatic per local day when data changes.
- Weekly backup reminder banner; corrupted storage recovers to the latest valid snapshot, then defaults, with a banner.
- Export / import JSON backup. Setup code (`PLAN1:` + base64 UTF-8 JSON, or raw JSON) with Merge / Replace and a preview.
- `Clear sample data` removes only tagged sample entries.

## Keyboard

- `Cmd/Ctrl+K` command palette. `g` then `t/w/h/g/y/l/m` jumps to a screen. `n` quick add on Week. `?` shortcuts help. `Esc` closes modals.

## Self-test

Open the console and run `window.__selfTest()`. It logs a pass/fail table (75 checks: dates, week starts, parser phrases, streaks, completion, snapshots, Unicode setup code).

## Files

- `planner.html` — the app (single file).
- `SETUP_PROMPT.txt` — the setup prompt embedded in the app (identical copy).
- `src/` — source parts and `build.mjs` (rebuild with `node build.mjs`).
- `tests/flow-test.mjs` — JSDOM flow test (213 checks).
