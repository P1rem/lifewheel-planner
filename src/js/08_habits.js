/* ==========================================================================
   HABITS SCREEN
   ========================================================================== */
function habitDaysLabel(days) {
  const sorted = days.slice().sort((a, b) => ((a - state.ui.weekStart + 7) % 7) - ((b - state.ui.weekStart + 7) % 7));
  if (sorted.length === 7) return "Every day";
  if (sorted.length === 5 && [1, 2, 3, 4, 5].every(d => sorted.indexOf(d) !== -1)) return "Weekdays";
  if (sorted.length === 2 && sorted.indexOf(0) !== -1 && sorted.indexOf(6) !== -1) return "Weekends";
  return sorted.map(d => WEEKDAY_SHORT[d]).join(", ");
}
function habitHeatmapHtml(h) {
  const weeks = habitHeatmap(h);
  let html = '<div class="heatmap" role="img" aria-label="12 week heatmap for ' + esc(h.name) + '">';
  weeks.forEach(week => {
    html += '<div class="heat-col">' + week.map(cell => {
      const cls = "heat-cell lvl-" + cell.level + (cell.future ? " future" : "") + (cell.date === virtualToday() ? " today" : "");
      const tip = fmtMedium(cell.date) + " · " + (cell.scheduled ? (cell.count >= h.target ? "Done" : cell.count > 0 ? cell.count + "/" + h.target : "Missed") : "Not scheduled");
      return '<span class="' + cls + '" title="' + esc(tip) + '"></span>';
    }).join("") + '</div>';
  });
  html += '</div>';
  return html;
}
function renderHabits() {
  const today = virtualToday();
  const active = state.habits.filter(h => !h.archived);
  const archived = state.habits.filter(h => h.archived);
  const schedToday = scheduledHabitsOn(today);
  const doneToday = schedToday.filter(h => habitDoneOn(h, today)).length;
  const todayPct = schedToday.length ? Math.round(doneToday / schedToday.length * 100) : 0;
  const bestStreak = active.reduce((m, h) => Math.max(m, habitCurrentStreak(h)), 0);
  let html = '<header class="screen-head"><div><p class="caption">Habits</p><h2 class="display-sm">Small things, done often</h2></div>' +
    '<button type="button" class="btn primary" data-action="habit-new">' + icon("plus", 18) + 'Add habit</button></header>';
  html += '<div class="stat-row three">' +
    '<div class="stat-card card glass"><span class="caption">Active habits</span><strong class="stat-num">' + active.length + '</strong></div>' +
    '<div class="stat-card card glass"><span class="caption">Today\'s completion</span><strong class="stat-num">' + (schedToday.length ? todayPct + '%' : "—") + '</strong><span class="muted small">' + doneToday + ' of ' + schedToday.length + ' scheduled</span></div>' +
    '<div class="stat-card card glass"><span class="caption">Best current streak</span><strong class="stat-num">' + bestStreak + ' <small>' + (bestStreak === 1 ? "day" : "days") + '</small></strong></div>' +
  '</div>';

  /* Today strip */
  html += '<section class="card glass today-strip" aria-label="Today quick complete"><div class="card-head"><h3 class="card-title">' + icon("sun", 18) + '<span>Today</span></h3><span class="muted small">' + esc(fmtMedium(today)) + '</span></div>';
  if (!active.length) {
    html += '<p class="muted small">Add a habit to start your quick-complete strip.</p>';
  } else if (!schedToday.length) {
    html += '<p class="muted small">No habits are scheduled for today. Enjoy the rest.</p>';
  } else {
    html += '<div class="habit-chips">' + schedToday.map(h => {
      const cnt = habitCountOn(today, h.id);
      const done = cnt >= h.target;
      if (h.target > 1) {
        return '<div class="habit-chip multi' + (done ? " done" : "") + '" style="--habit-color:' + esc(h.color) + '">' +
          '<button type="button" class="chip-main" data-action="habit-toggle" data-id="' + esc(h.id) + '" data-date="' + esc(today) + '" aria-pressed="' + (done ? "true" : "false") + '"><span class="chip-emoji">' + esc(h.emoji) + '</span><span class="chip-name">' + esc(h.name) + '</span></button>' +
          '<span class="chip-stepper"><button type="button" class="step-btn" data-action="habit-dec" data-id="' + esc(h.id) + '" data-date="' + esc(today) + '" aria-label="Decrease">' + icon("minus", 14) + '</button><span class="chip-count">' + cnt + '/' + h.target + '</span><button type="button" class="step-btn" data-action="habit-inc" data-id="' + esc(h.id) + '" data-date="' + esc(today) + '" aria-label="Increase">' + icon("plus", 14) + '</button></span></div>';
      }
      return '<button type="button" class="habit-chip' + (done ? " done" : "") + '" style="--habit-color:' + esc(h.color) + '" data-action="habit-toggle" data-id="' + esc(h.id) + '" data-date="' + esc(today) + '" aria-pressed="' + (done ? "true" : "false") + '"><span class="chip-emoji">' + esc(h.emoji) + '</span><span class="chip-name">' + esc(h.name) + '</span></button>';
    }).join("") + '</div>';
  }
  html += '</section>';

  /* Habit cards */
  if (!active.length) {
    html += '<div class="card glass">' + emptyState("seed", "No habits yet. Pick one from the starter ideas below.", '<button type="button" class="btn primary" data-action="habit-new">' + icon("plus", 16) + 'Create your own</button>') + '</div>';
  } else {
    html += '<div class="habit-grid">' + active.map((h, idx) => {
      const cur = habitCurrentStreak(h), longest = habitLongestStreak(h), wpct = habitWeeklyPct(h);
      const orderIdx = state.habits.indexOf(h);
      return '<article class="card glass habit-card" data-habit-id="' + esc(h.id) + '">' +
        '<div class="habit-card-head">' +
          '<div class="habit-emoji" style="background:' + esc(h.color) + '33;border-color:' + esc(h.color) + '">' + esc(h.emoji) + '</div>' +
          '<div class="habit-title-wrap"><h3 class="habit-name">' + esc(h.name) + '</h3>' +
            '<div class="habit-meta"><span class="pill tiny">' + esc(habitDaysLabel(h.days)) + '</span>' + (h.target > 1 ? '<span class="pill tiny">' + h.target + '× per day</span>' : "") + '</div>' +
          '</div>' +
          '<div class="habit-card-actions">' +
            '<button type="button" class="icon-btn small" data-action="habit-move" data-id="' + esc(h.id) + '" data-dir="-1" aria-label="Move up" title="Move up"' + (idx === 0 ? " disabled" : "") + '>' + icon("chevronUp", 16) + '</button>' +
            '<button type="button" class="icon-btn small" data-action="habit-move" data-id="' + esc(h.id) + '" data-dir="1" aria-label="Move down" title="Move down"' + (idx === active.length - 1 ? " disabled" : "") + '>' + icon("chevronDown", 16) + '</button>' +
            '<button type="button" class="icon-btn small" data-action="habit-edit" data-id="' + esc(h.id) + '" aria-label="Edit ' + esc(h.name) + '">' + icon("edit", 16) + '</button>' +
            '<button type="button" class="icon-btn small" data-action="habit-archive" data-id="' + esc(h.id) + '" aria-label="Archive ' + esc(h.name) + '" title="Archive">' + icon("archive", 16) + '</button>' +
            '<button type="button" class="icon-btn small" data-action="habit-delete" data-id="' + esc(h.id) + '" aria-label="Delete ' + esc(h.name) + '" title="Delete">' + icon("trash", 16) + '</button>' +
          '</div>' +
        '</div>' +
        (h.why ? '<p class="habit-why">' + esc(h.why) + '</p>' : "") +
        '<div class="habit-stats">' +
          '<div><span class="caption">Current</span><strong>' + cur + ' <small>' + (cur === 1 ? "day" : "days") + '</small></strong></div>' +
          '<div><span class="caption">Longest</span><strong>' + longest + ' <small>' + (longest === 1 ? "day" : "days") + '</small></strong></div>' +
          '<div><span class="caption">This week</span><strong>' + (wpct == null ? "—" : wpct + "%") + '</strong></div>' +
        '</div>' +
        '<div class="habit-heat-wrap"><span class="caption">Last 12 weeks</span>' + habitHeatmapHtml(h) + '</div>' +
      '</article>';
    }).join("") + '</div>';
  }

  /* Archived */
  if (archived.length) {
    html += '<section class="archived-section"><h3 class="section-title">Archived</h3><div class="archived-list">' + archived.map(h =>
      '<div class="archived-item card glass"><span class="chip-emoji">' + esc(h.emoji) + '</span><span class="archived-name">' + esc(h.name) + '</span>' +
      '<button type="button" class="btn small" data-action="habit-archive" data-id="' + esc(h.id) + '">' + icon("undo", 15) + 'Restore</button>' +
      '<button type="button" class="icon-btn small" data-action="habit-delete" data-id="' + esc(h.id) + '" aria-label="Delete ' + esc(h.name) + '">' + icon("trash", 16) + '</button></div>'
    ).join("") + '</div></section>';
  }

  /* Starter ideas */
  const existingNames = {};
  state.habits.forEach(h => { existingNames[h.name.trim().toLowerCase()] = true; });
  const ideas = HABIT_IDEAS.map((idea, i) => ({ idea: idea, i: i })).filter(x => !existingNames[x.idea.name.trim().toLowerCase()]);
  html += '<section class="ideas-section"><div class="section-head"><h3 class="section-title">Starter ideas</h3><span class="muted small">One click to add</span></div>';
  if (!ideas.length) {
    html += '<p class="muted small">You have added every starter idea. Nice.</p>';
  } else {
    html += '<div class="ideas-grid">' + ideas.map(x => {
      const idea = x.idea;
      return '<button type="button" class="idea-card" data-action="habit-add-idea" data-idea="' + x.i + '">' +
        '<span class="idea-emoji">' + esc(idea.emoji) + '</span>' +
        '<span class="idea-body"><span class="idea-name">' + esc(idea.name) + '</span><span class="idea-days">' + esc(habitDaysLabel(idea.days)) + (idea.target > 1 ? " · " + idea.target + "×" : "") + '</span></span>' +
        '<span class="idea-plus">' + icon("plus", 16) + '</span></button>';
    }).join("") + '</div>';
  }
  html += '</section>';
  return html;
}
SCREEN_RENDERERS.habits = renderHabits;

/* ---------- Habit edit modal ---------- */
function habitDraftNew() {
  return { id: null, name: "", emoji: "✨", days: [0, 1, 2, 3, 4, 5, 6], target: 1, color: PALETTE[state.habits.length % PALETTE.length], why: "" };
}
MODALS["habit-edit"] = function () {
  const d = transient.habitDraft;
  const colors = PALETTE.map(c => '<button type="button" class="color-swatch' + (d.color === c ? " on" : "") + '" style="background:' + c + '" data-action="habit-color" data-color="' + c + '" aria-label="Color ' + c + '" aria-pressed="' + (d.color === c ? "true" : "false") + '"></button>').join("");
  const dayOrder = [1, 2, 3, 4, 5, 6, 0];
  return modalHead(d.id ? "Edit habit" : "New habit") +
    '<div class="form-row two"><div><label class="field-label" for="habit-name">Name</label><input id="habit-name" class="input" type="text" maxlength="120" value="' + esc(d.name) + '" data-input="habit-field" data-field="name" placeholder="e.g. Read 10 pages" autocomplete="off"></div>' +
    '<div><label class="field-label" for="habit-emoji">Emoji</label><input id="habit-emoji" class="input narrow" type="text" maxlength="12" value="' + esc(d.emoji) + '" data-input="habit-field" data-field="emoji"></div></div>' +
    '<div class="field-label">Days</div><div class="day-toggles" role="group" aria-label="Scheduled days">' + dayOrder.map(n =>
      '<button type="button" class="day-toggle' + (d.days.indexOf(n) !== -1 ? " on" : "") + '" data-action="habit-day" data-day="' + n + '" aria-pressed="' + (d.days.indexOf(n) !== -1 ? "true" : "false") + '">' + esc(WEEKDAY_SHORT[n]) + '</button>'
    ).join("") + '</div>' +
    '<div class="form-row two"><div><label class="field-label" for="habit-target">Times per scheduled day</label><input id="habit-target" class="input narrow" type="number" min="1" max="20" value="' + esc(d.target) + '" data-input="habit-field" data-field="target"></div>' +
    '<div><div class="field-label">Color</div><div class="swatches">' + colors + '</div></div></div>' +
    '<label class="field-label" for="habit-why">Why it matters (optional)</label><textarea id="habit-why" class="textarea" rows="2" maxlength="500" data-input="habit-field" data-field="why">' + esc(d.why) + '</textarea>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="button" class="btn primary" data-action="habit-save">Save habit</button></div>';
};
MODALS["habit-edit"].title = "Habit";
INPUT_HANDLERS["habit-field"] = function (el) {
  const d = transient.habitDraft;
  if (!d) return;
  const f = el.getAttribute("data-field");
  if (f === "target") d.target = el.value === "" ? 1 : clamp(Math.round(+el.value), 1, 20);
  else if (f === "name") d.name = capStr(el.value, 120);
  else if (f === "emoji") d.emoji = capStr(el.value, 12);
  else d.why = capStr(el.value, 500);
};
ACTIONS["habit-color"] = function (el) {
  if (!transient.habitDraft) return;
  transient.habitDraft.color = el.getAttribute("data-color");
  renderModal();
};
ACTIONS["habit-day"] = function (el) {
  const d = transient.habitDraft;
  if (!d) return;
  const n = +el.getAttribute("data-day");
  const i = d.days.indexOf(n);
  if (i === -1) d.days.push(n); else d.days.splice(i, 1);
  d.days.sort();
  renderModal();
};
ACTIONS["habit-new"] = function () {
  transient.habitDraft = habitDraftNew();
  openModal("habit-edit");
};
ACTIONS["habit-edit"] = function (el) {
  const h = findHabit(el.getAttribute("data-id"));
  if (!h) return;
  transient.habitDraft = { id: h.id, name: h.name, emoji: h.emoji, days: h.days.slice(), target: h.target, color: h.color, why: h.why };
  openModal("habit-edit");
};
ACTIONS["habit-save"] = function () {
  const d = transient.habitDraft;
  if (!d) { closeModal(); return; }
  const name = capStr((d.name || "").trim(), 120);
  if (!name) { showToast("Add a name for the habit."); return; }
  if (!d.days.length) { showToast("Pick at least one day."); return; }
  const emoji = capStr((d.emoji || "").trim(), 12) || "✨";
  const target = clamp(Math.round(d.target || 1), 1, 20);
  if (d.id) {
    const h = findHabit(d.id);
    if (h) {
      h.name = name; h.emoji = emoji; h.days = d.days.slice().sort(); h.target = target;
      h.color = safeColor(d.color, h.color); h.why = capStr((d.why || "").trim(), 500);
    }
  } else {
    state.habits.push({
      id: uid("h"), name: name, emoji: emoji, days: d.days.slice().sort(), target: target,
      color: safeColor(d.color, PALETTE[0]), why: capStr((d.why || "").trim(), 500),
      archived: false, createdAt: virtualToday(), sample: false
    });
  }
  transient.habitDraft = null;
  closeModal();
  touchState();
  showToast(d.id ? "Habit updated" : "Habit added");
};
ACTIONS["habit-add-idea"] = function (el) {
  const idea = HABIT_IDEAS[+el.getAttribute("data-idea")];
  if (!idea) return;
  if (state.habits.some(h => h.name.trim().toLowerCase() === idea.name.trim().toLowerCase())) {
    showToast("You already have that habit.");
    return;
  }
  const h = {
    id: uid("h"), name: capStr(idea.name, 120), emoji: capStr(idea.emoji, 12) || "✨",
    days: idea.days.slice(), target: clamp(idea.target || 1, 1, 20),
    color: PALETTE[state.habits.length % PALETTE.length], why: capStr(idea.why || "", 500),
    archived: false, createdAt: virtualToday(), sample: false
  };
  state.habits.push(h);
  touchState();
  showToast("Added " + h.name, { undo: function () {
    state.habits = state.habits.filter(x => x.id !== h.id);
    delete state.habitLogs[h.id];
    Object.keys(state.habitLogs).forEach(ds => {
      if (state.habitLogs[ds] && state.habitLogs[ds][h.id] != null) {
        delete state.habitLogs[ds][h.id];
        if (!Object.keys(state.habitLogs[ds]).length) delete state.habitLogs[ds];
      }
    });
    render(); scheduleSave();
  } });
};
ACTIONS["habit-archive"] = function (el) {
  const h = findHabit(el.getAttribute("data-id"));
  if (!h) return;
  h.archived = !h.archived;
  touchState();
  showToast(h.archived ? "Habit archived" : "Habit restored");
};
ACTIONS["habit-delete"] = function (el) {
  const id = el.getAttribute("data-id");
  const idx = state.habits.findIndex(h => h.id === id);
  if (idx === -1) return;
  const savedHabits = clone(state.habits);
  const savedLogs = clone(state.habitLogs);
  const removed = state.habits.splice(idx, 1)[0];
  Object.keys(state.habitLogs).forEach(ds => {
    if (state.habitLogs[ds] && state.habitLogs[ds][id] != null) {
      delete state.habitLogs[ds][id];
      if (!Object.keys(state.habitLogs[ds]).length) delete state.habitLogs[ds];
    }
  });
  touchState();
  showToast("Habit deleted", { undo: function () {
    state.habits = savedHabits; state.habitLogs = savedLogs;
    render(); scheduleSave();
  } });
};
ACTIONS["habit-move"] = function (el) {
  const id = el.getAttribute("data-id");
  const dir = +el.getAttribute("data-dir");
  const idx = state.habits.findIndex(h => h.id === id);
  if (idx === -1) return;
  /* Move within the active list, skipping archived items. */
  const active = state.habits.filter(h => !h.archived);
  const aIdx = active.findIndex(h => h.id === id);
  if (aIdx === -1) return;
  const swapWith = active[aIdx + dir];
  if (!swapWith) return;
  const otherIdx = state.habits.findIndex(h => h.id === swapWith.id);
  const tmp = state.habits[idx];
  state.habits[idx] = state.habits[otherIdx];
  state.habits[otherIdx] = tmp;
  touchState();
};
