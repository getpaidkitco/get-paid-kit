/* Light/dark toggle. Defaults to the system setting; a choice made with the button is kept in localStorage ("gpk-theme"). No cookies. */
(function () {
  "use strict";
  var d = document.documentElement, b = document.querySelector(".theme-toggle");
  if (!b) return;
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function current() { var t = d.getAttribute("data-theme"); return t || (mq && mq.matches ? "dark" : "light"); }
  function sync() { var dark = current() === "dark"; b.setAttribute("aria-pressed", dark ? "true" : "false"); b.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode"); }
  b.addEventListener("click", function () { var next = current() === "dark" ? "light" : "dark"; d.setAttribute("data-theme", next); try { localStorage.setItem("gpk-theme", next); } catch (e) {} sync(); });
  if (mq && mq.addEventListener) mq.addEventListener("change", sync);
  sync();
})();
