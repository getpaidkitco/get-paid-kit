/* Tool 3: Invoice Due Date Calculator and Invoice Number Builder. Runs in the browser; nothing is sent or saved. */
(function (root) {
  "use strict";
  var D = root.GPKDates, G = root.GPK;
  function dueCalc(i) {
    var errors = [];
    var inv = D.parse(i.invoiceDate);
    if (inv === null) errors.push("Pick the invoice date.");
    var n, disc = i.terms === "discount";
    if (i.terms === "receipt") n = 0;
    else if (i.terms === "custom") n = G.num(i.customDays);
    else if (disc) n = G.num(i.netDays);
    else n = +i.terms;
    if (!(n >= 0 && n <= 3650 && Math.floor(n) === n)) errors.push("Enter the number of days as a whole number from 0 to 3650.");
    var x = G.num(i.discPct), y = G.num(i.discDays), amount = i.amount === "" || i.amount == null ? NaN : G.num(i.amount);
    if (disc) {
      if (!(x > 0 && x < 100)) errors.push("Enter a discount percentage between 0 and 100.");
      if (!(y >= 0 && Math.floor(y) === y)) errors.push("Enter the discount days as a whole number.");
      else if (!(y < n)) errors.push("The discount days must be fewer than the net days.");
    }
    if (String(i.amount || "").trim() !== "" && !(amount > 0)) errors.push("Enter an amount greater than 0, or leave it empty.");
    if (errors.length) return { errors: errors };
    var dueT = D.addDays(inv, n);
    var out = { errors: [], invoice: inv, days: n, due: dueT, dueWeekend: D.isWeekend(dueT) };
    var rem = [
      { label: "Reminder 3 days before", raw: D.addDays(dueT, -3), side: "before" },
      { label: "Due date", raw: dueT, side: "on" },
      { label: "First overdue (3 days after)", raw: D.addDays(dueT, 3), side: "after" },
      { label: "Second follow-up (14 days after)", raw: D.addDays(dueT, 14), side: "after" }
    ];
    out.reminders = rem.map(function (r) {
      var sug = r.side === "before" ? D.prevBusiness(r.raw) : r.side === "after" ? D.nextBusiness(r.raw) : r.raw;
      var note = "";
      if (r.side === "on" && D.isWeekend(r.raw)) note = "Falls on a weekend; many clients pay the next business day";
      else if (sug !== r.raw) note = "Moved from " + D.fmtShort(r.raw) + " (weekend)";
      return { label: r.label, raw: r.raw, send: sug, note: note };
    });
    if (disc) {
      out.discountDeadline = D.addDays(inv, y);
      out.discountWeekend = D.isWeekend(out.discountDeadline);
      out.discPct = x; out.discDays = y;
      out.annualCost = (x / (100 - x)) * (365 / (n - y));
      if (amount > 0) {
        var cents = Math.round(amount * 100);
        var dc = Math.round(cents * x / 100);
        out.amount = cents / 100; out.discountAmount = dc / 100; out.amountIfEarly = (cents - dc) / 100;
      }
    }
    return out;
  }
  function invoiceNumbers(i) {
    var digits = +i.digits || 4, start = G.num(i.start), sep = i.sep === "none" ? "" : i.sep === "slash" ? "/" : "-";
    if (!(start >= 0 && Math.floor(start) === start)) return { errors: ["Enter a starting number as a whole number (0 or more)."] };
    var parts = [];
    var prefix = String(i.prefix || "").trim(), client = String(i.client || "").trim().toUpperCase().replace(/\s+/g, "");
    if (prefix) parts.push(prefix);
    var t = D.parse(i.date);
    if (i.year && t !== null) parts.push(String(new Date(t).getUTCFullYear()));
    if (i.month && t !== null) parts.push(("0" + (new Date(t).getUTCMonth() + 1)).slice(-2));
    if (client) parts.push(client);
    var list = [];
    for (var k = 0; k < 5; k++) { var s = String(start + k); while (s.length < digits) s = "0" + s; list.push(parts.concat([s]).join(sep)); }
    return { errors: [], list: list };
  }
  root.GPKDue = { dueCalc: dueCalc, invoiceNumbers: invoiceNumbers };

  if (typeof document === "undefined") return;
  function $(id) { return document.getElementById(id); }
  var copyTxt = "";
  function errs(el, e) { el.hidden = !e.length; el.innerHTML = e.length ? "<ul>" + e.map(function (x) { return "<li>" + G.esc(x) + "</li>"; }).join("") + "</ul>" : ""; }
  function runA() {
    var t = $("dd-terms").value;
    $("dd-custom-wrap").hidden = t !== "custom"; $("dd-disc-wrap").hidden = t !== "discount";
    var r = dueCalc({ invoiceDate: $("dd-date").value, terms: t, customDays: $("dd-custom").value, discPct: $("dd-discpct").value,
      discDays: $("dd-discdays").value, netDays: $("dd-net").value, amount: $("dd-amount").value });
    errs($("dd-errors"), r.errors); $("dd-out").hidden = !!r.errors.length;
    if (r.errors.length) return;
    var h = "<p class=\"big\">Due " + G.esc(D.fmtFull(r.due)) + "</p><p>" + r.days + " calendar days after the invoice date (" + G.esc(D.fmtFull(r.invoice)) + ").</p>";
    if (r.dueWeekend) h += "<p class=\"note\">Falls on a weekend; many clients pay the next business day.</p>";
    copyTxt = "Invoice date: " + D.fmtFull(r.invoice) + "\nDue date: " + D.fmtFull(r.due);
    if (r.discountDeadline !== undefined) {
      h += "<p><strong>Discount deadline:</strong> " + G.esc(D.fmtFull(r.discountDeadline)) + (r.discountWeekend ? " <span class=\"note\">(falls on a weekend)</span>" : "") + "</p>";
      copyTxt += "\nDiscount deadline: " + D.fmtFull(r.discountDeadline);
      if (r.discountAmount !== undefined) {
        h += "<p>Discount: " + G.money(r.discountAmount) + ". Paid early: " + G.money(r.amountIfEarly) + " instead of " + G.money(r.amount) + ".</p>";
        copyTxt += "\nPaid early: " + G.money(r.amountIfEarly) + " (discount " + G.money(r.discountAmount) + ")";
      }
      h += "<p><strong>Cost of skipping the discount:</strong> " + G.pct(r.annualCost, 1) + " a year. Formula: (" + r.discPct + " / (100 - " + r.discPct + ")) x (365 / (" + r.days + " - " + r.discDays + ")).</p>";
    }
    $("dd-result").innerHTML = h;
    $("dd-rem").innerHTML = r.reminders.map(function (x) { return "<tr><td>" + G.esc(x.label) + "</td><td>" + G.esc(D.fmtShortYear(x.send)) + "</td><td>" + G.esc(x.note) + "</td></tr>"; }).join("");
    copyTxt += "\nReminders: " + r.reminders.map(function (x) { return D.fmtShortYear(x.send); }).join("; ");
    runB();
  }
  function runB() {
    var r = invoiceNumbers({ prefix: $("in-prefix").value, year: $("in-year").checked, month: $("in-month").checked, client: $("in-client").value,
      start: $("in-start").value, digits: $("in-digits").value, sep: $("in-sep").value, date: $("dd-date").value });
    errs($("in-errors"), r.errors);
    $("in-list").innerHTML = r.errors.length ? "" : r.list.map(function (x) { return "<li><code>" + G.esc(x) + "</code></li>"; }).join("");
  }
  document.addEventListener("DOMContentLoaded", function () {
    $("dd-date").value = D.todayISO();
    runA();
    var a = function () { runA(); G.countOnce("tool-duedate-calc"); };
    $("dd-form").addEventListener("input", a); $("dd-form").addEventListener("change", a);
    $("dd-form").addEventListener("submit", function (e) { e.preventDefault(); a(); });
    var b = function () { runB(); G.countOnce("tool-invoicenum-generate"); };
    $("in-form").addEventListener("input", b); $("in-form").addEventListener("change", b);
    $("in-form").addEventListener("submit", function (e) { e.preventDefault(); b(); });
    $("dd-copy").addEventListener("click", function () { G.copyText(copyTxt, this); G.countOnce("tool-duedate-copy"); });
  });
})(typeof window !== "undefined" ? window : globalThis);
