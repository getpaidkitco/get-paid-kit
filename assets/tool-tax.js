/* Tool 4: Freelance Tax Set-Aside Calculator. Not tax advice. Runs in the browser; nothing is sent or saved. */
(function (root) {
  "use strict";
  var G = root.GPK;
  // SSA contribution and benefit base: https://www.ssa.gov/oact/cola/cbb.html (checked Dec 13, 2026).
  var WAGE_BASE = { "2026": 184500, "2027": 192300 };
  // IRS Topic 554: 92.35% of net earnings, $400 threshold, 12.4% Social Security, 2.9% Medicare.
  function compute(i) {
    var net = Math.max(0, i.gross - i.expenses);
    var base = i.basis === "gross" ? i.gross : net;
    var total = base * i.pct / 100;
    var eff = i.gross > 0 ? total / i.gross : 0;
    var se = { earnings: 0, ss: 0, medicare: 0, total: 0 };
    if (net * 0.9235 >= 400) {
      se.earnings = net * 0.9235;
      se.ss = 0.124 * Math.min(se.earnings, WAGE_BASE[String(i.year)]);
      se.medicare = 0.029 * se.earnings;
      se.total = G.r2(se.ss) + G.r2(se.medicare);
    }
    return { net: net, base: base, total: total, perQuarter: total / 4, perMonth: total / 12, effectiveOnGross: eff,
      perPayment: i.payment > 0 ? i.payment * eff : null, se: se, sePctOfNet: net > 0 ? se.total / net : 0,
      warn: se.total > 0 && total < se.total, wageBase: WAGE_BASE[String(i.year)] };
  }
  function validate(i) {
    var e = [];
    if (!(i.gross >= 0)) e.push("Enter expected business income of 0 or more.");
    if (!(i.expenses >= 0)) e.push("Enter business expenses of 0 or more.");
    if (!(i.pct >= 0 && i.pct <= 100)) e.push("Enter a set-aside percentage from 0 to 100.");
    if (!(isNaN(i.payment) || i.payment >= 0)) e.push("Enter a payment amount of 0 or more, or leave it empty.");
    if (!WAGE_BASE[String(i.year)]) e.push("Pick a tax year.");
    return e;
  }
  root.GPKTax = { compute: compute, validate: validate, WAGE_BASE: WAGE_BASE };

  if (typeof document === "undefined") return;
  function $(id) { return document.getElementById(id); }
  function run() {
    var i = { gross: G.num($("tx-gross").value), expenses: G.num($("tx-exp").value), pct: G.num($("tx-pct").value), basis: $("tx-basis").value,
      year: $("tx-year").value, payment: G.num($("tx-pay").value) };
    var e = validate(i), err = $("tx-errors");
    err.hidden = !e.length; err.innerHTML = e.length ? "<ul>" + e.map(function (x) { return "<li>" + G.esc(x) + "</li>"; }).join("") + "</ul>" : "";
    $("tx-out").hidden = !!e.length;
    if (e.length) return;
    var r = compute(i), m = G.money;
    $("tx-net").textContent = m(r.net);
    $("tx-base-label").textContent = i.basis === "gross" ? "gross income" : "net profit";
    $("tx-total").textContent = m(r.total);
    $("tx-q").textContent = m(r.perQuarter); $("tx-m").textContent = m(r.perMonth);
    $("tx-eff").textContent = G.pct(r.effectiveOnGross, 2);
    $("tx-perpay-row").hidden = r.perPayment === null;
    if (r.perPayment !== null) { $("tx-pay-echo").textContent = m(i.payment); $("tx-perpay").textContent = m(r.perPayment); }
    $("tx-se-earn").textContent = m(r.se.earnings); $("tx-se-ss").textContent = m(r.se.ss); $("tx-se-med").textContent = m(r.se.medicare);
    $("tx-se-total").textContent = m(r.se.total); $("tx-se-pct").textContent = G.pct(r.sePctOfNet, 2);
    $("tx-wb").textContent = m(r.wageBase).replace(".00", ""); $("tx-wb-year").textContent = i.year;
    $("tx-se-under").hidden = r.net * 0.9235 >= 400;
    $("tx-warn").hidden = !r.warn;
  }
  document.addEventListener("DOMContentLoaded", function () {
    run();
    var f = $("tx-form"), c = function () { run(); G.countOnce("tool-taxsetaside-calc"); };
    f.addEventListener("input", c); f.addEventListener("change", c);
    f.addEventListener("submit", function (e) { e.preventDefault(); c(); });
    Array.prototype.forEach.call(document.querySelectorAll("a.irs-link"), function (a) { a.addEventListener("click", function () { G.countOnce("tool-taxsetaside-irs-click"); }); });
  });
})(typeof window !== "undefined" ? window : globalThis);
