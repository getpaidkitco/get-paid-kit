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
  CONTENT_DATE: "2026-12-13",
  CONTACT_EMAIL: "hello@getpaidkitco.com",
  HOME_MODIFIED: "2026-12-13" // sitemap lastmod for the home page; update only when the home content changes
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
const RISK_LINE = "Excel (.xlsx), instant download, one-time price, no subscription";
const supportLine = () => 'Questions? <a class="nowrap" href="mailto:' + CONFIG.CONTACT_EMAIL + '">' + CONFIG.CONTACT_EMAIL + "</a>";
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
  "get-paid-system": "All three kits plus a Quick-Start guide, the Freelance Money Dashboard, a Client Contract + SOW, and the Get Paid Playbook.",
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
function pimg(key, sizes, eager) {
  const a = "/assets/img/products/" + key;
  return '<img src="' + a + '-400.webp" srcset="' + a + '-400.webp 400w, ' + a + '-800.webp 800w" sizes="' + sizes + '" width="400" height="400" alt="' + esc(IMG_ALT[key]) + '"' +
    (eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"') + ">";
}
function homeCard(key, badge) {
  const p = P[key];
  const href = productUrl(key, "gumroad", "page", "home", p.gumroad);
  const ev = ' rel="noopener" data-goatcounter-click="click-gumroad-' + p.gumroad + '" data-product="' + key + '"';
  return '<article class="pcard' + (badge ? " featured" : "") + '" id="card-' + key + '" data-card="' + key + '">' +
    '<a class="pcard-img" href="' + esc(href) + '"' + ev + ' tabindex="-1" aria-hidden="true">' + pimg(key, "(min-width: 1040px) 340px, (min-width: 640px) 45vw, 92vw") + "</a>" +
    (badge ? '<span class="badge">' + badge + "</span>" : "") +
    '<h3 class="pcard-name"><a href="' + esc(href) + '"' + ev + ">" + esc(p.name) + "</a></h3>" +
    '<p class="pcard-desc">' + (SHORT[key] || "") + "</p>" +
    '<p class="pcard-price"><span data-price="' + key + '">' + priceTxt(key) + "</span></p>" +
    '<a class="buy" href="' + esc(href) + '"' + ev + '>Buy on Gumroad<span class="vh">: ' + esc(p.name) + "</span></a>" +
    '<p class="risk">' + RISK_LINE + "</p>" +
    '<p class="risk support">' + supportLine() + "</p>" +
    "</article>";
}
function pageCard(key, h, content) {
  const p = P[key];
  const href = productUrl(key, "etsy", h.medium, h.slug, content);
  const ev = ' rel="noopener" data-goatcounter-click="click-etsy-' + key + '" data-product="' + key + '"';
  return '<article class="pcard inline-card" data-card="' + key + '">' +
    '<a class="pcard-img" href="' + esc(href) + '"' + ev + ' tabindex="-1" aria-hidden="true">' + pimg(key, "(min-width: 640px) 200px, 80vw") + "</a>" +
    '<div class="pcard-body"><h3 class="pcard-name"><a href="' + esc(href) + '"' + ev + ">" + esc(p.name) + "</a></h3>" +
    '<p class="pcard-desc">' + (SHORT[key] || "") + "</p>" +
    '<p class="pcard-price"><span data-price="' + key + '">' + priceTxt(key) + "</span> on Etsy</p>" +
    '<a class="buy" href="' + esc(href) + '"' + ev + '>Buy on Etsy<span class="vh">: ' + esc(p.name) + "</span></a>" +
    '<p class="risk">' + RISK_LINE + "</p>" +
    '<p class="risk support">' + supportLine() + "</p></div>" +
    "</article>";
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
      case "card": return pageCard(a[0], h, a[1] || "card");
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
    medium, slug, P, url, abs, esc,
    price: (k) => '<span data-price="' + k + '">' + priceTxt(k) + "</span>",
    name: (k) => esc(P[k].name),
    pl: (k, text, content, store) => a(productUrl(k, store || "etsy", medium, slug, content || "inline"), text || esc(P[k].name), "click-" + (store || "etsy") + "-" + k, ' data-product="' + k + '"'),
    gum: (k, content) => P[k].gumroad ? ' <span class="alt">Also on ' + a(productUrl(k, "gumroad", medium, slug, content || "inline"), "Gumroad", "click-gumroad-" + k, ' data-product="' + k + '"') + "</span>" : "",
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

const FONT_NOTE = "";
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
    '<meta name="twitter:card" content="summary_large_image">', '<meta name="twitter:site" content="@VR_Entropy">', '<meta name="twitter:title" content="' + esc(ogTitle) + '">',
    '<meta name="twitter:description" content="' + esc(page.desc) + '">', '<meta name="twitter:image" content="' + ogImg + '">'
  ];
  if (page.kind === "guide") og.push('<meta property="article:published_time" content="' + page.published + '">', '<meta property="article:modified_time" content="' + (page.modified || page.published) + '">');
  return ['<meta charset="UTF-8">', '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    "<title>" + esc(page.title) + "</title>", '<meta name="description" content="' + esc(page.desc) + '">',
    page.noindex ? '<meta name="robots" content="noindex">' : '<link rel="canonical" href="' + canon + '">',
    '<link rel="icon" href="' + url("/favicon.ico") + '" sizes="any">', '<link rel="icon" type="image/png" sizes="32x32" href="' + url("/favicon-32x32.png") + '">',
    '<link rel="apple-touch-icon" sizes="180x180" href="' + url("/apple-touch-icon.png") + '">', ...og,
    '<link rel="stylesheet" href="' + url("/assets/site.css") + '">',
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
export function homeProductList() {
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
      url: abs("/#card-" + k),
      offers: { "@type": "Offer", price: p.price.toFixed(2), priceCurrency: DATA.currency || "USD", availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition",
        url: "https://getpaidkitco.gumroad.com/l/" + p.gumroad, seller: { "@id": ORG_ID } }
    } };
  }) };
}
export function itemListNode(keys) {
  return { "@type": "ItemList", name: "Get Paid Kit templates", itemListElement: keys.map((k, i) => ({ "@type": "ListItem", position: i + 1, name: P[k].name, url: etsyListing(k) })) };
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
  else if (page.kind === "page") g.push({ "@type": "WebPage", name: page.h1, url: canon, description: page.desc });
  if (page.kind === "about") g[0] = orgNode(true);
  g.push({ "@type": "BreadcrumbList", itemListElement: crumbsOf(page).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c[0], item: abs(c[1]) })) });
  if (page.faq && page.faq.length) g.push({ "@type": "FAQPage", mainEntity: page.faq.map((q) => ({ "@type": "Question", name: strip(q[0]), acceptedAnswer: { "@type": "Answer", text: strip(q[1]) } })) });
  if (page.howto) g.push({ "@type": "HowTo", name: page.howto.name, step: page.howto.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s })) });
  if (page.itemList) g.push(itemListNode(page.itemList));
  return { "@context": "https://schema.org", "@graph": g };
}

function header(page, h) {
  const cur = (s) => (page.section === s ? ' aria-current="page"' : "");
  return '<header class="site"><div class="wrap"><a class="brand" href="' + url("/") + '"><span aria-hidden="true"></span>Get Paid Kit</a>' +
    '<nav aria-label="Main"><a href="' + url("/") + '">Home</a><a href="' + url("/tools/") + '"' + cur("tools") + ">Tools</a><a href=\"" + url("/guides/") + '"' + cur("guides") + ">Guides</a>" +
    h.shop("Shop on Etsy", "header") + "</nav></div></header>";
}
function footer(page, h) {
  const a = (href, text, ev) => '<a href="' + esc(href) + '" rel="noopener" data-goatcounter-click="' + ev + '">' + text + "</a>";
  return '<footer class="site"><div class="wrap"><nav aria-label="Footer"><a href="' + url("/tools/") + '">Free tools</a><a href="' + url("/guides/") + '">Guides</a><a href="' + url("/about/") + '">About</a><a href="' + url("/privacy/") + '">Privacy</a>' +
    h.shop("Etsy shop", "footer") + a(DATA.gumroadStore + "?" + utm(h.medium, h.slug, "footer"), "Gumroad store", "click-gumroad-store") + h.lead("Free: 3 Emails to Rescue a Late Invoice", "footer") + "</nav>" +
    "<p>Examples and templates, not legal or financial advice." + (page.tax ? " <strong>Not tax advice.</strong> For organizing only; confirm amounts and dates with a tax professional or the IRS." : "") + "</p>" +
    "<p>Spreadsheet templates are Excel (.xlsx) files. &copy; Get Paid Kit</p>" +
    "<p>Contact: <a href=\"mailto:" + CONFIG.CONTACT_EMAIL + "\">" + CONFIG.CONTACT_EMAIL + "</a></p></div></footer>";
}
function faqHtml(page) {
  if (!page.faq || !page.faq.length) return "";
  return '<h2 class="faq-h" id="questions">Questions</h2><dl class="faq">' + page.faq.map((q) => "<dt>" + q[0] + "</dt><dd>" + q[1] + "</dd>").join("") + "</dl>";
}
function goat() { return CONFIG.GOATCOUNTER_CODE ? '<script data-goatcounter="https://' + CONFIG.GOATCOUNTER_CODE + '.goatcounter.com/count" async src="https://gc.zgo.at/count.js"><\/script>' : ""; }

function render(page) {
  const h = helpers(page);
  const body = page.body(h);
  if (page.faqRaw) page.faq = page.faqRaw.map((q) => [expand(q[0], h), expand(q[1], h)]);
  const crumbs = page.noBreadcrumb ? "" : '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + crumbsOf(page).map((c, i, arr) => "<li>" + (i === arr.length - 1 ? '<span aria-current="page">' + esc(c[0]) + "</span>" : '<a href="' + url(c[1]) + '">' + esc(c[0]) + "</a>") + "</li>").join("") + "</ol></nav>";
  const scripts = (page.scripts || []).map((s) => '<script src="' + url("/assets/" + s) + '"><\/script>').join("\n");
  return "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  " + head(page, page.noindex ? null : jsonld(page)) + "\n</head>\n<body>\n" +
    '<a class="skip" href="#main">Skip to content</a>\n' + header(page, h) + '\n<main id="main" class="wrap">\n' + crumbs + "\n<h1>" + esc(page.h1) + "</h1>\n" + body + "\n" + faqHtml(page) + "\n</main>\n" + footer(page, h) + "\n" + scripts + (scripts ? "\n" : "") + goat() + "\n</body>\n</html>\n";
}

function out(p) { return p.endsWith("/") ? p + "index.html" : p; }
function write(rel, s) { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); }

// Home page: patch only the blocks between gpk markers (title/meta/JSON-LD, the free tools strip, footer links, analytics).
function patchHome(pages) {
  let s = fs.readFileSync(ROOT + "index.html", "utf8");
  const home = { path: "/", title: "Excel Templates for Freelancers | Get Paid Kit", desc: "Excel (.xlsx) templates and kits for freelancers: invoice follow-ups, scope-creep protection, proposals, rates and tax set-aside. Free tools and guides.", ogTitle: "Get Paid Kit: Excel Templates for Freelancers", kind: "home" };
  const ld = { "@context": "https://schema.org", "@graph": [orgNode(true), { "@type": "WebSite", name: "Get Paid Kit", alternateName: "GetPaidKitCo", url: abs("/"), publisher: { "@id": ORG_ID } }, homeProductList()] };
  const hd = head(home, ld).split("\n  ").filter((l) => !/charset|viewport|stylesheet|rel="icon"|apple-touch/.test(l)).join("\n  ");
  const hh = helpers({ section: null, path: "/" });
  const tools = pages.filter((p) => p.section === "tools" && p.kind === "tool");
  const strip = '<section class="signup" id="free-tools" aria-labelledby="free-tools-h">\n      <h2 id="free-tools-h">Free tools and guides</h2>\n      <p>Free browser tools for freelancers. No sign-up; runs in your browser.</p>\n      <ul class="tool-list">\n' +
    tools.map((t) => '        <li><a href="' + url(t.path) + '">' + esc(t.h1) + "</a></li>").join("\n") +
    '\n      </ul>\n      <p><a href="' + url("/tools/") + '">All free tools</a> &middot; <a href="' + url("/guides/") + '">Guides with worked examples</a></p>\n    </section>';
  const gumHome = (k) => productUrl(k, "gumroad", "page", "home", P[k].gumroad);
  const gl = (k, text) => '<a href="' + esc(gumHome(k)) + '" rel="noopener" data-goatcounter-click="click-gumroad-' + P[k].gumroad + '" data-product="' + k + '">' + text + "</a>";

  // Seasonal banner: the 2027 planning strip, shortened. Links only; the products themselves are in the grid below.
  const seasonal = '<aside class="seasonal" aria-label="2027 planning"><div class="wrap wide"><p><strong>Planning 2027?</strong> ' +
    gl("pace-tracker-2027", esc(P["pace-tracker-2027"].name)) + " &middot; " + gl("income-goal", esc(P["income-goal"].name)) + " &middot; " +
    '<a href="' + url("/tools/freelance-tax-set-aside-calculator/") + '">Freelance Tax Set-Aside Calculator</a> &middot; ' +
    '<a href="' + url("/guides/freelance-taxes-set-aside/") + '">Freelance taxes: how much to set aside</a></p></div></aside>';

  // Hero: Get Paid System as the featured item, with a "what you get" list and a value breakdown from products.json.
  const parts = ["invoice-kit", "scope-pack", "proposal-pack"];
  const sum = parts.reduce((a, k) => a + P[k].price, 0);
  const hero = '<section class="hero" aria-labelledby="hero-h">\n' +
    '  <div class="hero-copy">\n' +
    '    <p class="eyebrow">Excel (.xlsx) templates for freelancers</p>\n' +
    '    <h1 id="hero-h">Stop chasing. Start collecting.</h1>\n' +
    '    <p class="subhead">Practical templates that help freelancers get paid on time and protect their scope.</p>\n' +
    '    <div class="hero-feature">\n' +
    '      <p class="eyebrow">Featured bundle</p>\n' +
    '      <h2 class="hero-name">' + esc(P["get-paid-system"].name) + ' <span class="hero-price"><span data-price="get-paid-system">' + priceTxt("get-paid-system") + "</span></span></h2>\n" +
    '      <h3 class="hero-sub">What you get</h3>\n' +
    '      <ul class="gets">\n' +
    parts.map((k) => '        <li>' + esc(P[k].name) + "</li>").join("\n") + "\n" +
    "        <li>Quick-Start guide (PDF)</li>\n        <li>Freelance Money Dashboard (Excel .xlsx)</li>\n        <li>Client Contract + Statement of Work</li>\n        <li>Get Paid Playbook</li>\n" +
    "      </ul>\n" +
    '      <div class="value" data-value-bundle="get-paid-system">\n' +
    '        <h3 class="hero-sub">Value breakdown</h3>\n' +
    '        <table class="value-table"><caption class="vh">Prices of the three kits when bought separately</caption><tbody>\n' +
    parts.map((k) => '          <tr><th scope="row" data-value-part="' + k + '">' + esc(P[k].name) + '</th><td><span data-price="' + k + '">' + priceTxt(k) + "</span></td></tr>").join("\n") + "\n" +
    '          <tr class="value-total"><th scope="row">Three kits bought separately</th><td data-value-sum="' + sum + '">$' + sum + "</td></tr>\n" +
    '          <tr class="value-bundle"><th scope="row">' + esc(P["get-paid-system"].name) + ', all three kits plus the extras</th><td><span data-price="get-paid-system">' + priceTxt("get-paid-system") + "</span></td></tr>\n" +
    "        </tbody></table>\n" +
    '        <p class="risk">The extras are included in the bundle and are not sold separately.</p>\n' +
    "      </div>\n" +
    '      <a class="buy big-buy" href="' + esc(gumHome("get-paid-system")) + '" rel="noopener" data-goatcounter-click="click-gumroad-' + P["get-paid-system"].gumroad + '" data-product="get-paid-system">Buy ' + esc(P["get-paid-system"].name) + " &middot; " + priceTxt("get-paid-system") + "</a>\n" +
    '      <p class="risk">' + RISK_LINE + "</p>\n" +
    '      <p class="risk support">' + supportLine() + "</p>\n" +
    '      <p class="hero-more"><a href="#products">See all templates</a></p>\n' +
    "    </div>\n  </div>\n" +
    '  <div class="hero-media">' + pimg("get-paid-system", "(min-width: 900px) 460px, 92vw", true).replace('width="400" height="400"', 'width="800" height="800"').replace("-400.webp\" srcset", "-800.webp\" srcset") + "</div>\n" +
    "</section>";

  const groups = [
    ["bundles", "Bundles", ["get-paid-system", "invoicing-time-bundle", "pricing-proposals-bundle", "client-project-bundle"]],
    ["kits", "Kits", ["invoice-kit", "scope-pack", "proposal-pack"]],
    ["templates", "Templates and trackers", ["hourly-rate", "rate-calculator", "invoice-template", "invoice-tracker", "time-tracker", "timesheet", "client-crm", "project-planner", "gantt", "bookkeeping", "expense-tax", "income-goal", "pace-tracker-2027", "tax-planner-2027"]]
  ];
  const listed = groups.flatMap((g) => g[2]);
  for (const k of Object.keys(P)) if (!listed.includes(k)) throw new Error("home grid is missing product " + k);
  const grid = '<div id="products" class="shop">\n' + groups.map(([id, title, keys]) =>
    '  <section class="pgroup" aria-labelledby="g-' + id + '">\n    <h2 id="g-' + id + '">' + title + "</h2>\n    <div class=\"pgrid\">\n" +
    keys.map((k) => "      " + homeCard(k, k === "get-paid-system" ? "TOP BUNDLE" : null)).join("\n") + "\n    </div>\n  </section>").join("\n") +
    '\n  <p class="etsy">Also on Etsy: <a href="' + esc(DATA.etsyShop + "?" + utm("page", "home", "inline")) + '" data-goatcounter-click="click-etsy-shop" rel="noopener">Get Paid Kit on Etsy &rarr;</a></p>\n</div>';

  const free = '<section class="signup free" id="free" aria-labelledby="free-h">\n' +
    '  <h2 id="free-h">Free: 3 emails to rescue a late invoice</h2>\n' +
    "  <p>Three copy-and-paste follow-up emails (friendly, due today, first overdue) plus a one-page &ldquo;which email when&rdquo; guide. Free download on Gumroad.</p>\n" +
    '  <a class="btn" href="' + esc(DATA.leadmagnet.url + "?" + utm("page", "home", "jeedew")) + '" data-goatcounter-click="click-leadmagnet" rel="noopener">Get the free emails &rarr;</a>\n' +
    '  <p class="fine">Free. No subscription.</p>\n</section>';

  // "Start here" row: three paths, each with its bundle (if one fits) plus 1-2 singles. Never the hero's featured item.
  const PATHS = [
    ["Get paid faster", "Invoicing and follow-ups, so invoices get paid sooner.", "invoicing-time-bundle", ["invoice-kit", "invoice-tracker"]],
    ["Price &amp; win work", "Set your rates and send proposals clients can approve.", "pricing-proposals-bundle", ["proposal-pack", "hourly-rate"]],
    ["Taxes &amp; income planning", "Plan 2027 income and keep track of what to set aside.", null, ["pace-tracker-2027", "income-goal"]]
  ];
  const pathItem = (k, bundle) => {
    const href = gumHome(k);
    return '<li class="path-item' + (bundle ? " is-bundle" : "") + '" data-path-product="' + k + '">' +
      '<a class="path-img" href="' + esc(href) + '" rel="noopener" tabindex="-1" aria-hidden="true"><img src="/assets/img/products/' + k + '-400.webp" width="400" height="400" alt="" loading="lazy" decoding="async"></a>' +
      '<span class="path-text">' + (bundle ? '<span class="path-kind">Bundle</span>' : "") + '<a href="' + esc(href) + '" rel="noopener" data-goatcounter-click="click-gumroad-' + P[k].gumroad + '" data-product="' + k + '">' + esc(P[k].name) + '</a> <span class="path-price"><span data-price="' + k + '">' + priceTxt(k) + "</span></span></span></li>";
  };
  const startHere = '<section class="start-here" id="start-here" aria-labelledby="start-here-h">\n  <h2 id="start-here-h">Start here</h2>\n  <p class="start-lead">Pick what you need help with. The full catalog is below.</p>\n  <div class="paths">\n' +
    PATHS.map(([title, blurb, bundle, singles], i) => {
      if (bundle === "get-paid-system" || singles.includes("get-paid-system")) throw new Error("start here path repeats the featured bundle");
      return '    <div class="path" data-path="' + (i + 1) + '">\n      <h3>' + title + "</h3>\n      <p>" + blurb + '</p>\n      <ul class="path-list">\n' +
        (bundle ? "        " + pathItem(bundle, true) + "\n" : "") + singles.map((k) => "        " + pathItem(k, false)).join("\n") +
        '\n      </ul>\n    </div>';
    }).join("\n") + '\n  </div>\n  <p class="risk path-risk">' + RISK_LINE + ". Questions? <a href=\"mailto:" + CONFIG.CONTACT_EMAIL + '">' + CONFIG.CONTACT_EMAIL + "</a></p>\n</section>";

  const faqItems = [
    ["What format are the files?", "The templates are Excel (.xlsx) files. Some kits and bundles also include Word (.docx) and PDF documents; each listing says which formats it includes."],
    ["How do I get the files?", "It is an instant download. After purchase, the store gives you the download."],
    ["Is it a subscription?", "No. Every product is a one-time price, with no subscription."],
    ["Can I get help?", 'Yes. Email <a href="mailto:' + CONFIG.CONTACT_EMAIL + '">' + CONFIG.CONTACT_EMAIL + "</a> with questions about the templates or the free tools."]
  ];
  const faq = '<section class="faq-sec" aria-labelledby="faq-h">\n  <h2 id="faq-h">Questions</h2>\n  <dl class="faq">' + faqItems.map((q) => "<dt>" + q[0] + "</dt><dd>" + q[1] + "</dd>").join("") + "</dl>\n</section>";
  const about = '<section class="about-sec" aria-labelledby="about-h">\n  <h2 id="about-h">About Get Paid Kit</h2>\n' +
    "  <p>Get Paid Kit makes templates that help freelancers get paid on time: invoices and follow-ups, scope protection, proposals, rates, time and income tracking, and expense and tax set-asides. The free tools run entirely in your browser. <a href=\"" + url("/about/") + '">More about Get Paid Kit</a>.</p>\n' +
    '  <p class="risk">Templates are examples, not legal or financial advice. Tax content: <strong>Not tax advice.</strong> For organizing only; confirm amounts and dates with a tax professional or the IRS.</p>\n</section>';

  const body = hero + "\n" + free + "\n" + startHere + "\n" + grid + "\n" + strip + "\n" + faq + "\n" + about;
  const rep = (name, content) => {
    const re = new RegExp("(<!-- gpk:" + name + " -->)[\\s\\S]*?(<!-- /gpk:" + name + " -->)");
    if (!re.test(s)) throw new Error("index.html is missing the gpk:" + name + " markers");
    s = s.replace(re, (_m, a, b) => a + "\n" + content + "\n" + b);
  };
  rep("head", hd);
  rep("preload", '<link rel="preload" as="image" type="image/webp" href="/assets/img/products/get-paid-system-800.webp" imagesrcset="/assets/img/products/get-paid-system-400.webp 400w, /assets/img/products/get-paid-system-800.webp 800w" imagesizes="(min-width: 900px) 460px, 92vw">');
  rep("header", header({ section: null, path: "/" }, hh));
  rep("seasonal", seasonal);
  rep("home", body);
  rep("footer", footer({ section: null, path: "/" }, hh));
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
  pages.filter((p) => p.kind === "guide").map((p) => "- [" + p.h1 + "](" + abs(p.path) + "): " + p.desc).join("\n") + "\n\n## About\n- [About Get Paid Kit](" + abs("/about/") + "): who we are, how the tools work, disclaimers.\n- [Free download: 3 Emails to Rescue a Late Invoice](" + DATA.leadmagnet.url.replace(/[?].*$/, "") + LLMS_UTM + ")\n\n## Shops\n- Etsy: " + DATA.etsyShop + LLMS_UTM + "\n- Gumroad: " + DATA.gumroadStore + LLMS_UTM + "\n\n## Contact\n- Email: " + CONFIG.CONTACT_EMAIL + "\n");
write(INDEXNOW_KEY + ".txt", INDEXNOW_KEY);
write(".nojekyll", "");
console.log("built " + pages.length + " pages + home patch, sitemap (" + indexable.length + " URLs), robots.txt, llms.txt");
