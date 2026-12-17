/* ==========================================================================
   EVENTS, HABITS, STREAKS, COMPLETION AND WHEEL LOGIC
   ========================================================================== */
function eventOccursOn(ev, ds) {
  if (!ev || !validDateStr(ds) || ds < ev.date) return false;
  if (ev.exdates && ev.exdates.indexOf(ds) !== -1) return false;
  const r = ev.repeat || { freq: "none", interval: 1 };
  if (r.freq === "none") return ev.date === ds;
  if (r.until && ds > r.until) return false;
  const interval = Math.max(1, r.interval || 1);
  const diff = diffDays(ev.date, ds);
  if (diff < 0) return false;
  if (r.freq === "daily") return diff % interval === 0;
  if (r.freq === "weekly") {
    const byDay = (r.byDay && r.byDay.length) ? r.byDay : [weekday(ev.date)];
    if (byDay.indexOf(weekday(ds)) === -1) return false;
    const w1 = startOfWeek(ev.date, state.ui.weekStart);
    const w2 = startOfWeek(ds, state.ui.weekStart);
    const weeks = Math.round(diffDays(w1, w2) / 7);
    return weeks >= 0 && weeks % interval === 0;
  }
  if (r.freq === "monthly") {
    const p = parseDateParts(ds), s = parseDateParts(ev.date);
    const md = r.monthDay || s.d;
    const months = (p.y - s.y) * 12 + (p.m - s.m);
    return months >= 0 && months % interval === 0 && p.d === md;
  }
  return false;
}
function eventsOn(ds) {
  const out = [];
  state.events.forEach(ev => { if (eventOccursOn(ev, ds)) out.push({ ev: ev, occDate: ds, key: ev.id + "::" + ds }); });
  out.sort((a, b) => {
    const aa = a.ev.allDay || !validTime(a.ev.start), bb = b.ev.allDay || !validTime(b.ev.start);
    if (aa !== bb) return aa ? -1 : 1;
    if (aa && bb) return a.ev.title.localeCompare(b.ev.title);
    return (timeToMinutes(a.ev.start) - timeToMinutes(b.ev.start)) || a.ev.title.localeCompare(b.ev.title);
  });
  return out;
}
function repeatLabel(r) {
  if (!r || r.freq === "none") return "Does not repeat";
  if (r.freq === "daily") return r.interval > 1 ? "Every " + r.interval + " days" : "Every day";
  if (r.freq === "weekly") {
    const days = (r.byDay && r.byDay.length ? r.byDay : [1]).slice().sort().map(d => WEEKDAY_SHORT[d]).join(", ");
    if (r.interval > 1) return "Every " + r.interval + " weeks on " + days;
    return "Every week on " + days;
  }
  if (r.freq === "monthly") return (r.interval > 1 ? "Every " + r.interval + " months" : "Every month") + " on day " + (r.monthDay || 1);
  return "Does not repeat";
}

/* ---------- Habits ---------- */
function isHabitScheduledOn(h, ds) {
  if (!h || h.archived) return false;
  if (!isIn2027(ds)) return false;
  if (h.createdAt && ds < h.createdAt) return false;
  return h.days.indexOf(weekday(ds)) !== -1;
}
function scheduledHabitsOn(ds) {
  return state.habits.filter(h => isHabitScheduledOn(h, ds));
}
function habitCountOn(ds, habitId) {
  const l = state.habitLogs[ds];
  return l ? (Number(l[habitId]) || 0) : 0;
}
function habitDoneOn(h, ds) { return habitCountOn(ds, h.id) >= h.target; }
function setHabitCount(h, ds, count) {
  count = clamp(Math.round(count), 0, h.target);
  if (!state.habitLogs[ds]) state.habitLogs[ds] = {};
  if (count <= 0) {
    delete state.habitLogs[ds][h.id];
    if (!Object.keys(state.habitLogs[ds]).length) delete state.habitLogs[ds];
  } else {
    state.habitLogs[ds][h.id] = count;
  }
}
function streakEndFor(h, endDate) {
  let e = clampPlanDate(endDate || virtualToday());
  if (e > YEAR + "-12-31") e = YEAR + "-12-31";
  /* Today does not break a streak until it has ended. */
  if (e === virtualToday() && isHabitScheduledOn(h, e) && !habitDoneOn(h, e)) e = addDays(e, -1);
  return e;
}
function habitCurrentStreak(h, endDate) {
  let cursor = streakEndFor(h, endDate || virtualToday());
  let count = 0, guard = 0;
  const floor = h.createdAt && h.createdAt > YEAR + "-01-01" ? h.createdAt : YEAR + "-01-01";
  while (cursor >= floor && guard < 400) {
    guard++;
    if (!isHabitScheduledOn(h, cursor)) { cursor = addDays(cursor, -1); continue; }
    if (habitDoneOn(h, cursor)) { count++; cursor = addDays(cursor, -1); }
    else break;
  }
  return count;
}
function habitLongestStreak(h, endDate) {
  const end = streakEndFor(h, endDate || virtualToday());
  const floor = h.createdAt && h.createdAt > YEAR + "-01-01" ? h.createdAt : YEAR + "-01-01";
  if (end < floor) return 0;
  let best = 0, run = 0, d = floor, guard = 0;
  while (d <= end && guard < 400) {
    guard++;
    if (isHabitScheduledOn(h, d)) {
      if (habitDoneOn(h, d)) { run++; if (run > best) best = run; }
      else run = 0;
    }
    d = addDays(d, 1);
  }
  return best;
}
function habitWeeklyPct(h, endDate) {
  const end0 = endDate || virtualToday();
  const today = virtualToday();
  /* Completion for the current week counts days up to today; for past weeks it ends at the given day. */
  let end = end0;
  if (end0 >= today) end = today;
  const start = startOfWeek(end, state.ui.weekStart);
  let sched = 0, done = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    if (d > end) break;
    if (!isHabitScheduledOn(h, d)) continue;
    sched++;
    if (habitDoneOn(h, d)) done++;
  }
  return sched ? Math.round(done / sched * 100) : null;
}
function habitHeatmap(h, endDate) {
  const end = endDate || virtualToday();
  const weekStart = state.ui.weekStart;
  const lastWeekStart = startOfWeek(end, weekStart);
  const firstWeekStart = addDays(lastWeekStart, -77);
  const weeks = [];
  for (let w = 0; w < 12; w++) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(firstWeekStart, w * 7 + i);
      const scheduled = isHabitScheduledOn(h, d);
      const count = habitCountOn(d, h.id);
      let level = 0;
      if (scheduled && d <= end) {
        if (count >= h.target) level = h.target > 1 ? 4 : 3;
        else if (count > 0) level = 2;
        else level = 1;
      }
      week.push({ date: d, scheduled: scheduled, count: count, level: level, future: d > end });
    }
    weeks.push(week);
  }
  return weeks;
}

/* ---------- Completion ---------- */
function dayBreakdown(ds) {
  const day = getDayData(ds);
  const tasks = day.tasks || [];
  const tasksTotal = tasks.length, tasksDone = tasks.filter(t => t.done).length;
  const habits = scheduledHabitsOn(ds);
  const habitsDone = habits.filter(h => habitDoneOn(h, ds)).length;
  const t = state.targets;
  const waterOn = t.water > 0, sleepOn = t.sleep > 0, moveOn = t.moveMinutes > 0, readOn = t.readingPages > 0;
  const waterDone = waterOn && (day.water || 0) >= t.water;
  const sleepDone = sleepOn && (day.sleep.hours || 0) >= t.sleep;
  const moveDone = moveOn && (day.move || 0) >= t.moveMinutes;
  const readDone = readOn && (day.pages || 0) >= t.readingPages;
  let total = 0, done = 0;
  total += tasksTotal; done += tasksDone;
  total += habits.length; done += habitsDone;
  if (waterOn) { total++; if (waterDone) done++; }
  if (sleepOn) { total++; if (sleepDone) done++; }
  if (moveOn) { total++; if (moveDone) done++; }
  if (readOn) { total++; if (readDone) done++; }
  const pct = total === 0 ? 0 : (done === total ? 100 : Math.min(99, Math.round(done / total * 100)));
  return {
    total: total, done: done, pct: pct, tasksTotal: tasksTotal, tasksDone: tasksDone,
    habitsTotal: habits.length, habitsDone: habitsDone, waterOn: waterOn, waterDone: waterDone,
    sleepOn: sleepOn, sleepDone: sleepDone, moveOn: moveOn, moveDone: moveDone, readOn: readOn, readDone: readDone
  };
}
function completionPct(ds) { return dayBreakdown(ds).pct; }
function perfectStreak(anchor) {
  let d = clampPlanDate(anchor || virtualToday());
  if (d === virtualToday() && completionPct(d) < 100) d = addDays(d, -1);
  let count = 0, guard = 0;
  while (d >= YEAR + "-01-01" && guard < 366) {
    guard++;
    if (completionPct(d) === 100) { count++; d = addDays(d, -1); } else break;
  }
  return count;
}
function bestDayOfYear() {
  let best = null, bestPct = 0;
  for (let i = 0; i < 365; i++) {
    const d = addDays(YEAR + "-01-01", i);
    const p = completionPct(d);
    if (p > bestPct) { bestPct = p; best = d; }
  }
  return best ? { date: best, pct: bestPct } : null;
}
function monthAverage(month, refDate) {
  const ref = parseDateParts(refDate || virtualToday());
  let endDay = daysInMonth(YEAR, month);
  if (ref.y === YEAR && ref.m === month) endDay = Math.min(endDay, ref.d);
  if (ref.y === YEAR && month > ref.m) return 0;
  let sum = 0;
  for (let d = 1; d <= endDay; d++) sum += completionPct(dateStr(YEAR, month, d));
  return endDay ? Math.round(sum / endDay) : 0;
}
function yearHabitCheckins() {
  let total = 0;
  Object.keys(state.habitLogs).forEach(ds => {
    if (!isIn2027(ds)) return;
    const day = state.habitLogs[ds] || {};
    Object.keys(day).forEach(id => { total += Number(day[id]) || 0; });
  });
  return total;
}
function yearLevel(pct) {
  if (pct <= 0) return 0;
  if (pct <= 20) return 1;
  if (pct <= 40) return 2;
  if (pct <= 60) return 3;
  if (pct < 100) return 4;
  return 5;
}

/* ---------- Goals ---------- */
function goalProgress(g) {
  const total = g.steps.length, done = g.steps.filter(s => s.done).length;
  return { total: total, done: done, pct: total ? Math.round(done / total * 100) : 0 };
}
function goalAreaName(id) {
  const a = state.wheel.areas.find(x => x.id === id);
  return a ? a.name : (WHEEL_AREAS.find(x => x.id === id) || { name: "Growth" }).name;
}
function goalAreaColor(id) {
  return (WHEEL_AREAS.find(x => x.id === id) || { color: PALETTE[0] }).color;
}
function daysLeftLabel(targetDate) {
  if (!validDateStr(targetDate)) return "No target date";
  const n = diffDays(realTodayStr(), targetDate);
  if (n === 0) return "Due today";
  if (n > 0) return n + (n === 1 ? " day left" : " days left");
  const a = Math.abs(n);
  return a + (a === 1 ? " day overdue" : " days overdue");
}
function goalStreakLabel(n) { return n === 1 ? "day" : "days"; }

/* ---------- Wheel ---------- */
function wheelLowestAreas() {
  const list = state.wheel.areas.map((a, i) => ({ id: a.id, name: a.name || WHEEL_AREAS[i].name, value: state.wheel.values[a.id] || 1, order: i }));
  list.sort((a, b) => (a.value - b.value) || (a.order - b.order));
  return list.slice(0, 2);
}
function wheelOverlaySnapshot() {
  if (!transient.overlaySnapshotId) return null;
  return state.wheel.snapshots.find(s => s.id === transient.overlaySnapshotId) || null;
}

/* ---------- Backup reminder ---------- */
function tsToLocalDate(ts) {
  const d = new Date(ts);
  return dateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
}
function daysSinceBackup() {
  const today = realTodayStr();
  if (state.ui.lastBackupAt) return Math.max(0, diffDays(state.ui.lastBackupAt, today));
  if (state.ui.firstUsedAt) return Math.max(0, diffDays(tsToLocalDate(state.ui.firstUsedAt), today));
  return 0;
}
function shouldShowBackupReminder() {
  const today = realTodayStr();
  if (state.ui.backupSnoozeUntil && today < state.ui.backupSnoozeUntil) return false;
  if (state.ui.lastBackupAt) return diffDays(state.ui.lastBackupAt, today) >= 7;
  if (!state.ui.firstUsedAt) return false;
  return diffDays(tsToLocalDate(state.ui.firstUsedAt), today) >= 7;
}

/* ---------- Misc state utilities ---------- */
function hasSampleData() {
  if (state.habits.some(h => h.sample) || state.goals.some(g => g.sample) || state.events.some(e => e.sample)) return true;
  if (state.quitStreaks.some(q => q.sample) || state.wheel.snapshots.some(w => w.sample)) return true;
  return Object.keys(state.days).some(ds => state.days[ds] && state.days[ds].sample);
}
function hasRealData() {
  if (state.profile.name.trim() || state.profile.intention.trim()) return true;
  if (state.habits.some(h => !h.sample) || state.goals.some(g => !g.sample) || state.events.some(e => !e.sample)) return true;
  if (state.quitStreaks.some(q => !q.sample)) return true;
  if (state.wheel.snapshots.some(w => !w.sample)) return true;
  return Object.keys(state.days).some(ds => {
    const d = state.days[ds];
    if (!d || d.sample) return false;
    return (d.tasks && d.tasks.length) || d.priority || d.win || d.notes || d.water || (d.sleep && (d.sleep.hours || d.sleep.quality)) || d.move || d.pages || (d.checkin && (d.checkin.mood || d.checkin.energy || d.checkin.note));
  });
}
function storageUsedBytes() {
  let n = 0;
  try { n += JSON.stringify(state).length; } catch (err) { /* ignore */ }
  try { const snaps = readSnapshots(); snaps.forEach(s => { n += s.size || snapshotSize(s.data); }); } catch (err) { /* ignore */ }
  return n;
}
function currentEffectiveMode() {
  const mode = state.ui.mode;
  if (mode === "light" || mode === "dark") return mode;
  try { return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; }
  catch (err) { return "light"; }
}
function prefersReducedMotion() {
  if (state.ui.reduceMotion) return true;
  try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  catch (err) { return false; }
}
