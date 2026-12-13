/* Get Paid Kit shared helpers: money formatting, copy buttons, one-time GoatCounter events. No storage, no cookies. */
(function (root) {
  "use strict";
  function r2(x) { return Math.round((x + (x >= 0 ? 1 : -1) * 1e-9) * 100) / 100; }
  function money(x, cur) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(r2(x));
  }
  function pct(x, dp) { return (Math.round(x * Math.pow(10, dp + 2) + 1e-9) / Math.pow(10, dp)).toFixed(dp) + "%"; }
  function num(v) { var s = String(v == null ? "" : v).replace(/[,\s$]/g, ""); if (s === "") return NaN; var n = Number(s); return isFinite(n) ? n : NaN; }
  var fired = {};
  function countOnce(name) {
    if (fired[name]) return;
    fired[name] = true;
    var send = function () {
      if (root.goatcounter && root.goatcounter.count) root.goatcounter.count({ path: name, title: name, event: true });
    };
    if (root.goatcounter && root.goatcounter.count) send();
    else if (root.addEventListener) root.addEventListener("load", send);
  }
  function fallback(text) {
    var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "absolute"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta);
  }
  function copyText(text, btn) {
    var done = function () { if (btn) { var o = btn.getAttribute("data-label") || btn.textContent; btn.setAttribute("data-label", o); btn.textContent = "Copied"; setTimeout(function () { btn.textContent = o; }, 1500); } };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); }); }
    else { fallback(text); done(); }
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  root.GPK = { r2: r2, money: money, pct: pct, num: num, countOnce: countOnce, copyText: copyText, esc: esc };
})(typeof window !== "undefined" ? window : globalThis);
