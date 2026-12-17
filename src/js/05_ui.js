/* ==========================================================================
   UI INFRASTRUCTURE: THEME, TOASTS, MODALS, CONFETTI, RENDER PIPELINE
   ========================================================================== */
const SCREEN_RENDERERS = {};
const CARD_RENDERERS = {};
const MODALS = {};
const AFTER_RENDER = [];
let _toastSeq = 0;
let _modalCleanup = null;

function $(id) { return document.getElementById(id); }
function onAfterRender(fn) { AFTER_RENDER.push(fn); }

/* ---------- Theme ---------- */
function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function relLum(hex) {
  const c = hexToRgb(hex);
  if (!c) return 0;
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
function contrastRatio(a, b) {
  const la = relLum(a), lb = relLum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function rgba(hex, a) {
  const c = hexToRgb(hex);
  return c ? "rgba(" + c.r + "," + c.g + "," + c.b + "," + a + ")" : hex;
}
function bestOn(bg) {
  const dark = "#0B0D12", light = "#FFFFFF";
  return contrastRatio(dark, bg) >= contrastRatio(light, bg) ? dark : light;
}
function applyTheme() {
  const root = document.documentElement;
  const look = (state.ui.look || "Midnight").toLowerCase();
  const mode = currentEffectiveMode();
  root.dataset.theme = look;
  root.dataset.mode = mode;
  root.classList.toggle("reduce-motion", prefersReducedMotion());
  /* Clear custom inline tokens first */
  const customKeys = ["--bg", "--bg-2", "--surface", "--surface-strong", "--border", "--text", "--text-dim", "--text-faint", "--accent", "--accent-2", "--accent-ink", "--on-accent", "--glow-color", "--radius", "--blur", "--glow", "--blob-1", "--blob-2", "--blob-3"];
  customKeys.forEach(k => root.style.removeProperty(k));
  const c = state.ui.custom;
  if (c) {
    if (c.bg) { root.style.setProperty("--bg", c.bg); root.style.setProperty("--bg-2", c.bg); }
    if (c.surface) { root.style.setProperty("--surface", rgba(c.surface, 0.72)); root.style.setProperty("--surface-strong", rgba(c.surface, 0.94)); }
    if (c.text) { root.style.setProperty("--text", c.text); root.style.setProperty("--accent-ink", c.accent || c.text); }
    if (c.accent) {
      root.style.setProperty("--accent", c.accent);
      root.style.setProperty("--accent-ink", c.accent);
      root.style.setProperty("--on-accent", bestOn(c.accent));
      root.style.setProperty("--glow-color", rgba(c.accent, 0.35));
      root.style.setProperty("--blob-1", rgba(c.accent, 0.26));
    }
    if (c.accent2) {
      root.style.setProperty("--accent-2", c.accent2);
      root.style.setProperty("--blob-2", rgba(c.accent2, 0.22));
    }
    root.style.setProperty("--blur", c.blur + "px");
    root.style.setProperty("--radius", c.radius + "px");
    root.style.setProperty("--glow", String(c.glow));
    if (c.bg) root.style.setProperty("--blob-3", rgba(c.accent2 || c.accent || "#7C8CFF", 0.14));
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim() || "#0B1020");
}

/* ---------- Toast (with optional Undo) ---------- */
function showToast(message, opts) {
  opts = opts || {};
  const root = $("toasts");
  if (!root) return;
  const id = "toast_" + (++_toastSeq);
  const el = document.createElement("div");
  el.className = "toast";
  el.id = id;
  el.setAttribute("role", "status");
  const msg = document.createElement("span");
  msg.className = "toast-msg";
  msg.textContent = message;
  el.appendChild(msg);
  if (typeof opts.undo === "function") {
    const btn = document.createElement("button");
    btn.className = "toast-undo";
    btn.type = "button";
    btn.textContent = "Undo";
    btn.addEventListener("click", function () {
      try { opts.undo(); } catch (err) { console.error(err); }
      el.remove();
    });
    el.appendChild(btn);
  }
  root.appendChild(el);
  while (root.children.length > 3) root.removeChild(root.firstChild);
  setTimeout(function () {
    el.classList.add("toast-out");
    setTimeout(function () { el.remove(); }, 220);
  }, opts.duration || 3000);
}

/* ---------- Modal infrastructure ---------- */
function openModal(name, data) {
  transient.modalStack = [{ name: name, data: data || {} }];
  renderModal();
}
function pushModal(name, data) {
  transient.modalStack.push({ name: name, data: data || {} });
  renderModal();
}
function popModal() {
  transient.modalStack.pop();
  renderModal();
}
function closeModal() {
  transient.modalStack = [];
  if (_modalCleanup) { try { _modalCleanup(); } catch (err) { /* ignore */ } _modalCleanup = null; }
  renderModal();
}
function currentModal() {
  return transient.modalStack.length ? transient.modalStack[transient.modalStack.length - 1] : null;
}
function renderModal() {
  const root = $("modal-root");
  if (!root) return;
  const m = currentModal();
  if (!m) {
    if (root.innerHTML !== "") {
      root.innerHTML = "";
      document.body.classList.remove("modal-open");
      if (transient.lastFocus && typeof transient.lastFocus.focus === "function") {
        try { transient.lastFocus.focus(); } catch (err) { /* ignore */ }
      }
      transient.lastFocus = null;
    }
    return;
  }
  if (!transient.lastFocus) transient.lastFocus = document.activeElement;
  const def = MODALS[m.name];
  if (!def) { transient.modalStack = []; return; }
  const inner = def(m.data) || "<!-- modal -->";
  root.innerHTML = '<div class="modal-backdrop" data-action="modal-backdrop"><div class="modal glass" role="dialog" aria-modal="true" aria-label="' + esc(def.title || "Dialog") + '">' + inner + '</div></div>';
  document.body.classList.add("modal-open");
  if (typeof def.after === "function") { try { def.after(m.data); } catch (err) { console.error(err); } }
  const focusEl = root.querySelector("[autofocus], input:not([type=hidden]), textarea, select, button.modal-focus, button");
  if (focusEl) { try { focusEl.focus(); if (focusEl.dataset && focusEl.dataset.focusEnd !== undefined && focusEl.setSelectionRange) focusEl.setSelectionRange(focusEl.value.length, focusEl.value.length); } catch (err) { /* ignore */ } }
}
function modalHead(title, sub) {
  return '<div class="modal-head"><div><h2 class="modal-title">' + esc(title) + '</h2>' + (sub ? '<p class="modal-sub">' + esc(sub) + '</p>' : "") + '</div><button type="button" class="icon-btn" data-action="modal-close" aria-label="Close dialog">' + icon("x") + '</button></div>';
}
function confirmModal(title, message, confirmLabel, actionName, extraData) {
  const d = Object.assign({ title: title, message: message, confirmLabel: confirmLabel || "Confirm", actionName: actionName }, extraData || {});
  pushModal("confirm", d);
}
MODALS.confirm = function (d) {
  return modalHead(d.title || "Are you sure?") +
    '<p class="modal-text">' + esc(d.message || "") + '</p>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button>' +
    '<button type="button" class="btn primary" data-action="confirm-go">' + esc(d.confirmLabel || "Confirm") + '</button></div>';
};


/* ---------- Reduced motion / confetti ---------- */
function burstConfetti() {
  if (prefersReducedMotion()) return;
  const canvas = document.createElement("canvas");
  canvas.className = "confetti-canvas";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) { canvas.remove(); return; }
  const colors = ["#7C8CFF", "#22D3EE", "#4ADE80", "#FBBF24", "#FB7185", "#F472B6", "#A78BFA", "#94A3B8"];
  const parts = [];
  for (let i = 0; i < 42; i++) {
    const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.7;
    const speed = 5 + Math.random() * 7;
    parts.push({
      x: canvas.width / 2 + (Math.random() - 0.5) * 80, y: canvas.height * 0.42,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: 5 + Math.random() * 5, color: colors[i % colors.length],
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, life: 1
    });
  }
  const start = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - start) / 1200);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.vx *= 0.99; p.rot += p.vr;
      const alpha = Math.max(0, 1 - t * t);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    });
    if (t < 1) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}

/* ---------- Saved indicator and storage banner ---------- */
function updateSavedIndicator() {
  const el = $("saved-indicator");
  if (!el) return;
  if (storageBlocked) { el.textContent = "Not saving"; return; }
  if (state && state.ui.lastSavedAt) el.textContent = "Saved " + formatClockShort(state.ui.lastSavedAt);
  else el.textContent = "Saved";
}
function formatClockShort(ts) {
  try {
    const d = new Date(ts);
    let h = d.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
    return h + ":" + pad2(d.getMinutes()) + " " + ap;
  } catch (err) { return ""; }
}
function updateStorageBanner() {
  const el = $("storage-banner");
  if (!el) return;
  if (storageBlocked) {
    el.hidden = false;
    el.innerHTML = icon("alert", 18) + '<span>Your browser is blocking saving. Export a backup to keep your data.</span><button type="button" class="btn small ghost" data-action="export-backup">Export backup</button>';
  } else {
    el.hidden = true;
    el.innerHTML = "";
  }
}

/* ---------- Global render pipeline ---------- */
function render() {
  if (!state) return;
  applyTheme();
  const app = $("app");
  if (!app) return;
  const screenDef = SCREENS.find(s => s.id === activeScreen) || SCREENS[0];
  const renderer = SCREEN_RENDERERS[screenDef.id];
  const content = renderer ? renderer() : "";
  const days = currentWeekDays();
  const dayPct = completionPct(todayViewDate());
  app.innerHTML =
    '<a class="skip-link" href="#screen">Skip to content</a>' +
    '<aside class="sidebar glass" aria-label="Main navigation">' +
      '<div class="brand">' + logoTemplate() + '<span class="brand-name">' + esc(APP_TITLE) + '</span></div>' +
      '<nav class="nav" aria-label="Screens">' + SCREENS.map(s =>
        '<a href="#' + s.id + '" data-action="go-screen" data-screen="' + s.id + '" class="nav-item' + (s.id === activeScreen ? ' active' : "") + '"' + (s.id === activeScreen ? ' aria-current="page"' : "") + '>' + icon(s.icon) + '<span>' + esc(s.label) + '</span></a>'
      ).join("") + '</nav>' +
      '<div class="sidebar-foot">' +
        '<div class="mini-ring" role="img" aria-label="Day progress ' + dayPct + ' percent">' +
          '<svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="18" class="ring-track"/><circle cx="22" cy="22" r="18" class="ring-fill" stroke-dasharray="' + (2 * Math.PI * 18).toFixed(1) + '" stroke-dashoffset="' + (2 * Math.PI * 18 * (1 - dayPct / 100)).toFixed(1) + '"/></svg>' +
          '<span class="mini-ring-num">' + dayPct + '%</span>' +
        '</div>' +
        '<div class="sidebar-day"><span class="caption">Day ' + dayOfYear(clampPlanDate(todayViewDate())) + ' of ' + TOTAL_DAYS + '</span><span class="saved-indicator" id="saved-indicator" aria-live="polite"></span></div>' +
      '</div>' +
    '</aside>' +
    '<div class="main">' +
      '<header class="topbar glass">' +
        '<div class="topbar-title"><h1 class="topbar-screen">' + esc(screenDef.label) + '</h1>' +
          '<button type="button" class="icon-btn search-trigger" data-action="open-palette" aria-label="Search and commands">' + icon("search") + '<span class="search-hint">Search <kbd>⌘K</kbd></span></button>' +
        '</div>' +
        '<div class="topbar-actions">' +
          '<button type="button" class="btn ghost" data-action="open-clear-head">' + icon("sparkles", 18) + '<span>Clear your head</span></button>' +
          '<button type="button" class="icon-btn" data-action="open-shortcuts" aria-label="Keyboard shortcuts">' + icon("command") + '</button>' +
        '</div>' +
      '</header>' +
      (loadNotice ? '<div class="banner warning" role="status">' + icon("info", 18) + '<span>' + esc(loadNotice) + '</span><button type="button" class="btn small ghost" data-action="dismiss-load-notice">Dismiss</button></div>' : "") +
      '<div class="banner danger" id="storage-banner" role="alert" hidden></div>' +
      '<main id="screen" class="screen screen-' + screenDef.id + '" tabindex="-1">' + content + '</main>' +
    '</div>' +
    '<nav class="tabbar glass" aria-label="Screens">' + SCREENS.map(s =>
      '<a href="#' + s.id + '" data-action="go-screen" data-screen="' + s.id + '"' + (s.id === activeScreen ? ' class="tab-item active" aria-current="page"' : ' class="tab-item"') + '>' + icon(s.icon) + '<span>' + esc(s.label.replace("Life Wheel", "Wheel")) + '</span></a>'
    ).join("") + '</nav>';
  document.title = APP_TITLE;
  updateStorageBanner();
  updateSavedIndicator();
  renderModal();
  if (typeof window.markCountUp === "function") window.markCountUp();
  AFTER_RENDER.forEach(fn => { try { fn(); } catch (err) { console.error(err); } });
}

/* Render only the modal (keeps screen DOM untouched) */
function renderScreenOnly() {
  const app = $("app");
  if (!app || !state) return;
  /* Re-render everything, then keep modal state */
  render();
}

function todayViewDate() {
  return state.ui.selectedDate || defaultSelectedDate();
}
function streakBaseDate() {
  const t = realTodayStr();
  if (isIn2027(t)) return t;
  return virtualToday();
}
function goScreen(id) {
  if (SCREEN_IDS.indexOf(id) === -1) id = "today";
  activeScreen = id;
  state.ui.lastScreen = id;
  if (location.hash !== "#" + id) {
    try { history.replaceState(null, "", "#" + id); } catch (err) { location.hash = "#" + id; }
  }
  scheduleSave();
  render();
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}
function setSelectedDate(ds) {
  ds = clampPlanDate(ds);
  state.ui.selectedDate = ds;
  scheduleSave();
  render();
}
function touchState() {
  scheduleSave();
  render();
}
function autosizeTextareas() {
  const list = document.querySelectorAll("textarea.autosize");
  list.forEach(t => {
    t.style.height = "auto";
    t.style.height = Math.max(48, t.scrollHeight + 2) + "px";
  });
}
onAfterRender(autosizeTextareas);

/* ---------- Event delegation ---------- */
const ACTIONS = {};
/* The confirm dialog button calls the action named when the dialog was opened. */
ACTIONS["confirm-go"] = function (el) {
  const m = currentModal();
  if (!m || !m.data || !m.data.actionName) { closeModal(); return; }
  const fn = ACTIONS[m.data.actionName];
  if (typeof fn === "function") fn(el);
};
const INPUT_HANDLERS = {};
const CHANGE_HANDLERS = {};
const ENTER_HANDLERS = {};
const KEY_HANDLERS = {};
let _enterHandler = null;
let _inputHandler = null;
let _changeHandler = null;

document.addEventListener("click", function (e) {
  if (e.target.closest && e.target.closest("[data-drag-handle]")) return;
  const t = e.target.closest ? e.target.closest("[data-action]") : null;
  if (!t) return;
  const action = t.getAttribute("data-action");
  if (action === "modal-backdrop" && e.target !== t) return;
  /* Links with hash routing also handle themselves */
  const fn = ACTIONS[action];
  if (!fn) return;
  if (t.tagName === "A" && action === "go-screen") e.preventDefault();
  if (t.tagName === "A" && t.getAttribute("href") && !t.hasAttribute("data-action-noprevent")) e.preventDefault();
  if (t.tagName === "BUTTON" && t.type !== "submit") e.preventDefault();
  try { fn(t, e); } catch (err) { console.error(err); showToast("Something went wrong. Your data is safe."); }
}, false);

document.addEventListener("input", function (e) {
  const t = e.target;
  if (!t || !t.getAttribute) return;
  const name = t.getAttribute("data-input");
  if (name) {
    const fn = INPUT_HANDLERS[name];
    if (fn) {
      try { fn(t, e); } catch (err) { console.error(err); }
      return;
    }
  }
  const modal = currentModal();
  if (modal && modal.data && modal.data.onInput && typeof modal.data.onInput === "function") {
    try { modal.data.onInput(t, e); } catch (err) { console.error(err); }
  }
}, false);

document.addEventListener("change", function (e) {
  const t = e.target;
  if (!t || !t.getAttribute) return;
  const name = t.getAttribute("data-change");
  if (name) {
    const fn = CHANGE_HANDLERS[name];
    if (fn) {
      try { fn(t, e); } catch (err) { console.error(err); }
      return;
    }
  }
  const modal = currentModal();
  if (modal && modal.data && modal.data.onChange && typeof modal.data.onChange === "function") {
    try { modal.data.onChange(t, e); } catch (err) { console.error(err); }
  }
}, false);

document.addEventListener("keydown", function (e) {
  const t = e.target;
  const inField = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || (t.isContentEditable));
  /* Modal handling first */
  const m = currentModal();
  if (m) {
    if (e.key === "Escape") { e.preventDefault(); const def = MODALS[m.name]; if (def && def.escape === false) return; closeModal(); return; }
    if (e.key === "Tab") {
      const root = $("modal-root");
      if (root) {
        const focusables = Array.prototype.slice.call(root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(el => !el.disabled && el.offsetParent !== null);
        if (focusables.length) {
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }
    }
    const enterName = t && t.getAttribute && t.getAttribute("data-enter");
    if (e.key === "Enter" && enterName && ENTER_HANDLERS[enterName]) {
      e.preventDefault();
      try { ENTER_HANDLERS[enterName](t, e); } catch (err) { console.error(err); }
      return;
    }
    return;
  }
  /* Global shortcuts */
  if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
    e.preventDefault();
    openPalette();
    return;
  }
  if (inField) {
    const enterName = t.getAttribute && t.getAttribute("data-enter");
    if (e.key === "Enter" && !e.shiftKey && enterName && ENTER_HANDLERS[enterName]) {
      e.preventDefault();
      try { ENTER_HANDLERS[enterName](t, e); } catch (err) { console.error(err); }
    }
    if (e.key === "Escape" && t.blur) { t.blur(); }
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (transient.gotoPrefix) {
    const map = { t: "today", w: "week", h: "habits", g: "goals", y: "year", l: "wheel", m: "me" };
    transient.gotoPrefix = false;
    clearTimeout(transient.gotoTimer);
    const target = map[String(e.key).toLowerCase()];
    if (target) { e.preventDefault(); goScreen(target); return; }
  }
  if (e.key === "g" || e.key === "G") {
    transient.gotoPrefix = true;
    clearTimeout(transient.gotoTimer);
    transient.gotoTimer = setTimeout(function () { transient.gotoPrefix = false; }, 1400);
    return;
  }
  if (e.key === "n" || e.key === "N") {
    e.preventDefault();
    if (activeScreen === "week") {
      const inp = $("week-smart-input");
      if (inp) inp.focus();
    } else {
      openPalette("add");
    }
    return;
  }
  if (e.key === "?") { e.preventDefault(); openModal("shortcuts"); return; }
  if (e.key === "[") {
    e.preventDefault();
    if (activeScreen === "today") setSelectedDate(addDays(todayViewDate(), -1));
    else if (activeScreen === "week") weekShift(-1);
    return;
  }
  if (e.key === "]") {
    e.preventDefault();
    if (activeScreen === "today") setSelectedDate(addDays(todayViewDate(), 1));
    else if (activeScreen === "week") weekShift(1);
    return;
  }
  if (e.key === "t" || e.key === "T") {
    e.preventDefault();
    jumpToTodayAction();
    return;
  }
}, false);

/* ---------- Drag & drop (delegated) ---------- */
document.addEventListener("dragstart", function (e) {
  const t = e.target.closest ? e.target.closest("[data-drag]") : null;
  if (!t) return;
  const kind = t.getAttribute("data-drag");
  if (kind === "event") {
    transient.dragEvent = { id: t.getAttribute("data-id"), date: t.getAttribute("data-date") };
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", t.getAttribute("data-id")); } catch (err) { /* ignore */ }
    t.classList.add("dragging");
  } else if (kind === "task") {
    transient.dragTaskId = t.getAttribute("data-id");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", t.getAttribute("data-id")); } catch (err) { /* ignore */ }
    t.classList.add("dragging");
  }
});
document.addEventListener("dragend", function (e) {
  const t = e.target.closest ? e.target.closest("[data-drag]") : null;
  if (t) t.classList.remove("dragging");
  document.querySelectorAll(".drop-target").forEach(el => el.classList.remove("drop-target"));
  transient.dragEvent = null; transient.dragTaskId = null;
});
document.addEventListener("dragover", function (e) {
  if (!transient.dragEvent && !transient.dragTaskId) return;
  const col = e.target.closest ? e.target.closest("[data-drop-day]") : null;
  const taskList = e.target.closest ? e.target.closest("[data-drop-task]") : null;
  if (col && transient.dragEvent) { e.preventDefault(); col.classList.add("drop-target"); }
  if (taskList && transient.dragTaskId) { e.preventDefault(); taskList.classList.add("drop-target"); }
});
document.addEventListener("dragleave", function (e) {
  const col = e.target.closest ? e.target.closest(".drop-target") : null;
  if (col && (!e.relatedTarget || !col.contains(e.relatedTarget))) col.classList.remove("drop-target");
});
document.addEventListener("drop", function (e) {
  const col = e.target.closest ? e.target.closest("[data-drop-day]") : null;
  if (col && transient.dragEvent) {
    e.preventDefault();
    col.classList.remove("drop-target");
    const id = transient.dragEvent.id, fromDate = transient.dragEvent.date, toDate = col.getAttribute("data-drop-day");
    transient.dragEvent = null;
    if (typeof window.dropEventOnDay === "function") window.dropEventOnDay(id, fromDate, toDate);
    return;
  }
  const taskList = e.target.closest ? e.target.closest("[data-drop-task]") : null;
  if (taskList && transient.dragTaskId) {
    e.preventDefault();
    taskList.classList.remove("drop-target");
    const dragged = transient.dragTaskId;
    transient.dragTaskId = null;
    const row = e.target.closest ? e.target.closest("[data-task-id]") : null;
    const targetId = row ? row.getAttribute("data-task-id") : null;
    if (typeof window.dropTaskOnTask === "function") window.dropTaskOnTask(dragged, targetId, taskList.getAttribute("data-drop-task"));
  }
});
