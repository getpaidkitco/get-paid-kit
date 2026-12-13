// Generates the worked-example images in assets/img/ (1200x630 PNG, used in the page and as og:image).
// Every number comes from the page's own fictional worked example. Run: node site-src/make-images.mjs
// Needs puppeteer-core and Chrome: PUPPETEER_DIR (default /workspace/site-tools-work/node_modules) and CHROME (default /usr/bin/google-chrome).
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire((process.env.PUPPETEER_DIR || "/workspace/site-tools-work/node_modules") + "/");
const puppeteer = require("puppeteer-core");
const TAX = "Not tax advice. For organizing only; confirm amounts and dates with a tax professional or the IRS.";
const LEGAL = "General information, not legal advice. Rules vary by place.";
export const IMAGES = [
  { slug: "late-invoice-email-generator", title: "Late invoice email: which reminder to send", sub: "Invoice 1042 · $1,850.00 · due Fri Feb 5, 2027 · today Mon Feb 8, 2027 = 3 days overdue",
    head: ["Send on", "Email", "When"], rows: [["Tue Feb 2, 2027", "Heads-up", "3 days before"], ["Fri Feb 5, 2027", "Due today", "Due date"], ["Mon Feb 8, 2027", "First overdue", "3 days after"], ["Fri Feb 19, 2027", "Second follow-up", "14 days after"]], hi: 2,
    foot: "Late fee at 1.5% a month on $1,850 = $27.75 (only if your agreement says so). Fictional example.",
    alt: "Late invoice email generator example: invoice 1042 for $1,850 due Friday, February 5, 2027 is 3 days overdue on Monday, February 8, so the first overdue email is next; the send schedule is February 2, 5, 8 and 19" },
  { slug: "late-invoice-email", title: "Late invoice email schedule", sub: "Invoice 1042 · $1,850.00 · issued Wed Jan 6, 2027 · Net 30 · due Fri Feb 5, 2027",
    head: ["Email", "Date", "Days from due date"], rows: [["1. Heads-up", "Tue Feb 2, 2027", "-3"], ["2. Due today", "Fri Feb 5, 2027", "0"], ["3. First overdue", "Mon Feb 8, 2027", "+3"], ["4. Second follow-up", "Fri Feb 19, 2027", "+14"]], hi: 2,
    foot: "Fictional example. Email templates are examples, not legal or financial advice.",
    alt: "Late invoice email schedule for invoice 1042, $1,850, due Friday, February 5, 2027: heads-up February 2, due today February 5, first overdue February 8, second follow-up February 19" },
  { slug: "freelance-hourly-rate-calculator", title: "Freelance hourly rate: example result", sub: "Take-home $50,000 · health $4,800 · retirement $6,000 · costs $6,000 · 25% set-aside · 10% buffer · 25 billable h a week · 6 weeks off",
    head: ["Result", "Value", "How"], rows: [["Hourly rate", "$83.28", "$95,773.33 / 1,150 billable hours"], ["Floor rate", "$75.71", "Same, without the 10% buffer"], ["Day rate", "$499.69", "6 billed hours a day"], ["Weekly rate", "$2,082.03", "25 billable hours a week"]], hi: 0,
    foot: "Fictional example values. The set-aside percentage is an illustration, not a recommendation. Not tax advice.",
    alt: "Freelance hourly rate calculator example result: a $50,000 take-home goal and 1,150 billable hours a year gives $83.28 an hour, a floor rate of $75.71, a day rate of $499.69 and a weekly rate of $2,082.03" },
  { slug: "freelance-hourly-rate", title: "Hourly rate, step by step", sub: "Same example: $50,000 take-home goal, 25 billable hours a week, 6 weeks off",
    head: ["Step", "Working", "Result"], rows: [["Billable hours a year", "46 weeks x 25 hours", "1,150 h"], ["Profit needed", "($50,000 + $4,800 + $6,000) / 0.75", "$81,066.67"], ["Revenue needed", "+ $6,000 business costs", "$87,066.67"], ["Revenue with buffer", "x 1.10", "$95,773.33"], ["Hourly rate", "$95,773.33 / 1,150", "$83.28"], ["Floor rate", "$87,066.67 / 1,150", "$75.71"]], hi: 4,
    foot: "Fictional example with made-up numbers; not financial or tax advice.",
    alt: "Worked hourly rate example: 1,150 billable hours, $81,066.67 profit needed, $87,066.67 revenue needed, $95,773.33 with a 10% buffer, giving $83.28 an hour and a $75.71 floor rate" },
  { slug: "invoice-due-date-calculator", title: "Invoice due date: Net 30 and 2/10 Net 30", sub: "Invoice date Dec 21, 2026",
    head: ["Result", "Date or amount", "Note"], rows: [["Net 30 due date", "Wed Jan 20, 2027", "30 days after the invoice date"], ["Reminder dates", "Jan 15, 20, 25 and Feb 3", "Weekend reminders move to Friday or Monday"], ["2/10 Net 30 on $2,000", "Pay by Thu Dec 31, 2026", "Pays $1,960.00, a $40.00 discount"], ["Skipping the discount", "Costs 37.2% a year", "2 / 98 x 365 / 20"]], hi: 0,
    foot: "Reminders before the due date move to the Friday before a weekend; overdue reminders move to the Monday after. Fictional example.",
    alt: "Invoice due date calculator example: an invoice dated December 21, 2026 on Net 30 terms is due Wednesday, January 20, 2027; 2/10 Net 30 on $2,000 means paying $1,960.00 by Thursday, December 31, 2026" },
  { slug: "net-30-payment-terms", title: "Net 30 payment terms: counting the days", sub: "Invoice dated Mon Dec 14, 2026 · $2,000",
    head: ["Terms", "Days added", "Due date"], rows: [["Net 7", "7", "Mon Dec 21, 2026"], ["Net 15", "15", "Tue Dec 29, 2026"], ["Net 30", "30", "Wed Jan 13, 2027"], ["Net 45", "45", "Thu Jan 28, 2027"], ["Net 60", "60", "Fri Feb 12, 2027"], ["2/10 Net 30", "10 for the discount", "Thu Dec 24, 2026 pays $1,960.00"]], hi: 2,
    foot: "Fictional example. Confirm the terms in your own agreement.",
    alt: "Net 30 worked example: invoice dated Monday, December 14, 2026, due Wednesday, January 13, 2027; Net 7 is December 21, Net 15 December 29, Net 45 January 28 and Net 60 February 12" },
  { slug: "freelance-tax-set-aside-calculator", title: "Tax set-aside: example result", sub: "Gross $78,000 · expenses $18,000 · net profit $60,000 · 25% set-aside (an illustration, not a recommendation)",
    head: ["Line", "Working", "Result"], rows: [["Set aside a year", "25% x $60,000", "$15,000.00"], ["Per quarter", "$15,000 / 4", "$3,750.00"], ["Per month", "$15,000 / 12", "$1,250.00"], ["Share of gross income", "$15,000 / $78,000", "19.23%"], ["From a $2,000 payment", "19.23% x $2,000", "$384.62"], ["Self-employment tax", "Reference figure, US federal", "$8,477.73"]], hi: 0,
    foot: TAX,
    alt: "Freelance tax set-aside calculator example: on $60,000 net profit a 25% set-aside is $15,000 a year, $3,750 a quarter and $1,250 a month, or $384.62 from a $2,000 payment; not tax advice" },
  { slug: "freelance-taxes-set-aside", title: "Self-employment tax: worked example", sub: "Gross $78,000 − expenses $18,000 = net profit $60,000 (US federal)",
    head: ["Step", "Working", "Result"], rows: [["Net earnings", "$60,000 x 92.35%", "$55,410.00"], ["Social Security", "$55,410 x 12.4%", "$6,870.84"], ["Medicare", "$55,410 x 2.9%", "$1,606.89"], ["Self-employment tax", "$6,870.84 + $1,606.89", "$8,477.73"], ["As a share of net profit", "$8,477.73 / $60,000", "14.13%"]], hi: 3,
    foot: TAX,
    alt: "Self-employment tax worked example on $60,000 net profit: 92.35% gives $55,410.00, Social Security 12.4% is $6,870.84, Medicare 2.9% is $1,606.89, total $8,477.73 or 14.13% of net profit; not tax advice" },
  { slug: "unpaid-invoice-what-to-do", title: "Unpaid invoice: the day-by-day plan", sub: "$4,200 invoice · sent Mon Jan 11, 2027 · Net 15 · due Tue Jan 26, 2027",
    head: ["Date", "Day", "Step"], rows: [["Fri Jan 22, 2027", "3 days before", "Friendly heads-up"], ["Tue Jan 26, 2027", "Due date", "Due-today note"], ["Fri Jan 29, 2027", "3 days overdue", "First overdue email"], ["Tue Feb 9, 2027", "14 days overdue", "Second follow-up"], ["Tue Feb 16, 2027", "21 days overdue", "Phone call, then a written note"], ["Thu Feb 25, 2027", "30 days overdue", "Final written notice"]], hi: 5,
    foot: LEGAL + " Fictional example.",
    alt: "Unpaid invoice plan for a $4,200 invoice due Tuesday, January 26, 2027: heads-up January 22, first overdue email January 29, second follow-up February 9, phone call February 16 and final written notice February 25" },
  { slug: "price-a-freelance-project", title: "Pricing a project: the numbers", sub: "Fictional project · rate $85 an hour · 15% contingency · 50% deposit",
    head: ["Line", "Working", "Result"], rows: [["Estimated hours", "From the task list", "32 h"], ["With contingency", "32 h x 1.15", "36.8 h"], ["Price at your rate", "36.8 h x $85", "$3,128.00"], ["Quote (rounded)", "Rounded up", "$3,150.00"], ["Deposit", "$3,150 x 50%", "$1,575.00"], ["16 extra hours, unpriced", "$3,150 / 50 h", "$63.00 an hour"]], hi: 3,
    foot: "With a change order for the 16 extra hours: $4,510 / 50 h = $90.20 an hour. Fictional example; not financial advice.",
    alt: "Project pricing worked example: 32 estimated hours plus 15% contingency at $85 an hour is $3,128.00, quoted at $3,150 with a $1,575 deposit; absorbing 16 extra hours drops the rate to $63.00 an hour" }
];
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function html(im) {
  const three = im.head.length === 3;
  return '<!doctype html><meta charset="utf-8"><style>' +
    '*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;font-family:Inter,sans-serif;color:#111827;background:#fff;position:relative;overflow:hidden}' +
    '.bar{position:absolute;left:0;top:0;bottom:0;width:18px;background:#15803D}.in{padding:34px 56px 0 62px}' +
    '.brand{font-size:20px;font-weight:700;color:#15803D;letter-spacing:.2px}.brand i{display:inline-block;width:12px;height:12px;border-radius:50%;background:#86EFAC;margin-right:10px}' +
    'h1{font-size:40px;line-height:1.15;margin-top:12px;font-weight:800}.sub{font-size:20px;color:#374151;margin-top:10px;line-height:1.35;max-width:1070px}' +
    'table{width:100%;border-collapse:collapse;margin-top:22px;font-size:24px}th{text-align:left;font-size:16px;text-transform:uppercase;letter-spacing:.8px;color:#15803D;padding:6px 14px;border-bottom:3px solid #86EFAC}' +
    'td{padding:' + (im.rows.length > 5 ? "9px" : "12px") + ' 14px;border-bottom:1px solid #E5E7EB}td:first-child{font-weight:600}td:last-child{font-weight:700}tr.hi td{background:#F0FDF4}tr.hi td:last-child{color:#15803D}' +
    '.foot{position:absolute;left:62px;right:56px;bottom:22px;font-size:16px;color:#4B5563;line-height:1.35}.foot b{color:#111827}' +
    '</style><div class="bar"></div><div class="in"><div class="brand"><i></i>Get Paid Kit · getpaidkitco.com</div><h1>' + esc(im.title) + '</h1><div class="sub">' + esc(im.sub) + '</div>' +
    '<table><thead><tr>' + im.head.map((h) => "<th>" + esc(h) + "</th>").join("") + "</tr></thead><tbody>" +
    im.rows.map((r, i) => "<tr" + (i === im.hi ? ' class="hi"' : "") + ">" + r.map((c) => "<td>" + esc(c) + "</td>").join("") + "</tr>").join("") + '</tbody></table></div><div class="foot">' + esc(im.foot) + "</div>";
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(ROOT + "assets/img", { recursive: true });
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
  for (const im of IMAGES) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
    await page.setContent(html(im), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => { const f = document.querySelector(".foot").getBoundingClientRect(), t = document.querySelector("table").getBoundingClientRect(); return t.bottom > f.top - 4 ? "OVERLAP table.bottom=" + Math.round(t.bottom) + " foot.top=" + Math.round(f.top) : "ok"; });
    if (overflow !== "ok") console.log("WARN", im.slug, overflow);
    await page.screenshot({ path: ROOT + "assets/img/" + im.slug + ".png" });
    await page.close();
  }
  await browser.close();
  console.log("wrote " + IMAGES.length + " images");
}
