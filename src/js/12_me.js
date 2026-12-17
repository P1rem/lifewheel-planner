/* ==========================================================================
   ME SCREEN: SETTINGS, DATA TOOLS, SNAPSHOTS, SETUP CODE
   ========================================================================== */
function meLookTile(name) {
  const mode = currentEffectiveMode();
  const base = THEME_BASE[name][mode];
  const on = state.ui.look === name;
  return '<button type="button" class="look-tile' + (on ? " on" : "") + '" data-action="set-look" data-look="' + esc(name) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
    '<span class="look-preview" style="background:' + base.bg + ';color:' + base.text + '">' +
      '<span class="look-prev-dot" style="background:' + base.accent + '"></span>' +
      '<span class="look-prev-dot" style="background:' + base.accent2 + '"></span>' +
      '<span class="look-prev-text" style="background:' + base.text + '"></span>' +
    '</span><span class="look-name">' + esc(name) + '</span></button>';
}
function renderMe() {
  const ui = state.ui;
  const base = THEME_BASE[ui.look][currentEffectiveMode()];
  const c = ui.custom || {};
  const colVal = k => c[k] || base[k] || "#000000";
  const snaps = readSnapshots();
  let html = '<header class="screen-head"><div><p class="caption">Me</p><h2 class="display-sm">Make it yours</h2></div></header>';

  /* Profile */
  html += '<section class="card glass me-section" id="me-profile"><div class="card-head"><h3 class="card-title">' + icon("user", 18) + '<span>Profile</span></h3></div>' +
    '<div class="form-row two"><div><label class="field-label" for="me-name">Name</label><input id="me-name" class="input" type="text" maxlength="80" value="' + esc(state.profile.name) + '" data-input="profile-name" placeholder="Your name" autocomplete="off"></div>' +
    '<div><label class="field-label" for="me-intention">Year intention</label><textarea id="me-intention" class="textarea" rows="1" maxlength="500" data-input="profile-intention" placeholder="What do you want 2027 to feel like?">' + esc(state.profile.intention) + '</textarea></div></div>' +
  '</section>';

  /* Appearance */
  html += '<section class="card glass me-section" id="me-appearance"><div class="card-head"><h3 class="card-title">' + icon("palette", 18) + '<span>Appearance</span></h3></div>' +
    '<div class="field-label">Look</div><div class="look-grid">' + THEME_NAMES.map(meLookTile).join("") + '</div>' +
    '<div class="field-label">Mode</div><div class="segmented" role="group" aria-label="Mode">' +
      [["light", "Light"], ["dark", "Dark"], ["auto", "Auto"]].map(m => '<button type="button" class="seg-btn' + (ui.mode === m[0] ? " on" : "") + '" data-action="set-mode" data-mode="' + m[0] + '" aria-pressed="' + (ui.mode === m[0] ? "true" : "false") + '">' + m[1] + '</button>').join("") +
    '</div>' +
    '<div class="custom-look"><div class="section-head"><h4 class="subsection-title">Custom look</h4>' + (ui.custom ? '<span class="pill tiny accent-pill">Custom look is on</span>' : '<span class="muted small">Change a color or slider to make this look your own.</span>') + '</div>' +
      '<div class="custom-grid">' +
        [["bg", "Background"], ["surface", "Surface"], ["text", "Text"], ["accent", "Accent"], ["accent2", "Accent 2"]].map(k =>
          '<label class="custom-color"><span class="caption">' + k[1] + '</span><input type="color" value="' + esc(colVal(k[0])) + '" data-input="custom-color" data-key="' + k[0] + '" aria-label="' + k[1] + ' color"></label>'
        ).join("") +
      '</div>' +
      '<div class="custom-sliders">' +
        '<label class="slider-row"><span class="caption">Glass blur <output id="out-blur">' + Math.round(c.blur == null ? 22 : c.blur) + 'px</output></span><input type="range" class="slider" min="0" max="40" step="1" value="' + Math.round(c.blur == null ? 22 : c.blur) + '" data-input="custom-range" data-key="blur" aria-label="Glass blur"></label>' +
        '<label class="slider-row"><span class="caption">Corner radius <output id="out-radius">' + Math.round(c.radius == null ? 22 : c.radius) + 'px</output></span><input type="range" class="slider" min="4" max="32" step="1" value="' + Math.round(c.radius == null ? 22 : c.radius) + '" data-input="custom-range" data-key="radius" aria-label="Corner radius"></label>' +
        '<label class="slider-row"><span class="caption">Background glow <output id="out-glow">' + (Math.round((c.glow == null ? 1 : c.glow) * 10) / 10) + '×</output></span><input type="range" class="slider" min="0" max="2" step="0.1" value="' + (c.glow == null ? 1 : c.glow) + '" data-input="custom-range" data-key="glow" aria-label="Background glow"></label>' +
      '</div>' +
      '<button type="button" class="btn small ghost" data-action="reset-look">' + icon("undo", 15) + 'Reset look</button>' +
    '</div>' +
    '<div class="toggle-row"><label class="switch"><input type="checkbox" data-change="set-reduce-motion"' + (ui.reduceMotion ? " checked" : "") + '><span class="switch-track"></span><span>Reduce motion (also follows your system setting)</span></label></div>' +
  '</section>';

  /* Targets */
  html += '<section class="card glass me-section" id="me-targets"><div class="card-head"><h3 class="card-title">' + icon("target", 18) + '<span>Daily targets</span></h3></div>' +
    '<div class="target-grid">' +
      '<label><span class="caption">Water (glasses)</span><input type="number" class="input" min="0" max="30" step="1" value="' + state.targets.water + '" data-change="set-target" data-key="water"></label>' +
      '<label><span class="caption">Sleep (hours)</span><input type="number" class="input" min="0" max="24" step="0.5" value="' + state.targets.sleep + '" data-change="set-target" data-key="sleep"></label>' +
      '<label><span class="caption">Move (minutes)</span><input type="number" class="input" min="0" max="600" step="5" value="' + state.targets.moveMinutes + '" data-change="set-target" data-key="moveMinutes"></label>' +
      '<label><span class="caption">Reading (pages)</span><input type="number" class="input" min="0" max="1000" step="1" value="' + state.targets.readingPages + '" data-change="set-target" data-key="readingPages"></label>' +
    '</div><p class="muted small">Set a target to 0 to turn that item off in your day completion.</p>' +
  '</section>';

  /* Cards */
  html += '<section class="card glass me-section" id="me-cards"><div class="card-head"><h3 class="card-title">' + icon("grid", 18) + '<span>Today cards</span></h3><span class="muted small">Show, hide and reorder</span></div>' +
    '<ul class="card-order-list">' + ui.cardOrder.map((id, i) => {
      const meta = CARD_META[id];
      const visible = ui.hiddenCards.indexOf(id) === -1;
      return '<li class="card-order-item"><label class="check-label"><input type="checkbox" data-change="card-visible" data-id="' + esc(id) + '"' + (visible ? " checked" : "") + '><span class="mini-check">' + icon("check", 12) + '</span>' + icon(meta.icon, 16) + '<span>' + esc(meta.title) + '</span></label>' +
        '<span class="order-btns"><button type="button" class="icon-btn small" data-action="card-move" data-id="' + esc(id) + '" data-dir="-1" aria-label="Move ' + esc(meta.title) + ' up"' + (i === 0 ? " disabled" : "") + '>' + icon("chevronUp", 15) + '</button>' +
        '<button type="button" class="icon-btn small" data-action="card-move" data-id="' + esc(id) + '" data-dir="1" aria-label="Move ' + esc(meta.title) + ' down"' + (i === ui.cardOrder.length - 1 ? " disabled" : "") + '>' + icon("chevronDown", 15) + '</button></span></li>';
    }).join("") + '</ul></section>';

  /* Preferences */
  html += '<section class="card glass me-section" id="me-preferences"><div class="card-head"><h3 class="card-title">' + icon("settings", 18) + '<span>Preferences</span></h3></div>' +
    '<div class="pref-row"><span class="field-label">Week starts on</span><div class="segmented" role="group" aria-label="Week start">' +
      '<button type="button" class="seg-btn' + (ui.weekStart === 1 ? " on" : "") + '" data-action="set-weekstart" data-value="1" aria-pressed="' + (ui.weekStart === 1 ? "true" : "false") + '">Monday</button>' +
      '<button type="button" class="seg-btn' + (ui.weekStart === 0 ? " on" : "") + '" data-action="set-weekstart" data-value="0" aria-pressed="' + (ui.weekStart === 0 ? "true" : "false") + '">Sunday</button></div></div>' +
    '<div class="pref-row"><span class="field-label">Time format</span><div class="segmented" role="group" aria-label="Time format">' +
      '<button type="button" class="seg-btn' + (!ui.time24 ? " on" : "") + '" data-action="set-time" data-value="12" aria-pressed="' + (!ui.time24 ? "true" : "false") + '">12-hour</button>' +
      '<button type="button" class="seg-btn' + (ui.time24 ? " on" : "") + '" data-action="set-time" data-value="24" aria-pressed="' + (ui.time24 ? "true" : "false") + '">24-hour</button></div></div>' +
    '<div class="toggle-row"><label class="switch"><input type="checkbox" data-change="set-show-completed"' + (ui.showCompleted ? " checked" : "") + '><span class="switch-track"></span><span>Show completed tasks by default</span></label></div>' +
  '</section>';

  /* Data */
  const lastBackup = ui.lastBackupAt ? fmtNumDate(ui.lastBackupAt) : "Never";
  html += '<section class="card glass me-section" id="me-data"><div class="card-head"><h3 class="card-title">' + icon("archive", 18) + '<span>Data</span></h3></div>' +
    '<div class="data-stats"><div><span class="caption">Storage used</span><strong>' + esc(fmtBytes(storageUsedBytes())) + '</strong></div>' +
      '<div><span class="caption">Last saved</span><strong>' + esc(ui.lastSavedAt ? timestampLabel(ui.lastSavedAt) : "Not yet") + '</strong></div>' +
      '<div><span class="caption">Last backup</span><strong>' + esc(lastBackup) + '</strong></div></div>' +
    '<div class="btn-row wrap">' +
      '<button type="button" class="btn primary" data-action="export-backup">' + icon("download", 16) + 'Export backup</button>' +
      '<button type="button" class="btn" data-action="import-backup">' + icon("upload", 16) + 'Import backup</button>' +
      '<input type="file" id="import-file" class="sr-only" accept=".json,application/json" data-change="import-file" aria-label="Choose a backup file">' +
    '</div>' +
    '<div class="data-block"><h4 class="subsection-title">Safety snapshots</h4><p class="muted small">Saved automatically at most once a day when your data changes. The 3 newest are kept.</p>';
  if (!snaps.length) {
    html += '<p class="muted small">No snapshots yet. One is taken the first time your data changes on a new day.</p>';
  } else {
    html += '<ul class="snapshot-list">' + snaps.slice().reverse().map((s, ri) => {
      const idx = snaps.length - 1 - ri;
      return '<li class="snapshot-item"><div class="snap-info"><strong>' + esc(s.day || (s.atLocal || "").split(",")[0]) + '</strong><span class="muted small">' + esc(s.atLocal || "") + ' · ' + esc(fmtBytes(s.size || snapshotSize(s.data))) + '</span></div>' +
        '<button type="button" class="btn small" data-action="snapshot-restore" data-index="' + idx + '">' + icon("undo", 14) + 'Restore</button></li>';
    }).join("") + '</ul>';
  }
  html += '</div>' +
    '<div class="data-block"><h4 class="subsection-title">Sample data</h4>' +
      '<p class="muted small">Sample data previews every screen with 8 weeks of realistic entries. It never overwrites your real entries, and you can clear it at any time.</p>' +
      '<div class="btn-row wrap"><button type="button" class="btn" data-action="load-sample">' + icon("sparkles", 16) + 'Load sample data</button>' +
      (hasSampleData() ? '<button type="button" class="btn" data-action="clear-sample">' + icon("trash", 16) + 'Clear sample data</button>' : "") + '</div>' +
    '</div>' +
    '<div class="data-block danger-zone"><h4 class="subsection-title">Reset everything</h4><p class="muted small">Removes your planner data from this browser. Export a backup first.</p>' +
      '<button type="button" class="btn danger" data-action="reset-everything">' + icon("trash", 16) + 'Reset everything</button></div>' +
  '</section>';

  /* Quick setup */
  html += '<section class="card glass me-section" id="me-setup"><div class="card-head"><h3 class="card-title">' + icon("key", 18) + '<span>Quick setup with AI</span></h3></div>' +
    '<p class="muted small">Paste a setup code (starts with <code>PLAN1:</code>) or raw JSON from your AI chat, then apply it. Copy the prompt below into any AI chat to get one.</p>' +
    '<label class="sr-only" for="setup-code-input">Setup code or JSON</label>' +
    '<textarea id="setup-code-input" class="textarea setup-code-input" rows="4" data-input="setup-code" placeholder="PLAN1:... or { &quot;name&quot;: ... }" spellcheck="false">' + esc(transient.setupCode || "") + '</textarea>' +
    (transient.setupError ? '<p class="form-error" role="alert">' + esc(transient.setupError) + '</p>' : "") +
    '<div class="btn-row wrap"><button type="button" class="btn primary" data-action="setup-apply">' + icon("check", 16) + 'Apply code</button>' +
      '<button type="button" class="btn" data-action="copy-setup-prompt">' + icon("copy", 16) + 'Copy setup prompt</button></div>' +
  '</section>';
  return html;
}
SCREEN_RENDERERS.me = renderMe;

/* ---------- Profile / appearance inputs ---------- */
INPUT_HANDLERS["profile-name"] = function (el) { state.profile.name = capStr(el.value, 80); scheduleSave(); };
INPUT_HANDLERS["profile-intention"] = function (el) { state.profile.intention = capStr(el.value, 500); scheduleSave(); };
ACTIONS["set-look"] = function (el) {
  const look = el.getAttribute("data-look");
  if (THEME_NAMES.indexOf(look) === -1) return;
  state.ui.look = look;
  state.ui.custom = null;
  touchState();
};
ACTIONS["set-mode"] = function (el) {
  const mode = el.getAttribute("data-mode");
  if (["light", "dark", "auto"].indexOf(mode) === -1) return;
  state.ui.mode = mode;
  touchState();
};
function ensureCustom() {
  if (state.ui.custom) return state.ui.custom;
  const base = THEME_BASE[state.ui.look][currentEffectiveMode()];
  state.ui.custom = { bg: base.bg, surface: base.surface, text: base.text, accent: base.accent, accent2: base.accent2, blur: 22, radius: 22, glow: 1 };
  return state.ui.custom;
}
INPUT_HANDLERS["custom-color"] = function (el) {
  const key = el.getAttribute("data-key");
  const c = ensureCustom();
  if (!/^#[0-9a-f]{6}$/i.test(el.value)) return;
  c[key] = el.value;
  applyTheme();
  markCustomLive();
  scheduleSave();
};
INPUT_HANDLERS["custom-range"] = function (el) {
  const key = el.getAttribute("data-key");
  const c = ensureCustom();
  const v = +el.value;
  if (key === "blur") { c.blur = clamp(v, 0, 40); const o = $("out-blur"); if (o) o.textContent = Math.round(c.blur) + "px"; }
  if (key === "radius") { c.radius = clamp(v, 4, 32); const o = $("out-radius"); if (o) o.textContent = Math.round(c.radius) + "px"; }
  if (key === "glow") { c.glow = clamp(v, 0, 2); const o = $("out-glow"); if (o) o.textContent = (Math.round(c.glow * 10) / 10) + "×"; }
  applyTheme();
  markCustomLive();
  scheduleSave();
};
function markCustomLive() {
  document.querySelectorAll(".look-tile.on").forEach(t => { t.classList.remove("on"); t.setAttribute("aria-pressed", "false"); });
  const pill = document.querySelector(".custom-look .section-head .pill, .custom-look .section-head .muted");
  if (pill) { pill.className = "pill tiny accent-pill"; pill.textContent = "Custom look is on"; }
}
ACTIONS["reset-look"] = function () {
  state.ui.custom = null;
  state.ui.look = "Midnight";
  state.ui.mode = "auto";
  state.ui.reduceMotion = false;
  touchState();
  showToast("Look reset to Midnight");
};
CHANGE_HANDLERS["set-reduce-motion"] = function (el) {
  state.ui.reduceMotion = !!el.checked;
  touchState();
};

/* ---------- Targets ---------- */
CHANGE_HANDLERS["set-target"] = function (el) {
  const key = el.getAttribute("data-key");
  const v = Number(el.value);
  const t = state.targets;
  if (key === "water") t.water = Math.round(clamp(isFinite(v) ? v : 8, 0, 30));
  else if (key === "sleep") t.sleep = Math.round(clamp(isFinite(v) ? v : 8, 0, 24) * 2) / 2;
  else if (key === "moveMinutes") t.moveMinutes = Math.round(clamp(isFinite(v) ? v : 30, 0, 600));
  else if (key === "readingPages") t.readingPages = Math.round(clamp(isFinite(v) ? v : 10, 0, 1000));
  touchState();
  showToast("Target saved");
};

/* ---------- Cards order & visibility ---------- */
CHANGE_HANDLERS["card-visible"] = function (el) {
  const id = el.getAttribute("data-id");
  const hidden = state.ui.hiddenCards.filter(x => x !== id);
  if (!el.checked) hidden.push(id);
  state.ui.hiddenCards = hidden.filter((x, i, a) => a.indexOf(x) === i);
  touchState();
};
ACTIONS["card-move"] = function (el) {
  const id = el.getAttribute("data-id");
  const dir = +el.getAttribute("data-dir");
  const order = state.ui.cardOrder;
  const i = order.indexOf(id);
  const j = i + dir;
  if (i === -1 || j < 0 || j >= order.length) return;
  const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
  touchState();
};

/* ---------- Preferences ---------- */
ACTIONS["set-weekstart"] = function (el) {
  state.ui.weekStart = el.getAttribute("data-value") === "0" ? 0 : 1;
  state.ui.weekAnchor = null;
  touchState();
};
ACTIONS["set-time"] = function (el) {
  state.ui.time24 = el.getAttribute("data-value") === "24";
  touchState();
};
CHANGE_HANDLERS["set-show-completed"] = function (el) {
  state.ui.showCompleted = !!el.checked;
  touchState();
};

/* ---------- Export / Import ---------- */
function downloadBackup() {
  const data = clone(state);
  data.exportedAt = new Date().toISOString();
  let json = "";
  try { json = JSON.stringify(data, null, 2); } catch (err) { showToast("Could not build the backup."); return; }
  const ds = realTodayStr();
  const filename = "planner-backup-" + ds + ".json";
  try {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (err) { /* ignore */ } }, 1000);
  } catch (err) {
    showToast("This browser blocked the download.");
    return;
  }
  state.ui.lastBackupAt = ds;
  state.ui.backupSnoozeUntil = null;
  scheduleSave();
  showToast("Backup exported as " + filename);
  if (!currentModal() && activeScreen === "today") render();
  else updateSavedIndicator();
}
ACTIONS["export-backup"] = function () { downloadBackup(); };
ACTIONS["import-backup"] = function () {
  const inp = $("import-file");
  if (inp) inp.click();
};
function validateBackup(raw) {
  if (!isPlainObject(raw)) return { ok: false, error: "That file does not contain a planner backup." };
  if (!isPlausibleState(raw)) return { ok: false, error: "That file is missing the planner fields (profile, days, habits or goals)." };
  if (raw.version != null && raw.version !== 1) return { ok: false, error: "That backup version is not supported." };
  const s = normalizeState(raw);
  return {
    ok: true,
    data: s,
    counts: {
      name: s.profile.name || "No name",
      habits: s.habits.length, goals: s.goals.length, events: s.events.length,
      days: Object.keys(s.days).length, streaks: s.quitStreaks.length, snapshots: s.wheel.snapshots.length,
      look: s.ui.look + " · " + s.ui.mode
    }
  };
}
CHANGE_HANDLERS["import-file"] = function (el) {
  const file = el.files && el.files[0];
  if (!file) return;
  const reset = function () { try { el.value = ""; } catch (err) { /* ignore */ } };
  const reader = new FileReader();
  reader.onerror = function () { showToast("Could not read that file."); reset(); };
  reader.onload = function () {
    let parsed;
    try { parsed = JSON.parse(String(reader.result)); }
    catch (err) { showToast("That file is not valid JSON."); reset(); return; }
    const check = validateBackup(parsed);
    if (!check.ok) { showToast(check.error); reset(); return; }
    transient.importDraft = { data: check.data, raw: parsed, counts: check.counts };
    pushModal("import-preview");
    reset();
  };
  try { reader.readAsText(file); } catch (err) { showToast("Could not read that file."); reset(); }
};
MODALS["import-preview"] = function () {
  const d = transient.importDraft;
  if (!d) return modalHead("Import backup") + '<p class="modal-text">Nothing to import.</p><div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Close</button></div>';
  const c = d.counts;
  return modalHead("Import backup", "Check what is inside before you replace your data.") +
    '<ul class="preview-list">' +
      '<li><span>Name</span><strong>' + esc(c.name) + '</strong></li>' +
      '<li><span>Habits</span><strong>' + c.habits + '</strong></li>' +
      '<li><span>Goals</span><strong>' + c.goals + '</strong></li>' +
      '<li><span>Events</span><strong>' + c.events + '</strong></li>' +
      '<li><span>Days with data</span><strong>' + c.days + '</strong></li>' +
      '<li><span>Quit streaks</span><strong>' + c.streaks + '</strong></li>' +
      '<li><span>Wheel snapshots</span><strong>' + c.snapshots + '</strong></li>' +
      '<li><span>Look</span><strong>' + esc(c.look) + '</strong></li>' +
    '</ul>' +
    '<p class="muted small">Importing replaces everything in this planner. A safety snapshot of your current data is saved first.</p>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="button" class="btn primary" data-action="import-confirm">Import and replace</button></div>';
};
MODALS["import-preview"].title = "Import backup";
ACTIONS["import-confirm"] = function () {
  const d = transient.importDraft;
  if (!d) { closeModal(); return; }
  takeSnapshot(clone(state), { force: true });
  const next = normalizeState(d.data);
  next.ui.welcomeDone = true;
  next.ui.firstUsedAt = next.ui.firstUsedAt || Date.now();
  state = next;
  transient.importDraft = null;
  activeScreen = SCREEN_IDS.indexOf(state.ui.lastScreen) !== -1 ? state.ui.lastScreen : "today";
  closeModal();
  flushSave();
  render();
  showToast("Backup imported");
};

/* ---------- Safety snapshots ---------- */
ACTIONS["snapshot-restore"] = function (el) {
  const idx = +el.getAttribute("data-index");
  const snaps = readSnapshots();
  if (!snaps[idx]) { showToast("That snapshot is no longer available."); return; }
  confirmModal("Restore snapshot", "Replace your current planner with the snapshot from " + (snaps[idx].day || "an earlier day") + "? Your current data is saved as a snapshot first.", "Restore snapshot", "snapshot-restore-confirm", { index: idx });
};
ACTIONS["snapshot-restore-confirm"] = function () {
  const m = currentModal();
  const idx = m && m.data ? m.data.index : -1;
  const snaps = readSnapshots();
  const target = snaps[idx];
  if (!target || !isPlausibleState(target.data)) { popModal(); showToast("That snapshot could not be restored."); return; }
  const restored = normalizeState(target.data);
  takeSnapshot(clone(state), { force: true });
  restored.ui.welcomeDone = true;
  restored.ui.firstUsedAt = restored.ui.firstUsedAt || Date.now();
  state = restored;
  activeScreen = SCREEN_IDS.indexOf(state.ui.lastScreen) !== -1 ? state.ui.lastScreen : "today";
  closeModal();
  flushSave();
  snapshotDay = null;
  render();
  showToast("Snapshot restored");
};

/* ---------- Reset everything ---------- */
MODALS["reset-confirm"] = function () {
  return modalHead("Reset everything", "This clears your planner data in this browser. It cannot be undone.") +
    '<p class="modal-text">Type <strong>RESET</strong> to confirm. Export a backup first if you might want your data later.</p>' +
    '<label class="sr-only" for="reset-text">Type RESET to confirm</label><input id="reset-text" class="input" type="text" data-input="reset-text" placeholder="RESET" autocomplete="off" autofocus>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="button" class="btn danger" data-action="reset-confirm">Reset everything</button></div>';
};
MODALS["reset-confirm"].title = "Reset everything";
INPUT_HANDLERS["reset-text"] = function (el) { transient.resetText = el.value; };
ACTIONS["reset-everything"] = function () {
  transient.resetText = "";
  pushModal("reset-confirm");
};
ACTIONS["reset-confirm"] = function () {
  const inp = $("reset-text");
  const val = inp ? inp.value.trim() : (transient.resetText || "");
  if (val !== "RESET") { showToast('Type RESET in capital letters to confirm.'); return; }
  takeSnapshot(clone(state), { force: true });
  const fresh = defaultState();
  fresh.ui.welcomeDone = true;
  fresh.ui.firstUsedAt = Date.now();
  fresh.ui.lastScreen = "today";
  state = fresh;
  activeScreen = "today";
  transient.overlaySnapshotId = null;
  transient.goalFilters = { area: "all", status: "all", sort: "progress" };
  closeModal();
  flushSave();
  render();
  showToast("Everything was reset");
};

/* ---------- Setup code: encode, decode, validate, apply ---------- */
function utf8Encode(str) {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str);
  const bytes = [];
  const encoded = unescape(encodeURIComponent(str));
  for (let i = 0; i < encoded.length; i++) bytes.push(encoded.charCodeAt(i));
  return Uint8Array.from(bytes);
}
function utf8Decode(bytes) {
  if (typeof TextDecoder !== "undefined") return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  try { return decodeURIComponent(escape(bin)); } catch (err) { return bin; }
}
function encodeSetupCode(plan) {
  const json = JSON.stringify(plan);
  const bytes = utf8Encode(json);
  let bin = "";
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return "PLAN1:" + btoa(bin);
}
function decodeSetupCodeString(code) {
  const bin = atob(code);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return utf8Decode(bytes);
}
function parseSetupCode(input) {
  let s = String(input == null ? "" : input).trim();
  if (!s) return { ok: false, error: "Paste a setup code or raw JSON first." };
  /* Tolerate a copied code fence and surrounding quotes. */
  s = s.replace(/^```[a-zA-Z0-9_-]*\s*\n?/, "").replace(/\n?```\s*$/, "").trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  s = s.replace(/^```[a-zA-Z0-9_-]*\s*\n?/, "").replace(/\n?```\s*$/, "").trim();
  let rawText = "";
  if (/^PLAN1:/i.test(s)) {
    const b64 = s.slice(6).replace(/\s+/g, "");
    if (!b64) return { ok: false, error: "The setup code is empty after PLAN1:." };
    try { rawText = decodeSetupCodeString(b64); }
    catch (err) { return { ok: false, error: "That setup code is not valid base64. Copy it again, or ask for raw JSON." }; }
  } else if (s.startsWith("{")) {
    rawText = s;
  } else {
    return { ok: false, error: "The code should start with PLAN1: or be a JSON object starting with {." };
  }
  let raw;
  try { raw = JSON.parse(rawText); }
  catch (err) { return { ok: false, error: "The setup code did not decode to valid JSON. Check that it was copied in full." }; }
  return validateSetupPlan(raw);
}
function setupPlanSummary(plan) {
  const parts = [];
  parts.push(plan.habits.length + (plan.habits.length === 1 ? " habit" : " habits"));
  parts.push(plan.goals.length + (plan.goals.length === 1 ? " goal" : " goals"));
  parts.push(plan.routines.length + (plan.routines.length === 1 ? " routine" : " routines"));
  parts.push(plan.streaks.length + (plan.streaks.length === 1 ? " streak" : " streaks"));
  if (plan.theme) parts.push("theme: " + plan.theme);
  if (plan.mode) parts.push("mode: " + plan.mode);
  if (plan.cards.length) parts.push(plan.cards.length + " cards");
  return parts.join(", ");
}
function validateSetupPlan(raw) {
  if (!isPlainObject(raw)) return { ok: false, error: "The setup data must be a JSON object." };
  const out = { name: null, intention: null, theme: null, mode: null, targets: null, cards: [], habits: [], goals: [], routines: [], streaks: [], lifeWheel: {} };
  if (raw.name != null) {
    if (typeof raw.name !== "string") return { ok: false, error: "name must be text." };
    out.name = capStr(raw.name.trim(), 80);
  }
  if (raw.intention != null) {
    if (typeof raw.intention !== "string") return { ok: false, error: "intention must be text." };
    out.intention = capStr(raw.intention.trim(), 500);
  }
  if (raw.theme != null) {
    if (typeof raw.theme !== "string" || THEME_NAMES.indexOf(raw.theme) === -1) return { ok: false, error: "theme must be one of: " + THEME_NAMES.join(", ") + "." };
    out.theme = raw.theme;
  }
  if (raw.mode != null) {
    if (["light", "dark", "auto"].indexOf(raw.mode) === -1) return { ok: false, error: "mode must be light, dark or auto." };
    out.mode = raw.mode;
  }
  if (raw.targets != null) {
    if (!isPlainObject(raw.targets)) return { ok: false, error: "targets must be an object with water, sleep, moveMinutes and readingPages." };
    out.targets = {};
    if (raw.targets.water != null) {
      if (typeof raw.targets.water !== "number" || !isFinite(raw.targets.water)) return { ok: false, error: "targets.water must be a number." };
      out.targets.water = Math.round(clamp(raw.targets.water, 0, 30));
    }
    if (raw.targets.sleep != null) {
      if (typeof raw.targets.sleep !== "number" || !isFinite(raw.targets.sleep)) return { ok: false, error: "targets.sleep must be a number." };
      out.targets.sleep = Math.round(clamp(raw.targets.sleep, 0, 24) * 2) / 2;
    }
    if (raw.targets.moveMinutes != null) {
      if (typeof raw.targets.moveMinutes !== "number" || !isFinite(raw.targets.moveMinutes)) return { ok: false, error: "targets.moveMinutes must be a number." };
      out.targets.moveMinutes = Math.round(clamp(raw.targets.moveMinutes, 0, 600));
    }
    if (raw.targets.readingPages != null) {
      if (typeof raw.targets.readingPages !== "number" || !isFinite(raw.targets.readingPages)) return { ok: false, error: "targets.readingPages must be a number." };
      out.targets.readingPages = Math.round(clamp(raw.targets.readingPages, 0, 1000));
    }
  }
  if (raw.cards != null) {
    if (!Array.isArray(raw.cards)) return { ok: false, error: "cards must be a list of card names." };
    raw.cards.forEach(c => { if (typeof c === "string" && CARD_META[c] && out.cards.indexOf(c) === -1) out.cards.push(c); });
  }
  if (raw.habits != null) {
    if (!Array.isArray(raw.habits)) return { ok: false, error: "habits must be a list." };
    const list = raw.habits.slice(0, 30);
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (!isPlainObject(h)) return { ok: false, error: "Habit " + (i + 1) + " must be an object." };
      if (typeof h.name !== "string" || !h.name.trim()) return { ok: false, error: "Habit " + (i + 1) + " needs a name." };
      const days = h.days == null ? [0, 1, 2, 3, 4, 5, 6] : validDays(h.days, null);
      if (h.days != null && !Array.isArray(h.days)) return { ok: false, error: "Habit " + (i + 1) + " (days) must be a list of numbers 0 to 6." };
      out.habits.push({
        name: capStr(h.name.trim(), 120), emoji: capStr(typeof h.emoji === "string" ? h.emoji.trim() : "", 12) || "✨",
        days: days || [0, 1, 2, 3, 4, 5, 6], target: Math.round(clamp(typeof h.target === "number" ? h.target : 1, 1, 20)),
        why: capStr(typeof h.why === "string" ? h.why : "", 500)
      });
    }
  }
  if (raw.goals != null) {
    if (!Array.isArray(raw.goals)) return { ok: false, error: "goals must be a list." };
    const list = raw.goals.slice(0, 30);
    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      if (!isPlainObject(g)) return { ok: false, error: "Goal " + (i + 1) + " must be an object." };
      if (typeof g.title !== "string" || !g.title.trim()) return { ok: false, error: "Goal " + (i + 1) + " needs a title." };
      let area = "growth";
      if (g.area != null && g.area !== "") {
        if (typeof g.area !== "string") return { ok: false, error: "Goal " + (i + 1) + " has an invalid area." };
        const key = g.area.trim().toLowerCase();
        if (!WHEEL_NAME_TO_ID[key]) return { ok: false, error: "Goal " + (i + 1) + ' has area "' + String(g.area) + '". Use one of: Health, Mind, Career, Money, Relationships, Fun, Growth, Environment.' };
        area = WHEEL_NAME_TO_ID[key];
      }
      let targetDate = "";
      if (g.targetDate != null && g.targetDate !== "") {
        if (!validDateStr(g.targetDate)) return { ok: false, error: "Goal " + (i + 1) + " has an invalid targetDate. Use YYYY-MM-DD." };
        targetDate = isIn2027(g.targetDate) ? g.targetDate : "";
      }
      if (g.steps != null && !Array.isArray(g.steps)) return { ok: false, error: "Goal " + (i + 1) + " steps must be a list." };
      const steps = (g.steps || []).slice(0, 20).map(st => {
        if (typeof st === "string") return st.trim() ? { text: capStr(st.trim(), 120), done: false } : null;
        if (isPlainObject(st) && typeof st.text === "string" && st.text.trim()) return { text: capStr(st.text.trim(), 120), done: !!st.done };
        return null;
      }).filter(Boolean);
      out.goals.push({ title: capStr(g.title.trim(), 120), area: area, why: capStr(typeof g.why === "string" ? g.why : "", 500), targetDate: targetDate, steps: steps });
    }
  }
  if (raw.routines != null) {
    if (!Array.isArray(raw.routines)) return { ok: false, error: "routines must be a list." };
    const list = raw.routines.slice(0, 40);
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (!isPlainObject(r)) return { ok: false, error: "Routine " + (i + 1) + " must be an object." };
      if (typeof r.title !== "string" || !r.title.trim()) return { ok: false, error: "Routine " + (i + 1) + " needs a title." };
      if (r.time != null && r.time !== "" && !validTime(r.time)) return { ok: false, error: "Routine " + (i + 1) + " has an invalid time. Use HH:MM." };
      if (r.days != null && !Array.isArray(r.days)) return { ok: false, error: "Routine " + (i + 1) + " days must be a list of numbers 0 to 6." };
      out.routines.push({ title: capStr(r.title.trim(), 120), time: r.time ? normalizeTime(r.time) : "", days: validDays(r.days, [1, 2, 3, 4, 5]) });
    }
  }
  if (raw.streaks != null) {
    if (!Array.isArray(raw.streaks)) return { ok: false, error: "streaks must be a list." };
    const list = raw.streaks.slice(0, 20);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!isPlainObject(s)) return { ok: false, error: "Streak " + (i + 1) + " must be an object." };
      if (typeof s.label !== "string" || !s.label.trim()) return { ok: false, error: "Streak " + (i + 1) + " needs a label." };
      if (s.startDate != null && s.startDate !== "" && !validDateStr(s.startDate)) return { ok: false, error: "Streak " + (i + 1) + " has an invalid startDate. Use YYYY-MM-DD." };
      out.streaks.push({ label: capStr(s.label.trim(), 120), startDate: validDateStr(s.startDate) && isIn2027(s.startDate) ? s.startDate : "2027-01-01" });
    }
  }
  if (raw.lifeWheel != null) {
    if (!isPlainObject(raw.lifeWheel)) return { ok: false, error: "lifeWheel must be an object of area ratings from 1 to 10." };
    Object.keys(raw.lifeWheel).forEach(k => {
      const id = WHEEL_NAME_TO_ID[k.trim().toLowerCase()];
      if (!id) return;
      if (typeof raw.lifeWheel[k] !== "number" || !isFinite(raw.lifeWheel[k])) return;
      out.lifeWheel[id] = Math.round(clamp(raw.lifeWheel[k], 1, 10));
    });
  }
  return { ok: true, plan: out };
}
INPUT_HANDLERS["setup-code"] = function (el) {
  transient.setupCode = capStr(el.value, 200000);
  if (transient.setupError) {
    transient.setupError = null;
    const errEl = document.querySelector("#me-setup .form-error");
    if (errEl) errEl.remove();
  }
};
ACTIONS["setup-apply"] = function () {
  const ta = $("setup-code-input");
  const val = ta ? ta.value : (transient.setupCode || "");
  transient.setupCode = val;
  const res = parseSetupCode(val);
  if (!res.ok) {
    transient.setupError = res.error;
    touchState();
    const err = document.querySelector("#me-setup .form-error");
    if (err) err.textContent = res.error;
    return;
  }
  transient.setupError = null;
  transient.setupPlan = res.plan;
  transient.setupMode = "merge";
  pushModal("setup-preview");
};
MODALS["setup-preview"] = function () {
  const plan = transient.setupPlan;
  if (!plan) return modalHead("Setup preview") + '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Close</button></div>';
  const mode = transient.setupMode || "merge";
  let details = "";
  if (plan.habits.length) details += '<p class="small"><strong>Habits:</strong> ' + plan.habits.map(h => esc(h.emoji + " " + h.name)).join(", ") + '</p>';
  if (plan.goals.length) details += '<p class="small"><strong>Goals:</strong> ' + plan.goals.map(g => esc(g.title)).join(", ") + '</p>';
  if (plan.routines.length) details += '<p class="small"><strong>Routines:</strong> ' + plan.routines.map(r => esc(r.title + (r.time ? " " + r.time : ""))).join(", ") + '</p>';
  if (plan.streaks.length) details += '<p class="small"><strong>Streaks:</strong> ' + plan.streaks.map(s => esc(s.label)).join(", ") + '</p>';
  if (plan.name) details += '<p class="small"><strong>Name:</strong> ' + esc(plan.name) + '</p>';
  if (plan.intention) details += '<p class="small"><strong>Intention:</strong> ' + esc(plan.intention) + '</p>';
  return modalHead("Setup preview", "Check your plan, then choose how to apply it.") +
    '<div class="setup-summary card-inset"><strong>' + esc(setupPlanSummary(plan)) + '</strong></div>' +
    details +
    '<div class="field-label">How should this be applied?</div>' +
    '<div class="segmented full" role="group" aria-label="Apply mode">' +
      '<button type="button" class="seg-btn' + (mode === "merge" ? " on" : "") + '" data-action="setup-mode" data-mode="merge" aria-pressed="' + (mode === "merge" ? "true" : "false") + '">Merge with my data</button>' +
      '<button type="button" class="seg-btn' + (mode === "replace" ? " on" : "") + '" data-action="setup-mode" data-mode="replace" aria-pressed="' + (mode === "replace" ? "true" : "false") + '">Replace everything</button>' +
    '</div>' +
    '<p class="muted small">' + (mode === "merge" ? "Adds the new habits, goals, routines and streaks to what you already have." : "Clears your current planner data and applies only this plan. A safety snapshot is saved first.") + '</p>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="button" class="btn primary" data-action="setup-confirm">' + icon("check", 16) + 'Confirm and apply</button></div>';
};
MODALS["setup-preview"].title = "Setup preview";
ACTIONS["setup-mode"] = function (el) {
  transient.setupMode = el.getAttribute("data-mode");
  renderModal();
};
function applyPlanToState(s, plan, resetData) {
  if (plan.name != null) s.profile.name = capStr(plan.name, 80);
  if (plan.intention != null) s.profile.intention = capStr(plan.intention, 500);
  if (plan.theme) { s.ui.look = plan.theme; s.ui.custom = null; }
  if (plan.mode) s.ui.mode = plan.mode;
  if (plan.targets) {
    ["water", "sleep", "moveMinutes", "readingPages"].forEach(k => { if (plan.targets[k] != null) s.targets[k] = plan.targets[k]; });
  }
  if (plan.cards.length) {
    const order = plan.cards.slice();
    ALL_CARD_IDS.forEach(id => { if (order.indexOf(id) === -1) order.push(id); });
    s.ui.cardOrder = order;
    s.ui.hiddenCards = [];
  }
  plan.habits.forEach((h, i) => {
    if (!h.name) return;
    s.habits.push(normalizeHabit({
      name: h.name, emoji: h.emoji || "✨", days: h.days, target: h.target, why: h.why,
      color: PALETTE[(s.habits.length + i) % PALETTE.length], createdAt: "2027-01-01", sample: false, archived: false
    }));
  });
  plan.goals.forEach(g => {
    s.goals.push(normalizeGoal({
      title: g.title, area: g.area, why: g.why, targetDate: g.targetDate,
      status: "active", steps: g.steps.map(st => ({ id: uid("st"), text: st.text, done: !!st.done })),
      createdAt: Date.now(), sample: false
    }));
  });
  const usedHabitNames = {};
  s.habits.forEach(h => { usedHabitNames[h.name.toLowerCase()] = true; });
  plan.routines.forEach((r, i) => {
    if (!r.title) return;
    const days = r.days && r.days.length ? r.days.slice().sort() : [1, 2, 3, 4, 5];
    /* Anchor at the first matching weekday in 2027. */
    let anchor = YEAR + "-01-01";
    for (let d = 0; d < 7; d++) {
      const cand = addDays(YEAR + "-01-01", d);
      if (days.indexOf(weekday(cand)) !== -1) { anchor = cand; break; }
    }
    const ev = normalizeEvent({
      title: r.title, date: anchor, start: r.time || "", end: "", allDay: !r.time,
      color: PALETTE[(state.events.length + i) % PALETTE.length],
      repeat: { freq: "weekly", interval: 1, byDay: days }, notes: "", exdates: [], sample: false
    });
    if (ev) s.events.push(ev);
  });
  plan.streaks.forEach(q => {
    if (!q.label) return;
    s.quitStreaks.push({ id: uid("q"), label: q.label, startDate: q.startDate || "2027-01-01", sample: false });
  });
  Object.keys(plan.lifeWheel).forEach(id => {
    if (WHEEL_AREA_IDS.indexOf(id) !== -1) s.wheel.values[id] = plan.lifeWheel[id];
  });
}
ACTIONS["setup-confirm"] = function () {
  const plan = transient.setupPlan;
  if (!plan) { closeModal(); return; }
  const mode = transient.setupMode || "merge";
  takeSnapshot(clone(state), { force: true });
  if (mode === "replace") {
    const fresh = defaultState();
    fresh.ui.welcomeDone = true;
    fresh.ui.firstUsedAt = state.ui.firstUsedAt || Date.now();
    fresh.ui.reduceMotion = state.ui.reduceMotion;
    fresh.ui.weekStart = state.ui.weekStart;
    fresh.ui.time24 = state.ui.time24;
    fresh.ui.showCompleted = state.ui.showCompleted;
    applyPlanToState(fresh, plan, true);
    state = fresh;
  } else {
    applyPlanToState(state, plan, false);
  }
  transient.setupPlan = null;
  transient.setupCode = "";
  transient.setupError = null;
  activeScreen = SCREEN_IDS.indexOf(state.ui.lastScreen) !== -1 ? state.ui.lastScreen : "today";
  closeModal();
  flushSave();
  render();
  showToast("Setup applied");
};
ACTIONS["copy-setup-prompt"] = function () {
  const text = SETUP_PROMPT;
  const done = function () { showToast("Setup prompt copied"); };
  const fail = function () {
    /* Fallback: select a temporary textarea so the user can copy manually. */
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      if (ok) done(); else showToast("Could not copy automatically. Select the prompt from SETUP_PROMPT.txt instead.");
    } catch (err) { showToast("Could not copy automatically."); }
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else fail();
  } catch (err) { fail(); }
};
