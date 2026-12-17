/* ==========================================================================
   YEAR SCREEN
   ========================================================================== */
const YEAR_TIPS = {};
function yearRefDate() {
  return clampPlanDate(streakBaseDate());
}
function buildYearTooltip(ds) {
  const pct = completionPct(ds);
  const b = dayBreakdown(ds);
  const day = peekDay(ds);
  const mood = day && day.checkin && day.checkin.mood ? MOODS[day.checkin.mood - 1] + " " + MOOD_LABELS[day.checkin.mood - 1] : "No check-in";
  const water = day ? (day.water || 0) : 0;
  return '<strong>' + esc(fmtLong(ds)) + '</strong>' +
    '<span>' + pct + '% complete</span>' +
    '<span>Tasks: ' + b.tasksDone + ' / ' + b.tasksTotal + '</span>' +
    '<span>Habits: ' + b.habitsDone + ' / ' + b.habitsTotal + '</span>' +
    '<span>Water: ' + water + ' / ' + state.targets.water + '</span>' +
    '<span>Mood: ' + esc(mood) + '</span>';
}
function renderYear() {
  const today = yearRefDate();
  const doy = dayOfYear(today);
  const daysLeft = TOTAL_DAYS - doy;
  const pStreak = perfectStreak(today);
  const best = bestDayOfYear();
  const curParts = parseDateParts(today);
  const monthAvg = monthAverage(curParts.m, today);
  const checkins = yearHabitCheckins();
  let html = '<header class="screen-head"><div><p class="caption">Year</p><h2 class="display-sm">Your year in days</h2></div></header>';
  html += '<div class="stat-row three">' +
    '<div class="stat-card card glass"><span class="caption">Day</span><strong class="stat-num"><span data-countup="' + doy + '">' + doy + '</span> <small>of 365</small></strong><div class="bar small"><span class="bar-fill" style="width:' + Math.round(doy / 365 * 100) + '%"></span></div></div>' +
    '<div class="stat-card card glass"><span class="caption">Days left</span><strong class="stat-num">' + daysLeft + '</strong></div>' +
    '<div class="stat-card card glass"><span class="caption">Perfect-day streak</span><strong class="stat-num">' + pStreak + ' <small>' + (pStreak === 1 ? "day" : "days") + '</small></strong></div>' +
    '<div class="stat-card card glass"><span class="caption">Best day</span><strong class="stat-num">' + (best ? best.pct + '%' : "—") + '</strong><span class="muted small">' + (best ? esc(fmtMedium(best.date)) : "No data yet") + '</span></div>' +
    '<div class="stat-card card glass"><span class="caption">' + esc(MONTHS[curParts.m - 1]) + ' average</span><strong class="stat-num">' + monthAvg + '%</strong></div>' +
    '<div class="stat-card card glass"><span class="caption">Habit check-ins</span><strong class="stat-num">' + checkins + '</strong></div>' +
  '</div>';
  /* Month strip */
  html += '<div class="month-strip" role="group" aria-label="Months">' + MONTHS.map((m, i) => {
    const avg = monthAverage(i + 1, today);
    const isCur = (i + 1) === curParts.m;
    const future = (i + 1) > curParts.m && curParts.y === YEAR;
    return '<button type="button" class="month-chip' + (isCur ? " current" : "") + '" data-action="year-month-jump" data-month="' + (i + 1) + '" aria-label="' + esc(m + ", average " + avg + " percent") + '">' +
      '<span class="month-mini-bar"><span style="height:' + (future ? 0 : Math.max(4, avg)) + '%"></span></span>' +
      '<span class="month-chip-label">' + esc(MONTHS_SHORT[i]) + '</span>' +
      '<span class="month-chip-pct">' + (future ? "–" : avg + "%") + '</span></button>';
  }).join("") + '</div>';
  /* Grid built with a DocumentFragment after render */
  html += '<section class="card glass year-card" aria-label="2027 calendar"><div id="year-grid" class="year-months"></div></section>';
  html += '<div id="year-tip" class="year-tip" role="tooltip" hidden></div>';
  return html;
}
SCREEN_RENDERERS.year = renderYear;

function buildYearGrid() {
  const root = $("year-grid");
  if (!root) return;
  const ref = yearRefDate();
  const todayReal = realTodayStr();
  const frag = document.createDocumentFragment();
  const ws = state.ui.weekStart;
  const dayOrder = [];
  for (let i = 0; i < 7; i++) dayOrder.push((ws + i) % 7);
  for (let m = 1; m <= 12; m++) {
    const block = document.createElement("section");
    block.className = "month-block";
    block.id = "month-block-" + m;
    block.setAttribute("aria-label", MONTHS[m - 1] + " 2027");
    const h = document.createElement("h3");
    h.className = "month-title";
    h.textContent = MONTHS[m - 1];
    block.appendChild(h);
    const grid = document.createElement("div");
    grid.className = "mini-cal";
    dayOrder.forEach(wd => {
      const l = document.createElement("span");
      l.className = "mini-wd";
      l.textContent = WEEKDAY_LETTERS[wd];
      l.setAttribute("aria-hidden", "true");
      grid.appendChild(l);
    });
    const firstWd = weekday(dateStr(YEAR, m, 1));
    const lead = (firstWd - ws + 7) % 7;
    for (let b = 0; b < lead; b++) {
      const blank = document.createElement("span");
      blank.className = "year-blank";
      grid.appendChild(blank);
    }
    const dim = daysInMonth(YEAR, m);
    for (let d = 1; d <= dim; d++) {
      const ds = dateStr(YEAR, m, d);
      const pct = completionPct(ds);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "year-cell level-" + yearLevel(pct) + (ds > ref ? " future" : "") + (ds === ref ? " today" : "") + (ds === todayReal ? " real-today" : "");
      btn.setAttribute("data-action", "year-open-day");
      btn.setAttribute("data-date", ds);
      btn.setAttribute("data-tip-date", ds);
      btn.setAttribute("aria-label", fmtLong(ds) + ", " + pct + " percent complete");
      btn.textContent = String(d);
      YEAR_TIPS[ds] = buildYearTooltip(ds);
      grid.appendChild(btn);
    }
    block.appendChild(grid);
    frag.appendChild(block);
  }
  root.innerHTML = "";
  root.appendChild(frag);
}
onAfterRender(function () {
  if (activeScreen === "year") buildYearGrid();
});

/* Custom tooltip */
function showYearTip(cell) {
  const tip = $("year-tip");
  if (!tip) return;
  const ds = cell.getAttribute("data-tip-date");
  if (!ds || !YEAR_TIPS[ds]) return;
  tip.innerHTML = YEAR_TIPS[ds];
  tip.hidden = false;
  const r = cell.getBoundingClientRect();
  const tr = tip.getBoundingClientRect();
  let left = r.left + r.width / 2 - tr.width / 2;
  left = Math.max(8, Math.min(window.innerWidth - tr.width - 8, left));
  let top = r.top - tr.height - 10;
  if (top < 8) top = r.bottom + 10;
  tip.style.left = left + "px";
  tip.style.top = top + "px";
}
function hideYearTip() {
  const tip = $("year-tip");
  if (tip) tip.hidden = true;
}
document.addEventListener("pointerover", function (e) {
  const cell = e.target.closest ? e.target.closest(".year-cell") : null;
  if (cell) showYearTip(cell);
});
document.addEventListener("pointerout", function (e) {
  const cell = e.target.closest ? e.target.closest(".year-cell") : null;
  if (cell) hideYearTip();
});
document.addEventListener("focusin", function (e) {
  const cell = e.target.closest ? e.target.closest(".year-cell") : null;
  if (cell) showYearTip(cell);
});
document.addEventListener("focusout", function (e) {
  const cell = e.target.closest ? e.target.closest(".year-cell") : null;
  if (cell) hideYearTip();
});
window.addEventListener("scroll", hideYearTip, true);
ACTIONS["year-open-day"] = function (el) {
  const ds = el.getAttribute("data-date");
  if (!isIn2027(ds)) return;
  hideYearTip();
  state.ui.selectedDate = ds;
  goScreen("today");
};
ACTIONS["year-month-jump"] = function (el) {
  const m = el.getAttribute("data-month");
  const block = $("month-block-" + m);
  if (!block) return;
  const reduce = prefersReducedMotion();
  block.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  block.classList.add("month-focus");
  setTimeout(function () { block.classList.remove("month-focus"); }, 1600);
};
