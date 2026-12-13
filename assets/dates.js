/* Get Paid Kit: UTC calendar-date helpers (no time zone drift). Used by tools 1 and 3. */
(function (root) {
  "use strict";
  var DAY = 86400000;
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var WDL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function parse(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
    if (!m) return null;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return iso(t) === s ? t : null;
  }
  function iso(t) { var d = new Date(t); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function addDays(t, n) { return t + n * DAY; }
  function diffDays(a, b) { return Math.round((a - b) / DAY); }
  function weekday(t) { return new Date(t).getUTCDay(); }
  function isWeekend(t) { var w = weekday(t); return w === 0 || w === 6; }
  function prevBusiness(t) { while (isWeekend(t)) t -= DAY; return t; }
  function nextBusiness(t) { while (isWeekend(t)) t += DAY; return t; }
  function fmtLong(t) { var d = new Date(t); return MON[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear(); }
  function fmtShort(t) { var d = new Date(t); return WD[d.getUTCDay()] + " " + MON[d.getUTCMonth()].slice(0, 3) + " " + d.getUTCDate(); }
  function fmtShortYear(t) { return fmtShort(t) + ", " + new Date(t).getUTCFullYear(); }
  function fmtFull(t) { var d = new Date(t); return WDL[d.getUTCDay()] + ", " + fmtLong(t); }
  function todayISO() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  root.GPKDates = { DAY: DAY, parse: parse, iso: iso, addDays: addDays, diffDays: diffDays, weekday: weekday, isWeekend: isWeekend,
    prevBusiness: prevBusiness, nextBusiness: nextBusiness, fmtLong: fmtLong, fmtShort: fmtShort, fmtShortYear: fmtShortYear,
    fmtFull: fmtFull, todayISO: todayISO, WDL: WDL };
})(typeof window !== "undefined" ? window : globalThis);
