/* ==========================================================================
   GOALS SCREEN
   ========================================================================== */
function filteredGoals() {
  const f = transient.goalFilters;
  let list = state.goals.slice();
  if (f.area !== "all") list = list.filter(g => g.area === f.area);
  if (f.status !== "all") list = list.filter(g => g.status === f.status);
  if (f.sort === "target") {
    list.sort((a, b) => {
      if (!a.targetDate && !b.targetDate) return 0;
      if (!a.targetDate) return 1;
      if (!b.targetDate) return -1;
      return a.targetDate.localeCompare(b.targetDate);
    });
  } else {
    list.sort((a, b) => goalProgress(b).pct - goalProgress(a).pct);
  }
  return list;
}
function goalStepRow(g, st, idx, total) {
  const editing = transient.editingStep && transient.editingStep.goalId === g.id && transient.editingStep.stepId === st.id;
  return '<li class="goal-step' + (st.done ? " done" : "") + '" data-step-id="' + esc(st.id) + '">' +
    '<button type="button" class="checkbox small' + (st.done ? " checked" : "") + '" data-action="goal-step-toggle" data-goal="' + esc(g.id) + '" data-step="' + esc(st.id) + '" role="checkbox" aria-checked="' + (st.done ? "true" : "false") + '" aria-label="' + esc((st.done ? "Mark not done: " : "Mark done: ") + st.text) + '">' + (st.done ? icon("check", 12) : "") + '</button>' +
    (editing
      ? '<input type="text" class="input step-edit-input" id="step-edit-' + esc(st.id) + '" data-enter="goal-step-edit-save" data-goal="' + esc(g.id) + '" data-step="' + esc(st.id) + '" value="' + esc(st.text) + '" maxlength="120" aria-label="Edit step">' +
        '<button type="button" class="icon-btn small" data-action="goal-step-edit-save" data-goal="' + esc(g.id) + '" data-step="' + esc(st.id) + '" aria-label="Save step">' + icon("check", 14) + '</button>' +
        '<button type="button" class="icon-btn small" data-action="goal-step-edit-cancel" aria-label="Cancel edit">' + icon("x", 14) + '</button>'
      : '<button type="button" class="step-text" data-action="goal-step-edit-start" data-goal="' + esc(g.id) + '" data-step="' + esc(st.id) + '" title="Edit step">' + esc(st.text) + '</button>' +
        '<button type="button" class="icon-btn small" data-action="goal-step-move" data-goal="' + esc(g.id) + '" data-step="' + esc(st.id) + '" data-dir="-1" aria-label="Move step up"' + (idx === 0 ? " disabled" : "") + '>' + icon("chevronUp", 14) + '</button>' +
        '<button type="button" class="icon-btn small" data-action="goal-step-move" data-goal="' + esc(g.id) + '" data-step="' + esc(st.id) + '" data-dir="1" aria-label="Move step down"' + (idx === total - 1 ? " disabled" : "") + '>' + icon("chevronDown", 14) + '</button>' +
        '<button type="button" class="icon-btn small" data-action="goal-step-delete" data-goal="' + esc(g.id) + '" data-step="' + esc(st.id) + '" aria-label="Delete step">' + icon("trash", 14) + '</button>')
    + '</li>';
}
function goalCardHtml(g) {
  const p = goalProgress(g);
  const color = goalAreaColor(g.area);
  const isComplete = p.total > 0 && p.pct === 100;
  const celebrate = transient.justCompletedGoal === g.id;
  let stepsHtml;
  if (!g.steps.length) {
    const examples = GOAL_EXAMPLES[g.area] || GOAL_EXAMPLES.growth;
    stepsHtml = '<div class="breakdown-hint"><p class="small"><strong>Break it down.</strong> Add a few small steps to get moving:</p><div class="example-steps">' +
      examples.map(ex => '<button type="button" class="btn small ghost example-step" data-action="goal-add-example" data-goal="' + esc(g.id) + '" data-text="' + esc(ex) + '">' + icon("plus", 13) + esc(ex) + '</button>').join("") + '</div></div>';
  } else {
    stepsHtml = '<ul class="goal-steps">' + g.steps.map((st, i) => goalStepRow(g, st, i, g.steps.length)).join("") + '</ul>';
  }
  return '<article class="card glass goal-card' + (g.status === "done" ? " is-done" : "") + (g.status === "paused" ? " is-paused" : "") + (celebrate ? " just-complete" : "") + '" data-goal-id="' + esc(g.id) + '">' +
    '<div class="goal-head">' +
      '<div class="goal-title-wrap"><span class="area-tag" style="--area-color:' + esc(color) + '">' + esc(goalAreaName(g.area)) + '</span>' +
        '<h3 class="goal-title">' + esc(g.title) + '</h3>' +
        '<div class="goal-meta"><span class="status-pill status-' + esc(g.status) + '">' + esc(g.status) + '</span>' +
          (g.targetDate ? '<span class="muted small">' + icon("calendar", 13) + ' ' + esc(fmtNumDate(g.targetDate)) + ' · ' + esc(daysLeftLabel(g.targetDate)) + '</span>' : '<span class="muted small">No target date</span>') +
        '</div>' +
      '</div>' +
      '<div class="goal-actions"><button type="button" class="icon-btn small" data-action="goal-edit" data-id="' + esc(g.id) + '" aria-label="Edit goal">' + icon("edit", 16) + '</button>' +
        '<button type="button" class="icon-btn small" data-action="goal-delete" data-id="' + esc(g.id) + '" aria-label="Delete goal">' + icon("trash", 16) + '</button></div>' +
    '</div>' +
    (g.why ? '<p class="goal-why">' + esc(g.why) + '</p>' : "") +
    '<div class="goal-progress"><div class="bar-label"><span class="caption">Progress</span><span class="tabular">' + p.done + ' of ' + p.total + ' steps · ' + p.pct + '%</span></div>' +
      '<div class="bar"><span class="bar-fill" style="width:' + p.pct + '%;background:' + esc(color) + '"></span></div></div>' +
    stepsHtml +
    '<form class="goal-step-add" data-enter="goal-step-add-inline" data-goal="' + esc(g.id) + '" onsubmit="return false"><input type="text" class="input small-input" id="goal-step-input-' + esc(g.id) + '" data-enter="goal-step-add-inline" data-goal="' + esc(g.id) + '" placeholder="Add a step…" maxlength="120" aria-label="Add a step to ' + esc(g.title) + '" autocomplete="off"><button type="button" class="btn small" data-action="goal-step-add-inline" data-goal="' + esc(g.id) + '">' + icon("plus", 14) + 'Add</button></form>' +
    '<div class="goal-foot">' +
      '<button type="button" class="btn small ghost" data-action="goal-status" data-id="' + esc(g.id) + '" data-status="' + (g.status === "done" ? "active" : "done") + '">' + icon(g.status === "done" ? "undo" : "check", 14) + (g.status === "done" ? "Reopen" : "Mark done") + '</button>' +
      (g.status !== "done" ? '<button type="button" class="btn small ghost" data-action="goal-status" data-id="' + esc(g.id) + '" data-status="' + (g.status === "paused" ? "active" : "paused") + '">' + icon(g.status === "paused" ? "play" in ICON_PATHS ? "activity" : "activity" : "clock", 14) + (g.status === "paused" ? "Resume" : "Pause") + '</button>' : "") +
    '</div>' +
  '</article>';
}
function renderGoals() {
  const all = state.goals;
  const activeCount = all.filter(g => g.status === "active").length;
  const doneCount = all.filter(g => g.status === "done").length;
  const avg = all.length ? Math.round(all.reduce((s, g) => s + goalProgress(g).pct, 0) / all.length) : 0;
  const f = transient.goalFilters;
  const shown = filteredGoals();
  const areaOptions = state.wheel.areas.map(a => '<option value="' + esc(a.id) + '"' + (f.area === a.id ? " selected" : "") + '>' + esc(a.name) + '</option>').join("");
  let html = '<header class="screen-head"><div><p class="caption">Goals</p><h2 class="display-sm">What matters this year</h2></div>' +
    '<button type="button" class="btn primary" data-action="goal-new">' + icon("plus", 18) + 'Add goal</button></header>';
  html += '<div class="stat-row four">' +
    '<div class="stat-card card glass"><span class="caption">Total</span><strong class="stat-num">' + all.length + '</strong></div>' +
    '<div class="stat-card card glass"><span class="caption">Active</span><strong class="stat-num">' + activeCount + '</strong></div>' +
    '<div class="stat-card card glass"><span class="caption">Completed</span><strong class="stat-num">' + doneCount + '</strong></div>' +
    '<div class="stat-card card glass"><span class="caption">Average progress</span><strong class="stat-num">' + avg + '%</strong></div>' +
  '</div>';
  html += '<div class="filter-bar card glass">' +
    '<label class="filter-field"><span class="caption">Area</span><select class="select small" data-change="goal-filter" data-key="area" aria-label="Filter by area"><option value="all"' + (f.area === "all" ? " selected" : "") + '>All areas</option>' + areaOptions + '</select></label>' +
    '<label class="filter-field"><span class="caption">Status</span><select class="select small" data-change="goal-filter" data-key="status" aria-label="Filter by status">' + ["all", "active", "paused", "done"].map(s => '<option value="' + s + '"' + (f.status === s ? " selected" : "") + '>' + s.charAt(0).toUpperCase() + s.slice(1) + '</option>').join("") + '</select></label>' +
    '<label class="filter-field"><span class="caption">Sort</span><select class="select small" data-change="goal-filter" data-key="sort" aria-label="Sort goals"><option value="progress"' + (f.sort === "progress" ? " selected" : "") + '>Progress</option><option value="target"' + (f.sort === "target" ? " selected" : "") + '>Target date</option></select></label>' +
  '</div>';
  if (!all.length) {
    html += '<div class="card glass">' + emptyState("target", "No goals yet. Pick one thing that would make 2027 feel good.", '<button type="button" class="btn primary" data-action="goal-new">' + icon("plus", 16) + 'Set your first goal</button>') + '</div>';
  } else if (!shown.length) {
    html += '<div class="card glass">' + emptyState("chart", "No goals match these filters.", '<button type="button" class="btn primary" data-action="goal-clear-filters">Clear filters</button>') + '</div>';
  } else {
    html += '<div class="goal-grid">' + shown.map(goalCardHtml).join("") + '</div>';
  }
  return html;
}
SCREEN_RENDERERS.goals = renderGoals;

CHANGE_HANDLERS["goal-filter"] = function (el) {
  const key = el.getAttribute("data-key");
  if (key) transient.goalFilters[key] = el.value;
  render();
};
ACTIONS["goal-clear-filters"] = function () {
  transient.goalFilters = { area: "all", status: "all", sort: "progress" };
  render();
};

/* ---------- Goal modal ---------- */
function goalDraftNew(area) {
  return { id: null, title: "", area: WHEEL_AREA_IDS.indexOf(area) !== -1 ? area : "growth", why: "", targetDate: "", status: "active", steps: [] };
}
function goalDraftFrom(g) {
  return { id: g.id, title: g.title, area: g.area, why: g.why, targetDate: g.targetDate || "", status: g.status, steps: g.steps.map(s => ({ id: s.id, text: s.text, done: s.done })) };
}
MODALS["goal-edit"] = function () {
  const d = transient.goalDraft;
  const areas = state.wheel.areas.map(a => '<option value="' + esc(a.id) + '"' + (d.area === a.id ? " selected" : "") + '>' + esc(a.name) + '</option>').join("");
  const steps = d.steps.map((st, i) =>
    '<li class="draft-step"><span class="draft-step-num">' + (i + 1) + '</span><input type="text" class="input small-input" id="gd-step-' + esc(st.id) + '" data-input="goal-step-text" data-step="' + esc(st.id) + '" value="' + esc(st.text) + '" maxlength="120" placeholder="A small, concrete step" aria-label="Step ' + (i + 1) + '" autocomplete="off">' +
    '<button type="button" class="icon-btn small" data-action="goal-step-draft-move" data-index="' + i + '" data-dir="-1" aria-label="Move step up"' + (i === 0 ? " disabled" : "") + '>' + icon("chevronUp", 14) + '</button>' +
    '<button type="button" class="icon-btn small" data-action="goal-step-draft-move" data-index="' + i + '" data-dir="1" aria-label="Move step down"' + (i === d.steps.length - 1 ? " disabled" : "") + '>' + icon("chevronDown", 14) + '</button>' +
    '<button type="button" class="icon-btn small" data-action="goal-step-draft-remove" data-index="' + i + '" aria-label="Remove step">' + icon("x", 14) + '</button></li>'
  ).join("");
  return modalHead(d.id ? "Edit goal" : "New goal") +
    '<label class="field-label" for="goal-title">Title</label><input id="goal-title" class="input" type="text" maxlength="120" value="' + esc(d.title) + '" data-input="goal-field" data-field="title" placeholder="e.g. Run a 10k in October" autocomplete="off">' +
    '<div class="form-row two"><div><label class="field-label" for="goal-area">Life area</label><select id="goal-area" class="select" data-change="goal-field" data-field="area">' + areas + '</select></div>' +
    '<div><label class="field-label" for="goal-target">Target date (optional)</label><input id="goal-target" class="input" type="date" min="2027-01-01" max="2027-12-31" value="' + esc(d.targetDate) + '" data-input="goal-field" data-field="targetDate"></div></div>' +
    '<div class="form-row two"><div><label class="field-label" for="goal-status">Status</label><select id="goal-status" class="select" data-change="goal-field" data-field="status">' + ["active", "paused", "done"].map(s => '<option value="' + s + '"' + (d.status === s ? " selected" : "") + '>' + s.charAt(0).toUpperCase() + s.slice(1) + '</option>').join("") + '</select></div></div>' +
    '<label class="field-label" for="goal-why">Why it matters (optional)</label><textarea id="goal-why" class="textarea" rows="2" maxlength="500" data-input="goal-field" data-field="why">' + esc(d.why) + '</textarea>' +
    '<div class="field-label">Steps</div>' +
    '<ul class="draft-steps">' + (steps || '<li class="muted small draft-empty">No steps yet. Add a few small ones.</li>') + '</ul>' +
    '<button type="button" class="btn small ghost" data-action="goal-step-draft-add">' + icon("plus", 14) + 'Add step</button>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="button" class="btn primary" data-action="goal-save">Save goal</button></div>';
};
MODALS["goal-edit"].title = "Goal";
INPUT_HANDLERS["goal-field"] = function (el) {
  const d = transient.goalDraft;
  if (!d) return;
  const f = el.getAttribute("data-field");
  if (f === "title") d.title = capStr(el.value, 120);
  else if (f === "why") d.why = capStr(el.value, 500);
  else d[f] = el.value;
};
CHANGE_HANDLERS["goal-field"] = function (el) {
  const d = transient.goalDraft;
  if (!d) return;
  d[el.getAttribute("data-field")] = el.value;
};
INPUT_HANDLERS["goal-step-text"] = function (el) {
  const d = transient.goalDraft;
  if (!d) return;
  const st = d.steps.find(s => s.id === el.getAttribute("data-step"));
  if (st) st.text = capStr(el.value, 120);
};
ACTIONS["goal-step-draft-add"] = function () {
  const d = transient.goalDraft;
  if (!d) return;
  const st = { id: uid("st"), text: "", done: false };
  d.steps.push(st);
  transient.focusAfterRender = "gd-step-" + st.id;
  renderModal();
};
ACTIONS["goal-step-draft-remove"] = function (el) {
  const d = transient.goalDraft;
  if (!d) return;
  d.steps.splice(+el.getAttribute("data-index"), 1);
  renderModal();
};
ACTIONS["goal-step-draft-move"] = function (el) {
  const d = transient.goalDraft;
  if (!d) return;
  const i = +el.getAttribute("data-index"), dir = +el.getAttribute("data-dir"), j = i + dir;
  if (j < 0 || j >= d.steps.length) return;
  const tmp = d.steps[i]; d.steps[i] = d.steps[j]; d.steps[j] = tmp;
  renderModal();
};
ACTIONS["goal-new"] = function () {
  transient.goalDraft = goalDraftNew("growth");
  pushModal("goal-edit");
};
ACTIONS["goal-new-area"] = function (el) {
  transient.goalDraft = goalDraftNew(el.getAttribute("data-area"));
  pushModal("goal-edit");
};
ACTIONS["goal-edit"] = function (el) {
  const g = state.goals.find(x => x.id === el.getAttribute("data-id"));
  if (!g) return;
  transient.goalDraft = goalDraftFrom(g);
  pushModal("goal-edit");
};
ACTIONS["goal-save"] = function () {
  const d = transient.goalDraft;
  if (!d) { closeModal(); return; }
  const title = capStr((d.title || "").trim(), 120);
  if (!title) { showToast("Add a title for the goal."); return; }
  const steps = d.steps.filter(s => s.text && s.text.trim()).map(s => ({ id: s.id || uid("st"), text: capStr(s.text.trim(), 120), done: !!s.done }));
  const area = WHEEL_AREA_IDS.indexOf(d.area) !== -1 ? d.area : "growth";
  const status = ["active", "paused", "done"].indexOf(d.status) !== -1 ? d.status : "active";
  const targetDate = validDateStr(d.targetDate) && isIn2027(d.targetDate) ? d.targetDate : "";
  let beforePct = 0;
  if (d.id) {
    const g = state.goals.find(x => x.id === d.id);
    if (g) {
      beforePct = goalProgress(g).pct;
      g.title = title; g.area = area; g.why = capStr((d.why || "").trim(), 500);
      g.targetDate = targetDate; g.status = status; g.steps = steps;
      if (beforePct < 100 && goalProgress(g).pct === 100) triggerGoalComplete(g.id);
    }
  } else {
    const g = { id: uid("g"), title: title, area: area, why: capStr((d.why || "").trim(), 500), targetDate: targetDate, status: status, steps: steps, createdAt: Date.now(), sample: false };
    if (goalProgress(g).pct === 100) triggerGoalComplete(g.id);
    state.goals.push(g);
  }
  transient.goalDraft = null;
  closeModal();
  touchState();
  showToast(d.id ? "Goal updated" : "Goal added");
};
function triggerGoalComplete(id) {
  transient.justCompletedGoal = id;
  burstConfetti();
  showToast("Goal complete. Wonderful.");
  setTimeout(function () {
    if (transient.justCompletedGoal === id) {
      transient.justCompletedGoal = null;
      if (activeScreen === "goals" && !currentModal()) render();
    }
  }, 1800);
}
ACTIONS["goal-delete"] = function (el) {
  const id = el.getAttribute("data-id");
  const idx = state.goals.findIndex(g => g.id === id);
  if (idx === -1) return;
  const removed = state.goals.splice(idx, 1)[0];
  touchState();
  showToast("Goal deleted", { undo: function () {
    if (!state.goals.some(g => g.id === removed.id)) state.goals.splice(Math.min(idx, state.goals.length), 0, removed);
    render(); scheduleSave();
  } });
};
ACTIONS["goal-status"] = function (el) {
  const g = state.goals.find(x => x.id === el.getAttribute("data-id"));
  if (!g) return;
  g.status = el.getAttribute("data-status");
  if (g.status === "done") { transient.justCompletedGoal = g.id; setTimeout(function () { if (transient.justCompletedGoal === g.id) { transient.justCompletedGoal = null; if (activeScreen === "goals" && !currentModal()) render(); } }, 1600); }
  touchState();
};
ACTIONS["goal-step-toggle"] = function (el) {
  const g = state.goals.find(x => x.id === el.getAttribute("data-goal"));
  if (!g) return;
  const st = g.steps.find(s => s.id === el.getAttribute("data-step"));
  if (!st) return;
  const before = goalProgress(g).pct;
  st.done = !st.done;
  const after = goalProgress(g).pct;
  if (before < 100 && after === 100) {
    triggerGoalComplete(g.id);
  }
  touchState();
};
ACTIONS["goal-add-example"] = function (el) {
  const g = state.goals.find(x => x.id === el.getAttribute("data-goal"));
  if (!g) return;
  const text = capStr(el.getAttribute("data-text") || "", 120);
  if (!text) return;
  if (g.steps.some(s => s.text === text)) { showToast("That step is already on the list."); return; }
  const before = goalProgress(g).pct;
  g.steps.push({ id: uid("st"), text: text, done: false });
  if (before < 100 && goalProgress(g).pct === 100) triggerGoalComplete(g.id);
  touchState();
};
ENTER_HANDLERS["goal-step-add-inline"] = function (el) {
  const g = state.goals.find(x => x.id === el.getAttribute("data-goal"));
  if (!g) return;
  const text = capStr((el.value || "").trim(), 120);
  if (!text) return;
  g.steps.push({ id: uid("st"), text: text, done: false });
  el.value = "";
  focusAfter(el.id);
  scheduleSave();
  render();
};
ACTIONS["goal-step-add-inline"] = function (el) {
  const gid = el.getAttribute("data-goal");
  const input = $("goal-step-input-" + gid);
  if (input) ENTER_HANDLERS["goal-step-add-inline"](input);
};
ACTIONS["goal-step-edit-start"] = function (el) {
  transient.editingStep = { goalId: el.getAttribute("data-goal"), stepId: el.getAttribute("data-step") };
  focusAfter("step-edit-" + transient.editingStep.stepId);
  render();
};
ACTIONS["goal-step-edit-cancel"] = function () { transient.editingStep = null; render(); };
function saveStepEdit(goalId, stepId, newText) {
  const g = state.goals.find(x => x.id === goalId);
  if (g) {
    const st = g.steps.find(s => s.id === stepId);
    const txt = capStr((newText || "").trim(), 120);
    if (st && txt) st.text = txt;
  }
  transient.editingStep = null;
  touchState();
}
ACTIONS["goal-step-edit-save"] = function (el) {
  const gid = el.getAttribute("data-goal"), sid = el.getAttribute("data-step");
  const input = $("step-edit-" + sid);
  saveStepEdit(gid, sid, input ? input.value : "");
};
ENTER_HANDLERS["goal-step-edit-save"] = function (el) {
  saveStepEdit(el.getAttribute("data-goal"), el.getAttribute("data-step"), el.value);
};
ACTIONS["goal-step-move"] = function (el) {
  const g = state.goals.find(x => x.id === el.getAttribute("data-goal"));
  if (!g) return;
  const i = g.steps.findIndex(s => s.id === el.getAttribute("data-step"));
  const j = i + (+el.getAttribute("data-dir"));
  if (i === -1 || j < 0 || j >= g.steps.length) return;
  const tmp = g.steps[i]; g.steps[i] = g.steps[j]; g.steps[j] = tmp;
  touchState();
};
ACTIONS["goal-step-delete"] = function (el) {
  const g = state.goals.find(x => x.id === el.getAttribute("data-goal"));
  if (!g) return;
  g.steps = g.steps.filter(s => s.id !== el.getAttribute("data-step"));
  touchState();
};
