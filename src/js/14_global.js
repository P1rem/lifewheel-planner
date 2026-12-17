/* ==========================================================================
   COMMAND PALETTE
   ========================================================================== */
function openPalette(mode) {
  transient.paletteMode = mode || "all";
  transient.paletteQuery = "";
  transient.paletteIndex = 0;
  transient.paletteItems = [];
  openModal("palette");
}
ACTIONS["open-palette"] = function () { openPalette("all"); };
ACTIONS["modal-close"] = function () { closeModal(); };
ACTIONS["modal-backdrop"] = function () {
  const m = currentModal();
  if (m && (m.name === "welcome" || m.name === "palette")) return;
  closeModal();
};
ACTIONS["open-shortcuts"] = function () { openModal("shortcuts"); };

function buildPaletteItems(q) {
  const items = [];
  const query = String(q || "").trim();
  const ql = query.toLowerCase();
  if (!query) {
    SCREENS.forEach(s => items.push({ icon: s.icon, title: s.label, sub: "Go to screen", kind: "screen", screen: s.id }));
    return items;
  }
  SCREENS.forEach(s => {
    if (s.label.toLowerCase().indexOf(ql) !== -1) items.push({ icon: s.icon, title: s.label, sub: "Go to screen", kind: "screen", screen: s.id });
  });
  let parsed = null;
  try { parsed = parseSmartEntry(query, { refDate: clampPlanDate(todayViewDate()) }); } catch (err) { parsed = null; }
  if (parsed) {
    const jumpItem = parsed.hasDate ? (function () {
      const dd = clampPlanDate(parsed.explicitDate || parsed.date);
      return { icon: "calendar", title: "Jump to " + fmtMediumYear(dd), sub: fmtLong(dd), kind: "date", date: dd };
    })() : null;
    const titleForAdd = parsed.hasTitle ? parsed.title : query;
    let addItem = null;
    if (parsed.type === "event") {
      const dd = clampPlanDate(parsed.date);
      addItem = {
        icon: "clock", title: "Add event: " + titleForAdd,
        sub: fmtMediumYear(dd) + (parsed.hasTime ? " · " + formatTime(parsed.time) : " · All day") + (parsed.repeat ? " · repeats" : ""),
        kind: "add-event", parsed: parsed, date: dd
      };
    } else {
      const dd = clampPlanDate(parsed.hasDate ? parsed.date : todayViewDate());
      addItem = { icon: "plus", title: "Add to-do: " + titleForAdd, sub: fmtMediumYear(dd), kind: "add-task", parsed: parsed, date: dd };
    }
    /* A query that is only a date jumps; a query with a title adds first. */
    if (parsed.hasTitle) { items.push(addItem); if (jumpItem) items.push(jumpItem); }
    else { if (jumpItem) items.push(jumpItem); items.push(addItem); }
  }
  /* Search tasks, events, habits and goals */
  const dateKeys = Object.keys(state.days).sort();
  let taskHits = 0;
  for (let i = dateKeys.length - 1; i >= 0 && taskHits < 5; i--) {
    const ds = dateKeys[i];
    const tasks = state.days[ds].tasks || [];
    for (let j = 0; j < tasks.length && taskHits < 5; j++) {
      if (tasks[j].text.toLowerCase().indexOf(ql) !== -1) {
        items.push({ icon: "checkSquare", title: tasks[j].text, sub: "Task · " + fmtMedium(ds), kind: "open-task", date: ds });
        taskHits++;
      }
    }
  }
  let evHits = 0;
  state.events.forEach(ev => {
    if (evHits < 6 && ev.title.toLowerCase().indexOf(ql) !== -1) {
      items.push({ icon: "calendar", title: ev.title, sub: "Event · " + fmtMedium(ev.date) + (ev.start ? " · " + formatTime(ev.start) : " · All day"), kind: "open-event", date: clampPlanDate(ev.date), eventId: ev.id });
      evHits++;
    }
  });
  let habitHit = false;
  state.habits.forEach(h => {
    if (!habitHit && h.name.toLowerCase().indexOf(ql) !== -1) {
      items.push({ icon: "repeat", title: h.emoji + " " + h.name, sub: "Habit", kind: "screen", screen: "habits" });
      habitHit = true;
    }
  });
  let goalHit = false;
  state.goals.forEach(g => {
    if (!goalHit && g.title.toLowerCase().indexOf(ql) !== -1) {
      items.push({ icon: "target", title: g.title, sub: "Goal · " + goalAreaName(g.area), kind: "screen", screen: "goals" });
      goalHit = true;
    }
  });
  return items.slice(0, 16);
}
function updatePaletteList() {
  const listEl = $("palette-list");
  if (!listEl) return;
  const items = buildPaletteItems(transient.paletteQuery);
  transient.paletteItems = items;
  if (transient.paletteIndex >= items.length) transient.paletteIndex = Math.max(0, items.length - 1);
  if (!items.length) {
    listEl.innerHTML = '<div class="palette-empty">' + icon("search", 20) + '<span>No matches. Keep typing to add a task or event.</span></div>';
    return;
  }
  listEl.innerHTML = items.map((it, i) =>
    '<button type="button" class="palette-item' + (i === transient.paletteIndex ? " active" : "") + '" data-action="palette-pick" data-index="' + i + '" role="option" aria-selected="' + (i === transient.paletteIndex ? "true" : "false") + '">' +
      '<span class="palette-ico">' + icon(it.icon, 18) + '</span><span class="palette-text"><span class="palette-title">' + esc(it.title) + '</span><span class="palette-sub">' + esc(it.sub) + '</span></span>' +
    '</button>'
  ).join("");
  const active = listEl.querySelector(".palette-item.active");
  if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
}
MODALS["palette"] = function () {
  const addMode = transient.paletteMode === "add";
  return '<div class="palette-head"><span class="palette-search-ico">' + icon("search", 20) + '</span>' +
    '<input type="text" class="palette-input" id="palette-input" data-input="palette-input" placeholder="' + (addMode ? "Quick add: type a task or event…" : "Search, jump to a date, or add a task or event…") + '" value="' + esc(transient.paletteQuery || "") + '" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-label="Search and commands">' +
    '<button type="button" class="icon-btn" data-action="modal-close" aria-label="Close search">' + icon("x", 18) + '</button></div>' +
    '<div id="palette-list" class="palette-list" role="listbox"></div>' +
    '<div class="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> select</span><span><kbd>Esc</kbd> close</span></div>';
};
MODALS["palette"].title = "Search and commands";
MODALS["palette"].after = function () {
  updatePaletteList();
  const inp = $("palette-input");
  if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (err) { /* ignore */ } }
};
INPUT_HANDLERS["palette-input"] = function (el) {
  transient.paletteQuery = el.value;
  transient.paletteIndex = 0;
  updatePaletteList();
};
ACTIONS["palette-pick"] = function (el) {
  const idx = +el.getAttribute("data-index");
  pickPaletteItem(transient.paletteItems[idx]);
};
function pickPaletteItem(item) {
  if (!item) return;
  closeModal();
  if (item.kind === "screen") { goScreen(item.screen); return; }
  if (item.kind === "date") {
    if (activeScreen === "week") {
      state.ui.weekAnchor = item.date;
      state.ui.weekSelected = item.date;
      state.ui.selectedDate = item.date;
      touchState();
    } else if (activeScreen === "today") {
      setSelectedDate(item.date);
    } else if (activeScreen === "year") {
      state.ui.selectedDate = item.date;
      goScreen("today");
    } else {
      state.ui.selectedDate = item.date;
      goScreen("today");
    }
    return;
  }
  if (item.kind === "add-task") {
    const p = item.parsed;
    const ds = clampPlanDate(item.date);
    const day = ensureDay(ds || todayViewDate());
    const text = capStr(p.title && p.hasTitle ? p.title : (transient.paletteQuery || "Untitled"), 300);
    day.tasks.push({ id: uid("t"), text: text, done: false, priority: false, createdAt: Date.now() });
    state.ui.selectedDate = ds;
    activeScreen = "today";
    state.ui.lastScreen = "today";
    transient.editingTaskId = null;
    touchState();
    showToast("Task added: " + text + " · " + fmtMedium(ds));
    return;
  }
  if (item.kind === "add-event") {
    const p = item.parsed;
    const ds = clampPlanDate(item.date);
    const title = capStr(p.title && p.hasTitle ? p.title : (transient.paletteQuery || "Untitled"), 120);
    const ev = normalizeEvent({
      title: title, date: ds, start: p.time || "", end: p.endTime || "", allDay: !p.hasTime,
      color: PALETTE[0], repeat: p.repeat || { freq: "none", interval: 1 }, notes: "", exdates: [], sample: false
    });
    if (!ev) { showToast("Could not add that event."); return; }
    state.events.push(ev);
    state.ui.weekAnchor = ds;
    state.ui.weekSelected = ds;
    state.ui.selectedDate = ds;
    activeScreen = "week";
    state.ui.lastScreen = "week";
    setWeekConfirm({ text: "Added: " + ev.title + " · " + fmtMedium(ev.date) + (ev.allDay ? "" : " · " + formatTime(ev.start)), undo: function () { state.events = state.events.filter(x => x.id !== ev.id); } });
    touchState();
    return;
  }
  if (item.kind === "open-task") {
    state.ui.selectedDate = item.date;
    goScreen("today");
    return;
  }
  if (item.kind === "open-event") {
    state.ui.weekAnchor = item.date;
    state.ui.weekSelected = item.date;
    goScreen("week");
    return;
  }
}
window.addEventListener("keydown", function (e) {
  const m = currentModal();
  if (!m || m.name !== "palette") return;
  const items = transient.paletteItems || [];
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (items.length) { transient.paletteIndex = (transient.paletteIndex + 1) % items.length; updatePaletteList(); }
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (items.length) { transient.paletteIndex = (transient.paletteIndex - 1 + items.length) % items.length; updatePaletteList(); }
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (items.length) pickPaletteItem(items[Math.max(0, Math.min(items.length - 1, transient.paletteIndex))]);
  }
}, true);

/* ==========================================================================
   SHORTCUTS MODAL
   ========================================================================== */
MODALS["shortcuts"] = function () {
  const rows = [
    ["⌘ / Ctrl + K", "Open search and commands"],
    ["G then T / W / H / G / Y / L / M", "Go to Today, Week, Habits, Goals, Year, Life Wheel, Me"],
    ["N", "Quick add (opens search on most screens, smart entry on Week)"],
    ["[ and ]", "Previous or next day (Today) or week (Week)"],
    ["T", "Jump to today"],
    ["?", "Show this shortcut list"],
    ["Esc", "Close a dialog or palette"]
  ];
  return modalHead("Keyboard shortcuts") +
    '<table class="shortcut-table"><tbody>' + rows.map(r => '<tr><td><kbd>' + esc(r[0]) + '</kbd></td><td>' + esc(r[1]) + '</td></tr>').join("") + '</tbody></table>' +
    '<div class="modal-actions"><button type="button" class="btn primary" data-action="modal-close">Close</button></div>';
};
MODALS["shortcuts"].title = "Keyboard shortcuts";

/* ==========================================================================
   FIRST-RUN WELCOME (2 steps, skippable, live preview)
   ========================================================================== */
function openWelcome() {
  transient.welcomeStep = 1;
  transient.welcomeDraft = { name: state.profile.name || "", intention: state.profile.intention || "", look: state.ui.look || "Midnight", mode: state.ui.mode || "auto" };
  openModal("welcome");
}
function welcomeLookTile(name) {
  const mode = transient.welcomeDraft.mode === "auto" ? currentEffectiveMode() : transient.welcomeDraft.mode;
  const base = THEME_BASE[name][mode];
  const on = transient.welcomeDraft.look === name;
  return '<button type="button" class="look-tile' + (on ? " on" : "") + '" data-action="welcome-look" data-look="' + esc(name) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
    '<span class="look-preview" style="background:' + base.bg + ';color:' + base.text + '">' +
      '<span class="look-prev-dot" style="background:' + base.accent + '"></span><span class="look-prev-dot" style="background:' + base.accent2 + '"></span><span class="look-prev-text" style="background:' + base.text + '"></span>' +
    '</span><span class="look-name">' + esc(name) + '</span></button>';
}
MODALS["welcome"] = function () {
  const d = transient.welcomeDraft;
  if (transient.welcomeStep === 2) {
    return '<div class="welcome-body"><p class="caption">Step 2 of 2</p><h2 class="modal-title">Pick a look</h2><p class="modal-text muted">The whole planner previews it live. You can change it any time in Me.</p>' +
      '<div class="look-grid welcome-looks">' + THEME_NAMES.map(welcomeLookTile).join("") + '</div>' +
      '<div class="field-label">Mode</div><div class="segmented" role="group" aria-label="Mode">' +
        [["light", "Light"], ["dark", "Dark"], ["auto", "Auto"]].map(m => '<button type="button" class="seg-btn' + (d.mode === m[0] ? " on" : "") + '" data-action="welcome-mode" data-mode="' + m[0] + '" aria-pressed="' + (d.mode === m[0] ? "true" : "false") + '">' + m[0].charAt(0).toUpperCase() + m[0].slice(1) + '</button>').join("") +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="welcome-back">Back</button><button type="button" class="btn ghost" data-action="welcome-skip">Skip</button><button type="button" class="btn primary" data-action="welcome-finish">Start planning</button></div></div>';
  }
  return '<div class="welcome-body"><p class="caption">Step 1 of 2</p><h2 class="modal-title">Welcome to ' + esc(APP_TITLE) + '</h2><p class="modal-text muted">A calm place for your days, habits and goals in 2027. Everything stays on this computer.</p>' +
    '<label class="field-label" for="welcome-name">Your name</label><input id="welcome-name" class="input" type="text" maxlength="80" placeholder="What should the planner call you?" value="' + esc(d.name) + '" data-input="welcome-field" data-field="name" autocomplete="off" autofocus>' +
    '<label class="field-label" for="welcome-intention">Your intention for 2027</label><textarea id="welcome-intention" class="textarea" rows="3" maxlength="500" placeholder="What do you want 2027 to feel like?" data-input="welcome-field" data-field="intention">' + esc(d.intention) + '</textarea>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="welcome-skip">Skip for now</button><button type="button" class="btn primary" data-action="welcome-next">Next</button></div></div>';
};
MODALS["welcome"].title = "Welcome";
MODALS["welcome"].escape = false;
INPUT_HANDLERS["welcome-field"] = function (el) {
  if (!transient.welcomeDraft) return;
  const f = el.getAttribute("data-field");
  transient.welcomeDraft[f] = f === "name" ? capStr(el.value, 80) : capStr(el.value, 500);
};
ACTIONS["welcome-next"] = function () {
  transient.welcomeStep = 2;
  renderModal();
};
ACTIONS["welcome-back"] = function () {
  transient.welcomeStep = 1;
  renderModal();
};
ACTIONS["welcome-look"] = function (el) {
  if (!transient.welcomeDraft) return;
  const look = el.getAttribute("data-look");
  if (THEME_NAMES.indexOf(look) === -1) return;
  transient.welcomeDraft.look = look;
  state.ui.look = look;
  state.ui.custom = null;
  applyTheme();
  renderModal();
};
ACTIONS["welcome-mode"] = function (el) {
  if (!transient.welcomeDraft) return;
  const mode = el.getAttribute("data-mode");
  if (["light", "dark", "auto"].indexOf(mode) === -1) return;
  transient.welcomeDraft.mode = mode;
  state.ui.mode = mode;
  applyTheme();
  renderModal();
};
ACTIONS["welcome-skip"] = function () {
  state.ui.welcomeDone = true;
  state.ui.firstUsedAt = state.ui.firstUsedAt || Date.now();
  transient.welcomeDraft = null;
  closeModal();
  flushSave();
  render();
  showToast("You can set up your profile any time in Me.");
};
ACTIONS["welcome-finish"] = function () {
  const d = transient.welcomeDraft || {};
  state.profile.name = capStr((d.name || "").trim(), 80);
  state.profile.intention = capStr((d.intention || "").trim(), 500);
  if (d.look) { state.ui.look = d.look; state.ui.custom = null; }
  if (d.mode) state.ui.mode = d.mode;
  state.ui.welcomeDone = true;
  state.ui.firstUsedAt = state.ui.firstUsedAt || Date.now();
  transient.welcomeDraft = null;
  activeScreen = "today";
  state.ui.lastScreen = "today";
  closeModal();
  flushSave();
  render();
  showToast("Welcome. Your planner is ready.");
};

/* ==========================================================================
   SELF-TESTS
   ========================================================================== */
window.__selfTest = function () {
  const results = [];
  function t(name, ok, detail) {
    results.push({ test: name, result: ok ? "PASS" : "FAIL", detail: detail == null ? "" : String(detail) });
  }
  const savedState = clone(state);
  const savedSnapRaw = rawStorageGet(SNAP_KEY);
  const savedSnapDay = snapshotDay;
  const savedScreen = activeScreen;
  const savedModalStack = transient.modalStack.slice();
  try {
    /* ---------- Date helpers ---------- */
    t("2027-01-01 is Friday", weekday("2027-01-01") === 5, weekday("2027-01-01"));
    t("2027 has 365 days", diffDays("2027-01-01", "2028-01-01") === 365, diffDays("2027-01-01", "2028-01-01"));
    t("dayOfYear 2027-12-31 is 365", dayOfYear("2027-12-31") === 365, dayOfYear("2027-12-31"));
    t("2027-12-31 is Friday", weekday("2027-12-31") === 5, weekday("2027-12-31"));
    t("addDays crosses the year boundary", addDays("2027-12-31", 1) === "2028-01-01", addDays("2027-12-31", 1));
    t("addDays crosses back before 2027", addDays("2027-01-01", -1) === "2026-12-31", addDays("2027-01-01", -1));
    t("daysInMonth Feb 2027 is 28", daysInMonth(2027, 2) === 28, daysInMonth(2027, 2));
    t("daysInMonth Feb 2028 is 29", daysInMonth(2028, 2) === 29, daysInMonth(2028, 2));
    t("addDays stays local across DST weeks", addDays("2027-03-13", 2) === "2027-03-15" && addDays("2027-03-15", -2) === "2027-03-13" && addDays("2027-11-07", 1) === "2027-11-08", addDays("2027-03-13", 2) + " / " + addDays("2027-11-07", 1));
    t("plannerToday is 2027-01-01 outside 2027", isIn2027(realTodayStr()) || plannerToday() === "2027-01-01", plannerToday());
    t("validDateStr rejects 2027-02-29", !validDateStr("2027-02-29"));
    t("validDateStr accepts 2027-12-31", validDateStr("2027-12-31"));

    /* ---------- Week start math ---------- */
    state = defaultState();
    state.ui.weekStart = 1;
    t("Mon week start: Jan 1 2027 belongs to week of Dec 28 2026", startOfWeek("2027-01-01", 1) === "2026-12-28", startOfWeek("2027-01-01", 1));
    t("Mon week ends Sunday Jan 3 2027", endOfWeek("2027-01-01", 1) === "2027-01-03", endOfWeek("2027-01-01", 1));
    t("Mon week start: Sun Jan 3 starts a new week", startOfWeek("2027-01-03", 1) === "2026-12-28", startOfWeek("2027-01-03", 1));
    t("Mon week start: Mon Jan 4 starts a new week", startOfWeek("2027-01-04", 1) === "2027-01-04", startOfWeek("2027-01-04", 1));
    t("Sun week start: Jan 1 2027 belongs to week of Dec 27 2026", startOfWeek("2027-01-01", 0) === "2026-12-27", startOfWeek("2027-01-01", 0));
    t("Sun week ends Saturday Jan 2 2027", endOfWeek("2027-01-01", 0) === "2027-01-02", endOfWeek("2027-01-01", 0));
    t("Sun week start: Sun Jan 3 starts a new week", startOfWeek("2027-01-03", 0) === "2027-01-03", startOfWeek("2027-01-03", 0));

    /* ---------- Parser (24+ phrases) ---------- */
    state = defaultState();
    state.ui.weekStart = 1;
    const P = phrase => parseSmartEntry(phrase, { refDate: "2027-01-01" });
    const p1 = P("Dentist Tue 4pm");
    t('parser: "Dentist Tue 4pm"', p1.type === "event" && p1.date === "2027-01-05" && p1.time === "16:00" && p1.title === "Dentist", p1.date + " " + p1.time + " " + p1.title);
    const p2 = P("Call mom tomorrow 6:30pm");
    t('parser: "Call mom tomorrow 6:30pm"', p2.date === "2027-01-02" && p2.time === "18:30" && p2.title === "Call mom", p2.date + " " + p2.time + " " + p2.title);
    const p3 = P("Gym every Mon Wed Fri 7am");
    t('parser: "Gym every Mon Wed Fri 7am"', p3.repeat && p3.repeat.freq === "weekly" && (p3.repeat.byDay || []).join(",") === "1,3,5" && p3.time === "07:00" && p3.title === "Gym", JSON.stringify(p3.repeat) + " " + p3.time + " " + p3.title);
    const p4 = P("Rent due the 1st");
    t('parser: "Rent due the 1st"', p4.type === "event" && p4.date === "2027-01-01" && p4.title === "Rent due", p4.date + " " + p4.title);
    const p5 = P("Dinner with Sam on Jan 14 at 8");
    t('parser: "Dinner with Sam on Jan 14 at 8"', p5.date === "2027-01-14" && p5.time === "08:00" && p5.title === "Dinner with Sam", p5.date + " " + p5.time + " " + p5.title);
    const p6 = P("Lunch 12-1pm Friday");
    t('parser: "Lunch 12-1pm Friday"', p6.date === "2027-01-01" && p6.time === "12:00" && p6.endTime === "13:00" && p6.durationMinutes === 60 && p6.title === "Lunch", p6.date + " " + p6.time + "-" + p6.endTime + " " + p6.title);
    const p7 = P("remind me to pay bills next monday");
    t('parser: "remind me to pay bills next monday"', p7.date === "2027-01-04" && p7.title === "Pay bills" && p7.type === "event", p7.date + " " + p7.title);
    const p8 = P("Standup every weekday 9:30");
    t('parser: "Standup every weekday 9:30"', p8.repeat && p8.repeat.freq === "weekly" && (p8.repeat.byDay || []).join(",") === "1,2,3,4,5" && p8.time === "09:30" && p8.title === "Standup", JSON.stringify(p8.repeat) + " " + p8.time + " " + p8.title);
    const p9 = P("Team sync tomorrow at noon");
    t('parser: "Team sync tomorrow at noon"', p9.date === "2027-01-02" && p9.time === "12:00" && p9.title === "Team sync", p9.date + " " + p9.time + " " + p9.title);
    const p10 = P("Party Friday at midnight");
    t('parser: "Party Friday at midnight"', p10.date === "2027-01-01" && p10.time === "00:00" && p10.title === "Party", p10.date + " " + p10.time + " " + p10.title);
    const p11 = P("2027-03-02 Conference");
    t('parser: "2027-03-02 Conference"', p11.date === "2027-03-02" && p11.title === "Conference", p11.date + " " + p11.title);
    const p12 = P("14 jan review");
    t('parser: "14 jan review"', p12.date === "2027-01-14" && p12.title === "Review", p12.date + " " + p12.title);
    const p13 = P("monthly on the 5th rent");
    t('parser: "monthly on the 5th rent"', p13.repeat && p13.repeat.freq === "monthly" && p13.repeat.monthDay === 5 && p13.date === "2027-01-05" && p13.title === "Rent", JSON.stringify(p13.repeat) + " " + p13.date + " " + p13.title);
    const p14 = P("every other week sync");
    t('parser: "every other week sync"', p14.repeat && p14.repeat.freq === "weekly" && p14.repeat.interval === 2 && p14.title === "Sync", JSON.stringify(p14.repeat) + " " + p14.title);
    const p15 = P("Buy milk");
    t('parser: "Buy milk" is a to-do for the reference day', p15.type === "todo" && p15.date === "2027-01-01" && p15.title === "Buy milk" && !p15.hasTime, p15.type + " " + p15.date);
    const p16 = P("schedule haircut");
    t('parser: "schedule haircut" strips the leading word', p16.title === "Haircut" && p16.type === "todo", p16.title);
    const p17 = P("add call bank 2027-02-10 2pm");
    t('parser: "add call bank 2027-02-10 2pm"', p17.title === "Call bank" && p17.date === "2027-02-10" && p17.time === "14:00", p17.title + " " + p17.date + " " + p17.time);
    const p18 = P("yoga this friday");
    t('parser: "yoga this friday"', p18.date === "2027-01-01" && p18.title === "Yoga", p18.date + " " + p18.title);
    const p19 = P("Call at 8");
    t('parser: "Call at 8" assumes 8am (7-11 rule)', p19.time === "08:00" && p19.title === "Call", p19.time);
    const p20 = P("Call at 5");
    t('parser: "Call at 5" assumes 5pm (1-6 rule)', p20.time === "17:00" && p20.title === "Call", p20.time);
    const p21 = P("Call at 16:30");
    t('parser: "Call at 16:30"', p21.time === "16:30" && p21.title === "Call", p21.time);
    const p22 = P("daily stretch");
    t('parser: "daily stretch"', p22.repeat && p22.repeat.freq === "daily" && p22.title === "Stretch", JSON.stringify(p22.repeat) + " " + p22.title);
    const p23 = P("weekly review");
    t('parser: "weekly review"', p23.repeat && p23.repeat.freq === "weekly" && p23.title === "Review", JSON.stringify(p23.repeat) + " " + p23.title);
    const p24 = P("every day at 7am water");
    t('parser: "every day at 7am water"', p24.repeat && p24.repeat.freq === "daily" && p24.time === "07:00" && p24.title === "Water", p24.time + " " + p24.title);
    const p25 = P("on the 5th dentist");
    t('parser: "on the 5th dentist"', p25.date === "2027-01-05" && p25.title === "Dentist", p25.date + " " + p25.title);
    const p26 = P("Standup every weekday 9:30 scheduled with week start Sunday");
    state.ui.weekStart = 0;
    const pW = P("Gym every Mon Wed Fri 7am");
    state.ui.weekStart = 1;
    t("parser: weekly anchor stays inside 2027 with Sunday week start", pW.date === "2027-01-01" && pW.repeat && pW.repeat.byDay.join(",") === "1,3,5", pW.date);

    /* ---------- Streak edge cases ---------- */
    state = defaultState();
    state.ui.sampleAnchor = "2027-01-13"; /* Wednesday */
    const h1 = normalizeHabit({ id: "h1", name: "Weekday habit", days: [1, 2, 3, 4, 5], target: 1, createdAt: "2027-01-01" });
    state.habits = [h1];
    state.habitLogs = { "2027-01-11": { h1: 1 }, "2027-01-12": { h1: 1 } };
    t("streak: today not done yet does not break it", habitCurrentStreak(h1) === 2, habitCurrentStreak(h1));
    state.habitLogs["2027-01-13"] = { h1: 1 };
    t("streak: today done adds one", habitCurrentStreak(h1) === 3, habitCurrentStreak(h1));
    state.habitLogs = { "2027-01-11": { h1: 1 }, "2027-01-12": { h1: 1 } };
    t("streak: longest counts completed run", habitLongestStreak(h1) === 2, habitLongestStreak(h1));

    state = defaultState();
    state.ui.sampleAnchor = "2027-01-08"; /* Friday */
    const h2 = normalizeHabit({ id: "h2", name: "MWF habit", days: [1, 3, 5], target: 1, createdAt: "2027-01-01" });
    state.habits = [h2];
    state.habitLogs = { "2027-01-04": { h2: 1 }, "2027-01-06": { h2: 1 } };
    t("streak: unscheduled days skipped, today not done continues", habitCurrentStreak(h2) === 2, habitCurrentStreak(h2));
    state.habitLogs["2027-01-08"] = { h2: 1 };
    t("streak: unscheduled weekend does not break", habitCurrentStreak(h2, "2027-01-09") === 3, habitCurrentStreak(h2, "2027-01-09"));
    state.ui.sampleAnchor = "2027-01-09"; /* Saturday, Jan 8 missed */
    state.habitLogs = { "2027-01-04": { h2: 1 }, "2027-01-06": { h2: 1 } };
    t("streak: missed scheduled day breaks it", habitCurrentStreak(h2) === 0, habitCurrentStreak(h2));
    state.ui.sampleAnchor = "2027-01-15"; /* Friday, today not done yet, Jan 13 missed */
    state.habitLogs = { "2027-01-08": { h2: 1 }, "2027-01-11": { h2: 1 } };
    t("streak: missed day mid-series breaks the run", habitCurrentStreak(h2) === 0, habitCurrentStreak(h2));
    const h3 = normalizeHabit({ id: "h3", name: "Future habit", days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: "2027-01-10" });
    state.habits = [h3]; state.habitLogs = {};
    t("streak: days before createdAt are not scheduled", !isHabitScheduledOn(h3, "2027-01-09") && isHabitScheduledOn(h3, "2027-01-10"), "");
    const h4 = normalizeHabit({ id: "h4", name: "Three times", days: [0, 1, 2, 3, 4, 5, 6], target: 3, createdAt: "2027-01-01" });
    state.habits = [h4]; state.habitLogs = { "2027-01-14": { h4: 2 } };
    t("streak: partial count is not complete", !habitDoneOn(h4, "2027-01-14") && habitCurrentStreak(h4, "2027-01-15") === 0, "");

    /* ---------- Completion % ---------- */
    state = defaultState();
    state.targets = { water: 0, sleep: 0, moveMinutes: 0, readingPages: 0 };
    const emptyB = dayBreakdown("2027-01-04");
    t("completion: empty day is 0%", emptyB.total === 0 && completionPct("2027-01-04") === 0, emptyB.done + "/" + emptyB.total);
    state.ui.sampleAnchor = "2027-01-04";
    state.habits = [normalizeHabit({ id: "hc", name: "Daily", days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: "2027-01-01" })];
    const dd = ensureDay("2027-01-04");
    dd.tasks.push({ id: "t1", text: "A", done: true, priority: false, createdAt: 1 }, { id: "t2", text: "B", done: false, priority: false, createdAt: 1 });
    t("completion: 1 of 3 trackable items is 33%", completionPct("2027-01-04") === 33, completionPct("2027-01-04"));
    dd.tasks[1].done = true;
    setHabitCount(state.habits[0], "2027-01-04", 1);
    t("completion: all trackable items done is 100%", completionPct("2027-01-04") === 100, completionPct("2027-01-04"));
    state.targets.water = 2;
    dd.water = 1;
    t("completion: unmet water target counts as one undone item (3/4 = 75%)", completionPct("2027-01-04") === 75, completionPct("2027-01-04"));
    dd.water = 2; dd.sleep = { hours: 8, quality: 4 }; state.targets.sleep = 8;
    t("completion: water and sleep targets met keep 100%", completionPct("2027-01-04") === 100, completionPct("2027-01-04"));

    /* ---------- Snapshots ---------- */
    snapshotDay = null;
    const firstAuto = takeSnapshot({ version: 1, profile: { name: "auto1" }, days: {} }, {});
    const secondAuto = takeSnapshot({ version: 1, profile: { name: "auto2" }, days: {} }, {});
    t("snapshots: automatic snapshot at most once per day", firstAuto === true && secondAuto === false, firstAuto + "," + secondAuto);
    for (let i = 1; i <= 4; i++) takeSnapshot({ version: 1, profile: { name: "snap" + i }, days: {} }, { force: true });
    const snapList = readSnapshots();
    t("snapshots: keep the 3 newest", snapList.length === 3 && snapList[0].data.profile.name === "snap2" && snapList[2].data.profile.name === "snap4", snapList.map(s => s.data.profile.name).join(","));
    t("snapshots: each entry has day and size", !!snapList[0].day && snapList[0].size > 0, snapList[0].day + " " + snapList[0].size);

    /* ---------- Setup code ---------- */
    const plan = {
      name: "Zoë 🚀", intention: "Griežtis — 日本語 and calm 🌿", theme: "Forest", mode: "dark",
      targets: { water: 8, sleep: 7.5, moveMinutes: 30, readingPages: 10 },
      cards: ["focus", "todo", "habits", "nonsense-card"],
      habits: [{ name: "Méditer 🧘", emoji: "🧘", days: [1, 2, 3], target: 2, why: "Calme 🌊" }],
      goals: [{ title: "Lire 12 livres 📚", area: "Growth", why: "Apprendre", targetDate: "2027-12-31", steps: ["Lire 20 pages", "Finir un livre"] }],
      routines: [{ title: "Réveil doux", time: "07:00", days: [1, 2, 3, 4, 5] }],
      streaks: [{ label: "Sans café ☕", startDate: "2027-01-01" }],
      lifeWheel: { Health: 7, Mind: 6 }
    };
    const code = encodeSetupCode(plan);
    t("setup: code starts with PLAN1:", code.indexOf("PLAN1:") === 0, code.slice(0, 12));
    const decoded = parseSetupCode(code);
    t("setup: Unicode round trip", decoded.ok && decoded.plan.name === "Zoë 🚀" && decoded.plan.intention === "Griežtis — 日本語 and calm 🌿" && decoded.plan.habits[0].name === "Méditer 🧘" && decoded.plan.goals[0].title === "Lire 12 livres 📚", decoded.ok ? "" : decoded.error);
    t("setup: unknown card ignored", decoded.ok && decoded.plan.cards.indexOf("nonsense-card") === -1 && decoded.plan.cards.indexOf("focus") !== -1, decoded.ok ? decoded.plan.cards.join(",") : "");
    const rawRes = parseSetupCode(JSON.stringify(plan));
    t("setup: raw JSON accepted", rawRes.ok && rawRes.plan.theme === "Forest" && rawRes.plan.mode === "dark", rawRes.ok ? "" : rawRes.error);
    const fenced = parseSetupCode("```json\n" + code + "\n```");
    t("setup: code fence and whitespace tolerated", fenced.ok && fenced.plan.name === plan.name, fenced.ok ? "" : fenced.error);
    const quoted = parseSetupCode('  "' + code + '"  ');
    t("setup: surrounding quotes tolerated", quoted.ok && quoted.plan.name === plan.name, quoted.ok ? "" : quoted.error);
    const badTheme = parseSetupCode(JSON.stringify({ theme: "Rainbow" }));
    t("setup: invalid theme rejected with a clear error", !badTheme.ok && /theme/.test(badTheme.error), badTheme.error || "no error");
    const badArea = parseSetupCode(JSON.stringify({ goals: [{ title: "X", area: "Space" }] }));
    t("setup: invalid goal area rejected", !badArea.ok && /area/.test(badArea.error), badArea.error || "no error");
    const badB64 = parseSetupCode("PLAN1:!!!not-base64!!!");
    t("setup: broken base64 rejected", !badB64.ok, badB64.error || "no error");
    const badJson = parseSetupCode("PLAN1:" + btoa("{not json"));
    t("setup: broken JSON rejected", !badJson.ok, badJson.error || "no error");
    const capped = parseSetupCode(JSON.stringify({ habits: Array.from({ length: 35 }, (_, i) => ({ name: "Habit " + (i + 1) })), goals: [{ title: "Big", steps: Array.from({ length: 25 }, (_, i) => "Step " + (i + 1)) }] }));
    t("setup: habits capped at 30 and steps at 20", capped.ok && capped.plan.habits.length === 30 && capped.plan.goals[0].steps.length === 20, capped.ok ? capped.plan.habits.length + "/" + capped.plan.goals[0].steps.length : capped.error);
    const longName = parseSetupCode(JSON.stringify({ habits: [{ name: "x".repeat(500), why: "y".repeat(900) }], name: "n".repeat(200) }));
    t("setup: long strings capped", longName.ok && longName.plan.habits[0].name.length === 120 && longName.plan.habits[0].why.length === 500 && longName.plan.name.length <= 80, longName.ok ? longName.plan.habits[0].name.length + "/" + longName.plan.habits[0].why.length : longName.error);
    t("setup: summary text lists counts and theme", setupPlanSummary(decoded.plan) === "1 habit, 1 goal, 1 routine, 1 streak, theme: Forest, mode: dark, 3 cards", setupPlanSummary(decoded.plan));
  } catch (err) {
    t("self-test crashed", false, (err && err.stack) || String(err));
  } finally {
    state = savedState;
    snapshotDay = savedSnapDay;
    try {
      if (savedSnapRaw == null) rawStorageRemove(SNAP_KEY);
      else rawStorageSet(SNAP_KEY, savedSnapRaw);
    } catch (err) { /* ignore */ }
    activeScreen = savedScreen;
    transient.modalStack = savedModalStack;
    try { if ($("app")) render(); } catch (err) { /* ignore */ }
  }
  const failed = results.filter(r => r.result === "FAIL");
  if (typeof console !== "undefined") {
    try { if (console.table) console.table(results); } catch (err) { /* ignore */ }
    console.log("SELF TEST: " + (results.length - failed.length) + "/" + results.length + " passed" + (failed.length ? " — FAILED: " + failed.map(f => f.test).join("; ") : ""));
  }
  window.__lastSelfTest = results;
  return { total: results.length, passed: results.length - failed.length, failed: failed.length, failures: failed, results: results };
};

/* ==========================================================================
   BOOT
   ========================================================================== */
let _booted = false;
function boot() {
  if (_booted) return;
  _booted = true;
  try {
    state = loadInitialState();
    if (!isPlainObject(state.days)) state.days = {};
    if (!state.ui.firstUsedAt) state.ui.firstUsedAt = Date.now();
    let hash = String(location.hash || "").replace(/^#/, "").toLowerCase();
    if (SCREEN_IDS.indexOf(hash) !== -1) {
      activeScreen = hash;
      state.ui.lastScreen = hash;
    } else {
      activeScreen = SCREEN_IDS.indexOf(state.ui.lastScreen) !== -1 ? state.ui.lastScreen : "today";
    }
    render();
    updateStorageBanner();
    if (storageBlocked) updateSavedIndicator();
    if (!state.ui.welcomeDone) openWelcome();
    scheduleSave();
  } catch (err) {
    /* Last line of defence: never leave a blank page. */
    try {
      state = state || defaultState();
      state.ui.welcomeDone = true;
      render();
      showToast("Something went wrong while loading. Your data is safe.");
    } catch (err2) { /* ignore */ }
    if (typeof console !== "undefined") console.error(err);
  }
}
window.addEventListener("hashchange", function () {
  if (!state) return;
  const id = String(location.hash || "").replace(/^#/, "").toLowerCase();
  if (SCREEN_IDS.indexOf(id) === -1) return;
  if (id === activeScreen) return;
  activeScreen = id;
  state.ui.lastScreen = id;
  scheduleSave();
  render();
  try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (err) { /* ignore */ }
});
window.addEventListener("beforeunload", function () {
  try { if (state && saveTimer) flushSave(); } catch (err) { /* ignore */ }
});
document.addEventListener("visibilitychange", function () {
  try { if (document.visibilityState === "hidden" && state && saveTimer) { clearTimeout(saveTimer); saveTimer = null; commitSave(); } } catch (err) { /* ignore */ }
});
try {
  const mqDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  if (mqDark && mqDark.addEventListener) mqDark.addEventListener("change", function () { if (state) { applyTheme(); render(); } });
  const mqMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  if (mqMotion && mqMotion.addEventListener) mqMotion.addEventListener("change", function () { if (state) applyTheme(); });
} catch (err) { /* ignore */ }
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
