/* ==========================================================================
   CONSTANTS
   ========================================================================== */
const APP_TITLE = "My 2027 Planner";
const YEAR = 2027;
const STORE_KEY = "planner2027:v1";
const SNAP_KEY = "planner2027:snapshots";
const TOTAL_DAYS = 365;
const SCREENS = [
  { id: "today", label: "Today", icon: "sun" },
  { id: "week", label: "Week", icon: "calendar" },
  { id: "habits", label: "Habits", icon: "repeat" },
  { id: "goals", label: "Goals", icon: "target" },
  { id: "year", label: "Year", icon: "grid" },
  { id: "wheel", label: "Life Wheel", icon: "radar" },
  { id: "me", label: "Me", icon: "user" }
];
const SCREEN_IDS = SCREENS.map(s => s.id);
const CARD_META = {
  focus: { title: "Top priority", icon: "flag" },
  schedule: { title: "Schedule", icon: "clock" },
  todo: { title: "To-do", icon: "checkSquare" },
  habits: { title: "Habits", icon: "repeat" },
  water: { title: "Water", icon: "droplet" },
  sleep: { title: "Sleep", icon: "moon" },
  move: { title: "Move", icon: "activity" },
  reading: { title: "Reading", icon: "book" },
  checkin: { title: "Check-in", icon: "smile" },
  gratitude: { title: "Win of the day", icon: "award" },
  streaks: { title: "Days since I quit", icon: "flame" },
  goals: { title: "Goals", icon: "target" },
  intention: { title: "Intention", icon: "compass" },
  notes: { title: "Notes", icon: "note" },
  weekglance: { title: "Week glance", icon: "calendar" }
};
const DEFAULT_CARDS = ["focus", "schedule", "todo", "habits", "water", "sleep", "move", "reading", "checkin", "gratitude", "intention", "weekglance", "streaks", "goals", "notes"];
const ALL_CARD_IDS = Object.keys(CARD_META);
const PALETTE = ["#7C8CFF", "#22D3EE", "#4ADE80", "#FBBF24", "#FB7185", "#F472B6", "#A78BFA", "#94A3B8"];
const MOODS = ["😞", "😕", "😐", "🙂", "😄"];
const MOOD_LABELS = ["Rough", "Low", "Okay", "Good", "Great"];
const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const THEME_NAMES = ["Midnight", "Sunrise", "Forest", "Ocean", "Blush", "Mono", "Sand", "Neon"];
const WEEK_STARTS = { mon: 1, sun: 0 };

/* Core colours for swatches and the custom look editor. The full token sets live in CSS. */
const THEME_BASE = {
  Midnight: {
    dark: { bg: "#0B1020", surface: "#161D38", text: "#F2F5FF", accent: "#7C8CFF", accent2: "#B388FF" },
    light: { bg: "#F3F5FF", surface: "#FFFFFF", text: "#11162B", accent: "#4F5FE8", accent2: "#7C3AED" }
  },
  Sunrise: {
    dark: { bg: "#1F130D", surface: "#32231B", text: "#FFF3E8", accent: "#FF7A45", accent2: "#FFB347" },
    light: { bg: "#FFF4EA", surface: "#FFFFFF", text: "#2B1A10", accent: "#FF7A45", accent2: "#FFB347" }
  },
  Forest: {
    dark: { bg: "#0E1A14", surface: "#1A2B21", text: "#EFFBF3", accent: "#4ADE80", accent2: "#A3E635" },
    light: { bg: "#F0F7F1", surface: "#FFFFFF", text: "#0F2418", accent: "#16A34A", accent2: "#65A30D" }
  },
  Ocean: {
    dark: { bg: "#08202B", surface: "#12323F", text: "#ECFBFF", accent: "#22D3EE", accent2: "#38BDF8" },
    light: { bg: "#EEF9FB", surface: "#FFFFFF", text: "#082430", accent: "#0E7490", accent2: "#0369A1" }
  },
  Blush: {
    dark: { bg: "#2A141D", surface: "#3D202C", text: "#FFF0F4", accent: "#F472B6", accent2: "#FB7185" },
    light: { bg: "#FFF1F4", surface: "#FFFFFF", text: "#331520", accent: "#F472B6", accent2: "#FB7185" }
  },
  Mono: {
    dark: { bg: "#111111", surface: "#202020", text: "#F5F5F3", accent: "#F5F5F3", accent2: "#A3A3A3" },
    light: { bg: "#F6F6F4", surface: "#FFFFFF", text: "#111111", accent: "#111111", accent2: "#6B6B6B" }
  },
  Sand: {
    dark: { bg: "#1B1712", surface: "#2E271E", text: "#FAF3E8", accent: "#D69E2E", accent2: "#F0B84B" },
    light: { bg: "#F4EEE4", surface: "#FFFDF9", text: "#2A2116", accent: "#B7791F", accent2: "#D69E2E" }
  },
  Neon: {
    dark: { bg: "#0A0A12", surface: "#17172B", text: "#F2FBFF", accent: "#00F5D4", accent2: "#FF3CAC" },
    light: { bg: "#F1FAFA", surface: "#FFFFFF", text: "#07131A", accent: "#00786C", accent2: "#D61F8A" }
  }
};
const WHEEL_AREAS = [
  { id: "health", name: "Health", color: "#4ADE80" },
  { id: "mind", name: "Mind", color: "#7C8CFF" },
  { id: "career", name: "Career", color: "#38BDF8" },
  { id: "money", name: "Money", color: "#FBBF24" },
  { id: "relationships", name: "Relationships", color: "#FB7185" },
  { id: "fun", name: "Fun", color: "#F472B6" },
  { id: "growth", name: "Growth", color: "#A78BFA" },
  { id: "environment", name: "Environment", color: "#2DD4BF" }
];
const WHEEL_AREA_IDS = WHEEL_AREAS.map(a => a.id);
const DEFAULT_WHEEL_VALUES = { health: 6, mind: 5, career: 7, money: 4, relationships: 7, fun: 5, growth: 6, environment: 6 };
const WHEEL_NAME_TO_ID = { health: "health", mind: "mind", career: "career", money: "money", relationships: "relationships", fun: "fun", growth: "growth", environment: "environment" };

const HABIT_IDEAS = [
  { name: "Meditate 10 min", emoji: "🧘", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "A calmer start to the day." },
  { name: "Read 10 pages", emoji: "📖", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "Small pages add up to big books." },
  { name: "Walk 20 min", emoji: "🚶", days: [1, 2, 3, 4, 5], target: 1, why: "Fresh air clears my head." },
  { name: "Morning run", emoji: "🏃", days: [1, 3, 5], target: 1, why: "Energy that lasts all day." },
  { name: "Strength training", emoji: "🏋️", days: [2, 4, 6], target: 1, why: "A stronger body supports everything." },
  { name: "Stretch", emoji: "🤸", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "Loosen up and reset." },
  { name: "Journal", emoji: "✍️", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "Get thoughts out of my head." },
  { name: "Gratitude list", emoji: "🙏", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "Notice what is already good." },
  { name: "Make the bed", emoji: "🛏️", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "One easy win before breakfast." },
  { name: "Floss", emoji: "🦷", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "Small care, every day." },
  { name: "Vegetables with lunch", emoji: "🥗", days: [1, 2, 3, 4, 5], target: 1, why: "Fuel for the afternoon." },
  { name: "Eat fruit", emoji: "🍎", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "A sweet habit that helps." },
  { name: "No added sugar", emoji: "🚫", days: [1, 2, 3, 4, 5], target: 1, why: "Steady energy, fewer crashes." },
  { name: "No screens after 10pm", emoji: "📵", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "Better sleep starts earlier." },
  { name: "Wake up early", emoji: "🌅", days: [1, 2, 3, 4, 5], target: 1, why: "Quiet time before the day starts." },
  { name: "Tidy for 10 min", emoji: "🧹", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "A calm room makes a calm mind." },
  { name: "Track spending", emoji: "💰", days: [1, 2, 3, 4, 5], target: 1, why: "Awareness before change." },
  { name: "Learn 10 words", emoji: "🗣️", days: [1, 2, 3, 4, 5], target: 1, why: "A little practice every day." },
  { name: "Practice instrument", emoji: "🎸", days: [1, 2, 3, 4, 5], target: 1, why: "Play for the joy of it." },
  { name: "Skincare", emoji: "🧴", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "A kind moment for myself." },
  { name: "Refill water bottle", emoji: "🚰", days: [0, 1, 2, 3, 4, 5, 6], target: 3, why: "Hydration in small sips." },
  { name: "Stand up and stretch", emoji: "🧍", days: [1, 2, 3, 4, 5], target: 3, why: "Break up long hours at the desk." },
  { name: "Call family", emoji: "☎️", days: [0], target: 1, why: "Stay close to the people I love." },
  { name: "Water the plants", emoji: "🌱", days: [1, 4], target: 1, why: "Small living things need care." },
  { name: "Lights out by 11", emoji: "😴", days: [0, 1, 2, 3, 4, 5, 6], target: 1, why: "Sleep is the foundation." }
];
const GOAL_EXAMPLES = {
  health: ["Book a check-up", "Move for 30 minutes, three times this week", "Plan meals for the week"],
  mind: ["Set aside 10 quiet minutes each day", "Write down what is on my mind", "Plan one screen-free evening"],
  career: ["Write down the next milestone", "Block two focus sessions this week", "Ask for one piece of feedback"],
  money: ["List all monthly expenses", "Set a weekly saving amount", "Cancel one unused subscription"],
  relationships: ["Plan one phone call this week", "Schedule a meal with someone I care about", "Send a thoughtful message"],
  fun: ["Pick one thing I enjoy", "Block two hours for it this week", "Invite someone to join"],
  growth: ["Choose one skill to practice", "Book 30 minutes, three times this week", "Find one learning resource"],
  environment: ["Clear one surface today", "Pick one room to reset", "Donate or recycle five things"]
};

/* ==========================================================================
   SMALL HELPERS
   ========================================================================== */
function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function clamp(n, min, max) { n = Number(n); if (!isFinite(n)) n = min; return Math.max(min, Math.min(max, n)); }
function uid(prefix) { return (prefix || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function clone(obj) { return obj == null ? obj : JSON.parse(JSON.stringify(obj)); }
function capStr(v, max) { return String(v == null ? "" : v).slice(0, max); }
function arr(v, fallback) { return Array.isArray(v) ? v : (fallback || []); }
function isPlainObject(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
function clampStr(v, max) { return typeof v === "string" ? v.slice(0, max) : ""; }
function safeColor(c, fallback) { return (typeof c === "string" && PALETTE.indexOf(c) !== -1) ? c : (fallback || PALETTE[0]); }
function cssEscapeAttr(s) { return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"'); }

/* ==========================================================================
   STATE
   ========================================================================== */
function blankDay() {
  return {
    priority: "", win: "", notes: "", tasks: [], water: 0,
    sleep: { hours: 0, quality: 0 }, move: 0, pages: 0,
    checkin: { mood: 0, energy: 0, note: "" }
  };
}
function defaultWheelAreas() { return WHEEL_AREAS.map(a => ({ id: a.id, name: a.name })); }
function defaultState() {
  return {
    version: 1,
    profile: { name: "", intention: "" },
    ui: {
      look: "Midnight", mode: "auto", custom: null, reduceMotion: false,
      weekStart: 1, time24: false, showCompleted: true,
      lastScreen: "today", cardOrder: DEFAULT_CARDS.slice(), hiddenCards: [],
      welcomeDone: false, lastBackupAt: null, backupSnoozeUntil: null, firstUsedAt: null,
      lastSavedAt: null, sampleAnchor: null, preSampleWheel: null,
      weekSelected: null, weekAnchor: null, selectedDate: null
    },
    targets: { water: 8, sleep: 8, moveMinutes: 30, readingPages: 10 },
    habits: [], habitLogs: {}, goals: [], events: [], days: {},
    quitStreaks: [],
    readingBook: "",
    wheel: { areas: defaultWheelAreas(), values: Object.assign({}, DEFAULT_WHEEL_VALUES), snapshots: [] }
  };
}

/* In-memory UI state that must not be saved as data. */
const transient = {
  weekConfirm: null, weekConfirmTimer: null,
  undoStack: [], editingTaskId: null, editingIntention: false,
  editingStep: null, paletteOpen: false, paletteQuery: "", paletteItems: [], paletteIndex: 0,
  clearHeadRows: null, clearHeadStep: "input", clearHeadTranscript: "",
  goalFilters: { area: "all", status: "all", sort: "progress" },
  overlaySnapshotId: null, yearTipDate: null, lastPointerType: "mouse",
  yearMonthFocus: null, modalStack: [], lastFocus: null, paletteLastFocus: null,
  dragTaskId: null, dragHabitId: null, dragEvent: null,
  openCardMenu: null, builtAt: Date.now()
};

/* ==========================================================================
   STORAGE AND SNAPSHOTS
   ========================================================================== */
let storageBlocked = false;
let lastPersisted = null;      // last known-good state, used for the daily safety snapshot
let snapshotDay = null;        // local date of the last automatic snapshot
let memoryStore = {};          // fallback when localStorage is blocked
let saveTimer = null;
let loadNotice = null;         // banner text set while loading

function rawStorageGet(key) {
  if (storageBlocked) return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
  try { return window.localStorage.getItem(key); }
  catch (err) { storageBlocked = true; return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null; }
}
function rawStorageSet(key, val) {
  memoryStore[key] = val;
  if (storageBlocked) return false;
  try { window.localStorage.setItem(key, val); return true; }
  catch (err) { storageBlocked = true; return false; }
}
function rawStorageRemove(key) {
  delete memoryStore[key];
  if (storageBlocked) return;
  try { window.localStorage.removeItem(key); } catch (err) { storageBlocked = true; }
}
function readSnapshots() {
  const raw = rawStorageGet(SNAP_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(s => isPlainObject(s) && isPlainObject(s.data)) : [];
  } catch (err) { return []; }
}
function writeSnapshots(list) {
  try { rawStorageSet(SNAP_KEY, JSON.stringify(list.slice(-3))); } catch (err) { /* keep working in memory */ }
}
function snapshotSize(data) {
  try { return JSON.stringify(data).length; } catch (err) { return 0; }
}
/* Take a safety snapshot. Automatic snapshots happen at most once per local day. */
function takeSnapshot(data, opts) {
  opts = opts || {};
  if (!isPlainObject(data)) return false;
  const today = realTodayStr();
  if (!opts.force && snapshotDay === today) return false;
  try {
    const list = readSnapshots();
    const entry = { at: new Date().toISOString(), atLocal: new Date().toLocaleString(), day: today, size: snapshotSize(data), data: clone(data) };
    list.push(entry);
    while (list.length > 3) list.shift();
    writeSnapshots(list);
    snapshotDay = today;
    if (opts.force) list.slice(-3);
    return true;
  } catch (err) { return false; }
}
function isPlausibleState(raw) {
  if (!isPlainObject(raw)) return false;
  return raw.version === 1 || isPlainObject(raw.profile) || isPlainObject(raw.ui) || Array.isArray(raw.habits) || Array.isArray(raw.goals) || isPlainObject(raw.days);
}
function loadInitialState() {
  let raw = null;
  try { raw = rawStorageGet(STORE_KEY); } catch (err) { raw = null; }
  if (raw === null || raw === undefined || raw === "") {
    const fresh = defaultState();
    lastPersisted = clone(fresh);
    return fresh;
  }
  let parsed = null;
  let damaged = false;
  try { parsed = JSON.parse(raw); } catch (err) { damaged = true; }
  if (!damaged && !isPlausibleState(parsed)) damaged = true;
  if (!damaged) {
    try {
      const state = normalizeState(parsed);
      lastPersisted = clone(parsed);
      return state;
    } catch (err) { damaged = true; }
  }
  /* Fall back to the newest valid safety snapshot, then to defaults. */
  const snaps = readSnapshots();
  for (let i = snaps.length - 1; i >= 0; i--) {
    try {
      const candidate = snaps[i].data;
      if (!isPlausibleState(candidate)) continue;
      const restored = normalizeState(candidate);
      const when = snaps[i].day || "an earlier day";
      loadNotice = "Saved data was damaged. Restored the latest safety snapshot from " + when + ".";
      lastPersisted = clone(candidate);
      snapshotDay = null;
      return restored;
    } catch (err) { /* try the next snapshot */ }
  }
  loadNotice = "Saved data could not be read. Started again with clean defaults.";
  const fresh = defaultState();
  lastPersisted = clone(fresh);
  return fresh;
}
function normalizeState(raw) {
  const s = defaultState();
  if (!isPlainObject(raw)) return s;
  const p = isPlainObject(raw.profile) ? raw.profile : {};
  s.profile.name = clampStr(p.name, 80);
  s.profile.intention = clampStr(p.intention, 500);

  const u = isPlainObject(raw.ui) ? raw.ui : {};
  if (THEME_NAMES.indexOf(u.look) !== -1) s.ui.look = u.look;
  if (["light", "dark", "auto"].indexOf(u.mode) !== -1) s.ui.mode = u.mode;
  if (u.custom && isPlainObject(u.custom)) {
    s.ui.custom = {
      bg: /^#[0-9a-f]{6}$/i.test(u.custom.bg) ? u.custom.bg : null,
      surface: /^#[0-9a-f]{6}$/i.test(u.custom.surface) ? u.custom.surface : null,
      text: /^#[0-9a-f]{6}$/i.test(u.custom.text) ? u.custom.text : null,
      accent: /^#[0-9a-f]{6}$/i.test(u.custom.accent) ? u.custom.accent : null,
      accent2: /^#[0-9a-f]{6}$/i.test(u.custom.accent2) ? u.custom.accent2 : null,
      blur: clamp(u.custom.blur == null ? 22 : u.custom.blur, 0, 40),
      radius: clamp(u.custom.radius == null ? 22 : u.custom.radius, 4, 32),
      glow: clamp(u.custom.glow == null ? 1 : u.custom.glow, 0, 2)
    };
  }
  s.ui.reduceMotion = !!u.reduceMotion;
  s.ui.weekStart = u.weekStart === 0 ? 0 : 1;
  s.ui.time24 = !!u.time24;
  s.ui.showCompleted = u.showCompleted !== false;
  if (SCREEN_IDS.indexOf(u.lastScreen) !== -1) s.ui.lastScreen = u.lastScreen;
  if (u.cardOrder && Array.isArray(u.cardOrder)) {
    const order = u.cardOrder.filter((id, i, a) => CARD_META[id] && a.indexOf(id) === i);
    ALL_CARD_IDS.forEach(id => { if (order.indexOf(id) === -1) order.push(id); });
    s.ui.cardOrder = order;
  } else if (Array.isArray(raw.cards)) {
    const order = raw.cards.filter((id, i, a) => CARD_META[id] && a.indexOf(id) === i);
    ALL_CARD_IDS.forEach(id => { if (order.indexOf(id) === -1) order.push(id); });
    s.ui.cardOrder = order;
  }
  if (Array.isArray(u.hiddenCards)) s.ui.hiddenCards = u.hiddenCards.filter((id, i, a) => CARD_META[id] && a.indexOf(id) === i);
  s.ui.welcomeDone = !!u.welcomeDone;
  s.ui.lastBackupAt = validDateStr(u.lastBackupAt) ? u.lastBackupAt : null;
  s.ui.backupSnoozeUntil = validDateStr(u.backupSnoozeUntil) ? u.backupSnoozeUntil : null;
  s.ui.firstUsedAt = typeof u.firstUsedAt === "number" ? u.firstUsedAt : null;
  s.ui.lastSavedAt = typeof u.lastSavedAt === "number" ? u.lastSavedAt : null;
  s.ui.sampleAnchor = validDateStr(u.sampleAnchor) ? u.sampleAnchor : null;
  if (u.preSampleWheel && isPlainObject(u.preSampleWheel)) s.ui.preSampleWheel = clone(u.preSampleWheel);
  s.ui.weekSelected = validDateStr(u.weekSelected) && isIn2027(u.weekSelected) ? u.weekSelected : null;
  s.ui.weekAnchor = validDateStr(u.weekAnchor) && isIn2027(u.weekAnchor) ? u.weekAnchor : null;
  s.ui.selectedDate = validDateStr(u.selectedDate) && isIn2027(u.selectedDate) ? u.selectedDate : null;

  const t = isPlainObject(raw.targets) ? raw.targets : {};
  s.targets.water = Math.round(clamp(t.water == null ? 8 : t.water, 0, 30));
  s.targets.sleep = Math.round(clamp(t.sleep == null ? 8 : t.sleep, 0, 24) * 2) / 2;
  s.targets.moveMinutes = Math.round(clamp(t.moveMinutes == null ? 30 : t.moveMinutes, 0, 600));
  s.targets.readingPages = Math.round(clamp(t.readingPages == null ? 10 : t.readingPages, 0, 1000));

  s.habits = arr(raw.habits).map(normalizeHabit).filter(Boolean);
  const logIds = {};
  s.habits.forEach(h => { logIds[h.id] = true; });
  const logs = isPlainObject(raw.habitLogs) ? raw.habitLogs : {};
  Object.keys(logs).forEach(ds => {
    if (!validDateStr(ds) || !isIn2027(ds) || !isPlainObject(logs[ds])) return;
    const dayLogs = {};
    Object.keys(logs[ds]).forEach(id => {
      const n = Math.round(Number(logs[ds][id]));
      if (logIds[id] && isFinite(n) && n > 0) dayLogs[id] = Math.min(n, 100);
    });
    if (Object.keys(dayLogs).length) s.habitLogs[ds] = dayLogs;
  });
  s.goals = arr(raw.goals).map(normalizeGoal).filter(Boolean);
  s.events = arr(raw.events).map(normalizeEvent).filter(Boolean);
  s.quitStreaks = arr(raw.quitStreaks).map(normalizeQuitStreak).filter(Boolean);
  s.readingBook = clampStr(raw.readingBook, 160);

  const days = isPlainObject(raw.days) ? raw.days : {};
  Object.keys(days).forEach(ds => {
    if (!validDateStr(ds) || !isIn2027(ds) || !isPlainObject(days[ds])) return;
    s.days[ds] = normalizeDay(days[ds]);
  });

  const w = isPlainObject(raw.wheel) ? raw.wheel : {};
  if (Array.isArray(w.areas)) {
    const names = {};
    w.areas.forEach(a => { if (isPlainObject(a) && WHEEL_AREA_IDS.indexOf(a.id) !== -1 && typeof a.name === "string") names[a.id] = capStr(a.name.trim() || WHEEL_AREAS.find(x => x.id === a.id).name, 40); });
    s.wheel.areas = s.wheel.areas.map(a => ({ id: a.id, name: names[a.id] || a.name }));
  }
  if (isPlainObject(w.values)) WHEEL_AREA_IDS.forEach(id => { s.wheel.values[id] = Math.round(clamp(w.values[id] == null ? DEFAULT_WHEEL_VALUES[id] : w.values[id], 1, 10)); });
  s.wheel.snapshots = arr(w.snapshots).map(normalizeWheelSnapshot).filter(Boolean);
  return s;
}
function validDays(v, fallback) {
  const out = arr(v).map(Number).filter((n, i, a) => Number.isInteger(n) && n >= 0 && n <= 6 && a.indexOf(n) === i).sort();
  return out.length ? out : (fallback || [0, 1, 2, 3, 4, 5, 6]).slice();
}
function normalizeHabit(h) {
  if (!isPlainObject(h) || typeof h.name !== "string" || !h.name.trim()) return null;
  return {
    id: typeof h.id === "string" && h.id ? h.id : uid("h"),
    name: capStr(h.name.trim(), 120), emoji: capStr(h.emoji || "✨", 8) || "✨",
    days: validDays(h.days), target: Math.round(clamp(h.target == null ? 1 : h.target, 1, 20)),
    color: safeColor(h.color), why: clampStr(h.why, 500),
    archived: !!h.archived, createdAt: validDateStr(h.createdAt) ? h.createdAt : "2027-01-01",
    sample: !!h.sample
  };
}
function normalizeGoal(g) {
  if (!isPlainObject(g) || typeof g.title !== "string" || !g.title.trim()) return null;
  const area = WHEEL_AREA_IDS.indexOf(g.area) !== -1 ? g.area : (WHEEL_NAME_TO_ID[String(g.area || "").toLowerCase()] || "growth");
  const steps = arr(g.steps).map(st => {
    if (typeof st === "string") return { id: uid("st"), text: capStr(st.trim(), 120), done: false };
    if (!isPlainObject(st) || typeof st.text !== "string" || !st.text.trim()) return null;
    return { id: typeof st.id === "string" && st.id ? st.id : uid("st"), text: capStr(st.text.trim(), 120), done: !!st.done };
  }).filter(Boolean).slice(0, 40);
  return {
    id: typeof g.id === "string" && g.id ? g.id : uid("g"),
    title: capStr(g.title.trim(), 120), area: area, why: clampStr(g.why, 500),
    targetDate: validDateStr(g.targetDate) ? g.targetDate : "",
    status: ["active", "paused", "done"].indexOf(g.status) !== -1 ? g.status : "active",
    steps: steps, createdAt: typeof g.createdAt === "number" ? g.createdAt : Date.now(), sample: !!g.sample
  };
}
function normalizeEvent(ev) {
  if (!isPlainObject(ev) || typeof ev.title !== "string" || !ev.title.trim() || !validDateStr(ev.date)) return null;
  const r = isPlainObject(ev.repeat) ? ev.repeat : {};
  const freq = ["none", "daily", "weekly", "monthly"].indexOf(r.freq) !== -1 ? r.freq : "none";
  const repeat = { freq: freq, interval: Math.round(clamp(r.interval == null ? 1 : r.interval, 1, 12)) };
  if (freq === "weekly") repeat.byDay = validDays(r.byDay, [weekday(ev.date)]);
  if (freq === "monthly") repeat.monthDay = Math.round(clamp(r.monthDay == null ? Number(ev.date.slice(8, 10)) : r.monthDay, 1, 31));
  if (validDateStr(r.until)) repeat.until = r.until;
  return {
    id: typeof ev.id === "string" && ev.id ? ev.id : uid("ev"),
    title: capStr(ev.title.trim(), 120), date: ev.date,
    start: validTime(ev.start) ? ev.start : "", end: validTime(ev.end) ? ev.end : "",
    allDay: !!ev.allDay || (!ev.start && !ev.end),
    color: safeColor(ev.color), repeat: repeat, notes: clampStr(ev.notes, 500),
    exdates: arr(ev.exdates).filter(validDateStr), createdAt: typeof ev.createdAt === "number" ? ev.createdAt : Date.now(), sample: !!ev.sample
  };
}
function normalizeQuitStreak(q) {
  if (!isPlainObject(q) || typeof q.label !== "string" || !q.label.trim()) return null;
  return {
    id: typeof q.id === "string" && q.id ? q.id : uid("q"),
    label: capStr(q.label.trim(), 120),
    startDate: validDateStr(q.startDate) ? q.startDate : "2027-01-01", sample: !!q.sample
  };
}
function normalizeWheelSnapshot(sn) {
  if (!isPlainObject(sn) || !validDateStr(sn.date)) return null;
  const values = {};
  WHEEL_AREA_IDS.forEach(id => { values[id] = Math.round(clamp(isPlainObject(sn.values) && sn.values[id] != null ? sn.values[id] : 5, 1, 10)); });
  return { id: typeof sn.id === "string" && sn.id ? sn.id : uid("w"), date: sn.date, at: typeof sn.at === "number" ? sn.at : Date.now(), note: clampStr(sn.note, 500), values: values, sample: !!sn.sample };
}
function normalizeDay(d) {
  const out = blankDay();
  if (!isPlainObject(d)) return out;
  out.priority = clampStr(d.priority, 160);
  out.win = clampStr(d.win, 500);
  out.notes = clampStr(d.notes, 4000);
  out.tasks = arr(d.tasks).map(t => {
    if (!isPlainObject(t) || typeof t.text !== "string" || !t.text.trim()) return null;
    return { id: typeof t.id === "string" && t.id ? t.id : uid("t"), text: capStr(t.text.trim(), 300), done: !!t.done, priority: !!t.priority, createdAt: typeof t.createdAt === "number" ? t.createdAt : Date.now(), sample: !!t.sample };
  }).filter(Boolean);
  out.water = Math.round(clamp(d.water || 0, 0, 100));
  if (isPlainObject(d.sleep)) out.sleep = { hours: Math.round(clamp(d.sleep.hours || 0, 0, 24) * 2) / 2, quality: Math.round(clamp(d.sleep.quality || 0, 0, 5)) };
  out.move = Math.round(clamp(d.move || 0, 0, 2000));
  out.pages = Math.round(clamp(d.pages || 0, 0, 5000));
  if (isPlainObject(d.checkin)) out.checkin = { mood: Math.round(clamp(d.checkin.mood || 0, 0, 5)), energy: Math.round(clamp(d.checkin.energy || 0, 0, 5)), note: clampStr(d.checkin.note, 200) };
  if (Array.isArray(d.celebrated)) out.celebrated = d.celebrated.filter(validDateStr);
  if (d.sample) out.sample = true;
  if (validDateStr(d.sampleAnchor)) out.sampleAnchor = d.sampleAnchor;
  return out;
}
function validDateStr(v) {
  if (typeof v !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12 || d < 1) return false;
  return d <= daysInMonth(y, mo);
}
function validTime(v) {
  if (typeof v !== "string") return false;
  const m = /^(\d{1,2}):(\d{2})$/.exec(v);
  return !!m && +m[1] >= 0 && +m[1] <= 23 && +m[2] >= 0 && +m[2] <= 59;
}
function normalizeTime(v) {
  if (!validTime(v)) return "";
  const p = v.split(":");
  return pad2(+p[0]) + ":" + p[1];
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(commitSave, 300);
}
function commitSave() {
  saveTimer = null;
  if (!state) return;
  try {
    /* The automatic daily snapshot captures the last known-good data before it changes. */
    const today = realTodayStr();
    if (lastPersisted && snapshotDay !== today) {
      takeSnapshot(lastPersisted);
    }
    state.ui.lastSavedAt = Date.now();
    const serialized = JSON.stringify(state);
    const ok = rawStorageSet(STORE_KEY, serialized);
    lastPersisted = clone(state);
    updateSavedIndicator();
    if (!ok) { storageBlocked = true; updateStorageBanner(); }
  } catch (err) {
    storageBlocked = true;
    updateStorageBanner();
  }
}
function flushSave() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  commitSave();
}

/* ==========================================================================
   DATE HELPERS (local time only; midday anchors avoid DST shifts)
   ========================================================================== */
function pad2(n) { return String(n).padStart(2, "0"); }
function dateStr(y, m, d) { return String(y).padStart(4, "0") + "-" + pad2(m) + "-" + pad2(d); }
function parseDateParts(ds) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ds || "");
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
}
function dateFromStr(ds) {
  const p = parseDateParts(ds);
  return p ? new Date(p.y, p.m - 1, p.d, 12, 0, 0, 0) : new Date(2027, 0, 1, 12);
}
function daysInMonth(y, m) { return new Date(y, m, 0, 12).getDate(); }
function weekday(ds) { return dateFromStr(ds).getDay(); }
function addDays(ds, n) {
  const d = dateFromStr(ds);
  d.setDate(d.getDate() + n);
  return dateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
}
function diffDays(a, b) {
  const pa = parseDateParts(a), pb = parseDateParts(b);
  if (!pa || !pb) return 0;
  return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86400000);
}
function startOfWeek(ds, weekStart) {
  const ws = weekStart == null ? 1 : weekStart;
  const shift = (weekday(ds) - ws + 7) % 7;
  return addDays(ds, -shift);
}
function endOfWeek(ds, weekStart) { return addDays(startOfWeek(ds, weekStart), 6); }
function dayOfYear(ds) { return diffDays(YEAR + "-01-01", ds) + 1; }
function isIn2027(ds) { return typeof ds === "string" && ds.slice(0, 4) === "2027" && validDateStr(ds); }
function realTodayStr() {
  const d = new Date();
  return dateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
}
function plannerToday() { const t = realTodayStr(); return isIn2027(t) ? t : YEAR + "-01-01"; }
function clampPlanDate(ds) {
  if (!validDateStr(ds)) return YEAR + "-01-01";
  if (ds < YEAR + "-01-01") return YEAR + "-01-01";
  if (ds > YEAR + "-12-31") return YEAR + "-12-31";
  return ds;
}
function daysIn2027Before(ds) { return clamp(dayOfYear(ds) - 1, 0, 365); }
function fmtLong(ds, withWeekday) {
  const p = parseDateParts(ds); if (!p) return "";
  return (withWeekday === false ? "" : WEEKDAY_LONG[weekday(ds)] + ", ") + MONTHS[p.m - 1] + " " + p.d;
}
function fmtMedium(ds) {
  const p = parseDateParts(ds); if (!p) return "";
  return WEEKDAY_SHORT[weekday(ds)] + " " + MONTHS_SHORT[p.m - 1] + " " + p.d;
}
function fmtMediumYear(ds) {
  const p = parseDateParts(ds); if (!p) return "";
  return WEEKDAY_SHORT[weekday(ds)] + " " + MONTHS_SHORT[p.m - 1] + " " + p.d + ", " + p.y;
}
function fmtShort(ds) {
  const p = parseDateParts(ds); if (!p) return "";
  return MONTHS_SHORT[p.m - 1] + " " + p.d;
}
function fmtNumDate(ds) {
  const p = parseDateParts(ds); if (!p) return "";
  return MONTHS_SHORT[p.m - 1] + " " + p.d + ", " + p.y;
}
function timeToMinutes(t) {
  if (!validTime(t)) return null;
  const p = t.split(":");
  return (+p[0]) * 60 + (+p[1]);
}
function minutesToTime(mins) {
  mins = ((Math.round(mins) % 1440) + 1440) % 1440;
  return pad2(Math.floor(mins / 60)) + ":" + pad2(mins % 60);
}
function formatTime(t, force24) {
  if (!validTime(t)) return "";
  const use24 = force24 === true || (force24 !== false && state.ui.time24);
  let h = +t.split(":")[0], m = +t.split(":")[1];
  if (use24) return pad2(h) + ":" + pad2(m);
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12; if (h === 0) h = 12;
  return h + ":" + pad2(m) + " " + ap;
}
function formatTimeRange(ev, force24) {
  if (ev.allDay || !validTime(ev.start)) return "All day";
  if (validTime(ev.end)) return formatTime(ev.start, force24) + " – " + formatTime(ev.end, force24);
  return formatTime(ev.start, force24);
}
function nowMinutes() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
function fmtWeekRange(days) {
  if (!days || !days.length) return "";
  const a = days[0], b = days[days.length - 1];
  const pa = parseDateParts(a), pb = parseDateParts(b);
  if (pa.m === pb.m) return MONTHS_SHORT[pa.m - 1] + " " + pa.d + " – " + pb.d + ", " + pb.y;
  if (pa.y === pb.y) return MONTHS_SHORT[pa.m - 1] + " " + pa.d + " – " + MONTHS_SHORT[pb.m - 1] + " " + pb.d + ", " + pb.y;
  return fmtShort(a) + ", " + pa.y + " – " + fmtShort(b) + ", " + pb.y;
}
function timestampLabel(ts) {
  try {
    const d = new Date(ts);
    let h = d.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
    return MONTHS_SHORT[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + " · " + h + ":" + pad2(d.getMinutes()) + " " + ap;
  } catch (err) { return ""; }
}
function fmtBytes(n) {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / 1024 / 1024).toFixed(2) + " MB";
}
function fmtHours(h) { return (Math.round(h * 10) / 10) + " h"; }
function greetingForNow() {
  const h = new Date().getHours();
  let g = "Hello";
  if (h >= 5 && h < 12) g = "Good morning";
  else if (h >= 12 && h < 17) g = "Good afternoon";
  else if (h >= 17 && h < 22) g = "Good evening";
  else g = "Still up";
  return state.profile.name ? g + ", " + state.profile.name : g;
}

/* ==========================================================================
   STATE ACCESSORS
   ========================================================================== */
let state = null;
let activeScreen = "today";

function ensureDay(ds) {
  if (!state.days[ds]) state.days[ds] = blankDay();
  return state.days[ds];
}
function peekDay(ds) { return state.days[ds] || null; }
function getDayData(ds) {
  return state.days[ds] || { priority: "", win: "", notes: "", tasks: [], water: 0, sleep: { hours: 0, quality: 0 }, move: 0, pages: 0, checkin: { mood: 0, energy: 0, note: "" } };
}
function contextToday() { return virtualToday(); }
function virtualToday() {
  const t = realTodayStr();
  if (isIn2027(t)) return t;
  return state.ui.sampleAnchor || (YEAR + "-01-01");
}
function defaultSelectedDate() { return virtualToday(); }
function currentWeekDays() {
  const start = startOfWeek(state.ui.weekAnchor || state.ui.selectedDate || defaultSelectedDate(), state.ui.weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}
function weekSelectedDay(days) {
  days = days || currentWeekDays();
  const cand = state.ui.weekSelected;
  if (cand && days.indexOf(cand) !== -1) return cand;
  if (days.indexOf(state.ui.selectedDate) !== -1) return state.ui.selectedDate;
  const t = realTodayStr();
  if (isIn2027(t) && days.indexOf(t) !== -1) return t;
  return days[0];
}
