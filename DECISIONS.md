# Decisions

Ambiguities resolved while building. See `TEST_REPORT.md` for verification.

- Source is split into `src/` (CSS, JS modules, shell) and bundled by `build.mjs` into one `planner.html`. The embedded `SETUP_PROMPT` is byte-identical to `SETUP_PROMPT.txt`.
- `APP_TITLE = "My 2027 Planner"` is the only title string, used in the tab and sidebar.
- Parser heuristic: `at 8` means 08:00 for 7–11, 13:00–18:00 for 1–6; weekly repeat without an explicit date anchors to 2027-01-01 (clamped).
- Command palette: a query with a title shows "Add item" first; a date-only query shows "Jump" first.
- Setup code: `PLAN1:` + base64 (UTF-8, Unicode-safe) or raw JSON. Merge applies profile fields if present and appends lists; Replace resets to defaults first. Both take a forced safety snapshot. Validation and caps are applied.
- Week start toggle and custom look apply live. Picking a preset clears custom overrides.
- Sample data anchor is the real today if inside 2027, otherwise 2027-02-24. Sample spans 2027-01-01 to the anchor; perfect days are forced on anchor-1 and anchor-2. Real days are never overwritten. Sample records are tagged and removed by "Clear sample data".
- Confirmation dialogs use one `confirm-go` action that dispatches to a stored action name.
- All eight looks have light and dark variants (16 token sets). Two light accent-2 values were darkened for AA contrast: midnight/light `#7C3AED`, ocean/light `#0369A1`.
- The water-glass widget uses its own `.water-glass` class so it does not collide with the `.glass` glassmorphism class.
- `[hidden]` is forced to `display: none` because `.banner` and similar rules set `display: flex`.
- Scroll resets to top on screen change.
- Confirmation and safety: corrupted JSON recovers to the latest valid snapshot, then defaults, with a banner. Blocked storage keeps working in memory with a banner.
