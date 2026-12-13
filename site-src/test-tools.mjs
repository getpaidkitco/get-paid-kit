// Node acceptance tests for the four tools (site-seo-plan.md section 2). Run: node site-src/test-tools.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
for (const f of ["dates.js", "site.js", "tool-late-email.js", "tool-rate.js", "tool-duedate.js", "tool-tax.js"]) vm.runInThisContext(readFileSync(root + "assets/" + f, "utf8"), { filename: f });
const { GPKDates: D, GPK: G, GPKLate, GPKRate, GPKDue, GPKTax } = globalThis;
let pass = 0, fail = 0; const results = [];
function eq(name, got, want) { const ok = got === want; ok ? pass++ : fail++; results.push((ok ? "PASS " : "FAIL ") + name + ": got " + JSON.stringify(got) + (ok ? "" : " want " + JSON.stringify(want))); }
function has(name, s, sub) { const ok = typeof s === "string" && s.includes(sub); ok ? pass++ : fail++; results.push((ok ? "PASS " : "FAIL ") + name + ": contains " + JSON.stringify(sub)); }

// Tool 1
const base = { you: "Sam Rivera", client: "Dana Cole", invoice: "1042", amount: "1850", currency: "USD", due: "2027-02-05", today: "2027-02-08", link: "", stage: "auto", feeOn: false };
let r = GPKLate.generate(base);
eq("T1 days overdue", r.daysOverdue, 3);
eq("T1 stage", r.stage, "overdue1");
has("T1 body", r.body, "Invoice 1042 for $1,850.00, which was due on February 5, 2027");
eq("T1 schedule", r.schedule.map(s => D.fmtShort(s.send)).join(" | "), "Tue Feb 2 | Fri Feb 5 | Mon Feb 8 | Fri Feb 19");
r = GPKLate.generate({ ...base, feeOn: true, feePct: "1.5", feeMode: "month" });
eq("T1 late fee", G.money(r.feeAmount), "$27.75");
has("T1 fee line", r.body, "A late fee of 1.5% per month ($27.75) applies under the payment terms in our agreement.");
eq("T1 auto due today", GPKLate.generate({ ...base, today: "2027-02-05" }).stage, "due");
eq("T1 auto heads-up", GPKLate.generate({ ...base, today: "2027-02-02" }).stage, "headsup");
eq("T1 auto 14 days", GPKLate.generate({ ...base, today: "2027-02-19" }).stage, "overdue2");
has("T1 stage4 subject", GPKLate.generate({ ...base, today: "2027-02-19" }).subject, "Invoice 1042 is now 14 days overdue");
r = GPKLate.generate({ ...base, today: "2027-01-20" });
eq("T1 too early", r.stage, "too-early"); has("T1 too early msg", r.message, "Too early: send the heads-up on Tuesday, February 2, 2027");
eq("T1 validation", GPKLate.generate({ ...base, amount: "0" }).errors.length, 1);

// Tool 2
const ri = { takeHome: 50000, health: 4800, retirement: 6000, costs: 6000, setAsidePct: 25, bufferPct: 10, hoursPerWeek: 25, weeksOff: 6, dayHours: 6 };
const c = GPKRate.compute(ri);
eq("T2 billable hours", c.billableHours, 1150);
eq("T2 profit before set-aside", G.money(c.profitBeforeSetAside), "$81,066.67");
eq("T2 revenue needed", G.money(c.revenueNeeded), "$87,066.67");
eq("T2 with buffer", G.money(c.revenueWithBuffer), "$95,773.33");
eq("T2 hourly", G.money(c.hourly), "$83.28");
eq("T2 floor", G.money(c.floor), "$75.71");
eq("T2 day", G.money(c.day), "$499.69");
eq("T2 week", G.money(c.week), "$2,082.03");
eq("T2 what-if", c.whatIf.map(w => G.money(w.hourly)).join(" "), "$138.80 $104.10 $83.28 $69.40");
eq("T2 round $1", GPKRate.roundUp(c.hourly, 1), 84); eq("T2 round $5", GPKRate.roundUp(c.hourly, 5), 85);

// Tool 3
let d = GPKDue.dueCalc({ invoiceDate: "2026-12-21", terms: "30" });
eq("T3 due", D.fmtShortYear(d.due), "Wed Jan 20, 2027");
eq("T3 reminders", d.reminders.map(x => D.fmtShort(x.send)).join(" | "), "Fri Jan 15 | Wed Jan 20 | Mon Jan 25 | Wed Feb 3");
has("T3 moved before", d.reminders[0].note, "Moved from Sun Jan 17"); has("T3 moved after", d.reminders[2].note, "Moved from Sat Jan 23");
d = GPKDue.dueCalc({ invoiceDate: "2026-12-21", terms: "discount", discPct: "2", discDays: "10", netDays: "30", amount: "2000" });
eq("T3 discount deadline", D.fmtShortYear(d.discountDeadline), "Thu Dec 31, 2026");
eq("T3 discount", G.money(d.discountAmount), "$40.00"); eq("T3 early", G.money(d.amountIfEarly), "$1,960.00");
eq("T3 annual cost", G.pct(d.annualCost, 1), "37.2%");
eq("T3 numbers", GPKDue.invoiceNumbers({ prefix: "INV", year: true, month: false, client: "", start: "1", digits: "4", sep: "dash", date: "2027-01-04" }).list.join(","), "INV-2027-0001,INV-2027-0002,INV-2027-0003,INV-2027-0004,INV-2027-0005");
// Guide 4 table (Dec 14, 2026)
eq("G4 net table", [7, 15, 30, 45, 60].map(n => D.fmtShort(GPKDue.dueCalc({ invoiceDate: "2026-12-14", terms: String(n) }).due)).join(" | "), "Mon Dec 21 | Tue Dec 29 | Wed Jan 13 | Thu Jan 28 | Fri Feb 12");
// Guide 5 schedule (issued Mon Jan 11, 2027, Net 15)
d = GPKDue.dueCalc({ invoiceDate: "2027-01-11", terms: "15" });
eq("G5 due", D.fmtShort(d.due), "Tue Jan 26"); eq("G5 heads-up", D.fmtShort(d.reminders[0].send), "Fri Jan 22");

// Tool 4
const t = GPKTax.compute({ gross: 78000, expenses: 18000, pct: 25, basis: "net", year: "2026", payment: 2000 });
eq("T4 net", G.money(t.net), "$60,000.00"); eq("T4 set-aside", G.money(t.total), "$15,000.00");
eq("T4 quarter", G.money(t.perQuarter), "$3,750.00"); eq("T4 month", G.money(t.perMonth), "$1,250.00");
eq("T4 effective", G.pct(t.effectiveOnGross, 2), "19.23%"); eq("T4 per payment", G.money(t.perPayment), "$384.62");
eq("T4 SE earnings", G.money(t.se.earnings), "$55,410.00"); eq("T4 SS", G.money(t.se.ss), "$6,870.84");
eq("T4 Medicare", G.money(t.se.medicare), "$1,606.89"); eq("T4 SE tax", G.money(t.se.total), "$8,477.73");
eq("T4 SE % of net", G.pct(t.sePctOfNet, 2), "14.13%");
eq("T4 under 400", GPKTax.compute({ gross: 300, expenses: 0, pct: 25, basis: "net", year: "2027", payment: NaN }).se.total, 0);


// Stages 1-3 must match the free lead magnet wording exactly (growth/lead-magnet/lead_magnet_source.py), when that file is on this machine.
const LM = "/workspace/digital-products/growth/lead-magnet/lead_magnet_source.py";
import { existsSync } from "node:fs";
if (existsSync(LM)) {
  const py = readFileSync(LM, "utf8");
  const emails = [...py.matchAll(/\("email", "Email (\d)[^"]*", "[^"]*",\s*"([^"]*)",\s*"([^"]*)"\)/g)].map((m) => ({ n: +m[1], subject: m[2], body: m[3].replace(/\\n/g, "\n") }));
  const js = readFileSync(root + "assets/tool-late-email.js", "utf8");
  for (const e of emails) {
    const body = JSON.stringify(e.body).slice(1, -1);
    const jsClean = js.replace(/\[LINKLINE\]|\[FEELINE\]/g, "").replace(/\\n\\n\\n/g, "\\n\\n").replace(/reference\.\\nThanks/, "reference.\\n\\nThanks").replace(/process it\.\\nThanks/, "process it.\\n\\nThanks");
    eq("LM email " + e.n + " subject", js.includes(JSON.stringify(e.subject)), true);
    eq("LM email " + e.n + " body", jsClean.includes(body), true);
  }
  eq("LM emails found", emails.length, 3);
}
// Guide 1 emails must equal the generator output for the same example.
const g1 = readFileSync(root + "guides/late-invoice-email/index.html", "utf8");
const pres = [...g1.matchAll(/<pre class="email">([\s\S]*?)<\/pre>/g)].map((m) => m[1].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">"));
const ex = { you: "Sam Rivera", client: "Dana", invoice: "1042", amount: "1850", currency: "USD", due: "2027-02-05", feeOn: false };
[["2027-02-02", "headsup", ""], ["2027-02-05", "due", "https://pay.example/inv-1042"], ["2027-02-08", "overdue1", ""], ["2027-02-19", "overdue2", "https://pay.example/inv-1042"]].forEach(([today, stage, link], i) => {
  const g = GPKLate.generate({ ...ex, today, stage: "auto", link });
  eq("G1 email " + (i + 1) + " stage", g.stage, stage);
  eq("G1 email " + (i + 1) + " text matches generator", pres[i], "Subject: " + g.subject + "\n\n" + g.body);
});


// M4 (PR #1 review): the $400 test applies to net earnings after the 92.35% step. Hand-worked:
// net 433.14 x 0.9235 = 400.0048 >= 400 -> SE due: SS 400.0048 x 12.4% = 49.60, Medicare x 2.9% = 11.60, total 61.20
// net 433.13 x 0.9235 = 399.9956 < 400 -> 0. net 420 x 0.9235 = 387.87 -> 0. Boundary net = 400 / 0.9235 = 433.135.
const se = (net) => GPKTax.compute({ gross: net, expenses: 0, pct: 25, basis: "net", year: "2026", payment: NaN }).se;
eq("T4 M4 net 420 (old rule would charge)", se(420).total, 0);
eq("T4 M4 net 433.13", se(433.13).total, 0);
eq("T4 M4 net 433.14 SE due", G.money(se(433.14).total), "$61.20");
eq("T4 M4 net 434 SE due", G.money(se(434).total), "$61.32");
// N1: stage-4 confirm-by date = today + 3, moved to Monday if it lands on a weekend.

const s4 = (today) => GPKLate.generate({ ...base, today });
// today Wed 2027-02-24 (19 days overdue) -> +3 = Sat Feb 27 -> Mon Mar 1; Thu Feb 25 -> Sun Feb 28 -> Mon Mar 1; Fri Feb 26 -> Mon Mar 1 (unchanged).
eq("T1 N1 stage is 4", s4("2027-02-24").stage, "overdue2");
has("T1 N1 confirm date from Wed Feb 24", s4("2027-02-24").body, "Could you confirm by March 1, 2027");
has("T1 N1 confirm date from Thu Feb 25", s4("2027-02-25").body, "Could you confirm by March 1, 2027");
has("T1 N1 confirm date from Fri Feb 26", s4("2027-02-26").body, "Could you confirm by March 1, 2027");

console.log(results.join("\n"));
console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
