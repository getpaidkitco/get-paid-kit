// Get Paid Kit static site build. Run locally: node site-src/build.mjs
// Writes tools/, guides/, about/, privacy/, 404.html, sitemap.xml, robots.txt, llms.txt and patches the marked blocks in index.html.
// Every URL comes from CONFIG.SITE_ORIGIN + CONFIG.BASE_PATH (custom domain getpaidkitco.com, site at the domain root, so BASE_PATH is empty).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CONFIG = {
  SITE_ORIGIN: "https://getpaidkitco.com",
  BASE_PATH: "",
  // GoatCounter site code from Ops. Empty = no analytics script is added (click attributes stay in place).
  GOATCOUNTER_CODE: "getpaidkit",
  CONTENT_DATE: "2026-12-14",
  CONTACT_EMAIL: "hello@getpaidkitco.com",
  HOME_MODIFIED: "2026-12-14" // sitemap lastmod for the home page; update only when the home content changes
};
export const INDEXNOW_KEY = "fd59d3b522a91d003383c25004091ce5";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DATA = JSON.parse(fs.readFileSync(ROOT + "data/products.json", "utf8"));
const P = DATA.products;
const abs = (p) => CONFIG.SITE_ORIGIN + CONFIG.BASE_PATH + p;
const url = (p) => CONFIG.BASE_PATH + p;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const strip = (s) => String(s).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&rsquo;/g, "\u2019").replace(/&ldquo;|&rdquo;/g, '"').replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const ORG_ID = abs("/#org");
const priceTxt = (k) => "$" + P[k].price;

function utm(medium, slug, content) {
  return "utm_source=site&utm_medium=" + medium + "&utm_campaign=" + slug + (content ? "&utm_content=" + content : "");
}
// One helper for every outbound product link (plan section 4.8).
export function productUrl(key, store, medium, slug, content) {
  const p = P[key];
  if (!p) throw new Error("unknown product " + key);
  if (store === "gumroad") { if (!p.gumroad) throw new Error("no Gumroad page for " + key); return "https://getpaidkitco.gumroad.com/l/" + p.gumroad + "?" + utm(medium, slug, content); }
  return "https://www.etsy.com/listing/" + p.etsyId + "?" + utm(medium, slug, content);
}
function etsyListing(key) { return "https://www.etsy.com/listing/" + P[key].etsyId; }



// Product cards (home redesign). Images: assets/img/products/<key>-400.webp and -800.webp, made by site-src/make-product-images.py.
const IMG_ALT = {
  "invoice-kit": "Invoice Follow-Up Kit listing image: the invoice tracker Excel file with follow-up flags, plus the email templates and PDF",
  "scope-pack": "Scope-Creep Protection Pack listing image: the scope-change log Excel file, plus the agreement and change order documents",
  "proposal-pack": "Proposal Generator Pack listing image: the pricing calculator Excel file and the proposal template pages",
  "get-paid-system": "Get Paid System listing image: the Freelance Money Dashboard Excel file, the contract and SOW, and the Get Paid Playbook",
  "rate-calculator": "Freelance Rate Calculator listing image: the rate calculator Excel file with hourly, day and project rates",
  "client-crm": "Client CRM and Pipeline Tracker listing image: the sales pipeline Excel file with deal stages",
  "expense-tax": "Expense and Tax Set-Aside Tracker listing image: the set-aside summary Excel file with a monthly chart",
  "time-tracker": "Time Tracker to Invoice listing image: the time log Excel file and the invoice it fills in",
  "project-planner": "Project Planner and Deadline Tracker listing image: the tasks and timeline Excel file",
  "income-goal": "Freelance Income Goal Planner listing image: the income goal plan Excel file with monthly targets and charts",
  "tax-planner-2027": "2027 Freelance Income and Tax Set-Aside Planner listing image: the 2027 income and set-aside plan Excel file",
  "invoice-tracker": "Invoice Tracker and Payment Log listing image: the invoice register Excel file with payment status",
  "bookkeeping": "Freelancer Bookkeeping tracker listing image: the transactions ledger Excel file",
  "gantt": "Gantt Chart Project Tracker listing image: the Gantt chart Excel file with a timeline",
  "invoice-template": "Freelance Invoice Template listing image: a filled-in invoice with a client list",
  "timesheet": "Billable Hours Timesheet listing image: the weekly timesheet Excel file with billable totals",
  "hourly-rate": "Hourly Rate Calculator listing image: the hourly rate Excel file with the pay and cost inputs",
  "pace-tracker-2027": "2027 Weekly Income Pace Tracker listing image: the 2027 income goal Excel file with weekly pace",
  "invoicing-time-bundle": "Invoicing and Time Bundle listing image: the time tracker and invoice Excel files",
  "pricing-proposals-bundle": "Pricing and Proposals Bundle listing image: the rate calculator Excel file and proposal pages",
  "client-project-bundle": "Client and Project Tracker Bundle listing image: the client CRM and project planner Excel files"
};
const SHORT = {
  "get-paid-system": "All three kits plus the Freelance Money Dashboard, a Client Contract + SOW, the Get Paid Playbook and a Quick-Start guide. 45 files in one download.",
  "invoicing-time-bundle": "Time Tracker to Invoice plus Invoice Follow-Up Kit.",
  "pricing-proposals-bundle": "Freelance Rate Calculator plus Proposal Generator Pack.",
  "client-project-bundle": "Client CRM &amp; Pipeline Tracker plus Project Planner &amp; Deadline Tracker.",
  "invoice-kit": "Escalating email templates and a tracker so the reminders actually go out.",
  "scope-pack": "Mini-agreements and change-order forms so extra work doesn&rsquo;t stay free.",
  "proposal-pack": "Fill-in-the-blank proposals so you stop writing them from scratch.",
  "rate-calculator": "Works out hourly, day and weekly rates from your income goal, expenses, tax set-aside and billable hours.",
  "hourly-rate": "Builds your hourly rate from the pay you want, benefits, time off and business costs.",
  "client-crm": "Contacts, deals by stage, next follow-up dates and pipeline stats.",
  "expense-tax": "Logs business expenses and income and works out how much to set aside at the percentage you choose.",
  "time-tracker": "Logs hours and fills in invoice line items and totals from billable time.",
  "project-planner": "Projects, tasks and deadlines, with status flags and a 16-week timeline.",
  "income-goal": "Splits an annual income goal into monthly targets and compares logged payments against them.",
  "tax-planner-2027": "Plans 2027 income and tax set-asides by month, with quarterly reminders.",
  "invoice-tracker": "Tracks invoices and payments, and shows who owes you and what is overdue.",
  "bookkeeping": "Income, expenses and transfers in one ledger, with monthly totals.",
  "gantt": "Lays out tasks, phases and dependencies on a timeline by day, week or month.",
  "invoice-template": "Pick a client, add line items and print a clean invoice, with a client list and invoice log.",
  "timesheet": "A weekly timesheet that splits billable from non-billable time.",
  "pace-tracker-2027": "Sets monthly targets and shows week by week whether you are ahead or behind."
};
// Round 3: on-site product pages (clean URLs under /templates/). The card's name link goes to the page; its buy button still goes to Gumroad.
export const PRODUCT_PAGE = { "get-paid-system": "/templates/get-paid-system/", "pace-tracker-2027": "/templates/2027-weekly-income-pace-tracker/",
  "hourly-rate": "/templates/hourly-rate-calculator/",
  "rate-calculator": "/templates/freelance-rate-calculator/",
  "invoice-tracker": "/templates/invoice-tracker-payment-log/",
  "income-goal": "/templates/freelance-income-goal-planner/",
  "tax-planner-2027": "/templates/2027-income-tax-set-aside-planner/",
  "invoice-kit": "/templates/invoice-follow-up-kit/",
  "scope-pack": "/templates/scope-creep-protection-pack/",
  "proposal-pack": "/templates/proposal-generator-pack/" };
// "Which one do I need?" for products that overlap. Every line is based on what the files do (READMEs and workbook tabs checked 2026-12-14).
export const CHOOSE = {
  "hourly-rate": "you want your rate built up like a salary: pay, benefits, time off and an itemized cost of business, with side-by-side scenarios.",
  "rate-calculator": "you already charge a rate and want to check it against your income goal, see the raise you need and price packages.",
  "invoice-template": "you need to make and print invoices, with a client list and a simple paid, open or overdue log.",
  "invoice-tracker": "you already send invoices and want to log partial payments, see aging by client and your average days to pay.",
  "invoice-kit": "invoices are paid late and you want the tracker to tell you which follow-up email to send next, plus the emails.",
  "time-tracker": "you bill by the hour and want invoice line items built from the time you logged.",
  "income-goal": "you want a simple income goal with monthly targets for any year you choose.",
  "pace-tracker-2027": "you want to track 2027 week by week and count booked work as well as money already paid.",
  "tax-planner-2027": "you want your 2027 income goal, tax set-aside, expenses, 1099 payers and mileage in one workbook.",
  "scope-pack": "clients keep asking for extras and you want a change log, a one-page agreement, a change order and the words to bill it or say no.",
  "proposal-pack": "you send proposals and want three priced packages, a ready-to-edit proposal and follow-up emails.",
  "get-paid-system": "you want invoices, scope changes and proposals handled with one set of files, plus a contract and a 7-day plan to set it all up."
};
export const COMPARE = [
  ["rates", "Rate calculators", "Both work out an hourly rate from what you need to earn. They start from different places.", [
    ["hourly-rate", "Pay plus benefits (health insurance, retirement), a Cost of Business tab with itemized costs, break-even and floor rates, an employee-equivalent rate, four side-by-side scenarios, day, retainer and package prices, and a quote check."],
    ["rate-calculator", "Rate from take-home goal, expenses, your tax set-aside % and billable utilization; a minimum viable rate; a current-rate check (raise needed, yearly gap); project quotes; a what-if grid by utilization and hours per day. Also in the Pricing &amp; Proposals Bundle."]]],
  ["invoices", "Invoice tools", "One makes invoices, one tracks payments, one chases late ones, and one turns logged hours into an invoice.", [
    ["invoice-template", "A printable invoice (14 line items, discount, optional sales tax, deposit), a client list, and an invoice log with Paid, Open and Overdue."],
    ["invoice-tracker", "A payment log that handles partial payments, statuses including Partly paid, aging per client (Current to 90+ days), average days to pay, and invoiced vs collected charts."],
    ["invoice-kit", "A payment tracker that names the next follow-up email and its send date, plus an 8-step email sequence, 4 bonus templates and a phone script in Word (.docx) and PDF."],
    ["time-tracker", "A time log with rounding and per-client rates, a summary by client and month, and an invoice tab that builds line items for any client and date range. Also in the Invoicing &amp; Time Bundle."]]],
  ["goals", "Income goal planners", "All three set an income goal and compare what you earn against it.", [
    ["income-goal", "Works for any year (you type the year). Monthly targets with seasonal weights, an income log, ahead or behind, projects needed, and income by stream and by client."],
    ["pace-tracker-2027", "Built on the 2027 calendar. Goal and stretch goal, Paid vs Booked income, a forecast, all 53 weeks of pace, quarterly and per-stream goals, and a monthly review column. Goal planning only."],
    ["tax-planner-2027", "2027 monthly targets plus a set-aside at your own %, quarterly estimated-tax reminder dates to verify, an expense log, a 1099 payer list and a mileage log. Not tax advice."]]]
];
const chooseHtml = (k, cls) => (CHOOSE[k] ? '<p class="' + (cls || "pcard-choose") + '"><strong>Choose this if</strong> ' + CHOOSE[k] + "</p>" : "");
function compareHtml(h, only) {
  const cardLink = (k) => (PRODUCT_PAGE[k] ? url(PRODUCT_PAGE[k]) : url("/templates/#card-" + k));
  const groups = COMPARE.filter((g) => !only || g[0] === only);
  if (!groups.length) throw new Error("unknown compare group " + only);
  return groups.map(([id, title, lead, rows]) => '<div class="cmp" id="cmp-' + id + '">' + (only ? "" : '<h3>' + title + "</h3>") + '<p class="cmp-lead">' + lead + '</p><div class="cmp-grid cols-' + rows.length + '">' +
    rows.map(([k, adds]) => '<div class="cmp-item' + (h.product === k ? " is-current" : "") + '"><p class="cmp-name">' + (h.product === k ? "<strong>" + esc(P[k].name) + "</strong> (this page)" : '<a href="' + cardLink(k) + '">' + esc(P[k].name) + "</a>") +
      ' <span class="cmp-price"><span data-price="' + k + '">' + priceTxt(k) + "</span></span></p>" + chooseHtml(k, "cmp-choose") + '<p class="cmp-adds">' + adds + "</p></div>").join("") + "</div></div>").join("\n");
}
// Get Paid System value sentence (home hero and its product page). To drop the $72 comparison, change only this line.
const VALUE_PARTS = ["invoice-kit", "scope-pack", "proposal-pack"];
function valueLineHtml() {
  const gps = "get-paid-system", sum = VALUE_PARTS.reduce((a, k) => a + P[k].price, 0);
  return '<p class="value-line" data-value-bundle="' + gps + '" data-value-parts="' + VALUE_PARTS.join(" ") + '" data-value-sum="' + sum + '">' + "The three kits are $" + sum + ' bought separately; the System adds the dashboard, contract and playbook for <span data-price="' + gps + '">' + priceTxt(gps) + "</span>." + "</p>";
}
// "See inside" screenshots, rendered from the real product files by site-src/make-inside-shots.py (sizes in site-src/inside-shots.json).
const INSIDE = JSON.parse(fs.readFileSync(ROOT + "site-src/inside-shots.json", "utf8"));
function insideList(page) {
  const k = page.product, m = INSIDE[k] || {};
  return (page.inside || []).map(([name, caption, alt]) => {
    if (!m[name]) throw new Error("no rendered screenshot " + k + "/" + name + "; run site-src/make-inside-shots.py");
    const b = "/assets/img/inside/" + k + "/" + name;
    return { name, caption, alt, w: m[name].w, h: m[name].h, src: b + "-800.webp", src1600: b + "-1600.webp" };
  });
}
function insideHtml(page) {
  const shots = insideList(page);
  if (shots.length < 3 || shots.length > 5) throw new Error(page.source + ": need 3 to 5 see-inside screenshots");
  return '<div class="inside' + (shots.length % 2 ? " odd" : "") + '">' + shots.map((s) => '<figure><a href="' + url(s.src1600) + '" aria-label="Open a larger view: ' + esc(s.caption.replace(/<[^>]+>/g, "")) + '"><img src="' + url(s.src) + '" srcset="' + url(s.src) + " 800w, " + url(s.src1600) + ' 1600w" sizes="(min-width: 1000px) 560px, 92vw" width="' + s.w + '" height="' + s.h + '" loading="lazy" decoding="async" alt="' + esc(s.alt) + '"></a><figcaption>' + s.caption + "</figcaption></figure>").join("") + "</div>";
}
function buyBox(k, h, formats) {
  const p = P[k];
  const href = productUrl(k, "gumroad", h.medium, h.slug, "buybox");
  return '<div class="buybox"><a class="buy big-buy" href="' + esc(href) + '" rel="noopener" data-goatcounter-click="click-gumroad-' + p.gumroad + '" data-product="' + k + '" aria-label="' + esc("Buy " + p.name + " for " + priceTxt(k) + " on Gumroad") + '">Buy now &middot; <span data-price="' + k + '">' + priceTxt(k) + "</span></a>" +
    '<p class="hero-trust"><span>Secure checkout on Gumroad</span><span>' + REFUND_LINE + "</span></p>" + (formats ? '<p class="buy-formats">' + formats + "</p>" : "") + "</div>";
}
function pimg(key, sizes, eager) {
  const a = "/assets/img/products/" + key;
  return '<img src="' + a + '-400.webp" srcset="' + a + '-400.webp 400w, ' + a + '-800.webp 800w" sizes="' + sizes + '" width="400" height="400" alt="' + esc(IMG_ALT[key]) + '"' +
    (eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"') + ">";
}
// Round 2 cards: one card for the catalog, home and tool/guide pages. Whole card clickable (stretched name link);
// bundles get the solid green button, singles an outline button; the button carries the price and the product name in its label.
export const BUNDLES = ["get-paid-system", "invoicing-time-bundle", "pricing-proposals-bundle", "client-project-bundle"];
export const isBundle = (k) => BUNDLES.includes(k);
function productCard(key, o) {
  const p = P[key];
  const href = productUrl(key, "gumroad", o.medium, o.slug, o.content || p.gumroad);
  const ev = ' rel="noopener" data-goatcounter-click="click-gumroad-' + p.gumroad + '" data-product="' + key + '"';
  const b = isBundle(key);
  const label = "Buy " + p.name + (b && !/bundle/i.test(p.name) ? " (bundle)" : "") + " for " + priceTxt(key) + " on Gumroad";
  const kicker = o.kicker || (b ? "Bundle" : "");
  return '<article class="pcard' + (b ? " is-bundle" : "") + (o.inline ? " inline-card" : "") + '" data-card="' + key + '"' + (o.id ? ' id="card-' + key + '"' : "") + ">" +
    '<div class="pcard-img">' + pimg(key, o.sizes || "(min-width: 1040px) 270px, (min-width: 640px) 45vw, 92vw") + "</div>" +
    '<div class="pcard-body">' + (kicker ? '<p class="pcard-kicker">' + kicker + "</p>" : "") +
    '<h3 class="pcard-name">' + (PRODUCT_PAGE[key] ? '<a class="stretch" href="' + url(PRODUCT_PAGE[key]) + '" data-page="' + key + '">' : '<a class="stretch" href="' + esc(href) + '"' + ev + ">") + esc(p.name) + "</a></h3>" +
    '<p class="pcard-desc">' + (SHORT[key] || "") + "</p>" + chooseHtml(key) + (PRODUCT_PAGE[key] ? '<p class="pcard-more">See inside &rarr;</p>' : "") +
    '<p class="pcard-foot"><a class="buy' + (b ? "" : " outline") + '" href="' + esc(href) + '"' + ev + ' aria-label="' + esc(label) + '">' + (b ? "Get the bundle" : "Buy") +
    ' &middot; <span class="pcard-price"><span data-price="' + key + '">' + priceTxt(key) + "</span></span></a></p>" +
    "</div></article>";
}
function freeCard(h, content) {
  return '<aside class="freecard" aria-labelledby="free-' + content + '"><p class="pcard-kicker">Free download</p><p class="free-h" id="free-' + content + '">3 emails to rescue a late invoice</p>' +
    "<p>Friendly, due-today and first-overdue emails to copy and paste, plus a one-page &ldquo;which email when&rdquo; guide.</p>" + h.leadBtn(content) + "</aside>";
}
function relatedBox(key, h, content) {
  const c = content || "related";
  return '<section class="related" aria-label="Related template and free download">' +
    productCard(key, { medium: h.medium, slug: h.slug, content: c, inline: true, kicker: h.medium === "tool" ? "Template that matches this tool" : "Related template", sizes: "(min-width: 640px) 150px, 92vw" }) +
    freeCard(h, c) + "</section>";
}
// Full catalog for /templates/: every product exactly once, grouped, with jump links.
export const GROUPS = [
  ["bundles", "Bundles", "Bundles", "Two or more products in one download, for less than buying them one by one.", BUNDLES, 4],
  ["kits", "Kits", "Kits", "An Excel tracker plus Word (.docx) and PDF documents for one job.", ["invoice-kit", "scope-pack", "proposal-pack"], 3],
  ["templates", "Templates and trackers", "Templates", "Single Excel (.xlsx) workbooks, each with a worked example and a blank version.", ["hourly-rate", "rate-calculator", "invoice-template", "invoice-tracker", "time-tracker", "timesheet", "client-crm", "project-planner", "gantt", "bookkeeping", "expense-tax", "income-goal"], 4],
  ["y2027", "2027 planners", "2027", "Plan the 2027 year by month and by week.", ["pace-tracker-2027", "tax-planner-2027"], 2]
];
function catalogHtml(h) {
  const listed = GROUPS.flatMap((g) => g[4]);
  for (const k of Object.keys(P)) if (!listed.includes(k)) throw new Error("catalog is missing product " + k);
  if (new Set(listed).size !== listed.length) throw new Error("catalog lists a product twice");
  const jump = '<nav class="jump" aria-label="Template categories">' + GROUPS.map((g) => '<a href="#' + g[0] + '">' + g[2] + ' <span class="count">' + g[4].length + "</span></a>").join("") + '<a href="#compare">Which one?</a></nav>';
  return jump + "\n" + GROUPS.map(([id, title, , lead, keys, cols]) => '<section class="pgroup" id="' + id + '" aria-labelledby="' + id + '-h">\n<h2 id="' + id + '-h">' + title + '</h2>\n<p class="section-lead">' + lead + '</p>\n<div class="pgrid cols-' + cols + '">\n' +
    keys.map((k) => productCard(k, { medium: h.medium, slug: h.slug, id: true })).join("\n") + "\n</div>\n</section>").join("\n");
}

// Content files: site-src/content/*.html. Each starts with a <!--meta {JSON} --> block, then the body.
// Body and FAQ tokens: {{pl:key|text|placement}} {{price:key}} {{gum:key}} {{lead:text|placement}} {{shop:text|placement}} {{link:/path/|text}} {{name:key}} {{steps}}
function expand(s, h) {
  return s.replace(/\{\{(\w+)(?::([^}]*))?\}\}/g, (m, k, args) => {
    const a = args === undefined ? [] : args.split("|");
    switch (k) {
      case "pl": return h.pl(a[0], a[1] || undefined, a[2] || undefined);
      case "price": return h.price(a[0]);
      case "gum": return h.gum(a[0], a[1]);
      case "lead": return h.lead(a[0] || undefined, a[1] || undefined);
      case "shop": return h.shop(a[0] || undefined, a[1] || undefined);
      case "link": return h.link(a[0], a[1]);
      case "url": return h.url(a[0]);
      case "name": return h.name(a[0]);
      case "steps": return h.steps();
      case "card": return productCard(a[0], { medium: h.medium, slug: h.slug, content: a[1] || "card", inline: true });
      case "related": return relatedBox(a[0], h, a[1]);
      case "catalog": return catalogHtml(h);
      case "compare": return compareHtml(h, a[0] || undefined);
      case "choose": return chooseHtml(a[0], "choose-line");
      case "buybox": return buyBox(a[0], h, h.page.formats);
      case "inside": return insideHtml(h.page);
      case "value": return valueLineHtml();
      case "cover": return pimg(a[0], "(min-width: 900px) 440px, 92vw", true).replace('width="400" height="400"', 'width="800" height="800"').replace('-400.webp" srcset', '-800.webp" srcset');
      case "free": return freeCard(h, a[0] || "card");
      case "mark": return '<img class="mark-lg" src="/assets/img/brand/logo-mark-128.png" width="64" height="64" alt="Get Paid Kit logo: a document with a green check mark">';
      case "gc": { const v = (args || "").split("^"); return CONFIG.GOATCOUNTER_CODE ? v[0] : v[1]; }
      default: throw new Error("unknown token " + m);
    }
  });
}
function loadPages() {
  const dir = ROOT + "site-src/content/";
  return fs.readdirSync(dir).filter((f) => f.endsWith(".html")).sort().map((f) => {
    const raw = fs.readFileSync(dir + f, "utf8");
    const m = /^<!--meta\s*([\s\S]*?)-->\s*/.exec(raw);
    if (!m) throw new Error(f + ": missing meta block");
    let meta;
    try { meta = JSON.parse(m[1]); } catch (e) { throw new Error(f + ": bad meta JSON: " + e.message); }
    const html = raw.slice(m[0].length);
    meta.source = f;
    meta.body = (h) => expand(html, h);
    meta.faqRaw = meta.faq || null;
    return meta;
  });
}

function helpers(page) {
  const medium = page.section === "tools" ? "tool" : page.section === "guides" ? "guide" : "page";
  const segs = page.path.split("/").filter(Boolean);
  const slug = segs.length ? segs[segs.length - 1].replace(/\.html$/, "") : "home";
  const a = (href, text, ev, extra) => '<a href="' + esc(href) + '" rel="noopener"' + (ev ? ' data-goatcounter-click="' + ev + '"' : "") + (extra || "") + ">" + text + "</a>";
  const h = {
    medium, slug, P, url, abs, esc, page, product: page.product,
    price: (k) => '<span data-price="' + k + '">' + priceTxt(k) + "</span>",
    name: (k) => esc(P[k].name),
    // One store per product: inline product links go to Gumroad. Etsy appears only as the footer "Also on Etsy" shop link.
    pl: (k, text, content, store) => a(productUrl(k, store || "gumroad", medium, slug, content || "inline"), text || esc(P[k].name), "click-" + (store || "gumroad") + "-" + k, ' data-product="' + k + '"'),
    gum: () => "",
    leadBtn: (content) => '<a class="btn btn-free" href="' + esc(DATA.leadmagnet.url + "?" + utm(medium, slug, content || "inline")) + '" rel="noopener" data-goatcounter-click="click-leadmagnet">Get the free emails (PDF)</a>',
    lead: (text, content) => a(DATA.leadmagnet.url + "?" + utm(medium, slug, content || "inline"), text || "Free: 3 Emails to Rescue a Late Invoice", "click-leadmagnet"),
    shop: (text, content) => a(DATA.etsyShop + "?" + utm(medium, slug, content || "inline"), text || "Get Paid Kit on Etsy", "click-etsy-shop"),
    link: (p, text) => '<a href="' + url(p) + '">' + text + "</a>",
    ans: (text) => '<p class="answer">' + text + "</p>",
    table: (head, rows, cls) => '<div class="tablewrap"><table' + (cls ? ' class="' + cls + '"' : "") + "><thead><tr>" + head.map((x) => "<th scope=\"col\">" + x + "</th>").join("") + "</tr></thead><tbody>" + rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>",
    email: (subject, body) => '<pre class="email">Subject: ' + esc(subject) + "\n\n" + esc(body) + "</pre>",
    steps: () => "<ol class=\"steps\">" + page.howto.steps.map((s) => "<li>" + esc(s) + "</li>").join("") + "</ol>",
    cta: (lines) => '<div class="cta">' + lines.map((l, i) => '<p class="' + (i === 0 ? "main" : "") + '">' + l + "</p>").join("") + "</div>"
  };
  return h;
}

const THEME_INIT = '<script>try{var t=localStorage.getItem("gpk-theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t)}catch(e){}<\/script>';
function head(page, ld) {
  const canon = abs(page.path);
  const ogImg = abs(page.ogImage || "/og-image_1200x630.png");
  const ogTitle = page.ogTitle || page.title.replace(/ \| Get Paid Kit$/, "");
  const og = [
    '<meta property="og:site_name" content="Get Paid Kit">', '<meta property="og:locale" content="en_US">',
    '<meta property="og:type" content="' + (page.kind === "guide" ? "article" : "website") + '">',
    '<meta property="og:title" content="' + esc(ogTitle) + '">', '<meta property="og:description" content="' + esc(page.desc) + '">',
    '<meta property="og:url" content="' + canon + '">', '<meta property="og:image" content="' + ogImg + '">',
    '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    page.ogAlt ? '<meta property="og:image:alt" content="' + esc(page.ogAlt) + '">' : "",
    '<meta name="twitter:card" content="summary_large_image">', '<meta name="twitter:site" content="@VR_Entropy">', '<meta name="twitter:title" content="' + esc(ogTitle) + '">',
    '<meta name="twitter:description" content="' + esc(page.desc) + '">', '<meta name="twitter:image" content="' + ogImg + '">',
    page.ogAlt ? '<meta name="twitter:image:alt" content="' + esc(page.ogAlt) + '">' : ""
  ].filter(Boolean);
  if (page.kind === "guide") og.push('<meta property="article:published_time" content="' + page.published + '">', '<meta property="article:modified_time" content="' + (page.modified || page.published) + '">');
  return ['<meta charset="UTF-8">', '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    "<title>" + esc(page.title) + "</title>", '<meta name="description" content="' + esc(page.desc) + '">',
    page.noindex ? '<meta name="robots" content="noindex">' : '<link rel="canonical" href="' + canon + '">',
    '<meta name="color-scheme" content="light dark">', THEME_INIT,
    '<link rel="preload" href="' + url("/assets/fonts/inter-latin-var.woff2") + '" as="font" type="font/woff2" crossorigin>',
    '<link rel="icon" href="' + url("/favicon.ico") + '" sizes="any">', '<link rel="icon" type="image/png" sizes="32x32" href="' + url("/favicon-32x32.png") + '">',
    '<link rel="apple-touch-icon" sizes="180x180" href="' + url("/apple-touch-icon.png") + '">', ...og,
    '<link rel="stylesheet" href="' + url("/assets/site.css") + '">',
    '<script src="' + url("/assets/theme.js") + '" defer><\/script>',
    ld ? '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "<\/script>" : ""].filter(Boolean).join("\n  ");
}

function orgNode(full) {
  const o = { "@type": "Organization", "@id": ORG_ID, name: "Get Paid Kit", alternateName: "GetPaidKitCo", url: abs("/"), logo: abs("/icon_512x512.png"), email: CONFIG.CONTACT_EMAIL };
  if (full) {
    o.description = "Get Paid Kit makes templates that help freelancers get paid on time: invoices and follow-ups, scope protection, proposals, rates, time and income tracking, and expense and tax set-asides.";
    o.sameAs = [DATA.etsyShop, DATA.gumroadStore, DATA.pinterest, DATA.x];
  }
  return o;
}
// Home page product list. Search Console reported the earlier Product markup (no image, no description) as invalid.
// Google's merchant listing guidelines say only pages where a shopper can buy are eligible, and product rich results
// only support pages focused on one product, so this list page is not eligible for either. The markup is kept complete
// and accurate anyway: each ListItem carries a Product with a valid Offer built only from products.json and the card copy.
const PLAIN = (h) => String(h).replace(/&amp;/g, "&").replace(/&rsquo;/g, "\u2019");
// Our own 30-day guarantee, honored by email (Ops confirmed it is set on every Gumroad product, 2026-12-14). Only on offers whose URL is Gumroad.
// returnMethod is left out on purpose: schema.org has no "by email" value, and ReturnByMail would be untrue for a digital download.
export const RETURN_POLICY = { "@type": "MerchantReturnPolicy", applicableCountry: "US", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 30, refundType: "https://schema.org/FullRefund", returnFees: "https://schema.org/FreeReturn", merchantReturnLink: abs("/#faq") };
export function homeProductList(listPath) {
  listPath = listPath || "/templates/";
  const keys = Object.keys(P);
  return { "@type": "ItemList", name: "Get Paid Kit templates", numberOfItems: keys.length, itemListElement: keys.map((k, i) => {
    const p = P[k];
    return { "@type": "ListItem", position: i + 1, item: {
      "@type": "Product",
      "@id": abs("/#product-" + k),
      name: p.name,
      description: PLAIN(SHORT[k] || p.name) + " Excel (.xlsx) template from Get Paid Kit. Instant download, one-time price.",
      image: abs("/assets/img/products/" + k + "-800.webp"),
      sku: p.gumroad || p.etsyId,
      productID: p.etsyId,
      brand: { "@type": "Brand", name: "Get Paid Kit" },
      url: abs(listPath + "#card-" + k),
      offers: { "@type": "Offer", price: p.price.toFixed(2), priceCurrency: DATA.currency || "USD", availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition",
        url: "https://getpaidkitco.gumroad.com/l/" + p.gumroad, seller: { "@id": ORG_ID }, hasMerchantReturnPolicy: RETURN_POLICY }
    } };
  }) };
}
export function itemListNode(keys) {
  return { "@type": "ItemList", name: "Get Paid Kit templates", itemListElement: keys.map((k, i) => ({ "@type": "ListItem", position: i + 1, name: P[k].name, url: "https://getpaidkitco.gumroad.com/l/" + P[k].gumroad })) };
}
function crumbsOf(page) { return [["Home", "/"]].concat(page.crumbs || []).concat([[page.crumb || page.h1, page.path]]); }
function jsonld(page) {
  const g = [orgNode(false)];
  const canon = abs(page.path);
  if (page.kind === "tool") g.push({ "@type": "WebApplication", name: page.app || page.h1, url: canon, description: page.desc, applicationCategory: "BusinessApplication",
    operatingSystem: "Any (web browser)", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@id": ORG_ID } });
  else if (page.kind === "guide") g.push({ "@type": "Article", headline: page.h1, description: page.desc, datePublished: page.published, dateModified: page.modified || page.published,
    author: { "@type": "Organization", name: "Get Paid Kit", url: abs("/") }, publisher: { "@id": ORG_ID }, image: abs(page.ogImage || "/og-image_1200x630.png"), mainEntityOfPage: canon });
  else if (page.kind === "collection") g.push({ "@type": "CollectionPage", name: page.h1, url: canon, description: page.desc, publisher: { "@id": ORG_ID } });
  else if (page.kind === "about") g.push({ "@type": "AboutPage", name: page.h1, url: canon, description: page.desc, about: { "@id": ORG_ID } });
  else if (page.kind === "product") {
    const k = page.product, p = P[k];
    g.push({ "@type": "Product", "@id": canon + "#product", name: p.name, description: page.desc, image: [abs("/assets/img/products/" + k + "-800.webp")].concat(insideList(page).map((s) => abs(s.src1600))),
      sku: p.gumroad, productID: p.etsyId, brand: { "@type": "Brand", name: "Get Paid Kit" }, url: canon,
      offers: { "@type": "Offer", price: p.price.toFixed(2), priceCurrency: DATA.currency || "USD", availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition",
        url: "https://getpaidkitco.gumroad.com/l/" + p.gumroad, seller: { "@id": ORG_ID }, hasMerchantReturnPolicy: RETURN_POLICY } });
  }
  else if (page.kind === "page") g.push({ "@type": "WebPage", name: page.h1, url: canon, description: page.desc });
  if (page.kind === "about") g[0] = orgNode(true);
  g.push({ "@type": "BreadcrumbList", itemListElement: crumbsOf(page).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c[0], item: abs(c[1]) })) });
  if (page.faq && page.faq.length) g.push({ "@type": "FAQPage", mainEntity: page.faq.map((q) => ({ "@type": "Question", name: strip(q[0]), acceptedAnswer: { "@type": "Answer", text: strip(q[1]) } })) });
  if (page.howto) g.push({ "@type": "HowTo", name: page.howto.name, step: page.howto.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s })) });
  if (page.itemList) g.push(itemListNode(page.itemList));
  if (page.productList) g.push(homeProductList(page.path));
  return { "@context": "https://schema.org", "@graph": g };
}

const MARK = (px) => '<img class="brand-mark" src="' + url("/assets/img/brand/logo-mark-64.png") + '" width="' + px + '" height="' + px + '" alt="">';
const TOGGLE = '<button type="button" class="theme-toggle" aria-label="Switch to dark mode" title="Light or dark mode"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg></button>';
export const DISCLAIMER = "Templates, tools and guides are examples, not legal or financial advice. <strong>Not tax advice.</strong> For organizing only; confirm amounts and dates with a tax professional or the IRS. Examples use fictional people and businesses.";
function navKey(page) { const p = page.path || "/"; return p.startsWith("/templates/") ? "templates" : p.startsWith("/tools/") ? "tools" : p.startsWith("/guides/") ? "guides" : p.startsWith("/about/") ? "about" : ""; }
function header(page) {
  const k = navKey(page), cur = (s) => (k === s ? ' aria-current="page"' : "");
  return '<header class="site"><div class="wrap"><a class="brand" href="' + url("/") + '">' + MARK(32) + "<span>Get Paid Kit</span></a>" +
    '<nav class="mainnav" aria-label="Main"><a href="' + url("/templates/") + '"' + cur("templates") + ">Templates</a><a href=\"" + url("/tools/") + '"' + cur("tools") + ">Free tools</a><a href=\"" + url("/guides/") + '"' + cur("guides") + ">Blog</a>" +
    '<a href="' + url("/#free-emails") + '">Free emails</a><a href="' + url("/about/") + '"' + cur("about") + ">About</a></nav>" + TOGGLE + "</div></header>";
}
function footer(page, h) {
  const a = (href, text, ev) => '<a href="' + esc(href) + '" rel="noopener" data-goatcounter-click="' + ev + '">' + text + "</a>";
  const col = (title, links) => '<div class="fcol"><p class="fh">' + title + "</p><ul>" + links.map((l) => "<li>" + l + "</li>").join("") + "</ul></div>";
  return '<footer class="site"><div class="wrap"><div class="fcols">' +
    col("Templates", ['<a href="' + url("/templates/") + '">All templates</a>', '<a href="' + url("/templates/#bundles") + '">Bundles</a>', '<a href="' + url("/templates/#y2027") + '">2027 planners</a>',
      a(DATA.gumroadStore + "?" + utm(h.medium, h.slug, "footer"), "Gumroad store", "click-gumroad-store"), h.shop("Also on Etsy", "footer")]) +
    col("Free", ['<a href="' + url("/tools/") + '">Free tools</a>', '<a href="' + url("/guides/") + '">Blog</a>', h.lead("Free emails (PDF)", "footer")]) +
    col("Get Paid Kit", ['<a href="' + url("/about/") + '">About</a>', '<a href="' + url("/privacy/") + '">Privacy</a>', '<a href="mailto:' + CONFIG.CONTACT_EMAIL + '">' + CONFIG.CONTACT_EMAIL + "</a>", '<a href="' + DATA.pinterest + '" rel="noopener">Pinterest</a>']) +
    '</div><div class="fbottom"><a class="brand" href="' + url("/") + '">' + MARK(28) + "<span>Get Paid Kit</span></a>" +
    '<p class="fine">' + DISCLAIMER + '</p><p class="fine">&copy; 2026 Get Paid Kit. Spreadsheet files are Excel (.xlsx); documents are Word (.docx) and PDF.</p></div></div></footer>';
}
function faqBlock(items) { return '<div class="faq">' + items.map((q) => "<details><summary>" + q[0] + '</summary><div class="faq-a"><p>' + q[1] + "</p></div></details>").join("") + "</div>"; }
function faqHtml(page) {
  if (!page.faq || !page.faq.length) return "";
  return '<h2 class="faq-h" id="questions">Questions</h2>' + faqBlock(page.faq);
}
function goat() { return CONFIG.GOATCOUNTER_CODE ? '<script data-goatcounter="https://' + CONFIG.GOATCOUNTER_CODE + '.goatcounter.com/count" async src="https://gc.zgo.at/count.js"><\/script>' : ""; }

function render(page) {
  const h = helpers(page);
  const body = page.body(h);
  if (page.faqRaw) page.faq = page.faqRaw.map((q) => [expand(q[0], h), expand(q[1], h)]);
  const crumbs = page.noBreadcrumb ? "" : '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + crumbsOf(page).map((c, i, arr) => "<li>" + (i === arr.length - 1 ? '<span aria-current="page">' + esc(c[0]) + "</span>" : '<a href="' + url(c[1]) + '">' + esc(c[0]) + "</a>") + "</li>").join("") + "</ol></nav>";
  const scripts = (page.scripts || []).map((s) => '<script src="' + url("/assets/" + s) + '"><\/script>').join("\n");
  return "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  " + head(page, page.noindex ? null : jsonld(page)) + "\n</head>\n<body class=\"" + (page.kind || "page") + "\">\n" +
    '<a class="skip" href="#main">Skip to content</a>\n' + header(page) + '\n<main id="main" class="wrap' + (page.wide ? " wide-page" : " prose") + '">\n' + crumbs + "\n<h1>" + esc(page.h1) + "</h1>\n" + body + "\n" + faqHtml(page) + "\n</main>\n" + footer(page, h) + "\n" + scripts + (scripts ? "\n" : "") + goat() + "\n</body>\n</html>\n";
}

function out(p) { return p.endsWith("/") ? p + "index.html" : p; }
function write(rel, s) { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); }

// Home page (round 2): short front door. Order: hero, Start here (featured products, bundles first), trust strip, free emails,
// free tools + popular guides, link to /templates/, FAQ. Each product appears once; the full catalog lives on /templates/.
export const HOME_TITLE = "Freelance Invoice & Tax Templates (Excel) | Get Paid Kit";
const CE = () => '<a href="mailto:' + CONFIG.CONTACT_EMAIL + '">' + CONFIG.CONTACT_EMAIL + "</a>";
export const REFUND_LINE = "30-day refund, no questions asked";
export const HOME_FAQ = () => [
  ["Can I use the templates for client work?", "Yes. Your purchase covers your own business, including the work you do for your own clients. Please do not resell, share or give away the files or edited copies of them."],
  ["Which formats does each product include?", "Every spreadsheet is an Excel (.xlsx) file, and every product includes a PDF quick-start. The three kits, Get Paid System, the Invoicing &amp; Time Bundle and the Pricing &amp; Proposals Bundle also include Word (.docx) documents with PDF copies."],
  ["Do I get updates?", "Yes. If we update a template, the new file replaces the old one on Gumroad, and you can download it again from your Gumroad library at no extra cost."],
  ["Can I get a refund?", "Email " + CE() + " within 30 days of purchase for a full refund, no questions asked."],
  ["Is this legal or tax advice?", "No. Templates, tools and guides are examples, not legal or financial advice. Not tax advice. For organizing only; confirm amounts and dates with a tax professional or the IRS. Have a lawyer review the contract template for your situation."]
];
const TOOL_BLURB = {
  "/tools/late-invoice-email-generator/": "Write the right reminder for any stage, with a dated send schedule.",
  "/tools/freelance-hourly-rate-calculator/": "Work back from the income you want to an hourly, day and project rate.",
  "/tools/invoice-due-date-calculator/": "Turn Net 30 and other terms into a due date and reminder dates.",
  "/tools/freelance-tax-set-aside-calculator/": "See what to move to tax savings per payment, month and quarter. Not tax advice."
};
const POPULAR_GUIDES = [
  ["/guides/late-invoice-email/", "A dated reminder schedule and four emails for a $1,850 invoice."],
  ["/guides/freelance-hourly-rate/", "Seven steps from a $50,000 take-home goal to $83.28 an hour."],
  ["/guides/freelance-taxes-set-aside/", "A worked US example with the self-employment tax math. Not tax advice."]
];
function patchHome(pages) {
  let s = fs.readFileSync(ROOT + "index.html", "utf8");
  const home = { path: "/", title: HOME_TITLE, kind: "home",
    desc: "Excel (.xlsx) and Word (.docx) templates for freelancers: invoices and follow-ups, bookkeeping, tax set-asides, proposals and rates. Free tools and guides.",
    ogTitle: "Get Paid Kit: Excel Templates for Freelancers", ogImage: "/assets/img/og-home-get-paid-system.png",
    ogAlt: "Get Paid System cover: an Excel money dashboard, a Word contract and the Get Paid Playbook, next to the Get Paid Kit logo" };
  const faqItems = HOME_FAQ();
  const ld = { "@context": "https://schema.org", "@graph": [orgNode(true), { "@type": "WebSite", name: "Get Paid Kit", alternateName: "GetPaidKitCo", url: abs("/"), publisher: { "@id": ORG_ID } },
    { "@type": "FAQPage", mainEntity: faqItems.map((q) => ({ "@type": "Question", name: strip(q[0]), acceptedAnswer: { "@type": "Answer", text: strip(q[1]) } })) }] };
  const hh = helpers({ section: null, path: "/" });
  const gumHome = (k) => productUrl(k, "gumroad", "page", "home", P[k].gumroad);
  const ctx = { medium: "page", slug: "home" };

  const seasonal = '<aside class="seasonal" aria-label="2027 planning"><div class="wrap"><p><strong>Planning 2027?</strong> <a href="' + url("/templates/#y2027") + '">See the 2027 planners &rarr;</a></p></div></aside>';

  // Hero. Figures checked against products.json and the live Gumroad listing (45 files, 7-day setup plan, 8 scripts).
  const gps = "get-paid-system";
  const hero = '<section class="hero" aria-labelledby="hero-h">\n' +
    '<h1 id="hero-h">Stop chasing. Start collecting.</h1>\n' +
    '<div class="hero-grid">\n<div class="hero-copy">\n' +
    '<p class="subhead">Excel (.xlsx) and Word (.docx) templates that track every invoice, send the follow-up emails, log scope changes and price your proposals.</p>\n' +
    '<p class="eyebrow">Featured bundle: ' + esc(P[gps].name) + "</p>\n" +
    '<ul class="outcomes">\n' +
    "<li><strong>45 files in one download:</strong> the Invoice Follow-Up Kit, Scope-Creep Protection Pack and Proposal Generator Pack, plus a Freelance Money Dashboard.</li>\n" +
    "<li><strong>A 7-day setup plan</strong> and 8 scripts for awkward money conversations, in the Get Paid Playbook.</li>\n" +
    "<li><strong>For freelancers and small service businesses:</strong> every file comes as a worked example and a blank copy.</li>\n</ul>\n" +
    '<div class="hero-buy"><a class="buy big-buy" href="' + esc(gumHome(gps)) + '" rel="noopener" data-goatcounter-click="click-gumroad-' + P[gps].gumroad + '" data-product="' + gps + '">Buy ' + esc(P[gps].name) + ' &middot; <span data-price="' + gps + '">' + priceTxt(gps) + "</span></a>\n" +
    '<p class="hero-trust"><span>Secure checkout on Gumroad</span><span>' + REFUND_LINE + "</span></p></div>\n" +
    valueLineHtml() + "\n" +
    '<details class="included"><summary>See everything included</summary><ul>\n' +
    "<li><strong>Invoice Follow-Up Kit:</strong> payment tracker (.xlsx), 8-step email sequence, 4 bonus templates and a phone script (.docx, .pdf).</li>\n" +
    "<li><strong>Scope-Creep Protection Pack:</strong> scope-change log (.xlsx), mini-agreement, change order and scope scripts (.docx, .pdf).</li>\n" +
    "<li><strong>Proposal Generator Pack:</strong> pricing calculator (.xlsx), proposal template and a pricing and follow-up playbook (.docx, .pdf).</li>\n" +
    "<li><strong>Freelance Money Dashboard</strong> (.xlsx): clients, invoices with follow-up flags, scope changes and proposals in one workbook.</li>\n" +
    '<li><strong>Client Contract + Statement of Work</strong> (.docx, .pdf). <span class="legal-note">Template, not legal advice; have a lawyer review for your situation.</span></li>\n' +
    "<li><strong>Get Paid Playbook</strong> (.docx, .pdf): a 7-day setup plan, a client-facing Rules of Engagement page and 8 scripts.</li>\n" +
    "<li><strong>Quick-Start guide</strong> (PDF, 1 page): how the whole system fits together.</li>\n" +
    "</ul><p>The extras are only sold as part of the System.</p></details>\n" +
    '<p class="hero-more"><a href="' + url(PRODUCT_PAGE[gps]) + '">See inside: screenshots of the dashboard, playbook, emails and contract &rarr;</a></p>\n' +
    "</div>\n" +
    '<div class="hero-media">' + pimg(gps, "(min-width: 900px) 440px, 92vw", true).replace('width="400" height="400"', 'width="800" height="800"').replace('-400.webp" srcset', '-800.webp" srcset') + "</div>\n" +
    "</div>\n</section>";

  const START = [["Get paid faster", "invoicing-time-bundle"], ["Price and win work", "pricing-proposals-bundle"], ["Win and run projects", "client-project-bundle"], ["Plan 2027 income and taxes", "tax-planner-2027"]];
  if (START.some((x) => x[1] === gps)) throw new Error("Start here repeats the hero product");
  const startHere = '<section class="start-here" id="start-here" aria-labelledby="start-here-h">\n<h2 id="start-here-h">Start here</h2>\n' +
    '<p class="section-lead">Pick the job you need done. Every template is on the <a href="' + url("/templates/") + '">templates page</a>.</p>\n<div class="pgrid cols-4">\n' +
    START.map(([t, k]) => productCard(k, Object.assign({ kicker: t }, ctx))).join("\n") + "\n</div>\n</section>";

  const trust = '<section class="trust" aria-label="How buying works"><ul>' +
    "<li><strong>Excel (.xlsx) and Word (.docx)</strong> files you keep</li><li><strong>Instant download</strong>, one-time price, no subscription</li>" +
    "<li><strong>Worked examples</strong> with fictional data, plus blank copies</li><li><strong>" + REFUND_LINE + ":</strong> email " + CE() + "</li></ul></section>";

  const free = '<section class="free" id="free-emails" aria-labelledby="free-h">\n<div><p class="pcard-kicker">Free download</p><h2 id="free-h">3 emails to rescue a late invoice</h2>\n' +
    "<p>Three copy-and-paste follow-up emails (friendly, due today, first overdue) plus a one-page &ldquo;which email when&rdquo; guide.</p></div>\n" +
    '<div><a class="btn btn-free" href="' + esc(DATA.leadmagnet.url + "?" + utm("page", "home", "jeedew")) + '" data-goatcounter-click="click-leadmagnet" rel="noopener">Get the free emails (PDF)</a>\n' +
    '<p class="fine">Free on Gumroad. No subscription.</p></div>\n</section>';

  const tools = pages.filter((p) => p.section === "tools" && p.kind === "tool");
  const guideBy = (p) => pages.find((x) => x.path === p);
  const freeTools = '<section class="free-tools" id="free-tools" aria-labelledby="free-tools-h">\n<h2 id="free-tools-h">Free tools</h2>\n<p class="section-lead">They run in your browser. Nothing you type is sent or saved, and there is no sign-up.</p>\n<div class="tiles cols-4">\n' +
    tools.map((t) => '<a class="tile" href="' + url(t.path) + '"><strong>' + esc(t.h1) + "</strong><span>" + (TOOL_BLURB[t.path] || esc(t.desc)) + "</span></a>").join("\n") +
    '\n</div>\n<h2 id="guides-h">Popular guides</h2>\n<div class="tiles cols-3">\n' +
    POPULAR_GUIDES.map(([p, blurb]) => { const g = guideBy(p); if (!g) throw new Error("popular guide missing " + p); return '<a class="tile" href="' + url(p) + '"><strong>' + esc(g.h1) + "</strong><span>" + blurb + "</span></a>"; }).join("\n") +
    '\n</div>\n<p class="more"><a href="' + url("/tools/") + '">All free tools</a> &middot; <a href="' + url("/guides/") + '">All guides on the blog</a></p>\n</section>';

  const n = Object.keys(P).length;
  const catalog = '<section class="catalog-cta" aria-labelledby="catalog-h">\n<h2 id="catalog-h">All ' + n + " templates</h2>\n" +
    "<p>Bundles, kits, single templates and 2027 planners, each with what it does and its price.</p>\n" +
    '<a class="btn" href="' + url("/templates/") + '">Browse all templates</a>\n</section>';
  const faq = '<section class="faq-sec" id="faq" aria-labelledby="faq-h">\n<h2 id="faq-h">Questions</h2>\n' + faqBlock(faqItems) + "\n</section>";

  const body = hero + "\n" + startHere + "\n" + trust + "\n" + free + "\n" + freeTools + "\n" + catalog + "\n" + faq;
  const rep = (name, content) => {
    const re = new RegExp("(<!-- gpk:" + name + " -->)[\\s\\S]*?(<!-- /gpk:" + name + " -->)");
    if (!re.test(s)) throw new Error("index.html is missing the gpk:" + name + " markers");
    s = s.replace(re, (_m, a, b) => a + "\n" + content + "\n" + b);
  };
  rep("head", head(home, ld));
  rep("preload", '<link rel="preload" as="image" type="image/webp" href="/assets/img/products/get-paid-system-800.webp" imagesrcset="/assets/img/products/get-paid-system-400.webp 400w, /assets/img/products/get-paid-system-800.webp 800w" imagesizes="(min-width: 900px) 440px, 92vw">');
  rep("header", header({ path: "/" }));
  rep("seasonal", seasonal);
  rep("home", body);
  rep("footer", footer({ path: "/" }, hh));
  rep("analytics", goat());
  fs.writeFileSync(ROOT + "index.html", s);
}

const ORDER = { tool: 1, guide: 2, collection: 0, about: 3, page: 4 };
const pages = loadPages().sort((x, y) => (x.order || 99) - (y.order || 99));
for (const p of pages) write(out(p.path), render(p));
patchHome(pages);
const indexable = ["/", ...pages.filter((p) => !p.noindex).map((p) => p.path)];
// F13: each sitemap URL carries its own lastmod: the page's "modified" field (set only when its main content changes).
function lastmodOf(p) {
  const d = p === "/" ? CONFIG.HOME_MODIFIED : (pages.find((x) => x.path === p) || {}).modified;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) throw new Error("sitemap: missing or invalid modified date for " + p);
  return d;
}
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  indexable.map((p) => "  <url><loc>" + abs(p) + "</loc><lastmod>" + lastmodOf(p) + "</lastmod></url>").join("\n") + "\n</urlset>\n");
const bots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Google-Extended", "ClaudeBot", "Applebot-Extended", "Bingbot"];
write("robots.txt", "# Served at the root of the custom domain getpaidkitco.com.\nUser-agent: *\nAllow: /\nDisallow: /visits\n\n" + bots.map((b) => "User-agent: " + b + "\nAllow: /\nDisallow: /visits\n").join("\n") + "\nSitemap: " + abs("/sitemap.xml") + "\n");
const LLMS_UTM = "?utm_source=llms&utm_medium=referral&utm_campaign=llms-txt";
write("llms.txt", "# Get Paid Kit\n\n> Get Paid Kit makes templates that help freelancers get paid on time: invoices and follow-ups, scope protection, proposals, rates, time and income tracking, and expense and tax set-asides.\n\nSpreadsheet format: Excel (.xlsx). Digital download, one-time purchase. Prices $6 to $49.\nTemplates are examples, not legal or financial advice. Tax content: Not tax advice. For organizing only; confirm amounts and dates with a tax professional or the IRS.\n\n## Free tools\n" +
  pages.filter((p) => p.kind === "tool").map((p) => "- [" + p.h1 + "](" + abs(p.path) + "): " + p.desc).join("\n") + "\n\n## Guides\n" +
  pages.filter((p) => p.kind === "guide").map((p) => "- [" + p.h1 + "](" + abs(p.path) + "): " + p.desc).join("\n") + "\n\n## Templates\n- [All templates](" + abs("/templates/") + "): bundles, kits, single templates and 2027 planners.\n" +
  pages.filter((p) => p.kind === "product").map((p) => "- [" + p.h1 + "](" + abs(p.path) + "): " + p.desc).join("\n") + "\n\n## About\n- [About Get Paid Kit](" + abs("/about/") + "): who we are, how the tools work, disclaimers.\n- [Free download: 3 Emails to Rescue a Late Invoice](" + DATA.leadmagnet.url.replace(/[?].*$/, "") + LLMS_UTM + ")\n\n## Shops\n- Etsy: " + DATA.etsyShop + LLMS_UTM + "\n- Gumroad: " + DATA.gumroadStore + LLMS_UTM + "\n\n## Contact\n- Email: " + CONFIG.CONTACT_EMAIL + "\n");
write(INDEXNOW_KEY + ".txt", INDEXNOW_KEY);
write(".nojekyll", "");
console.log("built " + pages.length + " pages + home patch, sitemap (" + indexable.length + " URLs), robots.txt, llms.txt");
