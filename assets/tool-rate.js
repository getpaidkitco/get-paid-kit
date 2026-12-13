/* Tool 2: Freelance Hourly Rate Calculator. Runs in the browser; nothing is sent or saved. */
(function (root) {
  "use strict";
  var G = root.GPK;
  function compute(i) {
    var billableHours = i.hoursPerWeek * (52 - i.weeksOff);
    var profitBeforeSetAside = (i.takeHome + i.health + i.retirement) / (1 - i.setAsidePct / 100);
    var revenueNeeded = profitBeforeSetAside + i.costs;
    var revenueWithBuffer = revenueNeeded * (1 + i.bufferPct / 100);
    var hourly = revenueWithBuffer / billableHours;
    return { billableHours: billableHours, profitBeforeSetAside: profitBeforeSetAside, revenueNeeded: revenueNeeded,
      revenueWithBuffer: revenueWithBuffer, hourly: hourly, floor: revenueNeeded / billableHours,
      day: hourly * i.dayHours, week: hourly * i.hoursPerWeek,
      whatIf: [15, 20, 25, 30].map(function (h) { return { hours: h, hourly: revenueWithBuffer / (h * (52 - i.weeksOff)) }; }) };
  }
  var RULES = [
    ["takeHome", "Take-home pay", 0, Infinity], ["health", "Health insurance", 0, Infinity], ["retirement", "Retirement saving", 0, Infinity],
    ["costs", "Business costs", 0, Infinity], ["setAsidePct", "Tax set-aside %", 0, 60], ["bufferPct", "Profit buffer %", 0, 50],
    ["hoursPerWeek", "Billable hours per week", 1, 60], ["weeksOff", "Weeks off", 0, 51], ["dayHours", "Billable hours in a billed day", 1, 12]
  ];
  function validate(i) {
    var e = [];
    RULES.forEach(function (r) { var v = i[r[0]]; if (!isFinite(v) || v < r[2] || v > r[3]) e.push(r[1] + " must be " + (r[3] === Infinity ? ("a number of at least " + r[2]) : ("between " + r[2] + " and " + r[3])) + "."); });
    return e;
  }
  function roundUp(x, step) { return step ? Math.ceil(G.r2(x) / step - 1e-9) * step : x; }
  root.GPKRate = { compute: compute, validate: validate, roundUp: roundUp };

  if (typeof document === "undefined") return;
  function $(id) { return document.getElementById(id); }
  var IDS = { takeHome: "rc-takehome", health: "rc-health", retirement: "rc-retire", costs: "rc-costs", setAsidePct: "rc-setaside",
    bufferPct: "rc-buffer", hoursPerWeek: "rc-hours", weeksOff: "rc-weeks", dayHours: "rc-dayhours" };
  function read() { var i = {}; Object.keys(IDS).forEach(function (k) { i[k] = G.num($(IDS[k]).value); }); return i; }
  var m = function (x) { return G.money(x); };
  var summary = "";
  function run() {
    var i = read(), e = validate(i), err = $("rc-errors");
    err.hidden = !e.length; err.innerHTML = e.length ? "<ul>" + e.map(function (x) { return "<li>" + G.esc(x) + "</li>"; }).join("") + "</ul>" : "";
    $("rc-out").hidden = !!e.length;
    if (e.length) return;
    var r = compute(i), step = +$("rc-round").value;
    $("rc-hourly").textContent = m(r.hourly);
    $("rc-hourly-rounded").textContent = step ? ("Rounded up to the nearest $" + step + ": " + m(roundUp(r.hourly, step))) : "";
    $("rc-floor").textContent = m(r.floor);
    $("rc-day").textContent = m(r.day); $("rc-day-h").textContent = i.dayHours;
    $("rc-week").textContent = m(r.week); $("rc-week-h").textContent = i.hoursPerWeek;
    var rows = [
      ["1. Billable hours a year", i.hoursPerWeek + " h x (52 - " + i.weeksOff + " weeks off)", r.billableHours.toLocaleString("en-US") + " h"],
      ["2. Profit needed before the set-aside", "(" + m(i.takeHome) + " + " + m(i.health) + " + " + m(i.retirement) + ") / (1 - " + i.setAsidePct + "%)", m(r.profitBeforeSetAside)],
      ["3. Revenue needed", m(r.profitBeforeSetAside) + " + " + m(i.costs) + " business costs", m(r.revenueNeeded)],
      ["4. Revenue with buffer", m(r.revenueNeeded) + " x (1 + " + i.bufferPct + "%)", m(r.revenueWithBuffer)],
      ["5. Hourly rate", m(r.revenueWithBuffer) + " / " + r.billableHours.toLocaleString("en-US") + " h", m(r.hourly)],
      ["6. Floor rate (no buffer)", m(r.revenueNeeded) + " / " + r.billableHours.toLocaleString("en-US") + " h", m(r.floor)],
      ["7. Day and week rates", "hourly x " + i.dayHours + " h; hourly x " + i.hoursPerWeek + " h", m(r.day) + "; " + m(r.week)]
    ];
    $("rc-steps").innerHTML = rows.map(function (x) { return "<tr><td>" + G.esc(x[0]) + "</td><td>" + G.esc(x[1]) + "</td><td>" + G.esc(x[2]) + "</td></tr>"; }).join("");
    $("rc-whatif").innerHTML = r.whatIf.map(function (w) { return "<tr" + (w.hours === i.hoursPerWeek ? ' class="here"' : "") + "><td>" + w.hours + " h a week</td><td>" + (w.hours * (52 - i.weeksOff)).toLocaleString("en-US") + " h</td><td>" + m(w.hourly) + "</td></tr>"; }).join("");
    summary = "Hourly rate: " + m(r.hourly) + "\nFloor rate (no buffer): " + m(r.floor) + "\nDay rate (" + i.dayHours + " h): " + m(r.day) + "\nWeekly rate (" + i.hoursPerWeek + " h): " + m(r.week) +
      "\nBillable hours a year: " + r.billableHours + "\nRevenue with buffer: " + m(r.revenueWithBuffer) + "\n(Get Paid Kit freelance hourly rate calculator)";
  }
  document.addEventListener("DOMContentLoaded", function () {
    run();
    var form = $("rc-form");
    var onChange = function () { run(); G.countOnce("tool-rate-calc"); };
    form.addEventListener("input", onChange); form.addEventListener("change", onChange);
    form.addEventListener("submit", function (e) { e.preventDefault(); onChange(); });
    $("rc-copy").addEventListener("click", function () { G.copyText(summary, this); G.countOnce("tool-rate-copy"); });
  });
})(typeof window !== "undefined" ? window : globalThis);
