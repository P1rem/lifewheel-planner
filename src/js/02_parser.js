/* ==========================================================================
   SMART-ENTRY PARSER (hand-built, no libraries)
   ========================================================================== */
const PARSER_WD_TOKEN = "(?:sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?)";
const PARSER_MONTH_TOKEN = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const PARSER_WEEKDAYS = { sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6 };
const PARSER_MONTHS = { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };

function inferHourPM(h) {
  if (h >= 1 && h <= 6) return h + 12;
  return h;
}
function timeFromParts(h, m, ap) {
  m = m == null ? 0 : Number(m);
  if (!Number.isInteger(h) || !Number.isInteger(m) || m < 0 || m > 59) return null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (ap === "pm" ? 12 : 0);
  } else {
    if (h < 0 || h > 23) return null;
  }
  return pad2(h) + ":" + pad2(m);
}
function resolveDayOfMonth(refDate, dom) {
  const p = parseDateParts(refDate);
  let y = p.y, m = p.m;
  if (dom < p.d) m += 1;
  for (let i = 0; i < 14; i++) {
    if (m > 12) { m = 1; y += 1; }
    if (dom <= daysInMonth(y, m)) return dateStr(y, m, dom);
    m += 1;
  }
  return refDate;
}
function parseSmartEntry(input, opts) {
  opts = opts || {};
  const refDate = opts.refDate || state.ui.selectedDate || defaultSelectedDate();
  const raw = String(input == null ? "" : input).replace(/\s+/g, " ").trim();
  const result = {
    raw: raw, title: "", hasTitle: false, type: "todo", date: refDate, explicitDate: null,
    hasDate: false, hasTime: false, time: "", endTime: "", durationMinutes: 0,
    repeat: null, allDay: true, empty: !raw
  };
  if (!raw) return result;

  let work = raw;
  function consume(re) {
    const m = re.exec(work);
    if (!m) return null;
    work = work.slice(0, m.index) + " " + work.slice(m.index + m[0].length);
    return m;
  }
  function consumeMatch(m) {
    work = work.slice(0, m.index) + " " + work.slice(m.index + m[0].length);
  }

  /* Leading command words are not part of the title. */
  work = work.replace(/^(?:remind me to|remind me|add|schedule)\b[\s,:\-]*/i, "").trim() || work.trim();

  let repeat = null, hasDate = false, explicitDate = null;
  let m;

  /* ---------- Repeat rules first, so their words are not read as dates ---------- */
  m = consume(/\bevery\s+other\s+week\b/i);
  if (m) repeat = { freq: "weekly", interval: 2 };

  if (!repeat && (m = consume(/\bevery\s+weekday\b/i))) repeat = { freq: "weekly", interval: 1, byDay: [1, 2, 3, 4, 5] };

  if (!repeat) {
    const reEveryDays = new RegExp("\\bevery\\s+" + PARSER_WD_TOKEN + "(?:\\s*(?:,|and|&)?\\s*" + PARSER_WD_TOKEN + ")*", "i");
    m = consume(reEveryDays);
    if (m) {
      const days = [];
      const reWd = new RegExp(PARSER_WD_TOKEN, "gi");
      let w;
      while ((w = reWd.exec(m[0]))) {
        const d = PARSER_WEEKDAYS[w[0].toLowerCase()];
        if (d != null && days.indexOf(d) === -1) days.push(d);
      }
      if (days.length) repeat = { freq: "weekly", interval: 1, byDay: days.sort() };
    }
  }

  if (!repeat) {
    m = consume(/\b(?:monthly|every\s+month)\s+(?:on\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)?\b/i);
    if (m) {
      const day = clamp(+m[1], 1, 31);
      repeat = { freq: "monthly", interval: 1, monthDay: day };
    }
  }
  if (!repeat) {
    m = consume(/\b(?:monthly|every\s+month)\b/i);
    if (m) repeat = { freq: "monthly", interval: 1 };
  }
  if (!repeat) {
    m = consume(/\b(?:every\s+day|daily)\b/i);
    if (m) repeat = { freq: "daily", interval: 1 };
  }
  if (!repeat) {
    m = consume(/\b(?:every\s+week|weekly)\b/i);
    if (m) repeat = { freq: "weekly", interval: 1 };
  }

  /* ---------- Dates ---------- */
  /* ISO: 2027-03-02 */
  m = consume(/\b(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/);
  if (m) {
    const y = +m[1], mo = +m[2], d = +m[3];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo)) { explicitDate = dateStr(y, mo, d); hasDate = true; }
  }
  /* Month + day: Jan 14, January 14th, Jan 14 2027 */
  if (!hasDate) {
    m = consume(new RegExp("\\b(" + PARSER_MONTH_TOKEN + ")\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?\\b", "i"));
    if (m) {
      const mo = PARSER_MONTHS[m[1].toLowerCase()];
      const d = +m[2], y = m[3] ? +m[3] : YEAR;
      if (mo && d >= 1 && d <= daysInMonth(y, mo)) { explicitDate = dateStr(y, mo, d); hasDate = true; }
    }
  }
  /* Day + month: 14 Jan, 14th of January */
  if (!hasDate) {
    m = consume(new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(" + PARSER_MONTH_TOKEN + ")\\.?(?:,?\\s*(\\d{4}))?\\b", "i"));
    if (m) {
      const d = +m[1], mo = PARSER_MONTHS[m[2].toLowerCase()], y = m[3] ? +m[3] : YEAR;
      if (mo && d >= 1 && d <= daysInMonth(y, mo)) { explicitDate = dateStr(y, mo, d); hasDate = true; }
    }
  }
  /* "on the 5th" / "the 1st" (next matching day of month) */
  if (!hasDate) {
    m = consume(/\b(?:on\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)\b/i);
    if (m) {
      const dom = +m[1];
      if (dom >= 1 && dom <= 31) { explicitDate = resolveDayOfMonth(refDate, dom); hasDate = true; }
    }
  }
  /* today / tonight / tomorrow */
  if (!hasDate && !repeat) {
    m = consume(/\b(today|tonight|tomorrow)\b/i);
    if (m) {
      const word = m[1].toLowerCase();
      explicitDate = word === "tomorrow" ? addDays(refDate, 1) : refDate;
      hasDate = true;
    }
  }
  /* next / this weekday */
  if (!hasDate) {
    m = consume(new RegExp("\\b(next|this)\\s+(" + PARSER_WD_TOKEN + ")\\b", "i"));
    if (m) {
      const which = m[1].toLowerCase(), target = PARSER_WEEKDAYS[m[2].toLowerCase()];
      let delta = (target - weekday(refDate) + 7) % 7;
      if (which === "next" && delta === 0) delta = 7;
      explicitDate = addDays(refDate, delta);
      hasDate = true;
    }
  }
  /* bare weekday */
  if (!hasDate) {
    m = consume(new RegExp("\\b(" + PARSER_WD_TOKEN + ")\\b", "i"));
    if (m) {
      const target = PARSER_WEEKDAYS[m[1].toLowerCase()];
      const delta = (target - weekday(refDate) + 7) % 7;
      explicitDate = addDays(refDate, delta);
      hasDate = true;
    }
  }

  /* ---------- Times ---------- */
  let time = "", endTime = "", durationMinutes = 0, hasTime = false;

  /* noon / midnight */
  m = consume(/\b(?:12\s*)?(noon|midnight)\b/i);
  if (m) { time = m[1].toLowerCase() === "noon" ? "12:00" : "00:00"; hasTime = true; }

  /* time ranges: 2-3pm, 12-1pm, 9 to 10:30am, 2pm-3pm */
  if (!hasTime) {
    m = consume(/\b(?:from\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|—|\bto\b)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
    if (m) {
      let h1 = +m[1], min1 = m[2] != null ? +m[2] : 0, ap1 = m[3] ? m[3].toLowerCase() : "";
      let h2 = +m[4], min2 = m[5] != null ? +m[5] : 0, ap2 = m[6] ? m[6].toLowerCase() : "";
      const validMin = min1 >= 0 && min1 <= 59 && min2 >= 0 && min2 <= 59;
      if (validMin) {
        let sMin, eMin;
        if (ap1 || ap2) {
          if (!ap1) ap1 = ap2;
          if (!ap2) ap2 = ap1;
          if (h1 >= 1 && h1 <= 12 && h2 >= 1 && h2 <= 12) {
            sMin = ((h1 % 12) + (ap1 === "pm" ? 12 : 0)) * 60 + min1;
            eMin = ((h2 % 12) + (ap2 === "pm" ? 12 : 0)) * 60 + min2;
            /* "11-1pm" means 11am to 1pm; "12-1pm" stays noon to 1pm. */
            if (eMin <= sMin && ap1 === ap2) {
              if (sMin >= 12 * 60 && sMin - 12 * 60 < eMin) sMin -= 12 * 60;
              else if (eMin + 24 * 60 > sMin + 18 * 60) { /* implausible */ }
              if (eMin <= sMin) eMin += 24 * 60;
            }
          }
        } else if (h1 >= 0 && h1 <= 23 && h2 >= 0 && h2 <= 23) {
          sMin = inferHourPM(h1) * 60 + min1;
          eMin = inferHourPM(h2) * 60 + min2;
          if (eMin === sMin) eMin += 24 * 60;
        }
        if (sMin != null && eMin != null) {
          let dur = eMin - sMin;
          if (dur <= 0) dur += 24 * 60;
          if (dur > 0 && dur <= 18 * 60) {
            time = minutesToTime(sMin % (24 * 60));
            endTime = minutesToTime(eMin % (24 * 60));
            durationMinutes = dur;
            hasTime = true;
          }
        }
      }
    }
  }

  /* 4pm, 4:30pm, at 4pm */
  if (!hasTime) {
    m = consume(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    if (m) {
      const t = timeFromParts(+m[1], m[2], m[3].toLowerCase());
      if (t) { time = t; hasTime = true; }
    }
  }
  /* at 8, at 16:30, at 8:30 */
  if (!hasTime) {
    m = consume(/\bat\s+(\d{1,2})(?::(\d{2}))?(?:\s*(am|pm))?\b/i);
    if (m) {
      const h = +m[1], min = m[2] != null ? +m[2] : 0, ap = m[3] ? m[3].toLowerCase() : "";
      let t = null;
      if (ap) t = timeFromParts(h, min, ap);
      else if (h >= 0 && h <= 23) t = timeFromParts(inferHourPM(h), min, "");
      if (t) {
        time = t; hasTime = true;
        if (durationMinutes === 0) { /* no implicit end for a single time */ }
      }
    }
  }
  /* 16:00 or 9:30 (24-hour) */
  if (!hasTime) {
    m = consume(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (m) { time = pad2(+m[1]) + ":" + m[2]; hasTime = true; }
  }

  /* ---------- Resolve a date (and repeat anchors) ---------- */
  let finalDate = refDate;
  if (hasDate && explicitDate) {
    finalDate = explicitDate;
  } else if (repeat) {
    if (repeat.freq === "weekly") {
      if (!repeat.byDay && hasDate && explicitDate) repeat.byDay = [weekday(explicitDate)];
      if (repeat.byDay && !hasDate) {
        finalDate = startOfWeek(refDate, state.ui.weekStart);
        if (diffDays(finalDate, refDate) > 0) finalDate = refDate;
        /* Keep a weekly anchor inside 2027 even when Jan 1 falls late in the week. */
        if (finalDate < YEAR + "-01-01") finalDate = YEAR + "-01-01";
      } else {
        finalDate = refDate;
      }
      if (!repeat.byDay) repeat.byDay = [weekday(finalDate)];
    } else if (repeat.freq === "monthly") {
      const dom = repeat.monthDay || Number(refDate.slice(8, 10));
      repeat.monthDay = dom;
      finalDate = resolveDayOfMonth(refDate, dom);
    } else {
      finalDate = refDate;
    }
  }
  if (!hasDate && repeat) hasDate = false; /* day chosen from context, not an explicit phrase */

  /* ---------- Clean the title ---------- */
  let title = work.replace(/\s+/g, " ").trim();
  let prev;
  do {
    prev = title;
    title = title.replace(/[\s,;:\-–—]+$/g, "").trim();
    title = title.replace(/(?:^|\s)(?:on|at|by|from)$/i, "").trim();
    title = title.replace(/^(?:on|at|by|from)\b[\s,;:\-–—]*/i, "").trim();
  } while (title !== prev);
  title = title.replace(/\s+([,.;!?])/g, "$1").replace(/^[,;:\-–—\s]+|[,;:\-–—\s]+$/g, "").trim();
  if (title) title = title.charAt(0).toUpperCase() + title.slice(1);

  const isEvent = hasTime || hasDate || !!repeat;
  const resultOut = {
    raw: raw, title: title || "Untitled", hasTitle: !!title, type: isEvent ? "event" : "todo",
    date: finalDate, explicitDate: hasDate ? explicitDate : null, hasDate: hasDate,
    hasTime: hasTime, time: time, endTime: endTime, durationMinutes: durationMinutes,
    repeat: repeat, allDay: !hasTime, empty: false
  };
  return resultOut;
}
