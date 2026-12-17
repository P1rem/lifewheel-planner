/* ==========================================================================
   WEEK SCREEN: SMART ENTRY, EVENT EDITOR, DRAG AND DROP
   ========================================================================== */
function firstWeekStart() { return startOfWeek(YEAR + "-01-01", state.ui.weekStart); }
function lastWeekStart() { return startOfWeek(YEAR + "-12-31", state.ui.weekStart); }
function weekShift(delta) {
  const base = state.ui.weekAnchor || state.ui.weekSelected || todayViewDate();
  let start = addDays(startOfWeek(base, state.ui.weekStart), delta * 7);
  if (start < firstWeekStart()) { start = firstWeekStart(); }
  if (start > lastWeekStart()) { start = lastWeekStart(); }
  state.ui.weekAnchor = start;
  if (state.ui.weekSelected && diffDays(start, state.ui.weekSelected) >= 7) state.ui.weekSelected = null;
  touchState();
}
ACTIONS["week-prev"] = function () { weekShift(-1); };
ACTIONS["week-next"] = function () { weekShift(1); };
ACTIONS["week-this"] = function () {
  state.ui.weekAnchor = null;
  state.ui.weekSelected = null;
  touchState();
};

function renderWeek() {
  const days = currentWeekDays();
  const sel = weekSelectedDay(days);
  const start = days[0], end = days[6];
  const atFirst = start <= firstWeekStart(), atLast = start >= lastWeekStart();
  const todayReal = realTodayStr();
  const highlightToday = isIn2027(todayReal) ? todayReal : virtualToday();
  let html = "";
  html += '<header class="week-head">' +
    '<div><p class="caption">Week</p><h2 class="title week-range">' + esc(fmtWeekRange(days)) + '</h2></div>' +
    '<div class="date-controls">' +
      '<button type="button" class="icon-btn" data-action="week-prev" aria-label="Previous week"' + (atFirst ? " disabled" : "") + '>' + icon("chevronLeft") + '</button>' +
      '<button type="button" class="btn small" data-action="week-this">This week</button>' +
      '<button type="button" class="icon-btn" data-action="week-next" aria-label="Next week"' + (atLast ? " disabled" : "") + '>' + icon("chevronRight") + '</button>' +
    '</div>' +
  '</header>';

  /* Smart-entry bar */
  const confirm = transient.weekConfirm;
  html += '<div class="smart-bar card glass">' +
    '<div class="smart-row">' +
      '<span class="smart-icon">' + icon("sparkles", 18) + '</span>' +
      '<input type="text" class="smart-input" id="week-smart-input" data-enter="week-smart-add" placeholder="Try: Dentist Tue 4pm · Gym every Mon Wed Fri 7am · Call mom tomorrow 6:30pm" aria-label="Smart entry: add a task or event" autocomplete="off" maxlength="300">' +
      '<button type="button" class="btn primary" data-action="week-smart-add">Add</button>' +
    '</div>' +
    (confirm ? '<div class="confirm-chip" role="status">' + icon("check", 15) + '<span>' + esc(confirm.text) + '</span><button type="button" class="chip-link" data-action="week-confirm-undo">Undo</button><button type="button" class="icon-btn small" data-action="week-confirm-dismiss" aria-label="Dismiss">' + icon("x", 14) + '</button></div>' : "") +
  '</div>';

  /* Columns */
  html += '<div class="week-grid" role="group" aria-label="Week days">';
  days.forEach((ds, i) => {
    const inYear = isIn2027(ds);
    const pct = inYear ? completionPct(ds) : 0;
    const dparts = parseDateParts(ds);
    const occ = inYear ? eventsOn(ds) : [];
    const dayData = inYear ? peekDay(ds) : null;
    const tasks = dayData ? dayData.tasks : [];
    let col = '<section class="week-col' + (ds === sel ? " selected" : "") + (ds === highlightToday ? " today" : "") + (inYear ? "" : " outside") + '" data-drop-day="' + esc(ds) + '" aria-label="' + esc(fmtMedium(ds)) + '">' +
      '<header class="week-col-head">' +
        '<button type="button" class="week-day-btn" data-action="week-point" data-date="' + esc(ds) + '"' + (inYear ? "" : " disabled") + ' title="' + (inYear ? "Select day" : "Outside 2027") + '">' +
          '<span class="week-day-name">' + esc(WEEKDAY_SHORT[weekday(ds)]) + '</span>' +
          '<span class="week-day-num">' + dparts.d + '</span>' +
        '</button>' +
        '<span class="completion-dot level-' + yearLevel(pct) + '" title="' + pct + '% complete">' + (inYear ? pct + "%" : "–") + '</span>' +
      '</header>';
    if (inYear) {
      col += '<div class="week-events">';
      if (!occ.length) col += '<p class="week-empty muted small">No events</p>';
      occ.forEach(o => {
        const ev = o.ev;
        const color = PALETTE.indexOf(ev.color) !== -1 ? ev.color : PALETTE[0];
        col += '<div class="week-event" draggable="true" data-drag="event" data-id="' + esc(ev.id) + '" data-date="' + esc(ds) + '" style="--ev-color:' + color + '">' +
          '<button type="button" class="week-event-btn" data-action="event-open" data-id="' + esc(ev.id) + '" data-date="' + esc(ds) + '">' +
            '<span class="week-event-time">' + esc(formatTimeRange(ev)) + '</span>' +
            '<span class="week-event-title">' + esc(ev.title) + (ev.repeat && ev.repeat.freq !== "none" ? " " + icon("repeat", 12) : "") + '</span>' +
          '</button></div>';
      });
      col += '</div>';
      col += '<ul class="week-tasks">';
      tasks.forEach(t => {
        col += '<li class="week-task' + (t.done ? " done" : "") + '"><button type="button" class="checkbox small' + (t.done ? " checked" : "") + '" data-action="week-task-toggle" data-date="' + esc(ds) + '" data-id="' + esc(t.id) + '" role="checkbox" aria-checked="' + (t.done ? "true" : "false") + '" aria-label="' + esc((t.done ? "Mark not done: " : "Mark done: ") + t.text) + '">' + (t.done ? icon("check", 12) : "") + '</button>' +
          '<button type="button" class="week-task-text" data-action="week-open-day" data-date="' + esc(ds) + '" title="Open day">' + esc(t.text) + '</button></li>';
      });
      col += '</ul>';
      col += '<div class="week-col-foot"><button type="button" class="week-add-btn" data-action="event-new" data-date="' + esc(ds) + '" aria-label="Add event on ' + esc(fmtMedium(ds)) + '">' + icon("plus", 14) + '<span>Event</span></button></div>';
    } else {
      col += '<p class="week-empty muted small outside-note">Outside 2027</p>';
    }
    col += '</section>';
    html += col;
  });
  html += '</div>';
  return html;
}
SCREEN_RENDERERS.week = renderWeek;

ACTIONS["week-point"] = function (el) {
  const ds = el.getAttribute("data-date");
  if (!isIn2027(ds)) return;
  state.ui.weekSelected = ds;
  state.ui.selectedDate = ds;
  scheduleSave();
  render();
};
ACTIONS["week-open-day"] = function (el) {
  const ds = el.getAttribute("data-date");
  if (!isIn2027(ds)) return;
  state.ui.selectedDate = ds;
  goScreen("today");
};
ACTIONS["week-task-toggle"] = function (el) {
  const ds = el.getAttribute("data-date");
  const day = ensureDay(ds);
  const t = day.tasks.find(x => x.id === el.getAttribute("data-id"));
  if (!t) return;
  t.done = !t.done;
  touchState();
};

/* ---------- Smart entry ---------- */
function weekAddSmart(raw) {
  const val = String(raw || "").trim();
  if (!val) return;
  const days = currentWeekDays();
  const refDate = weekSelectedDay(days);
  const parsed = parseSmartEntry(val, { refDate: refDate });
  if (!parsed.hasTitle) {
    showToast("Add a few words for the title.");
    return;
  }
  if (parsed.type === "event") {
    const date = clampPlanDate(parsed.hasDate && parsed.explicitDate ? parsed.date : parsed.date);
    let ds = date;
    if (!isIn2027(ds)) ds = clampPlanDate(ds);
    const ev = normalizeEvent({
      title: parsed.title, date: ds, start: parsed.time, end: parsed.endTime, allDay: !parsed.hasTime,
      color: PALETTE[0], repeat: parsed.repeat || { freq: "none", interval: 1 }, notes: "", exdates: [], sample: false
    });
    if (!ev) { showToast("Could not add that event."); return; }
    state.events.push(ev);
    setWeekConfirm({
      text: "Added: " + ev.title + " · " + fmtMedium(ev.date) + (ev.allDay ? "" : " · " + formatTime(ev.start)),
      undo: function () { state.events = state.events.filter(x => x.id !== ev.id); }
    });
  } else {
    const ds = clampPlanDate(parsed.date);
    const day = ensureDay(ds);
    const task = { id: uid("t"), text: capStr(parsed.title, 300), done: false, priority: false, createdAt: Date.now() };
    day.tasks.push(task);
    setWeekConfirm({
      text: "To-do added: " + task.text + " · " + fmtMedium(ds),
      undo: function () {
        const d = ensureDay(ds);
        d.tasks = d.tasks.filter(x => x.id !== task.id);
      }
    });
  }
  touchState();
  focusAfter("week-smart-input");
}
function setWeekConfirm(c) {
  if (transient.weekConfirmTimer) clearTimeout(transient.weekConfirmTimer);
  transient.weekConfirm = c;
  transient.weekConfirmTimer = setTimeout(function () {
    transient.weekConfirm = null;
    transient.weekConfirmTimer = null;
    if (activeScreen === "week" && !currentModal()) render();
  }, 9000);
}
ENTER_HANDLERS["week-smart-add"] = function (el) {
  const val = el.value;
  el.value = "";
  weekAddSmart(val);
};
ACTIONS["week-smart-add"] = function () {
  const el = $("week-smart-input");
  if (el) { const v = el.value; el.value = ""; weekAddSmart(v); }
};
ACTIONS["week-confirm-undo"] = function () {
  const c = transient.weekConfirm;
  if (transient.weekConfirmTimer) clearTimeout(transient.weekConfirmTimer);
  transient.weekConfirm = null;
  if (c && typeof c.undo === "function") c.undo();
  touchState();
  showToast("Undone");
};
ACTIONS["week-confirm-dismiss"] = function () {
  if (transient.weekConfirmTimer) clearTimeout(transient.weekConfirmTimer);
  transient.weekConfirm = null;
  render();
};

/* ---------- Event editor ---------- */
function emptyEventDraft(date, hour) {
  return {
    id: null, occDate: null, isOccurrence: false, title: "", date: date, allDay: true,
    start: "", end: "", color: PALETTE[0], freq: "none", interval: 1, byDay: [],
    monthDay: Number((date || "2027-01-01").slice(8, 10)), until: "", notes: ""
  };
}
function draftFromEvent(ev, occDate) {
  const r = ev.repeat || { freq: "none", interval: 1 };
  const isOcc = r.freq !== "none" && occDate && occDate !== ev.date;
  return {
    id: ev.id, occDate: occDate || ev.date, isOccurrence: isOcc,
    title: ev.title, date: (r.freq !== "none" && occDate) ? occDate : ev.date,
    allDay: !!ev.allDay, start: ev.start || "", end: ev.end || "",
    color: ev.color || PALETTE[0], freq: r.freq || "none", interval: r.interval || 1,
    byDay: (r.byDay || []).slice(), monthDay: r.monthDay || Number(ev.date.slice(8, 10)),
    until: r.until || "", notes: ev.notes || ""
  };
}
function openEventEditor(ev, occDate, newDate) {
  if (ev) transient.eventDraft = draftFromEvent(ev, occDate);
  else transient.eventDraft = emptyEventDraft(clampPlanDate(newDate || todayViewDate()));
  pushModal("event-edit");
}
ACTIONS["event-open"] = function (el) {
  const ev = state.events.find(x => x.id === el.getAttribute("data-id"));
  if (!ev) return;
  openEventEditor(ev, el.getAttribute("data-date") || ev.date);
};
ACTIONS["event-new"] = function (el) {
  openEventEditor(null, null, el.getAttribute("data-date"));
};
function evRepeatFields(d, byDay) {
  if (d.freq === "none") return '<p class="muted small">This event happens once.</p>';
  let html = '<div class="form-row"><label class="field-label" for="ev-interval">Repeat every</label><div class="inline-field"><input id="ev-interval" class="input narrow" type="number" min="1" max="12" value="' + esc(d.interval) + '" data-input="ev-field" data-field="interval"><span class="muted small">' + (d.freq === "daily" ? "days" : d.freq === "weekly" ? "weeks" : "months") + '</span></div></div>';
  if (d.freq === "weekly") {
    html += '<div class="field-label">On</div><div class="day-toggles" role="group" aria-label="Repeat weekdays">' + [1, 2, 3, 4, 5, 6, 0].map(n =>
      '<button type="button" class="day-toggle' + (byDay.indexOf(n) !== -1 ? " on" : "") + '" data-action="ev-day" data-day="' + n + '" aria-pressed="' + (byDay.indexOf(n) !== -1 ? "true" : "false") + '">' + esc(WEEKDAY_SHORT[n]) + '</button>'
    ).join("") + '</div>';
  }
  if (d.freq === "monthly") {
    html += '<div class="form-row"><label class="field-label" for="ev-monthday">On day of month</label><input id="ev-monthday" class="input narrow" type="number" min="1" max="31" value="' + esc(d.monthDay) + '" data-input="ev-field" data-field="monthDay"></div>';
  }
  html += '<div class="form-row"><label class="field-label" for="ev-until">Ends on (optional)</label><input id="ev-until" class="input" type="date" min="2027-01-01" max="2027-12-31" value="' + esc(d.until) + '" data-input="ev-field" data-field="until"></div>';
  return html;
}
MODALS["event-edit"] = function () {
  const d = transient.eventDraft || emptyEventDraft(todayViewDate());
  const colors = PALETTE.map(c => '<button type="button" class="color-swatch' + (d.color === c ? " on" : "") + '" style="background:' + c + '" data-action="ev-color" data-color="' + c + '" aria-label="Color ' + c + '" aria-pressed="' + (d.color === c ? "true" : "false") + '"></button>').join("");
  return modalHead(d.id ? "Edit event" : "New event", d.isOccurrence ? "This is one occurrence of a repeating event." : "") +
    '<label class="field-label" for="ev-title">Title</label><input id="ev-title" class="input" type="text" maxlength="120" value="' + esc(d.title) + '" data-input="ev-field" data-field="title" placeholder="Event title" autocomplete="off">' +
    '<div class="form-row two"><div><label class="field-label" for="ev-date">Date</label><input id="ev-date" class="input" type="date" min="2027-01-01" max="2027-12-31" value="' + esc(d.date) + '" data-input="ev-field" data-field="date"></div>' +
    '<div class="checkbox-row"><label class="switch"><input type="checkbox" id="ev-allday" data-change="ev-field" data-field="allDay"' + (d.allDay ? " checked" : "") + '><span class="switch-track"></span><span>All day</span></label></div></div>' +
    '<div class="form-row two' + (d.allDay ? " hidden" : "") + '" id="ev-time-row"><div><label class="field-label" for="ev-start">Start</label><input id="ev-start" class="input" type="time" value="' + esc(d.start) + '" data-input="ev-field" data-field="start"></div>' +
    '<div><label class="field-label" for="ev-end">End</label><input id="ev-end" class="input" type="time" value="' + esc(d.end) + '" data-input="ev-field" data-field="end"></div></div>' +
    '<div class="field-label">Color</div><div class="swatches" role="group" aria-label="Event color">' + colors + '</div>' +
    '<div class="form-row"><label class="field-label" for="ev-freq">Repeat</label><select id="ev-freq" class="select" data-change="ev-field" data-field="freq">' +
      ["none", "daily", "weekly", "monthly"].map(f => '<option value="' + f + '"' + (d.freq === f ? " selected" : "") + '>' + ({ none: "Does not repeat", daily: "Daily", weekly: "Weekly", monthly: "Monthly" })[f] + '</option>').join("") +
    '</select></div>' +
    '<div id="ev-repeat-extra">' + evRepeatFields(d, d.byDay || []) + '</div>' +
    '<label class="field-label" for="ev-notes">Notes</label><textarea id="ev-notes" class="textarea" rows="2" maxlength="500" data-input="ev-field" data-field="notes">' + esc(d.notes) + '</textarea>' +
    '<div class="modal-actions">' +
      (d.id ? '<button type="button" class="btn danger ghost push-left" data-action="ev-delete">' + icon("trash", 16) + 'Delete</button>' : "") +
      '<button type="button" class="btn ghost" data-action="modal-close">Cancel</button>' +
      '<button type="button" class="btn primary" data-action="ev-save">Save event</button>' +
    '</div>';
};
MODALS["event-edit"].title = "Event";
INPUT_HANDLERS["ev-field"] = function (el) {
  const d = transient.eventDraft;
  if (!d) return;
  const f = el.getAttribute("data-field");
  if (f === "interval" || f === "monthDay") d[f] = el.value === "" ? "" : +el.value;
  else d[f] = f === "title" ? capStr(el.value, 120) : el.value;
};
CHANGE_HANDLERS["ev-field"] = function (el) {
  const d = transient.eventDraft;
  if (!d) return;
  const f = el.getAttribute("data-field");
  if (f === "allDay") {
    d.allDay = !!el.checked;
    const row = $("ev-time-row");
    if (row) row.classList.toggle("hidden", d.allDay);
    if (!d.allDay && !d.start) { d.start = "09:00"; const s = $("ev-start"); if (s) s.value = d.start; }
  } else if (f === "freq") {
    d.freq = el.value;
    if (d.freq === "weekly" && (!d.byDay || !d.byDay.length) && validDateStr(d.date)) d.byDay = [weekday(d.date)];
    if (d.freq === "monthly" && validDateStr(d.date)) d.monthDay = Number(d.date.slice(8, 10));
    const box = $("ev-repeat-extra");
    if (box) box.innerHTML = evRepeatFields(d, d.byDay || []);
  } else {
    d[f] = el.value;
  }
};
ACTIONS["ev-color"] = function (el) {
  if (!transient.eventDraft) return;
  transient.eventDraft.color = el.getAttribute("data-color");
  renderModal();
};
ACTIONS["ev-day"] = function (el) {
  const d = transient.eventDraft;
  if (!d) return;
  const n = +el.getAttribute("data-day");
  const idx = d.byDay.indexOf(n);
  if (idx === -1) d.byDay.push(n); else d.byDay.splice(idx, 1);
  d.byDay.sort();
  renderModal();
};
function repeatFromDraft(d) {
  if (!d.freq || d.freq === "none") return { freq: "none", interval: 1 };
  const interval = Math.round(clamp(d.interval === "" || d.interval == null ? 1 : d.interval, 1, 12));
  const r = { freq: d.freq, interval: interval };
  if (d.freq === "weekly") {
    let by = (d.byDay || []).slice().sort();
    if (!by.length) by = [weekday(d.date)];
    r.byDay = by;
  }
  if (d.freq === "monthly") r.monthDay = Math.round(clamp(d.monthDay || Number(d.date.slice(8, 10)), 1, 31));
  if (validDateStr(d.until) && isIn2027(d.until)) r.until = d.until;
  return r;
}
function validateEventDraft(d) {
  const title = capStr((d.title || "").trim(), 120);
  if (!title) return { error: "Add a title for the event." };
  if (!validDateStr(d.date) || !isIn2027(d.date)) return { error: "Pick a date in 2027." };
  const allDay = !!d.allDay;
  let start = allDay ? "" : normalizeTime(d.start), end = allDay ? "" : normalizeTime(d.end);
  if (!allDay && !start) return { error: "Add a start time, or switch on All day." };
  if (start && end && timeToMinutes(end) < timeToMinutes(start)) return { error: "The end time must be after the start time." };
  return { error: null, title: title, date: d.date, allDay: allDay, start: start, end: end };
}
ACTIONS["ev-save"] = function () {
  const d = transient.eventDraft;
  if (!d) { closeModal(); return; }
  const v = validateEventDraft(d);
  if (v.error) { showToast(v.error); return; }
  const repeat = repeatFromDraft(d);
  if (d.id) {
    const existing = state.events.find(x => x.id === d.id);
    if (!existing) { closeModal(); return; }
    if (existing.repeat && existing.repeat.freq !== "none") {
      pushModal("event-scope", { action: "save" });
      return;
    }
    existing.title = v.title; existing.date = v.date; existing.allDay = v.allDay;
    existing.start = v.start; existing.end = v.end; existing.color = d.color;
    existing.repeat = repeat; existing.notes = capStr(d.notes || "", 500);
    closeModal();
    touchState();
    showToast("Event updated");
    return;
  }
  const ev = normalizeEvent({
    title: v.title, date: v.date, start: v.start, end: v.end, allDay: v.allDay,
    color: d.color, repeat: repeat, notes: capStr(d.notes || "", 500), exdates: [], sample: false
  });
  if (!ev) { showToast("Could not save that event."); return; }
  state.events.push(ev);
  transient.weekConfirm = { text: "Added: " + ev.title + " · " + fmtMedium(ev.date) + (ev.allDay ? "" : " · " + formatTime(ev.start)), undo: function () { state.events = state.events.filter(x => x.id !== ev.id); } };
  closeModal();
  touchState();
  showToast("Added: " + ev.title + " · " + fmtMedium(ev.date) + (ev.allDay ? "" : " · " + formatTime(ev.start)));
};
ACTIONS["ev-delete"] = function () {
  const d = transient.eventDraft;
  if (!d || !d.id) { closeModal(); return; }
  const existing = state.events.find(x => x.id === d.id);
  if (!existing) { closeModal(); return; }
  if (existing.repeat && existing.repeat.freq !== "none") {
    pushModal("event-scope", { action: "delete" });
    return;
  }
  const saved = clone(state.events);
  state.events = state.events.filter(x => x.id !== existing.id);
  closeModal();
  touchState();
  showToast("Event deleted", { undo: function () { state.events = saved; render(); scheduleSave(); } });
};
MODALS["event-scope"] = function () {
  const d = transient.eventDraft || {};
  const m = currentModal();
  const isDelete = m && m.data && m.data.action === "delete";
  return modalHead(isDelete ? "Delete repeating event" : "Edit repeating event", "This event repeats. What should change?") +
    '<p class="modal-text">Choose <strong>This event only</strong> for just ' + esc(fmtMedium(d.occDate || d.date || "")) + ', or <strong>All events</strong> for the whole series.</p>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button>' +
    '<button type="button" class="btn" data-action="ev-scope-go" data-scope="one">This event only</button>' +
    '<button type="button" class="btn primary" data-action="ev-scope-go" data-scope="all">All events</button></div>';
};
MODALS["event-scope"].title = "Repeating event";
ACTIONS["ev-scope-go"] = function (el) {
  const scope = el.getAttribute("data-scope");
  const stack = transient.modalStack;
  const scopeEntry = stack[stack.length - 1];
  const action = scopeEntry && scopeEntry.data ? scopeEntry.data.action : "save";
  const d = transient.eventDraft;
  if (!d || !d.id) { closeModal(); return; }
  const existing = state.events.find(x => x.id === d.id);
  if (!existing) { closeModal(); return; }
  const saved = clone(state.events);
  if (action === "delete") {
    if (scope === "one") {
      if (!existing.exdates) existing.exdates = [];
      if (existing.exdates.indexOf(d.occDate) === -1) existing.exdates.push(d.occDate);
      closeModal();
      touchState();
      showToast("Event deleted", { undo: function () { state.events = saved; render(); scheduleSave(); } });
    } else {
      state.events = state.events.filter(x => x.id !== existing.id);
      closeModal();
      touchState();
      showToast("Event deleted", { undo: function () { state.events = saved; render(); scheduleSave(); } });
    }
    return;
  }
  const v = validateEventDraft(d);
  if (v.error) { showToast(v.error); return; }
  const repeat = repeatFromDraft(d);
  if (scope === "one") {
    if (!existing.exdates) existing.exdates = [];
    if (existing.exdates.indexOf(d.occDate) === -1) existing.exdates.push(d.occDate);
    const over = normalizeEvent({
      title: v.title, date: v.date, start: v.start, end: v.end, allDay: v.allDay,
      color: d.color, repeat: { freq: "none", interval: 1 }, notes: capStr(d.notes || "", 500),
      exdates: [], sample: existing.sample, createdAt: existing.createdAt
    });
    if (over) { over.id = uid("ev"); state.events.push(over); }
    closeModal();
    touchState();
    showToast("Event updated", { undo: function () { state.events = saved; render(); scheduleSave(); } });
  } else {
    existing.title = v.title; existing.allDay = v.allDay; existing.start = v.start; existing.end = v.end;
    existing.color = d.color; existing.repeat = repeat; existing.notes = capStr(d.notes || "", 500);
    if (v.date === d.occDate) {
      /* Keep the series anchor date when the occurrence date was not changed. */
    } else {
      existing.date = v.date;
      existing.exdates = [];
    }
    closeModal();
    touchState();
    showToast("Event series updated", { undo: function () { state.events = saved; render(); scheduleSave(); } });
  }
};

/* ---------- Drag event to another day ---------- */
window.dropEventOnDay = function (id, fromDate, toDate) {
  if (!isIn2027(toDate) || fromDate === toDate) return;
  const ev = state.events.find(x => x.id === id);
  if (!ev) return;
  if (!ev.repeat || ev.repeat.freq === "none") {
    const saved = clone(state.events);
    ev.date = toDate;
    if (ev.exdates && ev.exdates.length) ev.exdates = [];
    touchState();
    showToast("Moved to " + fmtMedium(toDate), { undo: function () { state.events = saved; render(); scheduleSave(); } });
    return;
  }
  openModal("move-scope", { id: id, fromDate: fromDate, toDate: toDate });
};
MODALS["move-scope"] = function (data) {
  const ev = state.events.find(x => x.id === data.id);
  const title = ev ? ev.title : "this event";
  return modalHead("Move repeating event", "") +
    '<p class="modal-text">Move <strong>' + esc(title) + '</strong> to ' + esc(fmtMedium(data.toDate)) + '. Apply to this event only or the whole series?</p>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button>' +
    '<button type="button" class="btn" data-action="move-scope-go" data-scope="one">This event only</button>' +
    '<button type="button" class="btn primary" data-action="move-scope-go" data-scope="all">All events</button></div>';
};
MODALS["move-scope"].title = "Move event";
ACTIONS["move-scope-go"] = function (el) {
  const scope = el.getAttribute("data-scope");
  const m = currentModal();
  const data = m ? m.data : null;
  if (!data) { closeModal(); return; }
  const ev = state.events.find(x => x.id === data.id);
  if (!ev) { closeModal(); return; }
  const saved = clone(state.events);
  if (scope === "one") {
    if (!ev.exdates) ev.exdates = [];
    if (ev.exdates.indexOf(data.fromDate) === -1) ev.exdates.push(data.fromDate);
    const over = clone(ev);
    over.id = uid("ev");
    over.date = data.toDate;
    over.repeat = { freq: "none", interval: 1 };
    over.exdates = [];
    over.createdAt = Date.now();
    state.events.push(over);
    closeModal();
    touchState();
    showToast("Moved to " + fmtMedium(data.toDate), { undo: function () { state.events = saved; render(); scheduleSave(); } });
  } else {
    const delta = diffDays(data.fromDate, data.toDate);
    ev.date = addDays(ev.date, delta);
    ev.exdates = [];
    closeModal();
    touchState();
    showToast("Series moved to " + fmtMedium(data.toDate), { undo: function () { state.events = saved; render(); scheduleSave(); } });
  }
};
