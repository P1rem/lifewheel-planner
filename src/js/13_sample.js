/* ==========================================================================
   SAMPLE DATA (deterministic, tagged, fully removable)
   ========================================================================== */
function sampleRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function sampleAnchorDate() {
  const real = realTodayStr();
  if (isIn2027(real)) return real;
  return "2027-02-24";
}
function loadSampleData() {
  if (hasSampleData()) { showToast("Sample data is already loaded."); return false; }
  const rnd = sampleRng(20270101);
  const randInt = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = arrv => arrv[Math.floor(rnd() * arrv.length)];
  const chance = p => rnd() < p;
  const anchor = sampleAnchorDate();
  let start = addDays(anchor, -55);
  if (start < YEAR + "-01-01") start = YEAR + "-01-01";
  const realToday = realTodayStr();
  /* Remember the wheel values so Clear sample data can put them back. */
  state.ui.preSampleWheel = { values: clone(state.wheel.values) };

  /* ---------- Sample habits ---------- */
  const sampleHabits = [
    { name: "Meditate 10 min", emoji: "🧘", days: [0, 1, 2, 3, 4, 5, 6], target: 1, color: PALETTE[6], why: "A calmer start to the day.", p: 0.86 },
    { name: "Walk 20 min", emoji: "🚶", days: [1, 2, 3, 4, 5], target: 1, color: PALETTE[2], why: "Fresh air clears my head.", p: 0.7 },
    { name: "Read 10 pages", emoji: "📖", days: [0, 1, 2, 3, 4, 5, 6], target: 1, color: PALETTE[1], why: "Small pages add up to big books.", p: 0.78 },
    { name: "Refill water bottle", emoji: "🚰", days: [0, 1, 2, 3, 4, 5, 6], target: 3, color: PALETTE[3], why: "Hydration in small sips.", p: 0.72 },
    { name: "Journal", emoji: "✍️", days: [0, 1, 2, 3, 4, 5, 6], target: 1, color: PALETTE[5], why: "Get thoughts out of my head.", p: 0.55 }
  ];
  const created = [];
  sampleHabits.forEach((sh, i) => {
    const h = normalizeHabit({
      id: uid("hs"), name: sh.name, emoji: sh.emoji, days: sh.days, target: sh.target, color: sh.color,
      why: sh.why, archived: false, createdAt: start, sample: true
    });
    if (h) { h._p = sh.p; state.habits.push(h); created.push(h); }
  });
  /* A session-only probability key; it will be stripped from storage by normalizeState. */
  function habitProb(h) { const src = sampleHabits.find(s => s.name === h.name); return src ? src.p : 0.6; }

  /* ---------- Days, logs ---------- */
  const taskPool = ["Plan the week", "Reply to Sam", "Book dentist appointment", "Buy groceries", "Tidy the desk", "Call the bank", "Finish the report", "Take a walk", "Meal prep", "Send the invoice", "Read a chapter", "Water the plants", "Stretch for 10 minutes", "Back up laptop"];
  const perfectDays = [addDays(anchor, -1), addDays(anchor, -2)];
  const totalDays = diffDays(start, anchor);
  let perfectLogs = {};
  for (let i = 0; i <= totalDays; i++) {
    const ds = addDays(start, i);
    if (state.days[ds]) continue; /* never overwrite real day records */
    const day = blankDay();
    day.sample = true;
    const isPerfect = perfectDays.indexOf(ds) !== -1;
    const taskCount = randInt(2, 4);
    const used = {};
    for (let k = 0; k < taskCount; k++) {
      let text = pick(taskPool);
      let guard = 0;
      while (used[text] && guard++ < 10) text = pick(taskPool);
      used[text] = true;
      day.tasks.push({ id: uid("ts"), text: text, done: isPerfect ? true : chance(0.58), priority: k === 0 && chance(0.3), createdAt: Date.now(), sample: true });
    }
    if (chance(0.55) || isPerfect) day.priority = pick(["Finish the report", "Call the bank", "Plan the week", "Read a chapter"]);
    day.water = isPerfect ? Math.max(8, state.targets.water) : randInt(3, 10);
    day.sleep = { hours: isPerfect ? Math.max(8, state.targets.sleep) : 6 + randInt(0, 5) * 0.5, quality: randInt(2, 5) };
    day.move = isPerfect ? Math.max(30, state.targets.moveMinutes) : pick([0, 0, 15, 20, 30, 30, 45]);
    day.pages = isPerfect ? Math.max(10, state.targets.readingPages) : randInt(0, 24);
    day.checkin = { mood: isPerfect ? 5 : randInt(2, 5), energy: isPerfect ? 5 : randInt(2, 5), note: chance(0.3) ? pick(["Good focus today.", "Felt tired after lunch.", "Nice evening walk.", "Busy but steady."]) : "" };
    if (chance(0.5)) day.win = pick(["Finished a chapter.", "Called an old friend.", "Stuck to my plan.", "Good workout.", "Cooked a nice dinner."]);
    if (chance(0.35)) day.notes = pick(["Slow start, better afternoon.", "Remember to book the train tickets.", "Need more water tomorrow.", "Early night tonight."]);
    state.days[ds] = normalizeDay(day);
    state.days[ds].sample = true;
  }
  /* Habit logs for the sample window. Perfect days complete every scheduled habit. */
  for (let i = 0; i <= totalDays; i++) {
    const ds = addDays(start, i);
    if (!isIn2027(ds)) continue;
    const realDay = state.days[ds] && !state.days[ds].sample;
    if (realDay) continue;
    created.forEach(h => {
      if (h.days.indexOf(weekday(ds)) === -1) return;
      const p = habitProb(h);
      let count = 0;
      if (perfectDays.indexOf(ds) !== -1) count = h.target;
      else {
        const r = rnd();
        if (h.target > 1) count = r < p ? h.target : (r < p + 0.16 ? randInt(1, h.target - 1) : 0);
        else count = r < p ? h.target : 0;
      }
      if (count > 0) {
        if (!state.habitLogs[ds]) state.habitLogs[ds] = {};
        state.habitLogs[ds][h.id] = count;
      }
    });
  }
  /* Guarantee a varied but healthy recent streak for the first habit. */
  created.forEach(h => { delete h._p; });

  /* ---------- Goals ---------- */
  const goalSeeds = [
    { title: "Move my body every week", area: "health", why: "Energy that lasts all day.", targetDate: addDays(anchor, 40) <= "2027-12-31" ? addDays(anchor, 40) : "2027-12-31", status: "active", steps: [["Book a check-up", true], ["Walk three times this week", true], ["Try a strength class", true], ["Stretch every evening", false], ["Run 5k without stopping", false]] },
    { title: "Save a 3-month buffer", area: "money", why: "Less worry, more choices.", targetDate: "2027-12-31", status: "active", steps: [["List monthly expenses", true], ["Set a weekly saving amount", false], ["Cancel one unused subscription", false], ["Review spending monthly", false]] },
    { title: "Read 12 books", area: "growth", why: "Learn something new every month.", targetDate: "2027-12-31", status: "active", steps: [["Pick 12 books", true], ["Read 10 pages a day", true], ["Write a short note per book", false], ["Share a favourite with a friend", false]] },
    { title: "Plan two trips with friends", area: "relationships", why: "Make time for people I love.", targetDate: "", status: "active", steps: [["Pick dates for trip one", true], ["Book the first trip", false], ["Choose a second destination", false]] },
    { title: "Take an online photography course", area: "fun", why: "A creative hobby just for me.", targetDate: "2027-03-01", status: "done", steps: [["Choose a course", true], ["Finish module 1", true], ["Finish the final project", true]] }
  ];
  goalSeeds.forEach(gs => {
    const steps = gs.steps.slice(0, 20).map(st => ({ id: uid("st"), text: st[0], done: !!st[1] }));
    const g = normalizeGoal({ id: uid("gs"), title: gs.title, area: gs.area, why: gs.why, targetDate: gs.targetDate, status: gs.status, steps: steps, createdAt: Date.now(), sample: true });
    if (g) state.goals.push(g);
  });

  /* ---------- Events ---------- */
  const evSeeds = [];
  const firstWeekday = (days) => {
    const sorted = days.slice().sort();
    for (let d = 0; d < 7; d++) { const c = addDays(YEAR + "-01-01", d); if (sorted.indexOf(weekday(c)) !== -1) return c; }
    return YEAR + "-01-01";
  };
  evSeeds.push({ title: "Morning routine", date: firstWeekday([0, 1, 2, 3, 4, 5, 6]), start: "07:00", end: "07:30", allDay: false, color: PALETTE[1], repeat: { freq: "daily", interval: 1 } });
  evSeeds.push({ title: "Gym", date: firstWeekday([1, 3, 5]), start: "07:00", end: "08:00", allDay: false, color: PALETTE[2], repeat: { freq: "weekly", interval: 1, byDay: [1, 3, 5] } });
  evSeeds.push({ title: "Weekly review", date: firstWeekday([5]), start: "16:00", end: "16:45", allDay: false, color: PALETTE[6], repeat: { freq: "weekly", interval: 1, byDay: [5] } });
  evSeeds.push({ title: "Rent due", date: YEAR + "-01-01", start: "", end: "", allDay: true, color: PALETTE[3], repeat: { freq: "monthly", interval: 1, monthDay: 1 } });
  const dinner = addDays(anchor, -3);
  if (isIn2027(dinner)) evSeeds.push({ title: "Dinner with Sam", date: dinner, start: "19:00", end: "21:00", allDay: false, color: PALETTE[4], repeat: { freq: "none", interval: 1 } });
  const dentist = addDays(anchor, 2);
  if (isIn2027(dentist)) evSeeds.push({ title: "Dentist", date: dentist, start: "10:00", end: "11:00", allDay: false, color: PALETTE[0], repeat: { freq: "none", interval: 1 } });
  const planning = addDays(anchor, -10);
  if (isIn2027(planning)) evSeeds.push({ title: "Team planning day", date: planning, start: "", end: "", allDay: true, color: PALETTE[7], repeat: { freq: "none", interval: 1 } });
  evSeeds.forEach(es => {
    const ev = normalizeEvent(Object.assign({}, es, { id: uid("evs"), notes: "", exdates: [], sample: true }));
    if (ev) state.events.push(ev);
  });

  /* ---------- Quit streak ---------- */
  state.quitStreaks.push(normalizeQuitStreak({ id: uid("qs"), label: "No social media after 10pm", startDate: addDays(anchor, -23) >= "2027-01-01" ? addDays(anchor, -23) : "2027-01-01", sample: true }));

  /* ---------- Wheel snapshots ---------- */
  const snapVals = { health: 6, mind: 5, career: 7, money: 4, relationships: 7, fun: 5, growth: 6, environment: 6 };
  const laterVals = { health: 7, mind: 6, career: 7, money: 5, relationships: 8, fun: 6, growth: 7, environment: 6 };
  const d1 = addDays(anchor, -28), d2 = addDays(anchor, -7);
  if (isIn2027(d1)) state.wheel.snapshots.push({ id: uid("ws"), date: d1, at: Date.now() - 28 * 86400000, note: "Start of the sample period", values: clone(snapVals), sample: true });
  if (isIn2027(d2)) state.wheel.snapshots.push({ id: uid("ws"), date: d2, at: Date.now() - 7 * 86400000, note: "Feeling more balanced", values: clone(laterVals), sample: true });
  WHEEL_AREA_IDS.forEach(id => { state.wheel.values[id] = laterVals[id]; });

  /* ---------- Select the sample window on Today ---------- */
  state.ui.sampleAnchor = anchor;
  state.ui.selectedDate = null;
  state.ui.weekAnchor = null;
  state.ui.weekSelected = null;
  transient.wheelNote = "";
  return true;
}
function clearSampleData() {
  if (!hasSampleData()) { showToast("There is no sample data to clear."); return; }
  const sampleHabitIds = {};
  state.habits.forEach(h => { if (h.sample) sampleHabitIds[h.id] = true; });
  state.habits = state.habits.filter(h => !h.sample);
  state.goals = state.goals.filter(g => !g.sample);
  state.events = state.events.filter(e => !e.sample);
  state.quitStreaks = state.quitStreaks.filter(q => !q.sample);
  state.wheel.snapshots = state.wheel.snapshots.filter(s => !s.sample);
  /* Remove logs for sample habits. */
  Object.keys(state.habitLogs).forEach(ds => {
    const dayLogs = state.habitLogs[ds];
    if (!dayLogs) return;
    Object.keys(dayLogs).forEach(id => { if (sampleHabitIds[id]) delete dayLogs[id]; });
    if (!Object.keys(dayLogs).length) delete state.habitLogs[ds];
  });
  /* Remove sample days and sample tasks inside real days. */
  Object.keys(state.days).forEach(ds => {
    const d = state.days[ds];
    if (d && d.sample) { delete state.days[ds]; return; }
    if (d && d.tasks && d.tasks.length) d.tasks = d.tasks.filter(t => !t.sample);
  });
  if (state.ui.preSampleWheel && state.ui.preSampleWheel.values) {
    WHEEL_AREA_IDS.forEach(id => {
      const v = state.ui.preSampleWheel.values[id];
      state.wheel.values[id] = Math.round(clamp(v == null ? DEFAULT_WHEEL_VALUES[id] : v, 1, 10));
    });
  }
  state.ui.preSampleWheel = null;
  state.ui.sampleAnchor = null;
  state.ui.selectedDate = null;
  state.ui.weekAnchor = null;
  state.ui.weekSelected = null;
  transient.overlaySnapshotId = null;
  transient.weekConfirm = null;
}
MODALS["sample-load"] = function () {
  const real = hasRealData();
  return modalHead("Load sample data", "Preview every screen with realistic example entries.") +
    '<p class="modal-text">This adds 8 weeks of sample habits, goals, events, moods, sleep, water and wheel snapshots. Everything is tagged so <strong>Clear sample data</strong> removes it again.</p>' +
    (real ? '<p class="modal-text"><strong>Your real entries stay untouched.</strong> Sample data is skipped for any day that already has your real data.</p>' : "") +
    '<p class="muted small">Tip: export a backup first so you can always return to this exact state.</p>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="export-backup">Export backup first</button>' +
      '<button type="button" class="btn" data-action="modal-close">Cancel</button>' +
      '<button type="button" class="btn primary" data-action="sample-load-confirm">Load sample data</button></div>';
};
MODALS["sample-load"].title = "Load sample data";
ACTIONS["load-sample"] = function () { pushModal("sample-load"); };
ACTIONS["sample-load-confirm"] = function () {
  closeModal();
  const ok = loadSampleData();
  if (ok) {
    state.ui.welcomeDone = true;
    activeScreen = "today";
    state.ui.lastScreen = "today";
    flushSave();
    render();
    showToast("Sample data loaded. Explore the screens.");
  }
};
ACTIONS["clear-sample"] = function () {
  confirmModal("Clear sample data", "Remove all sample entries? Your own entries are not touched. Your wheel ratings return to what they were before the sample.", "Clear sample data", "clear-sample-confirm");
};
ACTIONS["clear-sample-confirm"] = function () {
  popModal();
  clearSampleData();
  flushSave();
  render();
  showToast("Sample data cleared");
};
