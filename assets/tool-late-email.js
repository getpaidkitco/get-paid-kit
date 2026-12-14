/* Tool 1: Late Invoice Email Generator. Runs in the browser; nothing is sent or saved. */
(function (root) {
  "use strict";
  var D = root.GPKDates, G = root.GPK;
  var STAGES = { headsup: "Heads-up", due: "Due today", overdue1: "First overdue", overdue2: "Second follow-up" };
  // Stages 1 to 3: wording matches the free "3 Emails to Rescue a Late Invoice" exactly. Stage 4: plan draft (needs Growth Lead review).
  var TPL = {
    headsup: { subject: "Quick heads-up: Invoice [NUMBER] due [DATE]",
      body: "Hi [CLIENT NAME],\n\nJust a friendly reminder that Invoice [NUMBER] for [AMOUNT] is due on [DATE].\n\nI've attached it again for convenience. Let me know if you need anything from my side to process it.\n[LINKLINE]\nThanks,\n[YOUR NAME]" },
    due: { subject: "Invoice [NUMBER] is due today",
      body: "Hi [CLIENT NAME],\n\nInvoice [NUMBER] for [AMOUNT] is due today.\n\nPayment link / instructions: [LINK OR DETAILS]\n\nIf it's already on the way, thank you. Please disregard this note.\n\nBest,\n[YOUR NAME]" },
    overdue1: { subject: "Following up: Invoice [NUMBER]",
      body: "Hi [CLIENT NAME],\n\nI'm following up on Invoice [NUMBER] for [AMOUNT], which was due on [DATE] and is now a few days past due.\n\nCould you let me know when I can expect payment?\n\nAttached again for easy reference.\n[LINKLINE][FEELINE]\nThanks,\n[YOUR NAME]" },
    overdue2: { subject: "Invoice [NUMBER] is now [N] days overdue",
      body: "Hi [CLIENT NAME],\n\nInvoice [NUMBER] for [AMOUNT] was due on [DATE] and is now [N] days overdue. I have not had a reply to my earlier emails, so I want to make sure it has not slipped through.\n\nCould you confirm by [CONFIRM DATE] when payment will be sent? If something is holding it up, tell me what it is and I will help sort it out.\n\nPayment link / instructions: [LINK OR DETAILS]\n[FEELINE]\nThanks,\n[YOUR NAME]" }
  };
  function autoStage(d) {
    if (d < -7) return "too-early";
    if (d <= -1) return "headsup";
    if (d === 0) return "due";
    if (d <= 13) return "overdue1";
    return "overdue2";
  }
  function schedule(due) {
    var rows = [
      { key: "headsup", label: "Heads-up (3 days before)", raw: D.addDays(due, -3), side: "before" },
      { key: "due", label: "Due today", raw: due, side: "on" },
      { key: "overdue1", label: "First overdue (3 days after)", raw: D.addDays(due, 3), side: "after" },
      { key: "overdue2", label: "Second follow-up (14 days after)", raw: D.addDays(due, 14), side: "after" }
    ];
    return rows.map(function (r) {
      var send = r.side === "after" ? D.nextBusiness(r.raw) : D.prevBusiness(r.raw);
      return { key: r.key, label: r.label, raw: r.raw, send: send, moved: send !== r.raw,
        note: send !== r.raw ? ("Moved from " + D.fmtShort(r.raw) + " (weekend)") : "" };
    });
  }
  function fill(s, map) { return s.replace(/\[([A-Z ]+)\]/g, function (m, k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : m; }); }
  function generate(inp) {
    var errors = [];
    var you = String(inp.you || "").trim(), client = String(inp.client || "").trim(), inv = String(inp.invoice || "").trim();
    var amount = G.num(inp.amount), cur = inp.currency || "USD";
    var due = D.parse(inp.due), today = D.parse(inp.today);
    if (!you) errors.push("Add your name or business.");
    if (!client) errors.push("Add the client name.");
    if (!inv) errors.push("Add the invoice number.");
    if (!(amount > 0)) errors.push("Enter an amount greater than 0.");
    if (due === null) errors.push("Pick the due date.");
    if (today === null) errors.push("Pick today's date.");
    if (errors.length) return { errors: errors };
    var days = D.diffDays(today, due);
    var auto = autoStage(days);
    var stage = inp.stage && inp.stage !== "auto" ? inp.stage : auto;
    var out = { errors: [], daysOverdue: days, autoStage: auto, stage: stage, schedule: schedule(due), warnings: [] };
    if (stage === "too-early") {
      out.tooEarlyDate = D.prevBusiness(D.addDays(due, -3));
      out.message = "Too early: send the heads-up on " + D.fmtFull(out.tooEarlyDate) + ".";
      return out;
    }
    if ((stage === "overdue1" || stage === "overdue2") && days < 1) out.warnings.push("Your dates say this invoice is not overdue yet. Check the due date and today's date.");
    if ((stage === "headsup") && days >= 0) out.warnings.push("Your dates say the due date has already arrived. A heads-up is meant for before the due date.");
    var amountTxt = G.money(amount, cur);
    var link = String(inp.link || "").trim();
    var feeLine = "";
    if (inp.feeOn) {
      var pctv = G.num(inp.feePct);
      if (!(pctv > 0)) { out.errors.push("Enter a late fee percentage greater than 0, or untick the late fee box."); return out; }
      var feeCents = Math.round(Math.round(amount * 100) * pctv / 100);
      out.feeAmount = feeCents / 100;
      var pctTxt = String(pctv) + "%" + (inp.feeMode === "flat" ? "" : " per month");
      if (stage === "overdue1" || stage === "overdue2") feeLine = "\nA late fee of " + pctTxt + " (" + G.money(out.feeAmount, cur) + ") applies under the payment terms in our agreement.\n";
      else out.warnings.push("The late fee line is only added to overdue emails.");
    }
    var map = {
      "YOUR NAME": you, "CLIENT NAME": client, "NUMBER": inv, "AMOUNT": amountTxt, "DATE": D.fmtLong(due),
      "N": String(days), "CONFIRM DATE": D.fmtLong(D.nextBusiness(D.addDays(today, 3))),
      "LINK OR DETAILS": link || "[add your payment link or details]",
      "LINKLINE": link ? ("\nPayment link / instructions: " + link + "\n") : "",
      "FEELINE": feeLine
    };
    var t = TPL[stage];
    out.subject = fill(t.subject, map);
    out.body = fill(t.body, map).replace(/\n{3,}/g, "\n\n");
    if (stage === "overdue2" && days === 1) { out.subject = out.subject.replace("1 days", "1 day"); out.body = out.body.replace("1 days", "1 day"); }
    out.mailto = "mailto:?subject=" + encodeURIComponent(out.subject) + "&body=" + encodeURIComponent(out.body);
    out.mailtoOk = out.mailto.length <= 1900;
    return out;
  }
  root.GPKLate = { generate: generate, schedule: schedule, autoStage: autoStage, STAGES: STAGES };

  if (typeof document === "undefined") return;
  function $(id) { return document.getElementById(id); }
  function read() {
    return { you: $("le-you").value, client: $("le-client").value, invoice: $("le-inv").value, amount: $("le-amount").value,
      currency: $("le-cur").value, due: $("le-due").value, today: $("le-today").value, link: $("le-link").value,
      stage: $("le-stage").value, feeOn: $("le-fee").checked, feePct: $("le-feepct").value, feeMode: $("le-feemode").value };
  }
  var last = null;
  function render(r) {
    var err = $("le-errors"), out = $("le-out");
    err.innerHTML = ""; err.hidden = true;
    if (r.errors && r.errors.length) { err.innerHTML = "<ul>" + r.errors.map(function (e) { return "<li>" + G.esc(e) + "</li>"; }).join("") + "</ul>"; err.hidden = false; out.hidden = true; return; }
    out.hidden = false;
    var d = r.daysOverdue;
    var status = d > 0 ? (d + (d === 1 ? " day" : " days") + " overdue") : d === 0 ? "Due today" : (-d + (d === -1 ? " day" : " days") + " until the due date");
    $("le-status").textContent = status + ". Stage: " + (r.stage === "too-early" ? "Too early" : STAGES[r.stage]) + (($("le-stage").value === "auto") ? " (picked from your dates)" : " (chosen by you)") + ".";
    $("le-warn").innerHTML = (r.warnings || []).map(function (w) { return "<p>" + G.esc(w) + "</p>"; }).join("");
    $("le-email").hidden = r.stage === "too-early";
    $("le-early").hidden = r.stage !== "too-early";
    if (r.stage === "too-early") $("le-early").textContent = r.message;
    else {
      $("le-subject").value = r.subject; $("le-body").value = r.body;
      var m = $("le-mailto"); m.href = r.mailto; m.hidden = !r.mailtoOk;
      $("le-mailto-note").hidden = r.mailtoOk;
    }
    $("le-feewarn").hidden = !$("le-fee").checked;
    $("le-sched").innerHTML = r.schedule.map(function (s) {
      return "<tr" + (s.key === r.stage ? ' class="here"' : "") + "><td>" + G.esc(s.label) + "</td><td>" + G.esc(D.fmtShortYear(s.send)) + "</td><td>" + G.esc(s.note) + "</td></tr>";
    }).join("");
  }
  function run() { last = generate(read()); render(last); return last; }
  document.addEventListener("DOMContentLoaded", function () {
    $("le-today").value = D.todayISO();
    $("le-fee").addEventListener("change", function () { $("le-feebox").hidden = !this.checked; });
    $("le-form").addEventListener("submit", function (e) { e.preventDefault(); var r = run(); if (!r.errors.length) { G.countOnce("tool-late-email-generate"); $("le-out").scrollIntoView({ behavior: "smooth", block: "start" }); } });
    $("le-form").addEventListener("input", function () { if (last) run(); });
    $("le-form").addEventListener("change", function () { if (last) run(); });
    function cp(id, get) { $(id).addEventListener("click", function () { G.copyText(get(), this); G.countOnce("tool-late-email-copy"); }); }
    cp("le-copy-subject", function () { return $("le-subject").value; });
    cp("le-copy-body", function () { return $("le-body").value; });
    cp("le-copy-all", function () { return "Subject: " + $("le-subject").value + "\n\n" + $("le-body").value; });
    $("le-mailto").addEventListener("click", function () { G.countOnce("tool-late-email-mailto"); });
    // Worked example on load (fictional values from the page): due 3 days before today, so the first overdue email shows.
    if (!$("le-due").value) $("le-due").value = D.iso(D.addDays(D.parse($("le-today").value), -3));
    run();
  });
})(typeof window !== "undefined" ? window : globalThis);
