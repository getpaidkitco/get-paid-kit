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
  const ld = { "@context": "https://schema.org", "@graph": [orgNode(true), { "@type": "WebSite", name: "Get Paid Kit", alternateName: "GetPaidKitCo", url: abs("/"), publisher: { "@id": ORG_ID } }, itemListNode(Object.keys(P))] };
  const hd = head(home, ld).split("\n  ").filter((l) => !/charset|viewport|stylesheet|rel="icon"|apple-touch/.test(l)).join("\n  ");
  const tools = pages.filter((p) => p.section === "tools" && p.kind === "tool");
  const strip = '<div class="signup" id="free-tools">\n      <h2>Free tools and guides</h2>\n      <p>Free browser tools for freelancers. No sign-up; runs in your browser.</p>\n      <ul style="padding-left:20px;margin:8px 0 12px">\n' +
    tools.map((t) => '        <li><a href="' + url(t.path) + '" style="color:#15803D;font-weight:500">' + esc(t.h1) + "</a></li>").join("\n") +
    '\n      </ul>\n      <p><a href="' + url("/tools/") + '" style="color:#15803D;font-weight:500">All free tools</a> &middot; <a href="' + url("/guides/") + '" style="color:#15803D;font-weight:500">Guides with worked examples</a></p>\n    </div>';
  const rep = (name, content) => {
    const re = new RegExp("(<!-- gpk:" + name + " -->)[\\s\\S]*?(<!-- /gpk:" + name + " -->)");
    if (!re.test(s)) throw new Error("index.html is missing the gpk:" + name + " markers");
    s = s.replace(re, (_m, a, b) => a + "\n  " + content + "\n  " + b);
  };
  // Home "2027 planning" strip (January plan, Dec 24 item). Order: Pace Tracker, Goal Planner, tax calculator, tax guide, then the bundles.
  const gumLink = (k) => productUrl(k, "gumroad", "page", "home", P[k].gumroad);
  const item = (href, name, note, ev, key) => '<li><a href="' + esc(href) + '" rel="noopener"' + (ev ? ' data-goatcounter-click="' + ev + '"' : "") + (key ? ' data-product="' + key + '"' : "") + ">" + esc(name) + "</a>" +
    (key ? ' <span class="plan-price">' + priceTxt(key) + "</span>" : "") + (note ? '<span class="plan-note">' + note + "</span>" : "") + "</li>";
  const planning = '<section class="planning" id="planning-2027" aria-labelledby="planning-2027-h">\n' +
    '      <h2 id="planning-2027-h">2027 planning</h2>\n' +
    '      <p class="plan-lead">Excel (.xlsx) templates and free resources for planning your 2027 freelance income.</p>\n' +
    '      <ol class="plan-list">\n        ' + [
      item(gumLink("pace-tracker-2027"), P["pace-tracker-2027"].name, "Sets monthly targets and shows week by week whether you are ahead or behind.", "click-gumroad-pace-tracker-2027", "pace-tracker-2027"),
      item(gumLink("income-goal"), P["income-goal"].name, "Splits an annual income goal into monthly targets.", "click-gumroad-income-goal", "income-goal"),
      item(url("/tools/freelance-tax-set-aside-calculator/"), "Freelance Tax Set-Aside Calculator", "Free browser calculator."),
      item(url("/guides/freelance-taxes-set-aside/"), "Freelance Taxes: How Much to Set Aside", "Guide with a worked example."),
      item(gumLink("get-paid-system"), P["get-paid-system"].name, "Bundle.", "click-gumroad-get-paid-system", "get-paid-system"),
      item(gumLink("client-project-bundle"), P["client-project-bundle"].name, "Bundle: Client CRM &amp; Pipeline Tracker plus Project Planner &amp; Deadline Tracker.", "click-gumroad-client-project-bundle", "client-project-bundle"),
      item(gumLink("invoicing-time-bundle"), P["invoicing-time-bundle"].name, "Bundle: Time Tracker to Invoice plus Invoice Follow-Up Kit.", "click-gumroad-invoicing-time-bundle", "invoicing-time-bundle"),
      item(gumLink("pricing-proposals-bundle"), P["pricing-proposals-bundle"].name, "Bundle: Freelance Rate Calculator plus Proposal Generator Pack.", "click-gumroad-pricing-proposals-bundle", "pricing-proposals-bundle")
    ].join("\n        ") + '\n      </ol>\n' +
    '      <p class="plan-fine">Templates are examples, not legal or financial advice. <strong>Not tax advice.</strong> For organizing only; confirm amounts and dates with a tax professional or the IRS.</p>\n' +
    '    </section>';
  rep("head", hd);
  rep("planning", planning);
  rep("tools", strip);
  rep("footer", '&middot; <a href="' + url("/tools/") + '">Free tools</a> &middot; <a href="' + url("/guides/") + '">Guides</a> &middot; <a href="' + url("/about/") + '">About</a> &middot; <a href="' + url("/privacy/") + '">Privacy</a> &middot; <a href="mailto:' + CONFIG.CONTACT_EMAIL + '">' + CONFIG.CONTACT_EMAIL + '</a>');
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
write("robots.txt", "# Served at the root of the custom domain getpaidkitco.com.\nUser-agent: *\nAllow: /\n\n" + bots.map((b) => "User-agent: " + b + "\nAllow: /\n").join("\n") + "\nSitemap: " + abs("/sitemap.xml") + "\n");
const LLMS_UTM = "?utm_source=llms&utm_medium=referral&utm_campaign=llms-txt";
write("llms.txt", "# Get Paid Kit\n\n> Get Paid Kit makes templates that help freelancers get paid on time: invoices and follow-ups, scope protection, proposals, rates, time and income tracking, and expense and tax set-asides.\n\nSpreadsheet format: Excel (.xlsx). Digital download, one-time purchase. Prices $6 to $49.\nTemplates are examples, not legal or financial advice. Tax content: Not tax advice. For organizing only; confirm amounts and dates with a tax professional or the IRS.\n\n## Free tools\n" +
  pages.filter((p) => p.kind === "tool").map((p) => "- [" + p.h1 + "](" + abs(p.path) + "): " + p.desc).join("\n") + "\n\n## Guides\n" +
  pages.filter((p) => p.kind === "guide").map((p) => "- [" + p.h1 + "](" + abs(p.path) + "): " + p.desc).join("\n") + "\n\n## About\n- [About Get Paid Kit](" + abs("/about/") + "): who we are, how the tools work, disclaimers.\n- [Free download: 3 Emails to Rescue a Late Invoice](" + DATA.leadmagnet.url.replace(/[?].*$/, "") + LLMS_UTM + ")\n\n## Shops\n- Etsy: " + DATA.etsyShop + LLMS_UTM + "\n- Gumroad: " + DATA.gumroadStore + LLMS_UTM + "\n\n## Contact\n- Email: " + CONFIG.CONTACT_EMAIL + "\n");
write(INDEXNOW_KEY + ".txt", INDEXNOW_KEY);
write(".nojekyll", "");
console.log("built " + pages.length + " pages + home patch, sitemap (" + indexable.length + " URLs), robots.txt, llms.txt");
