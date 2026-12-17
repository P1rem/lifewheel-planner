/* ==========================================================================
   TODAY SCREEN
   ========================================================================== */
onAfterRender(function () {
  if (transient.focusAfterRender) {
    const el = document.getElementById(transient.focusAfterRender);
    transient.focusAfterRender = null;
    if (el && document.body.contains(el)) {
      try {
        el.focus();
        if (el.tagName === "INPUT" && el.type !== "date" && el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length);
      } catch (err) { /* ignore */ }
    }
  }
});
function focusAfter(id) { transient.focusAfterRender = id; }
function jumpTargetDate() {
  const t = realTodayStr();
  return isIn2027(t) ? t : virtualToday();
}
function celebrateIfPerfect(ds) {
  if (completionPct(ds) !== 100) return;
  const day = ensureDay(ds);
  if (!Array.isArray(day.celebrated)) day.celebrated = [];
  if (day.celebrated.indexOf(ds) !== -1) return;
  day.celebrated.push(ds);
  burstConfetti();
  showToast("Perfect day");
}
function dayProgressHtml(ds) {
  return "";
}

function cardShell(id, bodyHtml, extraClass) {
  const meta = CARD_META[id];
  return '<section class="card today-card card-' + id + (extraClass ? " " + extraClass : "") + '" data-card="' + id + '" aria-label="' + esc(meta.title) + '">' +
    '<div class="card-head"><h3 class="card-title">' + icon(meta.icon, 18) + '<span>' + esc(meta.title) + '</span></h3></div>' +
    bodyHtml + '</section>';
}
function barSpark(ds, count, getVal, maxVal, targetVal, unit) {
  let max = maxVal || 1;
  const vals = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = addDays(ds, -i);
    const v = isIn2027(d) ? getVal(d) : 0;
    vals.push({ d: d, v: v });
    if (v > max) max = v;
  }
  return '<div class="spark" role="img" aria-label="Last ' + count + ' days">' + vals.map(x => {
    const h = Math.max(4, Math.round((x.v / max) * 100));
    const met = targetVal ? x.v >= targetVal : false;
    const isCur = x.d === ds;
    return '<div class="spark-col' + (isCur ? " current" : "") + '" title="' + esc(fmtShort(x.d) + ": " + (Math.round(x.v * 10) / 10) + (unit || "")) + '"><div class="spark-bar-wrap"><span class="spark-bar' + (met ? " met" : "") + '" style="height:' + h + '%"></span></div><span class="spark-lbl">' + esc(WEEKDAY_LETTERS[weekday(x.d)]) + '</span></div>';
  }).join("") + '</div>';
}

/* ---------- Today header, hero, banners ---------- */
function renderToday() {
  const ds = todayViewDate();
  const pct = completionPct(ds);
  const doy = dayOfYear(ds);
  const dparts = parseDateParts(ds);
  const realT = realTodayStr();
  const showJump = !isIn2027(realT) || ds !== plannerToday();
  const visible = state.ui.cardOrder.filter(id => CARD_META[id] && state.ui.hiddenCards.indexOf(id) === -1);
  const showFocus = visible.indexOf("focus") !== -1;
  const day = getDayData(ds);
  const msg = pct === 0 ? "A fresh page. One small step is enough."
    : pct < 25 ? "A gentle start. Keep going."
    : pct < 50 ? "You are building momentum."
    : pct < 75 ? "More than halfway there."
    : pct < 100 ? "Almost there. Finish strong."
    : "Perfect day. You did it.";
  let html = "";
  /* Backup reminder */
  if (shouldShowBackupReminder()) {
    html += '<div class="banner backup-banner" role="status">' + icon("download", 18) + '<span>It\'s been a while since your last backup.</span><div class="banner-actions"><button type="button" class="btn small primary" data-action="export-backup">Export now</button><button type="button" class="btn small ghost" data-action="backup-dismiss">Dismiss</button></div></div>';
  }
  html += '<header class="today-header">' +
    '<div class="today-date-block">' +
      '<p class="caption">Day ' + doy + ' of ' + TOTAL_DAYS + ' · 2027</p>' +
      '<h2 class="display date-display">' + esc(fmtLong(ds)) + '</h2>' +
      '<p class="greeting">' + esc(greetingForNow()) + '</p>' +
    '</div>' +
    '<div class="date-controls">' +
      '<button type="button" class="icon-btn" data-action="today-prev" aria-label="Previous day">' + icon("chevronLeft") + '</button>' +
      '<input type="date" class="date-input" id="today-date-input" data-change="today-date" value="' + esc(ds) + '" min="2027-01-01" max="2027-12-31" aria-label="Pick a date">' +
      '<button type="button" class="icon-btn" data-action="today-next" aria-label="Next day">' + icon("chevronRight") + '</button>' +
      (showJump ? '<button type="button" class="btn small pill jump-pill" data-action="today-jump">' + icon("sun", 16) + 'Jump to today</button>' : "") +
    '</div>' +
  '</header>';

  /* Hero */
  html += '<section class="hero card glass" aria-label="Day progress">' +
    '<div class="hero-ring">' +
      '<svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="Day completion ' + pct + ' percent">' +
        '<defs><linearGradient id="heroGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent-2)"/></linearGradient></defs>' +
        '<circle cx="70" cy="70" r="58" class="ring-track" stroke-width="11"/>' +
        '<circle cx="70" cy="70" r="58" class="ring-fill hero-ring-fill" stroke="url(#heroGrad)" stroke-width="11" stroke-dasharray="' + (2 * Math.PI * 58).toFixed(2) + '" stroke-dashoffset="' + (2 * Math.PI * 58 * (1 - pct / 100)).toFixed(2) + '"/>' +
      '</svg>' +
      '<div class="hero-ring-center"><span class="hero-pct" data-countup="' + pct + '">' + pct + '%</span><span class="caption">complete</span></div>' +
    '</div>' +
    '<div class="hero-text">' +
      '<p class="hero-msg">' + esc(msg) + '</p>' +
      (showFocus
        ? '<label class="priority-label caption" for="priority-input">Top priority</label><input id="priority-input" class="priority-input" type="text" maxlength="160" placeholder="What matters most today?" value="' + esc(day.priority) + '" data-input="day-priority" autocomplete="off">'
        : "") +
    '</div>' +
  '</section>';

  /* Cards grid */
  const cardIds = visible.filter(id => id !== "focus");
  if (!cardIds.length) {
    html += '<div class="card glass">' + emptyState("check", "All Today cards are hidden.", '<button type="button" class="btn primary" data-action="go-screen" data-screen="me">Choose cards in Me</button>') + '</div>';
  } else {
    html += '<div class="today-grid">' + cardIds.map(id => cardShell(id, (CARD_RENDERERS[id] || (() => ""))(ds))).join("") + '</div>';
  }
  return html;
}
SCREEN_RENDERERS.today = renderToday;

/* ---------- Today actions: date nav ---------- */
ACTIONS["today-prev"] = function () { setSelectedDate(addDays(todayViewDate(), -1)); };
ACTIONS["today-next"] = function () { setSelectedDate(addDays(todayViewDate(), 1)); };
ACTIONS["today-jump"] = function () { setSelectedDate(jumpTargetDate()); };
CHANGE_HANDLERS["today-date"] = function (el) {
  if (validDateStr(el.value)) setSelectedDate(clampPlanDate(el.value));
  else el.value = todayViewDate();
};
ACTIONS["go-screen"] = function (el) { goScreen(el.getAttribute("data-screen")); };
ACTIONS["dismiss-load-notice"] = function () { loadNotice = null; render(); };
ACTIONS["backup-dismiss"] = function () {
  state.ui.backupSnoozeUntil = addDays(realTodayStr(), 7);
  touchState();
};
function jumpToTodayAction() {
  if (activeScreen === "week") {
    state.ui.weekAnchor = null;
    state.ui.weekSelected = null;
    touchState();
  } else if (activeScreen === "today") {
    setSelectedDate(jumpTargetDate());
  } else {
    if (activeScreen === "year") { state.ui.selectedDate = jumpTargetDate(); }
    goScreen("today");
  }
}
ACTIONS["today-jump"] = function () { jumpToTodayAction(); };

/* ---------- Day text inputs (no re-render while typing) ---------- */
INPUT_HANDLERS["day-priority"] = function (el) {
  const day = ensureDay(todayViewDate());
  day.priority = capStr(el.value, 160);
  scheduleSave();
};
INPUT_HANDLERS["day-win"] = function (el) {
  const day = ensureDay(todayViewDate());
  day.win = capStr(el.value, 500);
  scheduleSave();
};
INPUT_HANDLERS["day-notes"] = function (el) {
  const day = ensureDay(todayViewDate());
  day.notes = capStr(el.value, 4000);
  scheduleSave();
  autosizeOne(el);
};
function autosizeOne(el) {
  el.style.height = "auto";
  el.style.height = Math.max(72, el.scrollHeight + 2) + "px";
}

/* ---------- Card: Schedule ---------- */
CARD_RENDERERS.schedule = function (ds) {
  const occ = eventsOn(ds);
  const nowM = nowMinutes();
  const isRealToday = ds === realTodayStr();
  let list = "";
  if (!occ.length) {
    list = '<p class="muted small">Nothing scheduled. Add a time to make an event.</p>';
  } else {
    let markerShown = false;
    list = '<ul class="schedule-list">' + occ.map(o => {
      const ev = o.ev;
      let marker = "";
      if (isRealToday && !markerShown && validTime(ev.start) && timeToMinutes(ev.start) > nowM) {
        markerShown = true;
        marker = '<li class="now-marker" aria-label="Current time"><span>Now</span></li>';
      }
      const color = PALETTE.indexOf(ev.color) !== -1 ? ev.color : PALETTE[0];
      return marker + '<li><button type="button" class="schedule-item" data-action="event-open" data-id="' + esc(ev.id) + '" data-date="' + esc(ds) + '">' +
        '<span class="schedule-time">' + esc(formatTimeRange(ev)) + '</span>' +
        '<span class="schedule-dot" style="background:' + color + '"></span>' +
        '<span class="schedule-title">' + esc(ev.title) + (ev.repeat && ev.repeat.freq !== "none" ? " " + icon("repeat", 13) : "") + '</span>' +
        '</button></li>';
    }).join("") + (isRealToday && !markerShown ? '<li class="now-marker"><span>Now · ' + esc(formatTime(minutesToTime(nowM))) + '</span></li>' : "") + '</ul>';
  }
  return list +
    '<div class="quick-add-row"><input type="text" class="input" id="schedule-quick-input" data-enter="schedule-quick-add" placeholder="Quick add: Dentist 4pm" aria-label="Quick add event" autocomplete="off" maxlength="200">' +
    '<button type="button" class="btn small primary" data-action="schedule-quick-add">' + icon("plus", 16) + '<span class="sr-only">Add</span></button></div>';
};
ENTER_HANDLERS["schedule-quick-add"] = function (el) {
  const val = (el.value || "").trim();
  if (!val) return;
  const ds = todayViewDate();
  const parsed = parseSmartEntry(val, { refDate: ds });
  const date = parsed.hasDate && parsed.explicitDate ? clampPlanDate(parsed.explicitDate) : ds;
  const ev = normalizeEvent({
    title: parsed.title, date: date, start: parsed.time, end: parsed.endTime,
    allDay: !parsed.hasTime, color: PALETTE[0], repeat: parsed.repeat || { freq: "none", interval: 1 }, notes: "", exdates: [], sample: false
  });
  if (!ev) { showToast("Add a title for the event."); return; }
  state.events.push(ev);
  el.value = "";
  transient.focusAfterRender = el.id;
  touchState();
  showToast("Added: " + ev.title + " · " + fmtMedium(ev.date) + (ev.hasOwnProperty("start") && ev.start ? " · " + formatTime(ev.start) : ""));
};
ACTIONS["schedule-quick-add"] = function () {
  const el = $("schedule-quick-input");
  if (el) ENTER_HANDLERS["schedule-quick-add"](el);
};

/* ---------- Card: To-do ---------- */
CARD_RENDERERS.todo = function (ds) {
  const day = getDayData(ds);
  const tasks = day.tasks || [];
  const undone = tasks.filter(t => !t.done);
  const done = tasks.filter(t => t.done);
  function row(t) {
    const editing = transient.editingTaskId === t.id;
    return '<li class="task-row' + (t.done ? " done" : "") + '" draggable="' + (editing ? "false" : "true") + '" data-drag="task" data-id="' + esc(t.id) + '" data-task-id="' + esc(t.id) + '">' +
      '<button type="button" class="checkbox' + (t.done ? " checked" : "") + '" data-action="todo-toggle" data-id="' + esc(t.id) + '" role="checkbox" aria-checked="' + (t.done ? "true" : "false") + '" aria-label="' + esc((t.done ? "Mark not done: " : "Mark done: ") + t.text) + '">' + (t.done ? icon("check", 14) : "") + '</button>' +
      (editing
        ? '<input type="text" class="input task-edit-input" id="task-edit-' + esc(t.id) + '" data-enter="todo-edit-save" data-id="' + esc(t.id) + '" value="' + esc(t.text) + '" maxlength="300" aria-label="Edit task">' +
          '<button type="button" class="icon-btn small" data-action="todo-edit-save" data-id="' + esc(t.id) + '" aria-label="Save task">' + icon("check", 16) + '</button>' +
          '<button type="button" class="icon-btn small" data-action="todo-edit-cancel" aria-label="Cancel edit">' + icon("x", 16) + '</button>'
        : '<button type="button" class="task-text" data-action="todo-edit-start" data-id="' + esc(t.id) + '" title="Edit task">' + esc(t.text) + '</button>' +
          '<button type="button" class="icon-btn small star-btn' + (t.priority ? " on" : "") + '" data-action="todo-priority" data-id="' + esc(t.id) + '" aria-label="' + (t.priority ? "Remove priority" : "Mark as priority") + '" aria-pressed="' + (t.priority ? "true" : "false") + '">' + icon("star", 15) + '</button>' +
          '<button type="button" class="icon-btn small move-tomorrow-btn" data-action="todo-move-tomorrow" data-id="' + esc(t.id) + '" aria-label="Move to tomorrow" title="Move to tomorrow">' + icon("arrowRight", 15) + '</button>' +
          '<button type="button" class="icon-btn small" data-action="todo-delete" data-id="' + esc(t.id) + '" aria-label="Delete task" title="Delete task">' + icon("trash", 15) + '</button>')
      + '</li>';
  }
  let body = '<div class="todo-add-row"><input type="text" class="input" id="todo-add-input" data-enter="todo-add" placeholder="Add a task and press Enter" aria-label="Add a task" autocomplete="off" maxlength="300"><button type="button" class="btn small primary" data-action="todo-add" aria-label="Add task">' + icon("plus", 16) + '</button></div>';
  if (!tasks.length) {
    body += '<p class="muted small todo-empty">No tasks yet. Small steps count.</p>';
  } else {
    body += '<ul class="task-list" data-drop-task="' + esc(ds) + '">' + (undone.length ? undone.map(row).join("") : '<li class="task-all-done muted small">All tasks are done. Nice.</li>') + '</ul>';
    if (done.length) {
      if (state.ui.showCompleted) {
        body += '<details class="done-group" open><summary>Completed (' + done.length + ')</summary><ul class="task-list done-list" data-drop-task="' + esc(ds) + '">' + done.map(row).join("") + '</ul></details>';
      } else {
        body += '<p class="muted small done-hidden">' + done.length + ' completed ' + (done.length === 1 ? "task" : "tasks") + ' hidden (show them in Me > Preferences).</p>';
      }
    }
  }
  return body;
};
function currentTodayOrSelected() { return todayViewDate(); }
ENTER_HANDLERS["todo-add"] = function (el) {
  const text = capStr((el.value || "").trim(), 300);
  if (!text) return;
  const ds = todayViewDate();
  const day = ensureDay(ds);
  day.tasks.push({ id: uid("t"), text: text, done: false, priority: false, createdAt: Date.now() });
  el.value = "";
  focusAfter(el.id);
  scheduleSave();
  render();
};
ACTIONS["todo-add"] = function () {
  const el = $("todo-add-input");
  if (el) ENTER_HANDLERS["todo-add"](el);
};
function findTask(ds, id) {
  const day = ensureDay(ds);
  const idx = day.tasks.findIndex(t => t.id === id);
  return idx === -1 ? null : { day: day, idx: idx, task: day.tasks[idx] };
}
ACTIONS["todo-toggle"] = function (el) {
  const ds = todayViewDate();
  const f = findTask(ds, el.getAttribute("data-id"));
  if (!f) return;
  f.task.done = !f.task.done;
  if (f.task.done) transient.justChecked = f.task.id;
  celebrateIfPerfect(ds);
  touchState();
};
ACTIONS["todo-priority"] = function (el) {
  const f = findTask(todayViewDate(), el.getAttribute("data-id"));
  if (!f) return;
  f.task.priority = !f.task.priority;
  touchState();
};
ACTIONS["todo-edit-start"] = function (el) {
  transient.editingTaskId = el.getAttribute("data-id");
  focusAfter("task-edit-" + transient.editingTaskId);
  render();
};
ACTIONS["todo-edit-cancel"] = function () { transient.editingTaskId = null; render(); };
ACTIONS["todo-edit-save"] = function (el) {
  const id = el.getAttribute("data-id") || (transient.editingTaskId || "");
  const input = $("task-edit-" + id);
  const f = findTask(todayViewDate(), id);
  if (!f) { transient.editingTaskId = null; render(); return; }
  const txt = input ? capStr(input.value.trim(), 300) : f.task.text;
  if (txt) f.task.text = txt;
  transient.editingTaskId = null;
  touchState();
};
ENTER_HANDLERS["todo-edit-save"] = function (el) {
  const id = el.getAttribute("data-id");
  const f = findTask(todayViewDate(), id);
  if (f) {
    const txt = capStr(el.value.trim(), 300);
    if (txt) f.task.text = txt;
  }
  transient.editingTaskId = null;
  touchState();
};
ACTIONS["todo-delete"] = function (el) {
  const ds = todayViewDate();
  const day = ensureDay(ds);
  const id = el.getAttribute("data-id");
  const idx = day.tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  const removed = day.tasks.splice(idx, 1)[0];
  touchState();
  showToast("Task deleted", { undo: function () {
    const d = ensureDay(ds);
    if (!d.tasks.some(t => t.id === removed.id)) d.tasks.splice(Math.min(idx, d.tasks.length), 0, removed);
    render(); scheduleSave();
  } });
};
ACTIONS["todo-move-tomorrow"] = function (el) {
  const ds = todayViewDate();
  const target = addDays(ds, 1);
  if (!isIn2027(target)) { showToast("That is past the end of 2027."); return; }
  const day = ensureDay(ds);
  const id = el.getAttribute("data-id");
  const idx = day.tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  const task = day.tasks.splice(idx, 1)[0];
  const nextDay = ensureDay(target);
  nextDay.tasks.push(task);
  touchState();
  showToast("Moved to " + fmtMedium(target), { undo: function () {
    const d = ensureDay(target);
    const j = d.tasks.findIndex(t => t.id === task.id);
    if (j !== -1) d.tasks.splice(j, 1);
    ensureDay(ds).tasks.splice(Math.min(idx, ensureDay(ds).tasks.length), 0, task);
    render(); scheduleSave();
  } });
};
window.dropTaskOnTask = function (draggedId, targetId, ds) {
  if (!draggedId || draggedId === targetId) return;
  const day = ensureDay(ds || todayViewDate());
  const from = day.tasks.findIndex(t => t.id === draggedId);
  if (from === -1) return;
  const item = day.tasks.splice(from, 1)[0];
  let to = targetId ? day.tasks.findIndex(t => t.id === targetId) : day.tasks.length;
  if (to === -1) to = day.tasks.length;
  day.tasks.splice(to, 0, item);
  touchState();
};

/* ---------- Card: Habits ---------- */
CARD_RENDERERS.habits = function (ds) {
  const habits = scheduledHabitsOn(ds);
  if (!habits.length) {
    return emptyState("seed", "No habits scheduled for this day.", '<button type="button" class="btn small primary" data-action="go-screen" data-screen="habits">' + icon("plus", 15) + 'Add a habit</button>');
  }
  return '<div class="habit-chips">' + habits.map(h => {
    const cnt = habitCountOn(ds, h.id);
    const done = cnt >= h.target;
    const streak = habitCurrentStreak(h, ds);
    const pop = transient.justCompletedHabit && transient.justCompletedHabit.id === h.id && transient.justCompletedHabit.ds === ds;
    if (h.target > 1) {
      return '<div class="habit-chip multi' + (done ? " done" : "") + (pop ? " pop" : "") + '" style="--habit-color:' + esc(h.color) + '">' +
        '<button type="button" class="chip-main" data-action="habit-toggle" data-id="' + esc(h.id) + '" data-date="' + esc(ds) + '" aria-pressed="' + (done ? "true" : "false") + '">' +
          '<span class="chip-emoji">' + esc(h.emoji) + '</span><span class="chip-name">' + esc(h.name) + '</span>' +
          '<span class="chip-streak">' + (streak > 0 ? icon("flame", 13) + streak : "") + '</span>' +
        '</button>' +
        '<span class="chip-stepper"><button type="button" class="step-btn" data-action="habit-dec" data-id="' + esc(h.id) + '" data-date="' + esc(ds) + '" aria-label="Decrease ' + esc(h.name) + '">' + icon("minus", 14) + '</button>' +
        '<span class="chip-count">' + cnt + '/' + h.target + '</span>' +
        '<button type="button" class="step-btn" data-action="habit-inc" data-id="' + esc(h.id) + '" data-date="' + esc(ds) + '" aria-label="Increase ' + esc(h.name) + '">' + icon("plus", 14) + '</button></span>' +
      '</div>';
    }
    return '<button type="button" class="habit-chip' + (done ? " done" : "") + (pop ? " pop" : "") + '" style="--habit-color:' + esc(h.color) + '" data-action="habit-toggle" data-id="' + esc(h.id) + '" data-date="' + esc(ds) + '" aria-pressed="' + (done ? "true" : "false") + '">' +
      '<span class="chip-emoji">' + esc(h.emoji) + '</span><span class="chip-name">' + esc(h.name) + '</span>' +
      '<span class="chip-streak">' + (streak > 0 ? icon("flame", 13) + streak : "") + '</span>' +
    '</button>';
  }).join("") + '</div>';
};
function findHabit(id) { return state.habits.find(h => h.id === id) || null; }
function toggleHabitOn(h, ds) {
  const before = habitCountOn(ds, h.id);
  if (h.target > 1) {
    setHabitCount(h, ds, before > 0 ? 0 : 1);
  } else {
    setHabitCount(h, ds, before >= h.target ? 0 : h.target);
  }
  if (habitDoneOn(h, ds)) {
    transient.justCompletedHabit = { id: h.id, ds: ds };
    setTimeout(function () { if (transient.justCompletedHabit && transient.justCompletedHabit.id === h.id) { transient.justCompletedHabit = null; } }, 450);
  }
  celebrateIfPerfect(ds);
  touchState();
}
ACTIONS["habit-toggle"] = function (el) {
  const h = findHabit(el.getAttribute("data-id"));
  const ds = el.getAttribute("data-date") || todayViewDate();
  if (!h || !isIn2027(ds)) return;
  toggleHabitOn(h, ds);
};
ACTIONS["habit-inc"] = function (el) {
  const h = findHabit(el.getAttribute("data-id"));
  const ds = el.getAttribute("data-date") || todayViewDate();
  if (!h) return;
  const before = habitCountOn(ds, h.id);
  setHabitCount(h, ds, before + 1);
  if (habitDoneOn(h, ds)) transient.justCompletedHabit = { id: h.id, ds: ds };
  celebrateIfPerfect(ds);
  touchState();
};
ACTIONS["habit-dec"] = function (el) {
  const h = findHabit(el.getAttribute("data-id"));
  const ds = el.getAttribute("data-date") || todayViewDate();
  if (!h) return;
  setHabitCount(h, ds, habitCountOn(ds, h.id) - 1);
  touchState();
};

/* ---------- Card: Water ---------- */
CARD_RENDERERS.water = function (ds) {
  const target = state.targets.water;
  if (target <= 0) return emptyState("droplet", "Water tracking is off.", '<button type="button" class="btn small" data-action="go-screen" data-screen="me">Set a target in Me</button>');
  const day = getDayData(ds);
  const water = Math.max(0, day.water || 0);
  const total = Math.max(target, water);
  let glasses = "";
  for (let i = 0; i < total; i++) {
    const filled = i < water;
    glasses += '<button type="button" class="water-glass' + (filled ? " filled" : "") + (i === water - 1 ? " last-filled" : "") + '" data-action="water-set" data-index="' + i + '" aria-label="' + (filled ? "Remove glass " + (i + 1) : "Fill glass " + (i + 1)) + '" aria-pressed="' + (filled ? "true" : "false") + '"><span class="glass-liquid"></span></button>';
  }
  return '<div class="water-head"><span class="water-count"><strong>' + water + '</strong> / ' + target + '</span><span class="muted small">' + esc(water >= target ? "Target met" : (target - water) + " to go") + '</span></div>' +
    '<div class="glasses" role="group" aria-label="Water glasses">' + glasses + '</div>';
};
ACTIONS["water-set"] = function (el) {
  const ds = todayViewDate();
  const day = ensureDay(ds);
  const i = +el.getAttribute("data-index");
  const cur = day.water || 0;
  day.water = i < cur ? i : i + 1;
  day.water = clamp(day.water, 0, Math.max(30, cur));
  celebrateIfPerfect(ds);
  touchState();
};

/* ---------- Card: Sleep ---------- */
CARD_RENDERERS.sleep = function (ds) {
  const day = getDayData(ds);
  const hrs = day.sleep.hours || 0;
  const q = day.sleep.quality || 0;
  const target = state.targets.sleep;
  let stars = "";
  for (let i = 1; i <= 5; i++) {
    stars += '<button type="button" class="star-btn' + (i <= q ? " on" : "") + '" data-action="sleep-quality" data-value="' + i + '" aria-label="' + i + ' star' + (i > 1 ? "s" : "") + '" aria-pressed="' + (i <= q ? "true" : "false") + '">' + icon("star", 20) + '</button>';
  }
  return '<div class="metric-row">' +
      '<div class="metric-block"><span class="caption">Hours</span>' +
        '<div class="stepper"><button type="button" class="step-btn" data-action="sleep-hours" data-delta="-0.5" aria-label="Half an hour less">' + icon("minus", 16) + '</button>' +
        '<span class="metric-value' + (target > 0 && hrs >= target ? " met" : "") + '">' + esc(fmtHours(hrs)) + '</span>' +
        '<button type="button" class="step-btn" data-action="sleep-hours" data-delta="0.5" aria-label="Half an hour more">' + icon("plus", 16) + '</button></div>' +
        '<span class="muted small">Target ' + esc(fmtHours(target)) + '</span></div>' +
      '<div class="metric-block"><span class="caption">Quality</span><div class="stars">' + stars + '</div></div>' +
    '</div>' +
    barSpark(ds, 7, d => { const x = peekDay(d); return x ? (x.sleep.hours || 0) : 0; }, Math.max(10, target + 2, hrs), target, "h");
};
ACTIONS["sleep-hours"] = function (el) {
  const ds = todayViewDate();
  const day = ensureDay(ds);
  const delta = +el.getAttribute("data-delta");
  day.sleep.hours = clamp(Math.round(((day.sleep.hours || 0) + delta) * 2) / 2, 0, 24);
  celebrateIfPerfect(ds);
  touchState();
};
ACTIONS["sleep-quality"] = function (el) {
  const ds = todayViewDate();
  const day = ensureDay(ds);
  const v = +el.getAttribute("data-value");
  day.sleep.quality = day.sleep.quality === v ? 0 : v;
  touchState();
};

/* ---------- Card: Move ---------- */
CARD_RENDERERS.move = function (ds) {
  const target = state.targets.moveMinutes;
  if (target <= 0) return emptyState("activity", "Movement tracking is off.", '<button type="button" class="btn small" data-action="go-screen" data-screen="me">Set a target in Me</button>');
  const day = getDayData(ds);
  const mins = day.move || 0;
  const pct = Math.min(100, Math.round(mins / target * 100));
  const circ = 2 * Math.PI * 26;
  return '<div class="metric-row">' +
    '<div class="move-ring"><svg viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Movement ' + pct + ' percent of target"><circle cx="32" cy="32" r="26" class="ring-track" stroke-width="6"/><circle cx="32" cy="32" r="26" class="ring-fill" stroke-width="6" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + (circ * (1 - pct / 100)).toFixed(1) + '"/></svg><span class="move-ring-num">' + pct + '%</span></div>' +
    '<div class="metric-block"><span class="metric-value' + (pct >= 100 ? " met" : "") + '">' + mins + ' <small>min</small></span><span class="muted small">Target ' + target + ' min</span>' +
      '<div class="btn-row"><button type="button" class="btn small" data-action="move-add" data-mins="10">+10</button><button type="button" class="btn small" data-action="move-add" data-mins="20">+20</button><button type="button" class="btn small" data-action="move-add" data-mins="30">+30</button><button type="button" class="btn small ghost" data-action="move-clear">Reset</button></div>' +
    '</div></div>' +
    barSpark(ds, 7, d => { const x = peekDay(d); return x ? (x.move || 0) : 0; }, Math.max(60, target, mins), target, " min");
};
ACTIONS["move-add"] = function (el) {
  const ds = todayViewDate();
  const day = ensureDay(ds);
  day.move = clamp((day.move || 0) + (+el.getAttribute("data-mins")), 0, 2000);
  celebrateIfPerfect(ds);
  touchState();
};
ACTIONS["move-clear"] = function () {
  const ds = todayViewDate();
  ensureDay(ds).move = 0;
  touchState();
};

/* ---------- Card: Reading ---------- */
function totalReadingPages() {
  let n = 0;
  Object.keys(state.days).forEach(ds => { n += state.days[ds].pages || 0; });
  return n;
}
CARD_RENDERERS.reading = function (ds) {
  const day = getDayData(ds);
  const pages = day.pages || 0;
  const target = state.targets.readingPages;
  const yearTotal = totalReadingPages();
  const yearGoal = Math.max(1, target * 365);
  const ypct = Math.min(100, Math.round(yearTotal / yearGoal * 100));
  return '<div class="metric-row">' +
      '<div class="metric-block"><span class="metric-value' + (target > 0 && pages >= target ? " met" : "") + '">' + pages + ' <small>pages</small></span><span class="muted small">' + (target > 0 ? "Target " + target + " pages" : "No daily target set") + '</span>' +
        '<div class="btn-row"><button type="button" class="btn small" data-action="reading-add" data-pages="-5" aria-label="Remove 5 pages">−5</button><button type="button" class="btn small" data-action="reading-add" data-pages="5">+5</button><button type="button" class="btn small" data-action="reading-add" data-pages="10">+10</button></div></div>' +
    '</div>' +
    '<label class="field-label" for="reading-book-input">Current book</label>' +
    '<input type="text" class="input" id="reading-book-input" data-input="reading-book" maxlength="160" placeholder="What are you reading?" value="' + esc(state.readingBook) + '" autocomplete="off">' +
    '<div class="year-total"><div class="bar-label"><span class="caption">Pages this year</span><span class="tabular">' + yearTotal + ' / ' + yearGoal + '</span></div><div class="bar"><span class="bar-fill" style="width:' + ypct + '%"></span></div></div>';
};
ACTIONS["reading-add"] = function (el) {
  const ds = todayViewDate();
  const day = ensureDay(ds);
  day.pages = clamp((day.pages || 0) + (+el.getAttribute("data-pages")), 0, 5000);
  celebrateIfPerfect(ds);
  touchState();
};
INPUT_HANDLERS["reading-book"] = function (el) {
  state.readingBook = capStr(el.value, 160);
  scheduleSave();
};

/* ---------- Card: Check-in ---------- */
CARD_RENDERERS.checkin = function (ds) {
  const day = getDayData(ds);
  const c = day.checkin;
  let faces = "";
  MOODS.forEach((m, i) => {
    const v = i + 1;
    faces += '<button type="button" class="mood-btn' + (c.mood === v ? " on" : "") + '" data-action="checkin-mood" data-value="' + v + '" aria-label="' + esc(MOOD_LABELS[i]) + '" aria-pressed="' + (c.mood === v ? "true" : "false") + '">' + m + '</button>';
  });
  let energy = "";
  for (let i = 1; i <= 5; i++) {
    energy += '<button type="button" class="energy-btn' + (c.energy === i ? " on" : "") + '" data-action="checkin-energy" data-value="' + i + '" aria-label="Energy ' + i + ' of 5" aria-pressed="' + (c.energy === i ? "true" : "false") + '">' + i + '</button>';
  }
  let strip = "";
  for (let i = 13; i >= 0; i--) {
    const d = addDays(ds, -i);
    const cd = isIn2027(d) ? peekDay(d) : null;
    const mood = cd && cd.checkin ? cd.checkin.mood : 0;
    strip += '<span class="mood-dot' + (d === ds ? " current" : "") + '" title="' + esc(fmtShort(d) + (mood ? " · " + MOOD_LABELS[mood - 1] : " · no check-in")) + '">' + (mood ? MOODS[mood - 1] : "·") + '</span>';
  }
  return '<div class="checkin-row"><div class="metric-block"><span class="caption">Mood</span><div class="mood-row" role="group" aria-label="Mood">' + faces + '</div></div>' +
    '<div class="metric-block"><span class="caption">Energy</span><div class="energy-row" role="group" aria-label="Energy">' + energy + '</div></div></div>' +
    '<input type="text" class="input checkin-note" data-input="checkin-note" maxlength="200" placeholder="One line about today (optional)" value="' + esc(c.note) + '" aria-label="Check-in note" autocomplete="off">' +
    '<div class="mood-strip" aria-label="Last 14 days mood">' + strip + '</div>';
};
ACTIONS["checkin-mood"] = function (el) {
  const ds = todayViewDate();
  const c = ensureDay(ds).checkin;
  const v = +el.getAttribute("data-value");
  c.mood = c.mood === v ? 0 : v;
  touchState();
};
ACTIONS["checkin-energy"] = function (el) {
  const ds = todayViewDate();
  const c = ensureDay(ds).checkin;
  const v = +el.getAttribute("data-value");
  c.energy = c.energy === v ? 0 : v;
  touchState();
};
INPUT_HANDLERS["checkin-note"] = function (el) {
  ensureDay(todayViewDate()).checkin.note = capStr(el.value, 200);
  scheduleSave();
};

/* ---------- Card: Streaks (days since I quit) ---------- */
const QUIT_MILESTONES = [7, 30, 100, 365];
CARD_RENDERERS.streaks = function () {
  const today = streakBaseDate();
  const list = state.quitStreaks;
  let body = "";
  if (!list.length) {
    body = emptyState("leaf", "Nothing here yet. Track something you want to leave behind.", '<button type="button" class="btn small primary" data-action="quit-new">' + icon("plus", 15) + 'Add a streak</button>');
  } else {
    body = '<ul class="quit-list">' + list.map(q => {
      const days = diffDays(q.startDate, today);
      let countHtml;
      if (days < 0) countHtml = '<span class="quit-soon">Starts in ' + Math.abs(days) + (Math.abs(days) === 1 ? " day" : " days") + '</span>';
      else countHtml = '<span class="quit-count" data-countup="' + days + '">' + days + '</span><span class="quit-unit">' + (days === 1 ? "day" : "days") + '</span>';
      const badges = QUIT_MILESTONES.map(m => '<span class="milestone' + (days >= m ? " earned" : "") + '" title="' + m + ' days">' + m + 'd</span>').join("");
      return '<li class="quit-item"><div class="quit-top"><div><div class="quit-label">' + esc(q.label) + '</div><div class="caption">Since ' + esc(fmtShort(q.startDate) + ", " + parseDateParts(q.startDate).y) + '</div></div>' +
        '<div class="quit-actions"><button type="button" class="icon-btn small" data-action="quit-edit" data-id="' + esc(q.id) + '" aria-label="Edit ' + esc(q.label) + '">' + icon("edit", 15) + '</button><button type="button" class="icon-btn small" data-action="quit-reset" data-id="' + esc(q.id) + '" aria-label="Reset ' + esc(q.label) + '" title="Reset start date">' + icon("undo", 15) + '</button><button type="button" class="icon-btn small" data-action="quit-delete" data-id="' + esc(q.id) + '" aria-label="Delete ' + esc(q.label) + '">' + icon("trash", 15) + '</button></div></div>' +
        '<div class="quit-mid">' + countHtml + '</div><div class="milestones">' + badges + '</div></li>';
    }).join("") + '</ul><button type="button" class="btn small ghost add-quit-btn" data-action="quit-new">' + icon("plus", 15) + 'Add a streak</button>';
  }
  return body;
};
function quitDraftInit(q) {
  transient.quitDraft = q ? { id: q.id, label: q.label, startDate: q.startDate } : { id: null, label: "", startDate: streakBaseDate() };
}
MODALS["quit-edit"] = function () {
  const d = transient.quitDraft;
  return modalHead(d.id ? "Edit streak" : "New streak", "A habit or thing you want to quit.") +
    '<label class="field-label" for="quit-label">Label</label><input id="quit-label" class="input" type="text" maxlength="120" placeholder="e.g. No coffee" value="' + esc(d.label) + '" data-input="quit-field" data-field="label" autocomplete="off">' +
    '<label class="field-label" for="quit-date">Start date</label><input id="quit-date" class="input" type="date" min="2027-01-01" max="2027-12-31" value="' + esc(d.startDate) + '" data-input="quit-field" data-field="startDate">' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="button" class="btn primary" data-action="quit-save">Save</button></div>';
};
MODALS["quit-edit"].title = "Streak";
INPUT_HANDLERS["quit-field"] = function (el) {
  if (!transient.quitDraft) return;
  const f = el.getAttribute("data-field");
  transient.quitDraft[f] = f === "startDate" ? el.value : capStr(el.value, 120);
};
ACTIONS["quit-new"] = function () { quitDraftInit(null); pushModal("quit-edit"); };
ACTIONS["quit-edit"] = function (el) {
  const q = state.quitStreaks.find(x => x.id === el.getAttribute("data-id"));
  if (!q) return;
  quitDraftInit(q);
  pushModal("quit-edit");
};
ACTIONS["quit-save"] = function () {
  const d = transient.quitDraft;
  if (!d) { popModal(); return; }
  const label = capStr((d.label || "").trim(), 120);
  if (!label) { showToast("Add a label for the streak."); return; }
  const startDate = validDateStr(d.startDate) && isIn2027(d.startDate) ? d.startDate : "2027-01-01";
  if (d.id) {
    const q = state.quitStreaks.find(x => x.id === d.id);
    if (q) { q.label = label; q.startDate = startDate; }
  } else {
    state.quitStreaks.push({ id: uid("q"), label: label, startDate: startDate, sample: false });
  }
  popModal();
  touchState();
  showToast(d.id ? "Streak updated" : "Streak added");
};
ACTIONS["quit-reset"] = function (el) {
  const q = state.quitStreaks.find(x => x.id === el.getAttribute("data-id"));
  if (!q) return;
  confirmModal("Reset streak", 'Set the start date of "' + q.label + '" to today? Your day count starts again from today.', "Reset", "quit-reset-confirm", { id: q.id });
};
ACTIONS["quit-reset-confirm"] = function () {
  const m = currentModal();
  const id = m && m.data.id;
  const q = state.quitStreaks.find(x => x.id === id);
  if (q) { q.startDate = streakBaseDate(); }
  popModal();
  touchState();
  showToast("Streak reset");
};
ACTIONS["quit-delete"] = function (el) {
  const id = el.getAttribute("data-id");
  const idx = state.quitStreaks.findIndex(x => x.id === id);
  if (idx === -1) return;
  const removed = state.quitStreaks.splice(idx, 1)[0];
  touchState();
  showToast("Streak deleted", { undo: function () {
    if (!state.quitStreaks.some(x => x.id === removed.id)) state.quitStreaks.splice(Math.min(idx, state.quitStreaks.length), 0, removed);
    render(); scheduleSave();
  } });
};

/* ---------- Card: Goals snapshot ---------- */
CARD_RENDERERS.goals = function () {
  const active = state.goals.filter(g => g.status === "active");
  if (!active.length) {
    return emptyState("target", "No goals yet. What would make 2027 feel good?", '<button type="button" class="btn small primary" data-action="goal-new-area" data-area="growth">' + icon("plus", 15) + 'Set a goal</button>');
  }
  return '<ul class="goal-snap-list">' + active.slice(0, 3).map(g => {
    const p = goalProgress(g);
    return '<li><button type="button" class="goal-snap" data-action="go-screen" data-screen="goals">' +
      '<span class="goal-snap-top"><span class="goal-snap-title">' + esc(g.title) + '</span><span class="goal-snap-pct">' + p.pct + '%</span></span>' +
      '<span class="bar small"><span class="bar-fill" style="width:' + p.pct + '%;background:' + esc(goalAreaColor(g.area)) + '"></span></span>' +
      '<span class="goal-snap-meta">' + esc(goalAreaName(g.area)) + ' · ' + esc(daysLeftLabel(g.targetDate)) + '</span>' +
    '</button></li>';
  }).join("") + '</ul>';
};

/* ---------- Card: Win, Intention, Notes, Week glance ---------- */
CARD_RENDERERS.gratitude = function (ds) {
  const day = getDayData(ds);
  return '<label class="sr-only" for="win-input">Win of the day</label><input type="text" class="input win-input" id="win-input" data-input="day-win" maxlength="500" placeholder="One good thing about today…" value="' + esc(day.win) + '" autocomplete="off">';
};
CARD_RENDERERS.intention = function () {
  const txt = state.profile.intention;
  return '<div class="intention-wrap"><blockquote class="intention-quote">' + (txt ? esc(txt) : '<span class="muted">Write the intention that will guide your 2027.</span>') + '</blockquote>' +
    '<button type="button" class="icon-btn small" data-action="edit-intention" aria-label="Edit intention">' + icon("edit", 16) + '</button></div>';
};
MODALS["intention-edit"] = function () {
  return modalHead("Year intention", "A calm sentence to return to.") +
    '<textarea id="intention-textarea" class="textarea" rows="4" maxlength="500" data-input="intention-field" placeholder="What do you want 2027 to feel like?">' + esc(transient.intentionDraft != null ? transient.intentionDraft : state.profile.intention) + '</textarea>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="button" class="btn primary" data-action="intention-save">Save intention</button></div>';
};
MODALS["intention-edit"].title = "Year intention";
ACTIONS["edit-intention"] = function () {
  transient.intentionDraft = state.profile.intention;
  openModal("intention-edit");
};
INPUT_HANDLERS["intention-field"] = function (el) { transient.intentionDraft = capStr(el.value, 500); };
ACTIONS["intention-save"] = function () {
  state.profile.intention = capStr((transient.intentionDraft || "").trim(), 500);
  transient.intentionDraft = null;
  closeModal();
  touchState();
  showToast("Intention saved");
};
CARD_RENDERERS.notes = function (ds) {
  const day = getDayData(ds);
  return '<textarea class="textarea autosize" id="day-notes-input" data-input="day-notes" maxlength="4000" placeholder="Thoughts, wins, small things to remember…" aria-label="Notes for this day">' + esc(day.notes) + '</textarea>';
};
CARD_RENDERERS.weekglance = function (ds) {
  const start = startOfWeek(ds, state.ui.weekStart);
  let strip = "";
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    const inYear = isIn2027(d);
    const pct = inYear ? completionPct(d) : 0;
    strip += '<button type="button" class="glance-day' + (d === ds ? " current" : "") + (d === realTodayStr() ? " real-today" : "") + (inYear ? "" : " outside") + '" data-action="today-go-date" data-date="' + esc(d) + '" title="' + esc(fmtMedium(d) + " · " + pct + "%") + '"' + (inYear ? "" : " disabled") + '>' +
      '<span class="glance-dot level-' + yearLevel(pct) + '">' + (inYear ? pct : "–") + '</span><span class="glance-lbl">' + esc(WEEKDAY_LETTERS[weekday(d)]) + '</span></button>';
  }
  return '<div class="glance-strip" role="group" aria-label="This week">' + strip + '</div>';
};
ACTIONS["today-go-date"] = function (el) {
  const ds = el.getAttribute("data-date");
  if (isIn2027(ds)) setSelectedDate(ds);
};

/* ---------- Clear your head modal ---------- */
function chRecognizerAvailable() {
  return typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}
MODALS["clear-head"] = function () {
  const step = transient.clearHeadStep;
  let inner = "";
  if (step === "review") {
    const rows = transient.clearHeadRows || [];
    if (!rows.length) {
      inner = emptyState("leaf", "Nothing to sort yet.", '<button type="button" class="btn primary" data-action="ch-back">Write some thoughts</button>');
    } else {
      inner = '<div class="table-wrap"><table class="preview-table"><thead><tr><th>Line</th><th>Destination</th><th>Date</th><th>Time</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>' +
        rows.map(r => {
          const p = r.parsed;
          const dateOut = (r.dest === "habit" || r.dest === "goal") ? "—" : (r.dest === "todo" ? (p.hasDate ? fmtMedium(clampPlanDate(p.date)) : fmtMedium(clampPlanDate(defaultSelectedDate()))) : fmtMedium(clampPlanDate(p.date)));
          const timeOut = r.dest === "event" ? (p.hasTime ? formatTime(p.time) + (p.endTime ? "–" + formatTime(p.endTime) : "") : "All day") : "—";
          return '<tr><td class="pt-line">' + esc(r.line) + '</td>' +
            '<td><select class="select small" data-change="ch-dest" data-id="' + esc(r.id) + '" aria-label="Destination for ' + esc(r.line) + '">' +
              ["event", "todo", "habit", "goal"].map(d => '<option value="' + d + '"' + (r.dest === d ? " selected" : "") + '>' + ({ event: "Event", todo: "To-do", habit: "Habit", goal: "Goal" })[d] + '</option>').join("") +
            '</select></td><td>' + esc(dateOut) + '</td><td>' + esc(timeOut) + '</td>' +
            '<td><button type="button" class="icon-btn small" data-action="ch-delete" data-id="' + esc(r.id) + '" aria-label="Remove row">' + icon("x", 15) + '</button></td></tr>';
        }).join("") + '</tbody></table></div>' +
        '<div class="modal-actions"><button type="button" class="btn ghost" data-action="ch-back">Back</button><button type="button" class="btn primary" data-action="ch-confirm">Add ' + rows.length + ' ' + (rows.length === 1 ? "item" : "items") + '</button></div>';
    }
  } else {
    const val = transient.clearHeadTranscript || "";
    inner = '<p class="modal-text muted">One thought per line. Start a line with <code>habit:</code> or <code>goal:</code> to create those. Anything without a date becomes a to-do.</p>' +
      '<textarea id="ch-textarea" class="textarea ch-textarea" rows="8" placeholder="Call the dentist Tuesday 4pm&#10;Buy milk&#10;habit: Stretch every morning&#10;goal: Run a 10k" aria-label="Thoughts">' + esc(val) + '</textarea>' +
      '<div class="ch-mic-row">' + (chRecognizerAvailable() ? '<button type="button" class="btn small ghost" id="ch-mic-btn" data-action="ch-mic">' + icon("mic", 16) + '<span>Speak</span></button>' : "") + '<span class="muted small ch-mic-status" id="ch-mic-status"></span></div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="button" class="btn primary" data-action="ch-sort">Sort it</button></div>';
  }
  return modalHead("Clear your head") + inner;
};
MODALS["clear-head"].title = "Clear your head";
MODALS["clear-head"].after = function () {
  const ta = $("ch-textarea");
  if (ta) { ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (err) { /* ignore */ } }
};
function openClearHead() {
  transient.clearHeadStep = "input";
  transient.clearHeadRows = null;
  transient.clearHeadTranscript = "";
  openModal("clear-head");
}
ACTIONS["open-clear-head"] = function () { openClearHead(); };
function classifyChLine(line) {
  const m = /^(habit|goal)\s*:\s*(.*)$/i.exec(line);
  if (m) {
    const kind = m[1].toLowerCase();
    const text = capStr(m[2].trim(), 120);
    return { line: line, dest: kind, text: text, parsed: { title: text || "Untitled", hasDate: false, hasTime: false, date: defaultSelectedDate(), time: "", endTime: "", repeat: null } };
  }
  const parsed = parseSmartEntry(line, { refDate: clampPlanDate(defaultSelectedDate()) });
  return { line: line, dest: parsed.type === "event" ? "event" : "todo", text: parsed.title, parsed: parsed };
}
ACTIONS["ch-sort"] = function () {
  const ta = $("ch-textarea");
  const text = ta ? ta.value : "";
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) { showToast("Write at least one thought first."); return; }
  transient.clearHeadTranscript = text;
  transient.clearHeadRows = lines.map(l => { const r = classifyChLine(l); r.id = uid("ch"); return r; });
  transient.clearHeadStep = "review";
  renderModal();
};
ACTIONS["ch-back"] = function () {
  transient.clearHeadStep = "input";
  renderModal();
};
ACTIONS["ch-delete"] = function (el) {
  const id = el.getAttribute("data-id");
  transient.clearHeadRows = (transient.clearHeadRows || []).filter(r => r.id !== id);
  renderModal();
};
CHANGE_HANDLERS["ch-dest"] = function (el) {
  const id = el.getAttribute("data-id");
  const row = (transient.clearHeadRows || []).find(r => r.id === id);
  if (row) row.dest = el.value;
  renderModal();
};
function applyParsedEvent(r, color) {
  const p = r.parsed;
  const ds = clampPlanDate(p.hasDate && p.explicitDate ? p.explicitDate : p.date);
  const ev = normalizeEvent({
    title: r.text || p.title || "Untitled", date: ds, start: p.time || "", end: p.endTime || "",
    allDay: !p.hasTime, color: color || PALETTE[0], repeat: p.repeat || { freq: "none", interval: 1 },
    notes: "", exdates: [], sample: false
  });
  if (ev) state.events.push(ev);
  return ds;
}
ACTIONS["ch-confirm"] = function () {
  const rows = transient.clearHeadRows || [];
  if (!rows.length) { showToast("Nothing to add."); return; }
  let count = 0;
  rows.forEach((r, i) => {
    const p = r.parsed;
    if (r.dest === "habit") {
      const name = capStr((r.text || "").trim(), 120);
      if (!name) return;
      state.habits.push(normalizeHabit({ name: name, emoji: "✨", days: [0, 1, 2, 3, 4, 5, 6], target: 1, color: PALETTE[i % PALETTE.length], why: "", createdAt: virtualToday(), sample: false }));
      count++;
    } else if (r.dest === "goal") {
      const title = capStr((r.text || "").trim(), 120);
      if (!title) return;
      state.goals.push(normalizeGoal({ title: title, area: "growth", why: "", targetDate: "", status: "active", steps: [], sample: false }));
      count++;
    } else if (r.dest === "event") {
      applyParsedEvent(r, PALETTE[i % PALETTE.length]); count++;
    } else {
      const date = clampPlanDate(p.hasDate && p.explicitDate ? p.date : defaultSelectedDate());
      const day = ensureDay(date);
      if (p.time) {
        applyParsedEvent(r, PALETTE[i % PALETTE.length]);
      } else {
        day.tasks.push({ id: uid("t"), text: capStr(p.title || r.line, 300), done: false, priority: false, createdAt: Date.now() });
      }
      count++;
    }
  });
  transient.clearHeadRows = null;
  transient.clearHeadTranscript = "";
  transient.clearHeadStep = "input";
  closeModal();
  touchState();
  showToast("Added " + count + (count === 1 ? " item" : " items"));
};
ACTIONS["ch-mic"] = function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  const status = $("ch-mic-status");
  const btn = $("ch-mic-btn");
  try {
    if (transient.speechRec) {
      try { transient.speechRec.stop(); } catch (err) { /* ignore */ }
      transient.speechRec = null;
      if (status) status.textContent = "";
      if (btn) btn.classList.remove("recording");
      return;
    }
    const rec = new SR();
    rec.lang = (navigator.language || "en-US");
    rec.interimResults = false;
    rec.continuous = false;
    transient.speechRec = rec;
    if (btn) btn.classList.add("recording");
    if (status) status.textContent = "Listening…";
    rec.onresult = function (ev) {
      const ta = $("ch-textarea");
      if (!ta) return;
      let text = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) text += ev.results[i][0].transcript;
      const add = text.trim();
      if (add) ta.value = (ta.value ? ta.value.replace(/\s*$/, "\n") : "") + add;
      ta.focus();
    };
    rec.onerror = function () { if (status) status.textContent = "Could not hear you. Try again."; };
    rec.onend = function () {
      transient.speechRec = null;
      if (btn) btn.classList.remove("recording");
      if (status && status.textContent === "Listening…") status.textContent = "";
    };
    rec.start();
  } catch (err) {
    transient.speechRec = null;
    if (status) status.textContent = "Voice input is not available.";
  }
};
