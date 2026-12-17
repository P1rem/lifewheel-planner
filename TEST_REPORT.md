# Test report

## Automated

- `node --check` on extracted JS: pass.
- `tests/flow-test.mjs` (JSDOM): **213 / 213 checks pass, 0 failed**. Covers dates, Mon/Sun week starts, 20+ parser phrases, streak edge cases, completion %, snapshot rotation, Unicode setup-code round trip, all screens, sample load/clear, setup code, reset, snapshot restore, import, corrupted storage, blocked storage, XSS, 100 tasks, persistence.
- `window.__selfTest()` in Chromium: **75 / 75 pass, 0 failed**.
- Contrast audit (all 16 theme sets, text/bg, on-accent/accent, on-accent/accent-2): **0 failures**.
- Embedded setup prompt equals `SETUP_PROMPT.txt`: equal (4340 bytes).
- JSDOM console errors during flow test: none. Chromium console errors across screens: none.

## Browser (Chromium, headless)

- Screenshots taken at 380, 768, 1280, and 1920 px widths for Today, Week, Habits, Goals, Year, Life Wheel, Me, plus welcome, palette, sample modal, dark mode, reduced motion, and print. No horizontal overflow at any width. Reduced-motion animation duration is ~0.000001 s. Print hides sidebar, tabbar, topbar, toasts, modal root, confetti, banners, year tip, skip link.
- Keyboard: Ctrl/Cmd+K opens and Esc closes the palette; `g` then a letter jumps screens.

## Edge cases verified

- Today outside 2027 defaults to 2027-01-01 with "Jump to today" pill.
- Empty day = 0%; 100% day triggers confetti and "Perfect day" toast.
- Habit streak skips unscheduled days and does not break on an undone today.
- Corrupted localStorage recovers to snapshot then defaults.
- Blocked localStorage keeps working in memory with banner.
- XSS: user text is escaped; no inline handlers with user data.

## Not checked

- Real-device touch and screen-reader announcements (ARIA roles and focus-visible styles are present, but not tested with assistive tech).
- Firefox/Safari visual differences beyond Chromium screenshots.
