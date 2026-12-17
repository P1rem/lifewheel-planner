/* ==========================================================================
   LIFE WHEEL SCREEN
   ========================================================================== */
const RADAR = { cx: 190, cy: 165, R: 112, labelR: 136 };
function radarPolygonPoints(values, ids) {
  const pts = [];
  ids.forEach((id, i) => {
    const angle = (-Math.PI / 2) + i * (2 * Math.PI / ids.length);
    const v = clamp(values[id] == null ? 1 : values[id], 0, 10);
    const r = RADAR.R * (v / 10);
    pts.push((RADAR.cx + Math.cos(angle) * r).toFixed(1) + "," + (RADAR.cy + Math.sin(angle) * r).toFixed(1));
  });
  return pts.join(" ");
}
function radarSvgInner() {
  const ids = state.wheel.areas.map(a => a.id);
  const n = ids.length;
  const vals = state.wheel.values;
  let html = '<defs><radialGradient id="wheelFill" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="var(--accent)" stop-opacity=".45"/><stop offset="1" stop-color="var(--accent-2)" stop-opacity=".22"/></radialGradient><filter id="vertexGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  [0.25, 0.5, 0.75, 1].forEach(f => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const angle = (-Math.PI / 2) + i * (2 * Math.PI / n);
      pts.push((RADAR.cx + Math.cos(angle) * RADAR.R * f).toFixed(1) + "," + (RADAR.cy + Math.sin(angle) * RADAR.R * f).toFixed(1));
    }
    html += '<polygon points="' + pts.join(" ") + '" class="radar-ring"' + (f === 1 ? ' stroke-width="1.5"' : "") + '/>';
  });
  for (let i = 0; i < n; i++) {
    const angle = (-Math.PI / 2) + i * (2 * Math.PI / n);
    html += '<line x1="' + RADAR.cx + '" y1="' + RADAR.cy + '" x2="' + (RADAR.cx + Math.cos(angle) * RADAR.R).toFixed(1) + '" y2="' + (RADAR.cy + Math.sin(angle) * RADAR.R).toFixed(1) + '" class="radar-spoke"/>';
  }
  const over = wheelOverlaySnapshot();
  if (over) {
    html += '<polygon points="' + radarPolygonPoints(over.values, ids) + '" class="radar-overlay"/>';
  }
  html += '<polygon points="' + radarPolygonPoints(vals, ids) + '" class="radar-poly" fill="url(#wheelFill)"/>';
  ids.forEach((id, i) => {
    const angle = (-Math.PI / 2) + i * (2 * Math.PI / n);
    const v = clamp(vals[id] || 1, 0, 10);
    const r = RADAR.R * (v / 10);
    const x = RADAR.cx + Math.cos(angle) * r, y = RADAR.cy + Math.sin(angle) * r;
    html += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5" class="radar-vertex" filter="url(#vertexGlow)"/>';
    const lr = RADAR.labelR + (i % 2 === 0 && n === 8 && (i === 0 || i === 4) ? 2 : 0);
    const lx = RADAR.cx + Math.cos(angle) * lr, ly = RADAR.cy + Math.sin(angle) * lr;
    const anchor = Math.abs(Math.cos(angle)) < 0.2 ? "middle" : (Math.cos(angle) > 0 ? "start" : "end");
    const name = state.wheel.areas[i].name;
    html += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="' + anchor + '" class="radar-label">' + esc(name.length > 14 ? name.slice(0, 13) + "…" : name) + ' <tspan class="radar-label-val">' + (vals[id] || 1) + '</tspan></text>';
  });
  return html;
}
function wheelLowestHtml() {
  const lowest = wheelLowestAreas();
  const first = lowest[0];
  return '<div class="lowest-row">' +
    '<div><span class="caption">Start here</span><p class="lowest-name">' + esc(first.name) + ' <span class="pill tiny">' + first.value + ' / 10</span></p>' +
    '<p class="muted small">Also low: ' + esc(lowest[1].name) + ' (' + lowest[1].value + ')</p></div>' +
    '<button type="button" class="btn primary small" data-action="wheel-create-goal" data-area="' + esc(first.id) + '">' + icon("target", 15) + 'Create a goal for this area</button>' +
  '</div>';
}
function renderWheel() {
  const over = wheelOverlaySnapshot();
  let html = '<header class="screen-head"><div><p class="caption">Life Wheel</p><h2 class="display-sm">How balanced does life feel?</h2></div></header>';
  html += '<div class="wheel-layout">' +
    '<section class="card glass radar-card"><div class="card-head"><h3 class="card-title">' + icon("radar", 18) + '<span>Balance</span></h3>' +
      (over ? '<span class="pill tiny overlay-pill">Comparing with ' + esc(fmtShort(over.date)) + ' <button type="button" class="chip-link" data-action="wheel-overlay-clear">Stop</button></span>' : "") +
    '</div>' +
      '<div class="radar-wrap" id="radar-svg-wrap"><svg viewBox="0 0 380 330" class="radar-svg" role="img" aria-label="Life wheel radar chart">' + radarSvgInner() + '</svg></div>' +
      '<div id="wheel-lowest">' + wheelLowestHtml() + '</div>' +
    '</section>' +
    '<section class="card glass wheel-controls"><div class="card-head"><h3 class="card-title">' + icon("settings", 18) + '<span>Rate each area</span></h3><span class="muted small">1 – 10</span></div>' +
      '<div class="wheel-area-list">' + state.wheel.areas.map((a, i) => {
        const base = WHEEL_AREAS.find(x => x.id === a.id) || WHEEL_AREAS[0];
        const v = state.wheel.values[a.id] || 1;
        let deltaHtml = "";
        if (over) {
          const d = v - (over.values[a.id] || 1);
          const cls = d > 0 ? "up" : (d < 0 ? "down" : "same");
          deltaHtml = '<span class="wheel-delta ' + cls + '" title="Change since ' + esc(fmtShort(over.date)) + '">' + (d > 0 ? "+" + d : d) + '</span>';
        }
        return '<div class="wheel-area-row" data-area-row="' + esc(a.id) + '">' +
          '<div class="wheel-area-top"><span class="area-dot" style="background:' + esc(base.color) + '"></span>' +
            '<input type="text" class="area-name-input" data-change="wheel-name" data-id="' + esc(a.id) + '" value="' + esc(a.name) + '" maxlength="40" aria-label="Area name ' + (i + 1) + '">' +
            '<span class="wheel-area-val" id="wheel-val-' + esc(a.id) + '">' + v + '</span>' + deltaHtml +
          '</div>' +
          '<input type="range" class="slider" min="1" max="10" step="1" value="' + v + '" data-input="wheel-slider" data-id="' + esc(a.id) + '" aria-label="' + esc(a.name) + ' rating">' +
        '</div>';
      }).join("") + '</div>' +
    '</section>' +
  '</div>';
  /* Snapshots */
  const snaps = state.wheel.snapshots.slice().sort((a, b) => b.at - a.at);
  html += '<section class="card glass wheel-snapshots"><div class="card-head"><h3 class="card-title">' + icon("calendar", 18) + '<span>Snapshots</span></h3><span class="muted small">Track how your balance changes</span></div>' +
    '<div class="snap-save-row"><input type="text" class="input" id="wheel-note-input" data-input="wheel-note" maxlength="500" placeholder="Optional note, e.g. start of the year" value="' + esc(transient.wheelNote || "") + '" aria-label="Snapshot note" autocomplete="off"><button type="button" class="btn primary" data-action="wheel-snapshot-save">' + icon("plus", 16) + 'Save snapshot</button></div>';
  if (!snaps.length) {
    html += emptyState("chart", "No snapshots yet. Save one now, then again in a month.", "");
  } else {
    html += '<ul class="snap-list">' + snaps.map(sn => {
      const active = transient.overlaySnapshotId === sn.id;
      const lowest = state.wheel.areas.map(a => ({ name: a.name, v: sn.values[a.id] || 1 })).sort((a, b) => a.v - b.v)[0];
      return '<li class="snap-item' + (active ? " active" : "") + '"><div class="snap-info"><strong>' + esc(fmtNumDate(sn.date)) + '</strong><span class="muted small">' + (sn.note ? esc(sn.note) : "No note") + ' · lowest: ' + esc(lowest.name) + " " + lowest.v + '</span></div>' +
        '<div class="snap-actions"><button type="button" class="btn small' + (active ? " primary" : "") + '" data-action="wheel-overlay" data-id="' + esc(sn.id) + '">' + (active ? "Comparing" : "Overlay") + '</button>' +
        '<button type="button" class="icon-btn small" data-action="wheel-snapshot-delete" data-id="' + esc(sn.id) + '" aria-label="Delete snapshot">' + icon("trash", 15) + '</button></div></li>';
    }).join("") + '</ul>';
  }
  html += '</section>';
  return html;
}
SCREEN_RENDERERS.wheel = renderWheel;

function refreshWheelDynamic() {
  const wrap = $("radar-svg-wrap");
  if (wrap) {
    wrap.innerHTML = '<svg viewBox="0 0 380 330" class="radar-svg radar-anim" role="img" aria-label="Life wheel radar chart">' + radarSvgInner() + '</svg>';
  }
  const low = $("wheel-lowest");
  if (low) low.innerHTML = wheelLowestHtml();
  const over = wheelOverlaySnapshot();
  state.wheel.areas.forEach(a => {
    const v = state.wheel.values[a.id] || 1;
    const valEl = $("wheel-val-" + a.id);
    if (valEl) valEl.textContent = v;
    const row = document.querySelector('[data-area-row="' + a.id + '"]');
    if (row) {
      let delta = row.querySelector(".wheel-delta");
      if (over) {
        const d = v - (over.values[a.id] || 1);
        if (!delta) { delta = document.createElement("span"); delta.className = "wheel-delta"; row.querySelector(".wheel-area-top").appendChild(delta); }
        delta.className = "wheel-delta " + (d > 0 ? "up" : d < 0 ? "down" : "same");
        delta.textContent = d > 0 ? "+" + d : String(d);
        delta.title = "Change since " + fmtShort(over.date);
      } else if (delta) {
        delta.remove();
      }
    }
  });
}
INPUT_HANDLERS["wheel-slider"] = function (el) {
  const id = el.getAttribute("data-id");
  if (WHEEL_AREA_IDS.indexOf(id) === -1) return;
  state.wheel.values[id] = clamp(Math.round(+el.value), 1, 10);
  scheduleSave();
  refreshWheelDynamic();
};
INPUT_HANDLERS["wheel-note"] = function (el) { transient.wheelNote = capStr(el.value, 500); };
CHANGE_HANDLERS["wheel-name"] = function (el) {
  const id = el.getAttribute("data-id");
  const a = state.wheel.areas.find(x => x.id === id);
  if (!a) return;
  const fallback = (WHEEL_AREAS.find(x => x.id === id) || { name: "Area" }).name;
  a.name = capStr((el.value || "").trim(), 40) || fallback;
  touchState();
};
ACTIONS["wheel-overlay"] = function (el) {
  const id = el.getAttribute("data-id");
  transient.overlaySnapshotId = transient.overlaySnapshotId === id ? null : id;
  render();
};
ACTIONS["wheel-overlay-clear"] = function () {
  transient.overlaySnapshotId = null;
  render();
};
ACTIONS["wheel-snapshot-save"] = function () {
  const values = {};
  WHEEL_AREA_IDS.forEach(id => { values[id] = state.wheel.values[id] || 1; });
  const sn = { id: uid("w"), date: yearRefDate(), at: Date.now(), note: capStr((transient.wheelNote || "").trim(), 500), values: values, sample: false };
  state.wheel.snapshots.push(sn);
  transient.wheelNote = "";
  touchState();
  showToast("Snapshot saved for " + fmtMedium(sn.date));
};
ACTIONS["wheel-snapshot-delete"] = function (el) {
  const id = el.getAttribute("data-id");
  const idx = state.wheel.snapshots.findIndex(s => s.id === id);
  if (idx === -1) return;
  const removed = state.wheel.snapshots.splice(idx, 1)[0];
  if (transient.overlaySnapshotId === id) transient.overlaySnapshotId = null;
  touchState();
  showToast("Snapshot deleted", { undo: function () {
    if (!state.wheel.snapshots.some(s => s.id === removed.id)) state.wheel.snapshots.splice(Math.min(idx, state.wheel.snapshots.length), 0, removed);
    render(); scheduleSave();
  } });
};
ACTIONS["wheel-create-goal"] = function (el) {
  const area = el.getAttribute("data-area");
  transient.goalDraft = goalDraftNew(area);
  pushModal("goal-edit");
};
