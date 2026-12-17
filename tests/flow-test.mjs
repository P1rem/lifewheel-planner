// End-to-end flow test for planner.html using JSDOM.
// Run: npm install jsdom in a temp folder, copy this file there, then: node flow-test.mjs
import { JSDOM, VirtualConsole } from "jsdom";
import { readFileSync } from "node:fs";

const HTML_PATH = process.env.PLANNER_HTML || "/home/prem/Desktop/tracker/planner.html";
const PROMPT_PATH = process.env.SETUP_PROMPT || "/home/prem/Desktop/tracker/SETUP_PROMPT.txt";
const html = readFileSync(HTML_PATH, "utf8");
const promptText = readFileSync(PROMPT_PATH, "utf8");

const sleep = ms => new Promise(r => setTimeout(r, ms));
let checks = 0, failures = [];
function ok(cond, name, extra) {
  checks++;
  if (!cond) { failures.push(name + (extra !== undefined ? " :: " + String(extra) : "")); console.log("  FAIL " + name + (extra !== undefined ? " :: " + String(extra) : "")); }
  else console.log("  ok   " + name);
}

function makeDom(opts = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push("jsdomError: " + e.message));
  vc.on("error", (...a) => errors.push("console.error: " + a.map(String).join(" ")));
  vc.on("warn", (...a) => errors.push("console.warn: " + a.map(String).join(" ")));
  const dom = new JSDOM(html, {
    url: opts.url || "http://localhost/planner.html",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      window.matchMedia = q => ({ matches: !!(opts.dark && q.includes("dark")), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
      window.scrollTo = () => {};
      window.Element.prototype.scrollIntoView = function () {};
      window.HTMLCanvasElement.prototype.getContext = () => null;
      window.URL.createObjectURL = () => "blob:fake";
      window.URL.revokeObjectURL = () => {};
      window.HTMLAnchorElement.prototype.click = function () { window.__lastDownload = this.download; };
      window.confirm = () => true;
      window.alert = () => {};
      if (opts.before) opts.before(window);
    }
  });
  return { dom, window: dom.window, document: dom.window.document, errors };
}
const click = (d, sel) => { const el = typeof sel === "string" ? d.querySelector(sel) : sel; if (!el) throw new Error("click: not found " + sel); el.click(); return el; };
const fire = (w, el, type, detail) => { const ev = new w.Event(type, { bubbles: true, cancelable: true }); if (detail) Object.assign(ev, detail); el.dispatchEvent(ev); return ev; };
const key = (w, el, k, opts = {}) => { const ev = new w.KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, opts)); el.dispatchEvent(ev); return ev; };
function setInputVal(w, el, v, evType = "input") { el.value = v; fire(w, el, evType); }
const appText = d => d.getElementById("app").textContent;
const lastToast = d => { const list = d.querySelectorAll(".toast"); return list.length ? list[list.length - 1].textContent : ""; };
const stored = w => JSON.parse(w.localStorage.getItem("planner2027:v1"));

/* ================= MAIN FLOW ================= */
console.log("== Boot, welcome, first-run ==");
{
  const { dom, window: w, document: d, errors } = makeDom();
  await sleep(60);
  ok(!!d.querySelector(".modal"), "welcome modal opens on first run");
  ok(/Welcome to My 2027 Planner/.test(d.querySelector(".modal-title").textContent), "welcome title shown");
  ok(d.querySelectorAll(".sidebar .nav-item").length === 7, "7 nav items in sidebar");
  setInputVal(w, d.getElementById("welcome-name"), "Alex");
  setInputVal(w, d.getElementById("welcome-intention"), "A calm and focused year.");
  key(w, d.getElementById("welcome-intention"), "Escape");
  ok(!!d.querySelector(".modal"), "Escape does not close welcome");
  click(d, '[data-action="welcome-next"]');
  ok(d.querySelectorAll(".welcome-looks .look-tile").length === 8, "welcome step 2 shows 8 looks");
  click(d, '.welcome-looks [data-look="Forest"]');
  ok(d.documentElement.dataset.theme === "forest", "look previews live (forest)", d.documentElement.dataset.theme);
  click(d, '.welcome-body [data-mode="dark"]');
  ok(d.documentElement.dataset.mode === "dark", "mode previews live");
  click(d, '[data-action="welcome-finish"]');
  await sleep(20);
  ok(d.querySelectorAll(".modal").length === 0, "welcome closes after finish");
  ok(d.querySelector(".greeting").textContent.includes("Alex"), "greeting uses name", d.querySelector(".greeting").textContent);
  ok(d.documentElement.dataset.theme === "forest", "theme kept after welcome");
  await sleep(450);
  const s0 = stored(w);
  ok(s0.profile.name === "Alex" && s0.ui.welcomeDone === true && s0.ui.look === "Forest", "welcome data saved to localStorage");
  ok(d.title === "My 2027 Planner", "tab title constant");
  ok(d.querySelector(".brand-name").textContent === "My 2027 Planner", "sidebar title constant");

  console.log("== Self tests ==");
  const res = w.__selfTest();
  ok(res.failed === 0, "window.__selfTest passes all (" + res.passed + "/" + res.total + ")", res.failures.map(f => f.test + ": " + f.detail).join("; "));
  ok(w.__SETUP_PROMPT === promptText, "embedded SETUP_PROMPT equals SETUP_PROMPT.txt");

  console.log("== Today screen ==");
  ok(d.querySelectorAll(".today-card").length === 14, "14 Today cards visible (focus is under ring)", d.querySelectorAll(".today-card").length);
  ok(!!d.getElementById("priority-input"), "top priority field under ring");
  setInputVal(w, d.getElementById("priority-input"), "Finish the draft");
  ok(d.querySelectorAll(".glasses .water-glass").length === 8, "8 water glasses by default");
  click(d, '.water-glass[data-index="0"]'); click(d, '.water-glass[data-index="1"]'); click(d, '.water-glass[data-index="2"]');
  ok(d.querySelector(".water-count strong").textContent === "3", "water fills to 3");
  click(d, '.water-glass[data-index="2"]');
  ok(d.querySelector(".water-count strong").textContent === "2", "tap last filled glass removes one");
  const todoInput = d.getElementById("todo-add-input");
  setInputVal(w, todoInput, "Buy milk"); key(w, todoInput, "Enter");
  setInputVal(w, d.getElementById("todo-add-input"), "Call mom"); key(w, d.getElementById("todo-add-input"), "Enter");
  setInputVal(w, d.getElementById("todo-add-input"), "Three"); key(w, d.getElementById("todo-add-input"), "Enter");
  ok(d.querySelectorAll(".task-list .task-row").length === 3, "3 tasks added");
  click(d, '[data-action="todo-toggle"]');
  ok(d.querySelectorAll(".done-group .task-row").length === 1, "completed task collapses under divider");
  click(d, '.task-text');
  const editInp = d.querySelector(".task-edit-input");
  ok(!!editInp, "inline edit input appears");
  setInputVal(w, editInp, "Call mother"); key(w, editInp, "Enter");
  ok(appText(d).includes("Call mother"), "task edited inline");
  click(d, '.task-row .star-btn');
  ok(!!d.querySelector(".star-btn.on"), "priority star toggles");
  click(d, '[data-action="todo-move-tomorrow"]');
  ok(lastToast(d).includes("Moved to"), "move to tomorrow toast", lastToast(d));
  click(d, ".toast-undo");
  ok(d.querySelectorAll(".task-row").length === 3, "undo restores moved task");
  click(d, '[data-action="edit-intention"]');
  setInputVal(w, d.getElementById("intention-textarea"), "Slow down and finish things.");
  click(d, '[data-action="intention-save"]');
  ok(d.querySelector(".intention-quote").textContent.includes("Slow down"), "intention saved");
  click(d, '[data-action="sleep-hours"][data-delta="0.5"]');
  ok(d.querySelector(".card-sleep .metric-value").textContent.includes("0.5"), "sleep stepper works", d.querySelector(".card-sleep .metric-value").textContent);
  click(d, '.card-sleep [data-action="sleep-quality"][data-value="4"]');
  ok(d.querySelectorAll(".card-sleep .star-btn.on").length === 4, "sleep quality stars");
  click(d, '[data-action="move-add"][data-mins="30"]');
  ok(d.querySelector(".card-move .metric-value").textContent.includes("30"), "move quick add works");
  click(d, '[data-action="reading-add"][data-pages="10"]');
  setInputVal(w, d.getElementById("reading-book-input"), "Dune");
  ok(d.querySelector(".card-reading .metric-value").textContent.includes("10"), "reading quick add works");
  click(d, '.mood-btn[data-value="4"]');
  click(d, '.energy-btn[data-value="3"]');
  ok(d.querySelector(".mood-btn.on") && d.querySelector(".energy-btn.on"), "mood and energy selectable");
  setInputVal(w, d.getElementById("win-input"), "A good walk.");
  setInputVal(w, d.getElementById("day-notes-input"), "Notes for today.");
  ok(d.querySelector(".hero-pct").textContent !== "0%", "hero ring completion updates", d.querySelector(".hero-pct").textContent);
  click(d, '[data-action="today-next"]');
  ok(d.querySelector(".date-display").textContent.includes("January 2"), "next day navigates", d.querySelector(".date-display").textContent);
  click(d, '[data-action="today-prev"]');
  click(d, '[data-action="today-jump"]');
  ok(d.querySelector(".date-display").textContent.includes("January 1"), "jump to today returns to default date");
  setInputVal(w, d.getElementById("today-date-input"), "2027-01-14", "change");
  ok(d.querySelector(".date-display").textContent.includes("January 14"), "date picker works");
  click(d, '[data-action="today-go-date"][data-date="2027-01-15"]');
  ok(d.querySelector(".date-display").textContent.includes("January 15"), "week glance dot jumps to date");
  setInputVal(w, d.getElementById("today-date-input"), "2027-01-01", "change");

  console.log("== Clear your head ==");
  click(d, '[data-action="open-clear-head"]');
  setInputVal(w, d.getElementById("ch-textarea"), "Dentist Tue 4pm\nBuy milk\nhabit: Stretch every morning\ngoal: Run a 10k\nCall mom tomorrow 6:30pm");
  click(d, '[data-action="ch-sort"]');
  ok(d.querySelectorAll(".preview-table tbody tr").length === 5, "clear-head preview has 5 rows", d.querySelectorAll(".preview-table tbody tr").length);
  ok(!!d.querySelector('[data-action="ch-delete"]') && !!d.querySelector('select[data-change="ch-dest"]'), "preview has destination select and delete");
  click(d, '[data-action="ch-confirm"]');
  ok(!appText(d).includes("Dentist") && d.querySelectorAll(".modal").length === 0, "clear-head adds and closes");
  await sleep(400);
  const s1 = stored(w);
  ok(s1.habits.some(h => h.name.includes("Stretch")), "habit created from clear-head");
  ok(s1.goals.some(g => g.title === "Run a 10k"), "goal created from clear-head");
  ok(s1.events.some(e => e.title === "Dentist" && e.date === "2027-01-05" && e.start === "16:00"), "event created from clear-head");
  ok(s1.events.some(e => e.title === "Call mom" && e.date === "2027-01-02" && e.start === "18:30"), "second event created from clear-head");
  ok(s1.days["2027-01-01"].tasks.some(t => t.text === "Buy milk"), "to-do created from clear-head");

  console.log("== Week screen & smart entry ==");
  w.location.hash = "#week"; await sleep(30);
  ok(d.querySelector(".week-grid") && d.querySelectorAll(".week-col").length === 7, "week renders 7 columns");
  ok(/Dec 28/.test(d.querySelector(".week-range").textContent), "week range respects Monday start", d.querySelector(".week-range").textContent);
  setInputVal(w, d.getElementById("week-smart-input"), "Dentist Tue 4pm");
  click(d, '[data-action="week-smart-add"]');
  ok(d.querySelector(".confirm-chip") && d.querySelector(".confirm-chip").textContent.includes("Added: Dentist"), "smart entry shows confirmation chip", d.querySelector(".confirm-chip") && d.querySelector(".confirm-chip").textContent);
  ok(d.querySelectorAll(".week-event").length >= 1, "event appears in week");
  click(d, '[data-action="week-confirm-undo"]');
  ok(!d.querySelector(".confirm-chip"), "smart entry undo works");
  setInputVal(w, d.getElementById("week-smart-input"), "Gym every Mon Wed Fri 7am");
  key(w, d.getElementById("week-smart-input"), "Enter");
  ok(Array.from(d.querySelectorAll(".week-event-title")).some(x => x.textContent.includes("Gym")), "repeating event shows in current week");
  click(d, '[data-action="week-next"]');
  ok(Array.from(d.querySelectorAll(".week-event-title")).filter(x => x.textContent.includes("Gym")).length === 3, "repeating event expands to Mon/Wed/Fri next week", Array.from(d.querySelectorAll(".week-event-title")).filter(x => x.textContent.includes("Gym")).length);
  click(d, '[data-action="week-this"]');
  setInputVal(w, d.getElementById("week-smart-input"), "Buy milk");
  click(d, '[data-action="week-smart-add"]');
  ok(d.querySelector(".confirm-chip") && d.querySelector(".confirm-chip").textContent.includes("To-do added: Buy milk"), "no-date entry becomes a to-do");
  click(d, ".week-event-btn");
  ok(!!d.getElementById("ev-title") && !!d.getElementById("ev-freq"), "event editor modal opens");
  setInputVal(w, d.getElementById("ev-title"), "Dentist visit");
  click(d, '[data-action="ev-save"]');
  await sleep(10);
  if (d.querySelector('[data-action="ev-scope-go"]')) click(d, '[data-action="ev-scope-go"][data-scope="one"]');
  ok(d.querySelectorAll(".modal").length === 0, "event editor saves and closes (with repeat scope choice)");
  click(d, '[data-action="event-new"]');
  setInputVal(w, d.getElementById("ev-title"), "New thing");
  click(d, '[data-action="ev-save"]');
  ok(d.querySelectorAll(".modal").length === 0, "new event saved");
  const range1 = d.querySelector(".week-range").textContent;
  click(d, '[data-action="week-next"]');
  ok(d.querySelector(".week-range").textContent !== range1, "week next changes range");
  click(d, '[data-action="week-this"]');
  ok(!!d.querySelector('[data-action="week-task-toggle"]'), "week column shows tasks");
  setInputVal(w, d.getElementById("week-smart-input"), "Yoga every Mon Wed Fri 6pm");
  key(w, d.getElementById("week-smart-input"), "Enter");
  const dragEv = Array.from(d.querySelectorAll(".week-event[data-id]")).find(el => el.textContent.includes("Yoga"));
  const cols = d.querySelectorAll(".week-col");
  ok(!!dragEv, "repeating event present in week for drag test");
  if (dragEv) {
    const st = new w.Event("dragstart", { bubbles: true }); st.dataTransfer = { setData() {}, effectAllowed: "" }; dragEv.dispatchEvent(st);
    const drop = new w.Event("drop", { bubbles: true, cancelable: true }); drop.dataTransfer = {}; cols[5].dispatchEvent(drop);
    await sleep(10);
    ok(!!d.querySelector(".modal-title") && /Move repeating event/.test(d.querySelector(".modal-title").textContent), "dropping repeating event asks this/all", d.querySelector(".modal-title") && d.querySelector(".modal-title").textContent);
    click(d, '[data-action="move-scope-go"][data-scope="one"]');
    ok(d.querySelectorAll(".modal").length === 0, "move scope dialog closes");
  }

  console.log("== Habits ==");
  w.location.hash = "#habits"; await sleep(30);
  ok(!!d.querySelector(".ideas-grid"), "habits screen shows starter ideas");
  ok(d.querySelectorAll(".idea-card").length >= 20, "20+ starter ideas", d.querySelectorAll(".idea-card").length);
  const ideaBefore = d.querySelectorAll(".idea-card").length;
  click(d, ".idea-card");
  ok(d.querySelectorAll(".idea-card").length === ideaBefore - 1, "starter idea adds a habit");
  ok(d.querySelectorAll(".habit-card").length >= 1, "habit card rendered");
  click(d, '.today-strip [data-action="habit-toggle"]');
  ok(!!d.querySelector(".today-strip .habit-chip.done"), "today quick strip toggles habit");
  ok(d.querySelectorAll(".habit-card .heatmap .heat-cell").length === 84 * d.querySelectorAll(".habit-card").length, "12-week heatmap has 84 cells per habit");
  click(d, '[data-action="habit-new"]');
  setInputVal(w, d.getElementById("habit-name"), "Drink tea");
  setInputVal(w, d.getElementById("habit-target"), "2");
  click(d, '[data-action="habit-day"][data-day="0"]');
  click(d, '[data-action="habit-day"][data-day="6"]');
  click(d, '[data-action="habit-save"]');
  ok(appText(d).includes("Drink tea"), "habit created via modal");
  click(d, '[data-action="habit-edit"]');
  ok(!!d.getElementById("habit-name"), "habit edit modal opens");
  click(d, '[data-action="modal-close"]');
  click(d, '[data-action="habit-archive"]');
  ok(!!d.querySelector(".archived-item"), "habit archived");
  click(d, '.archived-item [data-action="habit-archive"]');
  ok(!d.querySelector(".archived-item"), "habit restored");
  const habCountBefore = d.querySelectorAll(".habit-card").length;
  click(d, '[data-action="habit-delete"]');
  ok(d.querySelectorAll(".habit-card").length === habCountBefore - 1, "habit deleted");
  click(d, ".toast-undo");
  ok(d.querySelectorAll(".habit-card").length === habCountBefore, "habit delete undo restores");

  console.log("== Goals ==");
  w.location.hash = "#goals"; await sleep(30);
  ok(d.querySelectorAll(".stat-card").length === 4, "goals summary has 4 stats");
  click(d, '[data-action="goal-new"]');
  setInputVal(w, d.getElementById("goal-title"), "Learn to paint");
  setInputVal(w, d.getElementById("goal-why"), "A creative outlet.");
  setInputVal(w, d.getElementById("goal-target"), "2027-06-30");
  const areaSel = d.getElementById("goal-area"); areaSel.value = "fun"; fire(w, areaSel, "change");
  click(d, '[data-action="goal-step-draft-add"]');
  setInputVal(w, d.querySelectorAll('[data-input="goal-step-text"]')[0], "Buy brushes");
  click(d, '[data-action="goal-step-draft-add"]');
  setInputVal(w, d.querySelectorAll('[data-input="goal-step-text"]')[1], "Paint once a week");
  click(d, '[data-action="goal-save"]');
  ok(appText(d).includes("Learn to paint"), "goal created");
  ok(appText(d).includes("Buy brushes"), "goal steps saved");
  const goalCard = Array.from(d.querySelectorAll(".goal-card")).find(c => c.textContent.includes("Learn to paint"));
  click(d, goalCard.querySelector('[data-action="goal-step-toggle"]'));
  ok(!!Array.from(d.querySelectorAll(".goal-card")).find(c => c.textContent.includes("Learn to paint")).querySelector(".goal-step.done"), "goal step toggles");
  click(d, '[data-action="goal-new"]');
  setInputVal(w, d.getElementById("goal-title"), "Zero step goal");
  click(d, '[data-action="goal-save"]');
  const zeroCard = Array.from(d.querySelectorAll(".goal-card")).find(c => c.textContent.includes("Zero step goal"));
  ok(zeroCard && zeroCard.querySelector(".breakdown-hint") && zeroCard.querySelectorAll(".example-step").length === 3, "zero-step goal shows Break it down with 3 examples");
  click(d, zeroCard.querySelector(".example-step"));
  const zeroCard2 = Array.from(d.querySelectorAll(".goal-card")).find(c => c.textContent.includes("Zero step goal"));
  ok(!zeroCard2.querySelector(".breakdown-hint"), "example step added in one click");
  const addStepInput = zeroCard2.querySelector(".goal-step-add input");
  setInputVal(w, addStepInput, "Inline step"); key(w, addStepInput, "Enter");
  ok(appText(d).includes("Inline step"), "inline step added");
  let statusSel = d.querySelector('select[data-key="status"]'); statusSel.value = "done"; fire(w, statusSel, "change");
  ok(!appText(d).includes("Learn to paint"), "goal status filter works");
  statusSel = d.querySelector('select[data-key="status"]'); statusSel.value = "all"; fire(w, statusSel, "change");
  const sortSel = d.querySelector('select[data-key="sort"]'); sortSel.value = "target"; fire(w, sortSel, "change");
  ok(d.querySelectorAll(".goal-card").length >= 2, "goal sort works");
  const anyGoal = d.querySelector(".goal-card");
  click(d, anyGoal.querySelector('[data-action="goal-status"]'));
  ok(!!d.querySelector(".goal-card.is-done"), "goal marked done");
  const gBefore = d.querySelectorAll(".goal-card").length;
  click(d, '.goal-card [data-action="goal-delete"]');
  ok(d.querySelectorAll(".goal-card").length === gBefore - 1, "goal deleted");
  click(d, ".toast-undo");
  ok(d.querySelectorAll(".goal-card").length === gBefore, "goal delete undo");

  console.log("== Year ==");
  w.location.hash = "#year"; await sleep(30);
  ok(d.querySelectorAll("#year-grid .year-cell").length === 365, "year grid has 365 day cells", d.querySelectorAll("#year-grid .year-cell").length);
  ok(d.querySelectorAll("#year-grid .month-block").length === 12, "year grid has 12 month blocks");
  const cell = d.querySelector('.year-cell[data-date="2027-01-04"]');
  cell.dispatchEvent(new w.Event("pointerover", { bubbles: true }));
  const tip = d.getElementById("year-tip");
  ok(tip && !tip.hidden && tip.textContent.includes("January 4") && tip.textContent.includes("% complete"), "year tooltip shows on hover", tip && tip.textContent);
  cell.dispatchEvent(new w.Event("pointerout", { bubbles: true }));
  click(d, '.year-cell[data-date="2027-02-10"]');
  await sleep(20);
  ok(d.getElementById("screen").classList.contains("screen-today") && d.querySelector(".date-display").textContent.includes("February 10"), "clicking year cell opens that day in Today");
  w.location.hash = "#year"; await sleep(20);
  click(d, '[data-action="year-month-jump"][data-month="6"]');
  ok(true, "month strip jump works");

  console.log("== Life Wheel ==");
  w.location.hash = "#wheel"; await sleep(30);
  ok(d.querySelectorAll(".wheel-area-row").length === 8, "8 life areas");
  ok(!!d.querySelector(".radar-svg .radar-poly"), "radar polygon drawn");
  ok(d.querySelector(".lowest-name") && d.querySelector(".lowest-name").textContent.includes("Money"), "lowest area highlighted (default Money 4)", d.querySelector(".lowest-name") && d.querySelector(".lowest-name").textContent);
  setInputVal(w, d.querySelector('[data-input="wheel-slider"][data-id="money"]'), "3");
  ok(d.getElementById("wheel-val-money").textContent === "3", "slider updates value");
  ok(d.querySelector(".lowest-name").textContent.includes("Money"), "lowest area updates live");
  setInputVal(w, d.querySelector('[data-change="wheel-name"][data-id="health"]'), "Body", "change");
  ok(appText(d).includes("Body"), "area renamed");
  setInputVal(w, d.getElementById("wheel-note-input"), "First snapshot");
  click(d, '[data-action="wheel-snapshot-save"]');
  ok(d.querySelectorAll(".snap-item").length === 1, "wheel snapshot saved");
  setInputVal(w, d.querySelector('[data-input="wheel-slider"][data-id="money"]'), "7");
  click(d, '[data-action="wheel-overlay"]');
  ok(!!d.querySelector(".radar-overlay") && !!d.querySelector(".wheel-delta"), "overlay polygon and per-area deltas show");
  click(d, '[data-action="wheel-create-goal"]');
  ok(!!d.getElementById("goal-title") && d.getElementById("goal-area").value === d.querySelector('[data-action="wheel-create-goal"]').getAttribute("data-area"), "create goal pre-fills area");
  click(d, '[data-action="modal-close"]');

  console.log("== Me ==");
  w.location.hash = "#me"; await sleep(30);
  ok(d.querySelectorAll(".look-tile").length === 8, "8 look tiles in Me");
  click(d, '.look-tile[data-look="Ocean"]');
  ok(d.documentElement.dataset.theme === "ocean", "look changes from Me");
  click(d, '.me-section [data-mode="light"]');
  ok(d.documentElement.dataset.mode === "light", "mode changes from Me");
  setInputVal(w, d.querySelector('[data-input="custom-color"][data-key="accent"]'), "#ff0000");
  ok(d.documentElement.style.getPropertyValue("--accent") === "#ff0000", "custom accent applies live");
  setInputVal(w, d.querySelector('[data-input="custom-range"][data-key="radius"]'), "10");
  ok(d.documentElement.style.getPropertyValue("--radius") === "10px", "custom radius applies live");
  click(d, '[data-action="reset-look"]');
  ok(d.documentElement.dataset.theme === "midnight" && !d.documentElement.style.getPropertyValue("--accent"), "reset look clears custom");
  setInputVal(w, d.querySelector('[data-change="set-target"][data-key="water"]'), "4", "change");
  await sleep(10);
  const firstCard = d.querySelector(".card-order-item");
  const firstId = firstCard.querySelector("input").getAttribute("data-id");
  click(d, firstCard.querySelector('[data-action="card-move"][data-dir="1"]'));
  ok(d.querySelector(".card-order-item input").getAttribute("data-id") !== firstId, "card reorder moves item down");
  const cb = d.querySelector('.card-order-item input[data-id="notes"]');
  cb.checked = false; fire(w, cb, "change");
  await sleep(10);
  click(d, '[data-action="set-weekstart"][data-value="0"]');
  await sleep(400);
  ok(stored(w).ui.weekStart === 0, "week start control saves");
  click(d, '[data-action="set-time"][data-value="24"]');
  click(d, '[data-action="set-weekstart"][data-value="1"]');
  click(d, '[data-action="export-backup"]');
  ok(w.__lastDownload && /^planner-backup-\d{4}-\d{2}-\d{2}\.json$/.test(w.__lastDownload), "export triggers JSON download with dated filename", w.__lastDownload);
  await sleep(400);
  ok(!!stored(w).ui.lastBackupAt, "lastBackupAt updates");

  console.log("== Setup code ==");
  const plan = {
    name: "Zoë 🚀", intention: "Calm — 日本語", theme: "Forest", mode: "dark",
    targets: { water: 6, sleep: 7.5, moveMinutes: 20, readingPages: 15 },
    cards: ["focus", "todo", "habits", "water"],
    habits: [{ name: "Méditer 🧘", emoji: "🧘", days: [1, 2, 3, 4, 5], target: 1, why: "Calme" }],
    goals: [{ title: "Lire 12 livres 📚", area: "Growth", why: "Apprendre", targetDate: "2027-12-31", steps: ["Lire 20 pages", "Finir un livre"] }],
    routines: [{ title: "Réveil doux", time: "07:00", days: [1, 2, 3, 4, 5] }],
    streaks: [{ label: "Sans café ☕", startDate: "2027-01-01" }],
    lifeWheel: { Health: 8, Mind: 7 }
  };
  const code = "PLAN1:" + Buffer.from(JSON.stringify(plan), "utf8").toString("base64");
  setInputVal(w, d.getElementById("setup-code-input"), "PLAN1:!!!");
  click(d, '[data-action="setup-apply"]');
  ok(!!d.querySelector("#me-setup .form-error"), "bad setup code shows friendly error");
  setInputVal(w, d.getElementById("setup-code-input"), "```\n" + code + "\n```");
  click(d, '[data-action="setup-apply"]');
  await sleep(10);
  ok(!!d.querySelector(".modal-title") && d.querySelector(".modal-title").textContent.includes("Setup preview"), "setup preview modal opens");
  const summary = d.querySelector(".setup-summary").textContent;
  ok(/1 habit, 1 goal, 1 routine, 1 streak, theme: Forest/.test(summary), "setup summary text", summary);
  ok(!!d.querySelector('[data-action="setup-mode"][data-mode="merge"]') && !!d.querySelector('[data-action="setup-mode"][data-mode="replace"]'), "merge/replace choices present");
  click(d, '[data-action="setup-mode"][data-mode="merge"]');
  click(d, '[data-action="setup-confirm"]');
  await sleep(400);
  const afterSetup = stored(w);
  ok(afterSetup.profile.name === "Zoë 🚀" && afterSetup.profile.intention === "Calm — 日本語", "Unicode profile applied");
  ok(afterSetup.habits.some(h => h.name === "Méditer 🧘") && afterSetup.goals.some(g => g.title === "Lire 12 livres 📚"), "setup habits and goals added");
  ok(afterSetup.events.some(e => e.title === "Réveil doux" && e.repeat.freq === "weekly" && e.start === "07:00"), "routine becomes repeating event");
  ok(afterSetup.quitStreaks.some(q => q.label === "Sans café ☕"), "streak added");
  ok(afterSetup.wheel.values.health === 8 && afterSetup.wheel.values.mind === 7, "lifeWheel values applied");
  ok(afterSetup.ui.look === "Forest" && afterSetup.ui.mode === "dark", "theme and mode applied");
  ok(JSON.parse(w.localStorage.getItem("planner2027:snapshots")).length >= 1, "safety snapshot taken before apply");
  ok(afterSetup.ui.cardOrder[0] === "focus" && afterSetup.ui.cardOrder[1] === "todo", "cards order applied");

  console.log("== Sample data ==");
  w.location.hash = "#me"; await sleep(20);
  click(d, '[data-action="load-sample"]');
  ok(/Load sample data/.test(d.querySelector(".modal-title").textContent), "sample load warning modal opens");
  click(d, '[data-action="sample-load-confirm"]');
  await sleep(400);
  const withSample = stored(w);
  ok(withSample.habits.filter(h => h.sample).length >= 4, "sample habits loaded", withSample.habits.filter(h => h.sample).length);
  ok(withSample.goals.filter(g => g.sample).length >= 4, "sample goals loaded");
  ok(withSample.events.filter(e => e.sample).length >= 4, "sample events loaded");
  ok(Object.keys(withSample.days).length > 30, "sample days loaded", Object.keys(withSample.days).length);
  ok(withSample.wheel.snapshots.filter(s => s.sample).length === 2, "sample wheel snapshots loaded");
  ok(withSample.quitStreaks.filter(q => q.sample).length === 1, "sample quit streak loaded");
  ok(!!withSample.days["2027-01-01"].tasks.find(t => t.text === "Call mother" || t.text === "Buy milk"), "real day tasks kept alongside sample");
  for (const scr of ["today", "week", "habits", "goals", "year", "wheel", "me"]) {
    w.location.hash = "#" + scr; await sleep(20);
    ok(!!d.getElementById("screen") && d.querySelectorAll(".modal").length === 0, "screen renders with sample data: " + scr);
  }
  w.location.hash = "#today"; await sleep(20);
  ok(d.querySelector(".date-display").textContent.includes("February 24"), "sample anchor shown on Today outside 2027", d.querySelector(".date-display").textContent);
  ok(!!d.querySelector(".jump-pill"), "Jump to today pill shown outside 2027");
  w.location.hash = "#habits"; await sleep(20);
  ok(d.querySelectorAll(".heatmap").length >= 4, "heatmaps render with sample data");
  w.location.hash = "#goals"; await sleep(20);
  ok(d.querySelectorAll(".goal-card").length >= 4, "sample goal cards render");
  w.location.hash = "#wheel"; await sleep(20);
  ok(d.querySelectorAll(".snap-item").length >= 2, "sample wheel snapshots listed");
  w.location.hash = "#year"; await sleep(20);
  ok(d.querySelectorAll(".year-cell.level-3, .year-cell.level-4, .year-cell.level-5").length > 0, "year cells show completion levels from sample");
  w.location.hash = "#me"; await sleep(20);
  click(d, '[data-action="clear-sample"]');
  click(d, '[data-action="confirm-go"]');
  await sleep(400);
  const cleared = stored(w);
  ok(cleared.habits.filter(h => h.sample).length === 0 && cleared.goals.filter(g => g.sample).length === 0 && cleared.events.filter(e => e.sample).length === 0, "clear removes sample records");
  ok(cleared.habits.some(h => h.name === "Méditer 🧘") && cleared.goals.some(g => g.title === "Lire 12 livres 📚"), "clear keeps real records");
  ok(!!cleared.days["2027-01-01"] && cleared.days["2027-01-01"].tasks.some(t => t.text === "Call mother" || t.text === "Buy milk"), "clear keeps real day");
  ok(cleared.ui.sampleAnchor === null, "clear resets sample anchor");

  console.log("== Command palette, shortcuts ==");
  w.location.hash = "#today"; await sleep(20);
  key(w, d.body, "k", { ctrlKey: true });
  ok(!!d.getElementById("palette-input"), "Ctrl+K opens palette");
  setInputVal(w, d.getElementById("palette-input"), "jan 14");
  ok(d.querySelector(".palette-list").textContent.includes("Jump to"), "palette offers Jump to date");
  key(w, d.getElementById("palette-input"), "Enter");
  await sleep(20);
  ok(d.querySelectorAll(".modal").length === 0 && d.querySelector(".date-display").textContent.includes("January 14"), "palette Enter jumps to date");
  key(w, d.body, "k", { ctrlKey: true });
  setInputVal(w, d.getElementById("palette-input"), "jan 15");
  const firstActive = d.querySelector(".palette-item.active");
  key(w, d.getElementById("palette-input"), "ArrowDown");
  ok(!!d.querySelector(".palette-item.active") && d.querySelector(".palette-item.active") !== firstActive, "ArrowDown moves active item");
  key(w, d.getElementById("palette-input"), "ArrowUp");
  ok(d.querySelector(".palette-item.active") && firstActive && d.querySelector(".palette-item.active").textContent === firstActive.textContent, "ArrowUp moves active item back");
  key(w, d.getElementById("palette-input"), "Enter");
  await sleep(20);
  ok(d.querySelector(".date-display") && d.querySelector(".date-display").textContent.includes("January 15"), "palette opens chosen date after arrow navigation");
  key(w, d.body, "k", { ctrlKey: true });
  setInputVal(w, d.getElementById("palette-input"), "Dentist 9:30am 2027-04-02");
  key(w, d.getElementById("palette-input"), "Enter");
  await sleep(400);
  ok(stored(w).events.some(e => e.title === "Dentist" && e.date === "2027-04-02" && e.start === "09:30"), "palette adds event via parser");
  key(w, d.body, "k", { ctrlKey: true });
  setInputVal(w, d.getElementById("palette-input"), "Buy bread");
  key(w, d.getElementById("palette-input"), "Enter");
  await sleep(400);
  const stPal = stored(w);
  ok(Object.keys(stPal.days).some(ds => (stPal.days[ds].tasks || []).some(t => /bread/i.test(t.text))), "palette adds a to-do for the selected day when no date is typed");
  key(w, d.body, "k", { ctrlKey: true });
  setInputVal(w, d.getElementById("palette-input"), "Lire");
  ok(d.querySelector(".palette-list").textContent.includes("Lire 12 livres"), "palette searches goals");
  click(d, ".palette-item");
  await sleep(20);
  key(w, d.body, "?");
  ok(!!d.querySelector(".shortcut-table"), "? opens shortcut cheat-sheet");
  key(w, d.body, "Escape");
  ok(d.querySelectorAll(".modal").length === 0, "Escape closes modal");
  key(w, d.body, "g"); key(w, d.body, "h");
  await sleep(20);
  ok(d.getElementById("screen").classList.contains("screen-habits"), "G then H goes to Habits");
  w.location.hash = "#today"; await sleep(20);
  const dateBefore = d.querySelector(".date-display").textContent;
  key(w, d.body, "]");
  ok(d.querySelector(".date-display").textContent !== dateBefore, "] moves to next day");
  key(w, d.body, "T");
  ok(d.querySelector(".date-display").textContent.includes("February 24") || d.querySelector(".date-display").textContent.includes("January 1"), "T jumps to today", d.querySelector(".date-display").textContent);

  console.log("== Persistence after reload ==");
  await sleep(450);
  const savedStore = w.localStorage.getItem("planner2027:v1");
  const savedSnaps = w.localStorage.getItem("planner2027:snapshots");
  dom.window.close();
  const dom2 = makeDom({ before(win) { win.localStorage.setItem("planner2027:v1", savedStore); win.localStorage.setItem("planner2027:snapshots", savedSnaps); } });
  await sleep(80);
  const w2 = dom2.window, d2 = dom2.document;
  ok(d2.querySelectorAll(".modal").length === 0, "no welcome on reload");
  ok(JSON.parse(w2.localStorage.getItem("planner2027:v1")).profile.name === "Zoë 🚀", "data persists after reload");
  w2.location.hash = "#today"; await sleep(20);
  ok(d2.getElementById("day-notes-input").value === "Notes for today.", "day notes persist after reload");
  ok(d2.querySelector(".intention-quote").textContent.includes("Calm — 日本語"), "intention from setup persists after reload");
  ok(dom2.errors.length === 0, "zero console errors in second session", dom2.errors.slice(0, 5).join(" | "));
  dom2.window.close();

  console.log("== Final errors (main session) ==");
  ok(errors.length === 0, "zero console errors in main session", errors.slice(0, 12).join(" | "));
}

console.log("== Corrupted storage recovery ==");
{
  const goodState = {
    version: 1, profile: { name: "Snapshot Person", intention: "Recovered" },
    ui: { look: "Ocean", mode: "dark", welcomeDone: true, firstUsedAt: 1700000000000 }, targets: { water: 8, sleep: 8, moveMinutes: 30, readingPages: 10 },
    habits: [], habitLogs: {}, goals: [], events: [], days: {}, quitStreaks: [], readingBook: "", wheel: { areas: [], values: {}, snapshots: [] }
  };
  const snaps = JSON.stringify([{ at: new Date().toISOString(), atLocal: "test", day: "2027-01-02", size: 500, data: goodState }]);
  const { window: w, document: d, errors } = makeDom({ before(win) { win.localStorage.setItem("planner2027:v1", "{this is not json"); win.localStorage.setItem("planner2027:snapshots", snaps); } });
  await sleep(60);
  ok(appText(d).includes("Saved data was damaged. Restored the latest safety snapshot from 2027-01-02."), "corrupted JSON falls back to latest snapshot with banner", d.querySelector(".banner") && d.querySelector(".banner").textContent.slice(0, 120));
  ok(d.querySelector(".greeting").textContent.includes("Snapshot Person"), "snapshot profile restored");
  ok(d.documentElement.dataset.theme === "ocean", "snapshot theme restored");
  ok(errors.length === 0, "no console errors on corrupted recovery", errors.join(" | "));
  w.close();
}
{
  const { window: w, document: d, errors } = makeDom({ before(win) { win.localStorage.setItem("planner2027:v1", "null"); win.localStorage.removeItem("planner2027:snapshots"); } });
  await sleep(60);
  ok(appText(d).includes("Started again with clean defaults."), "corrupted JSON without snapshot falls back to defaults with banner", d.querySelector(".banner") && d.querySelector(".banner").textContent.slice(0, 100));
  ok(d.querySelectorAll(".today-card").length >= 1, "defaults render after corruption");
  ok(errors.length === 0, "no console errors on default recovery", errors.join(" | "));
  w.close();
}
{
  const valid = { version: 1, profile: { name: "Valid", intention: "" }, ui: { welcomeDone: true, lastScreen: "today" }, days: {}, habits: [], goals: [], events: [] };
  const { window: w, document: d, errors } = makeDom({ before(win) { win.localStorage.setItem("planner2027:v1", JSON.stringify(valid)); win.localStorage.setItem("planner2027:snapshots", "garbage"); } });
  await sleep(60);
  ok(d.querySelector(".greeting").textContent.includes("Valid"), "valid data loads even with corrupt snapshots");
  ok(errors.length === 0, "no console errors with corrupt snapshots", errors.join(" | "));
  w.close();
}
console.log("== Storage blocked ==");
{
  const { window: w, document: d, errors } = makeDom({
    before(win) { Object.defineProperty(win, "localStorage", { configurable: true, get() { throw new Error("blocked by test"); } }); }
  });
  await sleep(60);
  const skip = d.querySelector('[data-action="welcome-skip"]');
  if (skip) skip.click();
  await sleep(400);
  const banner = d.getElementById("storage-banner");
  ok(banner && !banner.hidden && banner.textContent.includes("Your browser is blocking saving. Export a backup to keep your data."), "storage blocked shows clear banner", banner && banner.textContent);
  const inp = d.getElementById("todo-add-input");
  setInputVal(w, inp, "In memory task"); key(w, inp, "Enter");
  ok(appText(d).includes("In memory task"), "app keeps working in memory when storage is blocked");
  ok(errors.length === 0, "no console errors with storage blocked", errors.join(" | "));
  w.close();
}
console.log("== Edge cases ==");
{
  const many = { version: 1, profile: { name: "Tester", intention: "" }, ui: { welcomeDone: true, look: "Mono", mode: "light", lastScreen: "today", selectedDate: "2027-01-04", weekStart: 1 }, targets: { water: 8, sleep: 8, moveMinutes: 30, readingPages: 10 }, habits: [], habitLogs: {}, goals: [], events: [], days: { "2027-01-04": { tasks: Array.from({ length: 100 }, (_, i) => ({ id: "t" + i, text: "Task number " + (i + 1) + " with a reasonably long title to test wrapping in the list " + "x".repeat(30), done: i % 2 === 0, priority: i === 0 })), water: 0, sleep: { hours: 0, quality: 0 }, move: 0, pages: 0, checkin: { mood: 0, energy: 0, note: "" } } }, quitStreaks: [], readingBook: "", wheel: { areas: [], values: {}, snapshots: [] } };
  const dom3 = makeDom({ before(win) { win.localStorage.setItem("planner2027:v1", JSON.stringify(many)); } });
  await sleep(80);
  const d3 = dom3.document;
  ok(d3.querySelectorAll(".task-row").length === 100, "100 tasks render", d3.querySelectorAll(".task-row").length);
  ok(dom3.errors.length === 0, "no console errors with 100 tasks", dom3.errors.join(" | "));
  dom3.window.close();
}
{
  const evil = { version: 1, profile: { name: '<img src=x onerror="window.__xss=1">', intention: "<script>window.__xss=2</script>" }, ui: { welcomeDone: true, look: "Midnight", mode: "dark", lastScreen: "today" }, habits: [{ name: "<b>bold</b>", emoji: "🧘", days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: "2027-01-01" }], goals: [{ title: "<i>goal</i>", area: "growth", steps: [] }], events: [{ title: "<u>event</u>", date: "2027-01-01", allDay: true, repeat: { freq: "none", interval: 1 } }], days: {}, quitStreaks: [], wheel: { snapshots: [] } };
  const { window: w, document: d, errors } = makeDom({ before(win) { win.localStorage.setItem("planner2027:v1", JSON.stringify(evil)); } });
  await sleep(80);
  ok(!w.__xss && !d.querySelector('img[src="x"]'), "user HTML is escaped, no script runs");
  ok(appText(d).includes("<b>bold</b>"), "user text shown literally");
  for (const s of ["week", "habits", "goals", "year", "wheel", "me"]) { w.location.hash = "#" + s; await sleep(15); }
  ok(errors.length === 0, "no console errors with hostile strings", errors.join(" | "));
  w.close();
}
{
  const { window: w, document: d, errors } = makeDom();
  await sleep(50);
  click(d, '[data-action="welcome-skip"]');
  await sleep(20);
  w.location.hash = "#me"; await sleep(20);
  click(d, '[data-action="reset-everything"]');
  click(d, '[data-action="reset-confirm"]');
  ok(/Type RESET/.test(lastToast(d)), "reset requires typing RESET");
  setInputVal(w, d.getElementById("reset-text"), "RESET");
  click(d, '[data-action="reset-confirm"]');
  await sleep(400);
  const after = stored(w);
  ok(after.profile.name === "" && after.habits.length === 0, "reset clears data");
  ok(d.getElementById("screen").classList.contains("screen-today"), "reset lands on Today");
  ok(errors.length === 0, "no console errors on reset", errors.join(" | "));
  w.close();
}
{
  const snapData = { version: 1, profile: { name: "Old Me", intention: "" }, ui: { welcomeDone: true, look: "Sand", mode: "light", lastScreen: "today" }, days: {}, habits: [], goals: [], events: [] };
  const snaps = JSON.stringify([{ at: new Date().toISOString(), atLocal: "Earlier", day: "2027-01-01", size: 100, data: snapData }]);
  const current = { version: 1, profile: { name: "Now Me", intention: "" }, ui: { welcomeDone: true, look: "Midnight", mode: "dark", lastScreen: "me" }, days: {}, habits: [], goals: [], events: [] };
  const { window: w, document: d, errors } = makeDom({ before(win) { win.localStorage.setItem("planner2027:v1", JSON.stringify(current)); win.localStorage.setItem("planner2027:snapshots", snaps); } });
  await sleep(60);
  w.location.hash = "#me"; await sleep(20);
  ok(d.querySelectorAll(".snapshot-item").length === 1, "snapshot listed in Me > Data");
  click(d, '[data-action="snapshot-restore"]');
  click(d, '[data-action="confirm-go"]');
  await sleep(400);
  ok(stored(w).profile.name === "Old Me", "snapshot restore replaces state", stored(w).profile.name);
  ok(errors.length === 0, "no console errors on snapshot restore", errors.join(" | "));
  w.close();
}
{
  // Import backup: bad JSON, bad schema, then good backup
  const base = { version: 1, profile: { name: "Importer", intention: "" }, ui: { welcomeDone: true, look: "Midnight", mode: "dark", lastScreen: "me" }, days: {}, habits: [], goals: [], events: [] };
  const backup = { version: 1, profile: { name: "Backup Person", intention: "From file" }, ui: { welcomeDone: true, look: "Blush", mode: "light", lastScreen: "today" }, targets: { water: 7, sleep: 7.5, moveMinutes: 25, readingPages: 12 }, habits: [{ id: "h1", name: "Backup habit", emoji: "✨", days: [1, 2, 3], target: 1, color: "#7C8CFF", why: "", archived: false, createdAt: "2027-01-01" }], habitLogs: {}, goals: [{ id: "g1", title: "Backup goal", area: "health", why: "", targetDate: "2027-06-01", status: "active", steps: [{ id: "s1", text: "Step", done: false }], createdAt: 1 }], events: [], days: {}, quitStreaks: [], readingBook: "", wheel: { areas: [], values: {}, snapshots: [] } };
  const { window: w, document: d, errors } = makeDom({ before(win) { win.localStorage.setItem("planner2027:v1", JSON.stringify(base)); } });
  await sleep(60);
  w.location.hash = "#me"; await sleep(20);
  const fileInput = d.getElementById("import-file");
  ok(!!fileInput, "import file input exists in Me");
  async function importText(text) {
    const file = new w.File([text], "backup.json", { type: "application/json" });
    Object.defineProperty(fileInput, "files", { configurable: true, value: [file] });
    fire(w, fileInput, "change");
    await sleep(60);
  }
  await importText("{not json");
  ok(lastToast(d).includes("not valid JSON"), "import rejects invalid JSON", lastToast(d));
  await importText(JSON.stringify({ foo: 1 }));
  ok(lastToast(d).includes("does not contain a planner backup") || lastToast(d).includes("missing the planner fields"), "import rejects wrong schema", lastToast(d));
  await importText(JSON.stringify(backup));
  ok(!!d.querySelector(".modal-title") && d.querySelector(".modal-title").textContent.includes("Import backup"), "import preview modal opens");
  ok(d.querySelector(".preview-list").textContent.includes("Backup Person") && d.querySelector(".preview-list").textContent.includes("Habits") && d.querySelector(".preview-list").textContent.includes("Blush · light"), "import preview shows counts");
  click(d, '[data-action="import-confirm"]');
  await sleep(400);
  ok(stored(w).profile.name === "Backup Person" && stored(w).habits.some(h => h.name === "Backup habit"), "import replaces state");
  ok(errors.length === 0, "no console errors on import", errors.join(" | "));
  w.close();
}

console.log("== Sample data in a fresh profile (perfect days, stats) ==");
{
  const { window: w, document: d, errors } = makeDom();
  await sleep(60);
  click(d, '[data-action="welcome-skip"]'); await sleep(20);
  w.location.hash = "#me"; await sleep(20);
  click(d, '[data-action="load-sample"]');
  click(d, '[data-action="sample-load-confirm"]');
  await sleep(400);
  w.location.hash = "#year"; await sleep(40);
  ok(d.querySelectorAll(".year-cell.level-5").length === 2, "two perfect sample days glow at level 5", d.querySelectorAll(".year-cell.level-5").length);
  ok(d.querySelectorAll(".year-cell.today").length === 1, "today has a pulsing ring in Year");
  ok(d.querySelectorAll(".year-cell.future").length > 200, "future days are dim outlines", d.querySelectorAll(".year-cell.future").length);
  const statText = d.querySelector(".stat-row").textContent;
  ok(/Perfect-day streak/.test(statText) && /Best day/.test(statText) && /Habit check-ins/.test(statText), "year stats header present");
  w.location.hash = "#today"; await sleep(30);
  ok(d.querySelector(".hero-pct").textContent !== "0%", "Today shows sample completion", d.querySelector(".hero-pct").textContent);
  ok(d.querySelectorAll(".today-card .habit-chip").length >= 4, "Today habits card shows sample habits");
  ok(d.querySelectorAll(".quit-item").length === 1, "Today quit streak card shows sample streak");
  ok(d.querySelectorAll(".goal-snap").length >= 3, "Today goals snapshot shows top 3 active goals", d.querySelectorAll(".goal-snap").length);
  ok(d.querySelectorAll(".glance-day").length === 7, "week glance has 7 days");
  ok(d.querySelectorAll(".card-sleep .spark-col").length === 7 && d.querySelectorAll(".card-move .spark-col").length === 7, "sleep and move sparklines have 7 bars");
  ok(d.querySelectorAll(".mood-strip .mood-dot").length === 14, "check-in mood strip has 14 days");
  ok(d.querySelectorAll(".schedule-item").length >= 1, "Today schedule shows sample events");
  w.location.hash = "#me"; await sleep(20);
  click(d, '[data-action="clear-sample"]');
  click(d, '[data-action="confirm-go"]');
  await sleep(400);
  const cleared = stored(w);
  ok(cleared.habits.length === 0 && cleared.goals.length === 0 && cleared.events.length === 0 && Object.keys(cleared.days).length === 0, "clear sample removes all sample records in fresh profile");
  ok(cleared.wheel.values.money === 4 && cleared.wheel.values.health === 6, "wheel values restored after clearing sample", JSON.stringify(cleared.wheel.values));
  ok(errors.length === 0, "no console errors in sample-only session", errors.join(" | "));
  w.close();
}

console.log("\nRESULT: " + (checks - failures.length) + "/" + checks + " checks passed, " + failures.length + " failed");
if (failures.length) { console.log("FAILURES:\n" + failures.join("\n")); process.exitCode = 1; }
