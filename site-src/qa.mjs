// QA for the Get Paid Kit site (site-seo-plan.md section 8, item 11). Run before every push: node site-src/qa.mjs
// Exit code 1 on any failure. Scans every new or changed file versus origin/main (never pins/).
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BASE = "", ORIGIN = "https://getpaidkitco.com";
const DATA = JSON.parse(fs.readFileSync(ROOT + "data/products.json", "utf8"));
// product key -> its own page path, read from the content meta blocks (the same source build.mjs pages come from)
const PRODUCT_PAGE = Object.fromEntries(fs.readdirSync(ROOT + "site-src/content").filter((n) => n.endsWith(".html")).map((n) => {
  const meta = /<!--meta\s*([\s\S]*?)-->/.exec(fs.readFileSync(ROOT + "site-src/content/" + n, "utf8"));
  const m = meta ? JSON.parse(meta[1]) : {};
  return m.kind === "product" && m.product ? [m.product, m.path] : null;
}).filter(Boolean));
const fails = [], warns = [], info = [];
const fail = (f, m) => fails.push(f + ": " + m), warn = (f, m) => warns.push(f + ": " + m);
const strip = (s) => s.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").replace(/\s+([.,;:!?)])/g, "$1").trim();
const words = (s) => strip(s).split(" ").filter(Boolean).length;
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

// 1. Files changed or added versus origin/main
const changed = execSync("git -C " + JSON.stringify(ROOT) + " diff --name-only origin/main", { encoding: "utf8" }).split("\n")
  .concat(execSync("git -C " + JSON.stringify(ROOT) + " ls-files --others --exclude-standard", { encoding: "utf8" }).split("\n"))
  .map((s) => s.trim()).filter(Boolean);
const uniq = [...new Set(changed)];
const base = execSync("git -C " + JSON.stringify(ROOT) + " merge-base HEAD origin/main", { encoding: "utf8" }).trim();
const pinsTouched = execSync("git -C " + JSON.stringify(ROOT) + " diff --name-only " + base + " -- pins/", { encoding: "utf8" }).split("\n").concat(execSync("git -C " + JSON.stringify(ROOT) + " ls-files --others --exclude-standard -- pins/", { encoding: "utf8" }).split("\n")).map((s) => s.trim()).filter(Boolean);
if (pinsTouched.length) fail("pins/", "files under pins/ changed: " + pinsTouched.join(", "));
const textFiles = uniq.filter((f) => /\.(html|js|mjs|css|json|txt|xml|md)$/.test(f) && fs.existsSync(ROOT + f));

// 2. Banned terms. Built-in public terms always apply. The full list lives outside the repo and is never committed:
// /workspace/digital-products/private/banned-terms.txt (override with GPK_BANNED_TERMS). QA still runs when it is absent.
const BUILTIN = ["google sheets", "sheets", "numbers app", "libreoffice", "lawyer-reviewed", "lawyer reviewed", "attorney-reviewed", "the get paid system"];
const LIST = process.env.GPK_BANNED_TERMS || "/workspace/digital-products/private/banned-terms.txt";
const banned = [...BUILTIN];
let listLoaded = false, privateCount = 0;
if (fs.existsSync(LIST)) {
  listLoaded = true;
  for (const t of fs.readFileSync(LIST, "utf8").split("\n").map((l) => l.trim().toLowerCase()).filter((l) => l && !l.startsWith("#"))) if (!banned.includes(t)) { banned.push(t); privateCount++; }
}
if (fs.existsSync(ROOT + "site-src/banned-terms.txt")) fail("site-src/banned-terms.txt", "must not be in the repo; keep the list outside it");
if (listLoaded) {
  // Neither this script nor the published workflow may contain a private term (line withheld).
  for (const f of ["site-src/qa.mjs", ".github/workflows/pages.yml"]) {
    const t = fs.readFileSync(ROOT + f, "utf8").toLowerCase();
    for (const term of banned.slice(BUILTIN.length)) if (t.includes(term)) fail(f, "contains a private banned term");
  }
}
let bannedHits = 0;
for (const f of textFiles) {
  if (f === "site-src/qa.mjs") continue;
  const lines = fs.readFileSync(ROOT + f, "utf8").split("\n");
  lines.forEach((line, i) => { const low = line.toLowerCase(); for (const t of banned) if (low.includes(t)) { bannedHits++; fail(f + ":" + (i + 1), 'banned term "' + t + '"'); } });
}
info.push("banned-term scan: " + textFiles.length + " new/changed text files, " + banned.length + " terms (" + (listLoaded ? "external list loaded: " + privateCount + " extra" : "external list NOT found, built-in terms only") + "), " + bannedHits + " hits");


// 2c. Redesign checks, run on every published HTML page (not only changed ones):
// every page has the site header; every product card has an image, a name, a price and a Buy button; no crossed-out prices;
// the home hero value breakdown sums the real component prices from products.json.
function escName(n) { return String(n).replace(/&/g, "&amp;"); }
{
  const allHtml = [];
  const walkHtml = (d) => { for (const e of fs.readdirSync(ROOT + d, { withFileTypes: true })) { const rel = d + e.name; if (e.isDirectory()) { if (![".git", "pins", "site-src", "node_modules"].includes(e.name)) walkHtml(rel + "/"); } else if (e.name.endsWith(".html")) allHtml.push(rel); } };
  walkHtml("");
  let cards = 0;
  for (const f of allHtml) {
    const t = fs.readFileSync(ROOT + f, "utf8");
    const hdr = /<header class="site">[\s\S]*?<\/header>/.exec(t);
    if (!hdr) fail(f, "missing the site header");
    else for (const need of ['class="brand"', 'href="' + BASE + '/tools/"', 'href="' + BASE + '/guides/"']) if (!hdr[0].includes(need)) fail(f, "site header is missing " + need);
    for (const re of [/line-through/i, /<\/?(s|del|strike)[\s>]/i, /class="(was|old-price|compare-at)"/i]) if (re.test(t)) fail(f, "crossed-out or reference price pattern: " + re);
    for (const m of t.matchAll(/<article class="pcard([^"]*)" data-card="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)) {
      cards++;
      const cls = m[1], key = m[2], c = m[3], p = DATA.products[key];
      if (!p) { fail(f, "product card for unknown product " + key); continue; }
      const img = /<img\b[^>]*>/.exec(c);
      if (!img) { fail(f, "product card " + key + " has no image"); continue; }
      const src = (/\ssrc="([^"]+)"/.exec(img[0]) || [])[1] || "";
      if (!src.startsWith("/assets/img/products/" + key + "-")) fail(f, "product card " + key + " image is not its own product image: " + src);
      const cands = [src].concat((((/\ssrcset="([^"]+)"/.exec(img[0]) || [])[1] || "").split(",").map((x) => x.trim().split(/\s+/)[0]).filter(Boolean)));
      for (const cand of cands) if (!fs.existsSync(ROOT + cand.slice(1))) fail(f, "product card image file missing: " + cand);
      if (!/\salt="[^"]{20,}"/.test(img[0])) fail(f, "product card " + key + " image alt missing or too short");
      if (!c.includes('class="pcard-name"') || !c.includes(escName(p.name))) fail(f, "product card " + key + " does not show the product name");
      const pr = /<span data-price="([^"]+)">\$(\d+)<\/span>/.exec(c);
      if (!pr || pr[1] !== key || pr[2] !== String(p.price)) fail(f, "product card " + key + " price missing or not the products.json price");
      // Round 2: bundles get the solid button, singles the outline button; the button's accessible label names the product.
      const bundle = /\bis-bundle\b/.test(cls);
      const btn = /<a class="buy( outline)?" [^>]*>/.exec(c);
      if (!btn) fail(f, "product card " + key + " has no Buy button");
      else {
        if (bundle === !!btn[1]) fail(f, "product card " + key + ": " + (bundle ? "bundle needs the solid button" : "single product needs the outline button"));
        if (!/aria-label="[^"]*/.test(btn[0]) || !btn[0].includes(escName(p.name).replace(/"/g, "&quot;"))) fail(f, "product card " + key + ": button label does not name the product");
      }
      if (/instant download, one-time price/i.test(c) || /mailto:/i.test(c)) fail(f, "product card " + key + " repeats the per-card fine print or mailto link (round 2 removed them)");
      if (!/<a class="stretch" /.test(c)) fail(f, "product card " + key + " is not clickable as a whole (no stretched link)");
    }
  }
  info.push("redesign checks: " + allHtml.length + " HTML pages, " + cards + " product cards");
  const homeHtml = fs.readFileSync(ROOT + "index.html", "utf8");
  // Round 2: the full catalog is on /templates/ (every product exactly once); home shows each product at most once and never repeats the hero product.
  const tplHtml = fs.existsSync(ROOT + "templates/index.html") ? fs.readFileSync(ROOT + "templates/index.html", "utf8") : "";
  if (!tplHtml) fail("templates/index.html", "missing");
  for (const k of Object.keys(DATA.products)) {
    const nT = tplHtml.split('data-card="' + k + '"').length - 1, nH = homeHtml.split('data-card="' + k + '"').length - 1;
    if (nT !== 1) fail("templates/index.html", "product " + k + " appears " + nT + " times (need exactly 1)");
    if (nH > 1) fail("index.html", "product " + k + " appears " + nH + " times on home");
  }
  if (homeHtml.includes('data-card="get-paid-system"')) fail("index.html", "Get Paid System is repeated as a card below the hero");
  const homeCards = (homeHtml.match(/<article class="pcard/g) || []).length;
  if (homeCards < 3 || homeCards > 6) fail("index.html", homeCards + " featured product cards on home (need 3 to 6)");
  for (const id of ["bundles", "kits", "templates", "y2027"]) if (!tplHtml.includes('id="' + id + '"') || !tplHtml.includes('href="#' + id + '"')) fail("templates/index.html", "missing category section or jump link #" + id);
  // Hero value line: one plain sentence, sum taken from products.json
  const vl = /<p class="value-line" data-value-bundle="([^"]+)" data-value-parts="([^"]+)" data-value-sum="(\d+)">([\s\S]*?)<\/p>/.exec(homeHtml);
  if (!vl) fail("index.html", "hero value line missing");
  else {
    const parts = vl[2].split(" "); let sum = 0;
    for (const k of parts) { if (!DATA.products[k]) fail("index.html", "value line component unknown: " + k); else sum += DATA.products[k].price; }
    if (Number(vl[3]) !== sum || !vl[4].includes("$" + sum + " ")) fail("index.html", "hero value line total does not equal the sum of component prices " + sum);
    if (!vl[4].includes('data-price="' + vl[1] + '"')) fail("index.html", "hero value line does not show the bundle price");
  }
  if (/<table[^>]*value-table/.test(homeHtml)) fail("index.html", "old value table is back");
  if ((homeHtml.match(/Secure checkout on Gumroad/g) || []).length !== 1) fail("index.html", "\"Secure checkout on Gumroad\" should appear exactly once");
  const hero = /<section class="hero"[\s\S]*?<div class="hero-media">[\s\S]*?<\/section>/.exec(homeHtml);
  if (!hero || !/<img\b[^>]*get-paid-system-/.test(hero[0])) fail("index.html", "hero has no Get Paid System image");
  if (/id="planning-2027"/.test(homeHtml)) fail("index.html", "old 2027 planning strip is still on the home page");
}

// 2b. No crossed-out or reference prices anywhere on the site
for (const f of textFiles) {
  if (!/\.(html|css)$/.test(f)) continue;
  const s = fs.readFileSync(ROOT + f, "utf8");
  for (const re of [/line-through/i, /<\/?(s|del|strike)[\s>]/i, /class="(was|old-price|compare-at)"/i]) if (re.test(s)) fail(f, "crossed-out or reference price pattern: " + re);
}

// 3. Page checks
const pages = textFiles.filter((f) => f.endsWith(".html") && !f.startsWith("site-src/"));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
let linkCount = 0, productLinks = 0, ldCount = 0, answerCount = 0, productSchemaCount = 0;
for (const f of pages) {
  const html = fs.readFileSync(ROOT + f, "utf8");
  const isHome = f === "index.html";
  const urlPath = "/" + f.replace(/index\.html$/, "");
  const section = f.startsWith("tools/") ? "tool" : f.startsWith("guides/") ? "guide" : "page";
  const title = decode((/<title>([\s\S]*?)<\/title>/.exec(html) || [])[1] || "");
  const desc = decode((/<meta name="description" content="([^"]*)"/.exec(html) || [])[1] || "");
  if (!title || title.length > 60) fail(f, "title length " + title.length + " (max 60): " + title);
  if (!desc || desc.length > 160) fail(f, "description length " + desc.length + " (max 160)");
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) fail(f, h1s + " h1 elements (need exactly 1)");
  const noindex = /<meta name="robots" content="noindex">/.test(html);
  const canon = (/<link rel="canonical" href="([^"]+)"/.exec(html) || [])[1];
  if (!noindex && canon !== ORIGIN + BASE + urlPath) fail(f, "canonical " + canon + " is not self-referencing " + ORIGIN + BASE + urlPath);
  if ((html.match(/<link rel="canonical"/g) || []).length > 1) fail(f, "more than one canonical");
  const og = (/<meta property="og:url" content="([^"]+)"/.exec(html) || [])[1];
  if (!noindex && og !== canon) fail(f, "og:url does not match canonical");
  // ids for anchor checks
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>/g)) {
    const tag = m[0], href = decode(m[1]);
    if (/^(mailto:|#$)/.test(href)) continue;
    if (/^https?:\/\//.test(href)) {
      if (/etsy\.com\/(listing|shop\/GetPaidKitCo)|gumroad\.com/.test(href)) {
        productLinks++;
        const med = isHome ? "page" : section;
        const ok = new RegExp("utm_source=site&utm_medium=" + (med || "(tool|guide|page)") + "&utm_campaign=[a-z0-9-]+").test(href);
        if (!ok) fail(f, "outbound store link without the UTM pattern: " + href);
        if (isHome) {
          // Home links: utm_content = the product's Gumroad permalink slug (jeedew for the free download);
          // Etsy product links use the matching Gumroad slug, else the Etsy listing id; the footer link keeps "footer";
          // the Etsy shop link (no product) keeps "inline" in the body.
          const inFooter = html.slice(0, m.index).lastIndexOf("<footer") > html.slice(0, m.index).lastIndexOf("</footer>");
          const g = /gumroad\.com\/l\/([a-z0-9-]+)/.exec(href);
          const e = /etsy\.com\/listing\/(\d+)/.exec(href);
          let want;
          if (inFooter) want = "footer";
          else if (g) want = g[1];
          else if (e) { const k = Object.keys(DATA.products).find((k) => DATA.products[k].etsyId === e[1]); want = (k && DATA.products[k].gumroad) || e[1]; }
          else want = /utm_content=header$/.test(href) && /<header/.test(html.slice(0, m.index).split("</header>").pop()) ? "header" : "inline";
          const qi = href.indexOf("?");
          const params = qi < 0 ? [] : href.slice(qi + 1).split("&").filter(Boolean);
          const utm = params.filter((x) => /^utm_/.test(x)).join("&");
          const other = params.filter((x) => !/^utm_/.test(x));
          const wantUtm = "utm_source=site&utm_medium=page&utm_campaign=home&utm_content=" + want;
          // utm tags must be exactly these four, in this order, at the end; any pre-existing non-utm parameters stay in front.
          if (qi < 0 || utm !== wantUtm || params.slice(other.length).join("&") !== wantUtm)
            fail(f, "home link should carry " + wantUtm + " (at the end): " + href);
        }
        if (!isHome && !/data-goatcounter-click="[a-z0-9-]+"/.test(tag)) fail(f, "store link without data-goatcounter-click: " + href);
        if (!isHome && !/rel="noopener"/.test(tag)) fail(f, "store link without rel=noopener: " + href);
        if (isHome && !/(^|\s)noopener(\s|$)/.test((/\srel="([^"]*)"/.exec(tag) || [, ""])[1])) fail(f, "home store link without rel=noopener: " + href);
      }
      continue;
    }
    linkCount++;
    if (href.startsWith("#")) { if (!ids.has(href.slice(1))) fail(f, "anchor " + href + " not found"); continue; }
    let target;
    if (href.startsWith("/")) {
      if (!href.startsWith(BASE + "/")) { fail(f, "internal link outside BASE_PATH: " + href); continue; }
      target = href.slice(BASE.length + 1);
    } else target = path.posix.join(path.posix.dirname(f), href);
    target = target.split("#")[0].split("?")[0];
    if (target === "" || target.endsWith("/")) target += "index.html";
    if (!exists(target)) fail(f, "broken internal link " + href);
  }
  // assets referenced by src/href (css, js, icons)
  for (const m of html.matchAll(/(?:src|href)="(\/[^"#?\/][^"#?]*\.(?:css|js|png|ico))"/g)) if (!exists(m[1].slice(BASE.length + 1))) fail(f, "missing asset " + m[1]);
  // JSON-LD
  let productNodesOnPage = 0;
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    ldCount++;
    let ld; try { ld = JSON.parse(m[1]); } catch (e) { fail(f, "JSON-LD does not parse: " + e.message); continue; }
    const g = ld["@graph"] || [ld];
    const types = g.map((n) => n["@type"]);
    const faq = g.find((n) => n["@type"] === "FAQPage");
    if (faq) {
      const visible = strip(html);
      for (const q of faq.mainEntity) { if (!visible.includes(q.name)) fail(f, "FAQ question not visible: " + q.name); if (!visible.includes(q.acceptedAnswer.text)) fail(f, "FAQ answer not visible verbatim: " + q.name); }
      if (faq.mainEntity.length < 3 || faq.mainEntity.length > 5) fail(f, "FAQ needs 3 to 5 questions");
    }
    const howto = g.find((n) => n["@type"] === "HowTo");
    if (howto) { const vis = strip(html); for (const s of howto.step) if (!vis.includes(s.text)) fail(f, "HowTo step not visible: " + s.text); }
    for (const n of g) {
      if (n.aggregateRating || n.review) fail(f, "ratings or reviews in schema");
      if (n["@type"] === "ItemList") {
        // List pages carry no Product markup (Google: list/category pages are not eligible for merchant listings or product
        // snippets; Search Console flagged the Dec 13 ListItem Products on /tools/). Entries are name + an on-site URL only.
        for (const x of n.itemListElement || []) {
          if (x.item || x.offers || x["@type"] !== "ListItem") { fail(f, "ItemList entries must be plain ListItems (no Product, no offers)"); continue; }
          const key = Object.keys(DATA.products).find((k) => DATA.products[k].name === x.name);
          if (!key) { fail(f, "ItemList entry name does not match products.json: " + x.name); continue; }
          const pp = PRODUCT_PAGE[key], want = ORIGIN + (pp || "/templates/#card-" + key);
          if (x.url !== want) fail(f, "ItemList entry " + key + " url must be " + want + " (on-site product page or its /templates/ card)");
          else if (pp && !fs.existsSync(ROOT + pp.slice(1) + "index.html")) fail(f, "ItemList entry " + key + " product page missing");
          else if (!pp && !fs.readFileSync(ROOT + "templates/index.html", "utf8").includes('id="card-' + key + '"')) fail(f, "ItemList entry " + key + " anchor card-" + key + " missing on /templates/");
        }
      }
      // Round 3: a single Product with a Gumroad Offer is allowed on its own product page (templates/<slug>/), and is checked in full.
      const isProductPage = /^templates\/[a-z0-9-]+\/index\.html$/.test(f);
      if (n["@type"] === "Product" && isProductPage) {
        const key = Object.keys(DATA.products).find((k) => DATA.products[k].name === n.name), lbl = "product page Product";
        if (!key) fail(f, lbl + ": name does not match products.json");
        else {
          const pr = DATA.products[key], o = n.offers || {};
          if (n.url !== canon) fail(f, lbl + ": url is not the canonical URL");
          if (!n.description || !n.sku || !n.brand || n.brand.name !== "Get Paid Kit") fail(f, lbl + ": missing description, sku or brand");
          const imgs = [].concat(n.image || []);
          if (imgs.length < 4) fail(f, lbl + ": needs the cover plus the see-inside images");
          for (const im of imgs) if (!fs.existsSync(ROOT + String(im).replace(ORIGIN + "/", ""))) fail(f, lbl + ": image file missing " + im);
          if (o["@type"] !== "Offer" || Number(o.price) !== pr.price || o.priceCurrency !== "USD" || o.url !== "https://getpaidkitco.gumroad.com/l/" + pr.gumroad) fail(f, lbl + ": Offer must be the products.json price and the Gumroad URL");
          if (o.availability !== "https://schema.org/InStock" || o.itemCondition !== "https://schema.org/NewCondition") fail(f, lbl + ": Offer availability or condition wrong");
          const rp = o.hasMerchantReturnPolicy;
          if (!rp || rp["@type"] !== "MerchantReturnPolicy" || rp.merchantReturnDays !== 30 || rp.applicableCountry !== "US" || rp.refundType !== "https://schema.org/FullRefund" || rp.returnFees !== "https://schema.org/FreeReturn") fail(f, lbl + ": missing or wrong MerchantReturnPolicy");
          if (n.aggregateRating || n.review) fail(f, lbl + ": ratings or reviews");
          // Google merchant listing required fields (developers.google.com/search/docs/appearance/structured-data/merchant-listing)
          if (!n.name || !imgs.length || !/^https:\/\/getpaidkitco\.com\//.test(String(imgs[0]))) fail(f, lbl + ": Google requires name and an absolute image");
          if (Array.isArray(n.offers) || !(Number(o.price) > 0) || !/^\d+\.\d\d$/.test(String(o.price))) fail(f, lbl + ": Google merchant listings need one Offer with a price > 0");
          if (!rp || !rp.applicableCountry || rp.returnPolicyCategory !== "https://schema.org/MerchantReturnFiniteReturnWindow" || !(rp.merchantReturnDays > 0)) fail(f, lbl + ": return policy lacks Google's required applicableCountry, returnPolicyCategory or merchantReturnDays");
          if (rp && rp.returnMethod) fail(f, lbl + ": returnMethod must stay out (no schema.org value is true for a refund by email)");
          const sd = o.shippingDetails, sdt = sd && sd.deliveryTime;
          if (!sd || sd["@type"] !== "OfferShippingDetails" || !sd.shippingRate || sd.shippingRate.value !== "0" || sd.shippingRate.currency !== "USD" || !sd.shippingDestination || sd.shippingDestination.addressCountry !== "US"
            || !sdt || ["handlingTime", "transitTime"].some((t) => !sdt[t] || sdt[t].minValue !== 0 || sdt[t].maxValue !== 0 || sdt[t].unitCode !== "DAY")) fail(f, lbl + ": shippingDetails must be free, US, 0-day handling and transit (instant download)");
          if (!html.includes('data-price="' + key + '">$' + pr.price + "<")) fail(f, lbl + ": schema price is not the visible price");
          productNodesOnPage++;
          productSchemaCount++;
        }
      } else if (n["@type"] === "Product") fail(f, "Product markup outside a single product page");
      else if (n.offers && !(n["@type"] === "WebApplication" && n.offers.price === "0")) fail(f, "offers on a " + n["@type"] + " node (only the free WebApplication offer is allowed)");
    }
    if (/^templates\/[a-z0-9-]+\/index\.html$/.test(f) && productNodesOnPage !== 1) fail(f, "product page needs exactly one Product node, found " + productNodesOnPage);
    if (section === "tool" && f !== "tools/index.html" && !types.includes("WebApplication")) fail(f, "missing WebApplication schema");
    if (section === "guide" && f !== "guides/index.html" && !types.includes("Article")) fail(f, "missing Article schema");
    if (!isHome && !noindex && !types.includes("BreadcrumbList")) fail(f, "missing BreadcrumbList");
  }
  if (!noindex && ldCount === 0) fail(f, "no JSON-LD");
  // Prices only from products.json
  for (const m of html.matchAll(/<span data-price="([^"]+)">\$(\d+)<\/span>/g)) if (!DATA.products[m[1]] || String(DATA.products[m[1]].price) !== m[2]) fail(f, "price for " + m[1] + " does not match products.json");
  // Images (guides and tools): exactly one real image with alt text, and a page-specific og:image and twitter:image
  if (f !== "404.html" && !noindex) {
    if (!html.includes('<meta name="twitter:site" content="@VR_Entropy">')) fail(f, "twitter:site must be the product account @VR_Entropy");
  }
  if ((section === "guide" && f !== "guides/index.html") || (section === "tool" && f !== "tools/index.html")) {
    const allImgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    const imgs = allImgs.filter((t) => !/\ssrc="\/assets\/img\/(products|brand)\//.test(t));
    // The tax set-aside calculator dropped its static example image (it repeated the live result and showed as a blank panel before loading).
    const wantImgs = f === "tools/freelance-tax-set-aside-calculator/index.html" ? 0 : 1;
    if (imgs.length !== wantImgs) fail(f, "expected " + wantImgs + " worked-example <img>, found " + imgs.length);
    for (const t of allImgs.filter((t) => /\ssrc="\/assets\/img\/products\//.test(t))) { const src = (/\ssrc="([^"]+)"/.exec(t) || [])[1] || ""; if (!exists(src.slice(1))) fail(f, "product card image missing: " + src); if (!/\salt="[^"]{30,}"/.test(t)) fail(f, "product card image alt missing or too short"); if (!/\swidth="\d+"/.test(t) || !/\sheight="\d+"/.test(t)) fail(f, "product card image without width and height"); if (!/loading="lazy"/.test(t)) fail(f, "product card image not lazy-loaded"); }
    for (const tag of imgs) {
      const src = (/\ssrc="([^"]+)"/.exec(tag) || [])[1] || "", alt = (/\salt="([^"]*)"/.exec(tag) || [])[1] || "";
      if (alt.trim().length < 30) fail(f, "image alt text missing or too short");
      if (!/\swidth="\d+"/.test(tag) || !/\sheight="\d+"/.test(tag)) fail(f, "image without width and height");
      if (!src.startsWith("/assets/img/") || !exists(src.slice(1))) { fail(f, "image file missing: " + src); continue; }
      const buf = fs.readFileSync(ROOT + src.slice(1));
      if (buf.readUInt32BE(16) < 1200) fail(f, "image narrower than 1200 px: " + src);
      for (const prop of ['property="og:image"', 'name="twitter:image"']) if (!html.includes("<meta " + prop + ' content="' + ORIGIN + src + '">')) fail(f, prop + " is not the page image " + src);
      if (section === "guide") for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { const a = (JSON.parse(m[1])["@graph"] || []).find((n) => n["@type"] === "Article"); if (a && a.image !== ORIGIN + src) fail(f, "Article image is not the page image"); }
    }
  }
  // Answer-first blocks
  for (const m of html.matchAll(/<p class="answer">([\s\S]*?)<\/p>/g)) { answerCount++; const n = words(m[1]); if (n < 40 || n > 60) fail(f, "answer block has " + n + " words (40-60): " + strip(m[1]).slice(0, 60)); }
  const isArticle = section === "guide" && f !== "guides/index.html";
  const isTool = section === "tool" && f !== "tools/index.html";
  if (isArticle || isTool) {
    const afterH1 = html.split(/<\/h1>/)[1] || "";
    if (!/^\s*(<p class="taxnote">[\s\S]*?<\/p>\s*)?<p class="answer">/.test(afterH1)) fail(f, "no answer block directly under the H1");
  }
  if (isArticle) {
    for (const m of html.matchAll(/<h2(?![^>]*faq-h)[^>]*>([\s\S]*?)<\/h2>\s*(<[^>]+>)/g)) if (!/^<p class="answer">$/.test(m[2])) fail(f, "H2 without an answer block right under it: " + strip(m[1]));
    const main = (/<main[\s\S]*?<\/main>/.exec(html) || [""])[0];
    const n = words(main);
    info.push(f + ": " + n + " words in main");
    if (n < 1200 || n > 1900) warn(f, "guide length " + n + " words (plan: 1,200 to 1,800 plus tables)");
  }
  // Tax pages
  if (/tax-set-aside|taxes-set-aside/.test(f)) {
    const t = strip(html);
    if (!t.includes("Not tax advice. For organizing only; confirm amounts and dates with a tax professional or the IRS.")) fail(f, "missing the exact tax disclaimer");
    const first = t.indexOf("Not tax advice"), last = t.lastIndexOf("Not tax advice");
    if (first < 0 || first > 1200 || last < t.length - 1500) fail(f, "Not tax advice must appear at the top and at the bottom");
  }
  if (!isHome && !strip(html).includes("not legal or financial advice")) fail(f, "missing disclaimer line");
  // Size: page + its CSS and scripts, before images
  let size = Buffer.byteLength(html);
  for (const m of html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:css|js))"/g)) size += fs.statSync(ROOT + m[1]).size;
  if (size > 100 * 1024) fail(f, "page weight " + size + " bytes (max 100 KB before images)");
  // No third-party scripts other than GoatCounter
  for (const m of html.matchAll(/<script[^>]*src="([^"]+)"/g)) if (!m[1].startsWith(BASE + "/assets/") && !/gc\.zgo\.at\/count\.js$/.test(m[1])) fail(f, "third-party script " + m[1]);
}
info.push("pages: " + pages.length + ", internal links checked: " + linkCount + ", store links: " + productLinks + ", JSON-LD blocks parsed: " + ldCount + ", answer blocks: " + answerCount);

// 3b. GoatCounter script exactly once on every page, just before </body>
const GC = '<script data-goatcounter="https://getpaidkit.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></' + 'script>';
for (const f of pages) {
  const html = fs.readFileSync(ROOT + f, "utf8");
  const n = html.split(GC).length - 1;
  const any = (html.match(/<script[^>]*goatcounter[^>]*>/g) || []).length;
  if (n !== 1) fail(f, "GoatCounter script exactly once: found " + n);
  if (any !== 1) fail(f, "expected exactly one GoatCounter <script>, found " + any);
  const tail = html.slice(html.indexOf(GC) + GC.length).replace(/<!--[\s\S]*?-->/g, "").trim();
  if (!tail.startsWith("</body>")) fail(f, "GoatCounter script is not just before </body>");
}

// 4. sitemap: every URL resolves to a file; no pins, no 404
const sm = fs.readFileSync(ROOT + "sitemap.xml", "utf8");
for (const m of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const rel = m[1].replace(ORIGIN + BASE + "/", "");
  if (/pins\/|404/.test(rel)) fail("sitemap.xml", "should not list " + m[1]);
  if (!exists(rel === "" || rel.endsWith("/") ? rel + "index.html" : rel)) fail("sitemap.xml", "URL has no file: " + m[1]);
}

// 4b. Custom domain base: CNAME file, no github.io or /get-paid-kit/ left in the published files
if (!fs.existsSync(ROOT + "CNAME") || fs.readFileSync(ROOT + "CNAME", "utf8").trim() !== "getpaidkitco.com") fail("CNAME", "missing or not exactly getpaidkitco.com");
for (const f of textFiles) {
  if (f.startsWith("site-src/") || f.startsWith("pins/")) continue;
  const t = fs.readFileSync(ROOT + f, "utf8");
  if (/github\.io|\/get-paid-kit(\/|"|$)/.test(t)) fail(f, "still references github.io or /get-paid-kit/");
}
// 4c. Pages workflow publishes without site-src/ (build sources must not be served)
{
  const wf = fs.existsSync(ROOT + ".github/workflows/pages.yml") ? fs.readFileSync(ROOT + ".github/workflows/pages.yml", "utf8") : "";
  if (!/rm -rf[^\n]*\bsite-src\b/.test(wf)) fail(".github/workflows/pages.yml", "missing, or does not remove site-src/ before upload");
  if (!/upload-pages-artifact/.test(wf) || !/deploy-pages/.test(wf)) fail(".github/workflows/pages.yml", "must upload and deploy the Pages artifact");
}
for (const [f, re] of [["sitemap.xml", /<loc>([^<]+)<\/loc>/g], ["llms.txt", /\]\((https?:[^)]+)\)/g], ["robots.txt", /Sitemap: (\S+)/g]]) {
  const t = fs.readFileSync(ROOT + f, "utf8"); let c = 0;
  for (const m of t.matchAll(re)) { c++; if (!m[1].startsWith(ORIGIN + "/") && !(f === "llms.txt" && /^https:\/\/getpaidkitco\.gumroad\.com\/l\/jeedew\?/.test(m[1]))) fail(f, "URL not on " + ORIGIN + ": " + m[1]); }
  if (!c) fail(f, "no site URLs found to check");
}

// 4d. SEO/GEO audit fixes: IndexNow key, home title and entity name, llms.txt, clickable tax sources
{
  const KEY = "fd59d3b522a91d003383c25004091ce5";
  if (!fs.existsSync(ROOT + KEY + ".txt") || fs.readFileSync(ROOT + KEY + ".txt", "utf8") !== KEY) fail(KEY + ".txt", "IndexNow key file missing, or its content differs from the key (no extra newline allowed)");
  if (fs.existsSync(ROOT + "index.html")) {
    const home = fs.readFileSync(ROOT + "index.html", "utf8");
    if (!home.includes("<title>Freelance Invoice &amp; Tax Templates (Excel) | Get Paid Kit</title>")) fail("index.html", "home title is not the round 2 title");
    if (!home.includes('<meta property="og:image" content="' + ORIGIN + '/assets/img/og-home-get-paid-system.png">') || !/<meta property="og:image:alt" content="[^"]{20,}">/.test(home)) fail("index.html", "home og:image is not the Get Paid System image, or og:image:alt is missing");
    if (!home.includes('<meta property="og:title" content="Get Paid Kit: Excel Templates for Freelancers">')) fail("index.html", "home og:title is not the new title");
    const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(home)[1])["@graph"];
    for (const t of ["Organization", "WebSite"]) { const n = ld.find((x) => x["@type"] === t); if (!n || n.alternateName !== "GetPaidKitCo") fail("index.html", t + " node lacks alternateName GetPaidKitCo"); }
  }
  const llms = fs.readFileSync(ROOT + "llms.txt", "utf8");
  const U = "?utm_source=llms&utm_medium=referral&utm_campaign=llms-txt";
  if (!/^## About$/m.test(llms) || !llms.includes("(" + ORIGIN + "/about/)")) fail("llms.txt", "missing About section");
  for (const line of llms.split("\n").filter((l) => /etsy\.com|gumroad\.com/.test(l))) if (!line.includes(U)) fail("llms.txt", "shop or download link without the llms utm tags: " + line);
  for (const k of Object.keys(DATA.products)) for (const line of llms.split("\n")) if (line.includes(DATA.products[k].name) && /\$\d/.test(line)) fail("llms.txt", "per-product price listed: " + DATA.products[k].name);
  for (const [f, urls] of [["guides/freelance-taxes-set-aside/index.html", ["https://www.irs.gov/taxtopics/tc554", "https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes", "https://www.ssa.gov/oact/cola/cbb.html"]], ["tools/freelance-tax-set-aside-calculator/index.html", ["https://www.irs.gov/taxtopics/tc554", "https://www.ssa.gov/oact/cola/cbb.html"]]]) {
    if (!fs.existsSync(ROOT + f)) continue;
    const h = fs.readFileSync(ROOT + f, "utf8");
    for (const u of urls) if (!h.includes('<a href="' + u + '">')) fail(f, "source is not a clickable link: " + u);
    if (/\((?:https?:\/\/)?(?:www\.)?(?:irs|ssa)\.gov[^)]*\)/.test(h)) fail(f, "bare source URL in parentheses");
  }
}


// 4e. Follow-up fixes: per-page sitemap lastmod (F13), heading order on tools (F11), "Not tax advice" and "Last checked" on the rate/tax tools (F10, F12)
{
  const sm2 = fs.readFileSync(ROOT + "sitemap.xml", "utf8");
  const srcOf = {};
  for (const f of fs.readdirSync(ROOT + "site-src/content/").filter((x) => x.endsWith(".html"))) {
    const raw = fs.readFileSync(ROOT + "site-src/content/" + f, "utf8");
    const meta = JSON.parse(/^<!--meta\s*([\s\S]*?)-->/.exec(raw)[1]);
    srcOf[meta.path] = meta;
  }
  const bsrc = fs.readFileSync(ROOT + "site-src/build.mjs", "utf8");
  const homeMod = (/HOME_MODIFIED: "(\d{4}-\d{2}-\d{2})"/.exec(bsrc) || [])[1];
  let seen = 0;
  for (const m of sm2.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]*)<\/lastmod>/g)) {
    seen++;
    const p = m[1].replace(ORIGIN + BASE, "");
    const want = p === "/" ? homeMod : (srcOf[p] || {}).modified;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m[2])) fail("sitemap.xml", "lastmod missing or not YYYY-MM-DD for " + p);
    else if (!want) fail("sitemap.xml", "no per-page modified date recorded for " + p);
    else if (m[2] !== want) fail("sitemap.xml", "lastmod " + m[2] + " for " + p + " differs from its modified date " + want);
  }
  if (seen !== [...sm2.matchAll(/<loc>/g)].length) fail("sitemap.xml", "some URLs have no lastmod");
}
for (const f of ["tools/late-invoice-email-generator/index.html", "tools/freelance-hourly-rate-calculator/index.html", "tools/invoice-due-date-calculator/index.html", "tools/freelance-tax-set-aside-calculator/index.html"]) {
  if (!fs.existsSync(ROOT + f)) continue;
  const main = (/<main[\s\S]*?<\/main>/.exec(fs.readFileSync(ROOT + f, "utf8")) || [""])[0];
  const levels = [...main.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  for (let i = 1; i < levels.length; i++) if (levels[i] > levels[i - 1] + 1) { fail(f, "heading level jumps from h" + levels[i - 1] + " to h" + levels[i]); break; }
}
{
  const t2 = fs.existsSync(ROOT + "tools/freelance-hourly-rate-calculator/index.html") ? fs.readFileSync(ROOT + "tools/freelance-hourly-rate-calculator/index.html", "utf8") : "";
  const g2 = fs.existsSync(ROOT + "guides/freelance-hourly-rate/index.html") ? fs.readFileSync(ROOT + "guides/freelance-hourly-rate/index.html", "utf8") : "";
  if (t2 && !t2.includes("Your own number. Not tax advice; ask a tax professional.")) fail("tools/freelance-hourly-rate-calculator/index.html", "F10: tax set-aside hint lacks \"Not tax advice\"");
  if (g2 && !/tax set-aside guide<\/a> shows how to find it\. Not tax advice\./.test(g2)) fail("guides/freelance-hourly-rate/index.html", "F10: lacks \"Not tax advice\" after the tax set-aside guide link");
  for (const f of ["tools/freelance-hourly-rate-calculator/index.html", "tools/freelance-tax-set-aside-calculator/index.html"]) {
    if (!fs.existsSync(ROOT + f)) continue;
    const h = fs.readFileSync(ROOT + f, "utf8");
    const top = h.split("</h1>")[1] || "";
    if (!/^[\s\S]{0,1200}?<p class="meta">By Get Paid Kit\. Last checked: [A-Z][a-z]+ \d{1,2}, \d{4}\.<\/p>/.test(top)) fail(f, "F12: no visible \"Last checked\" line near the top");
  }
}

// 4f. Contact email: only the business address may appear in public output; no personal address, and the git author email never leaks into generated files
{
  const CONTACT = "hello@getpaidkitco.com";
  const pub = [];
  const walk = (d) => { for (const e of fs.readdirSync(ROOT + d, { withFileTypes: true })) { const rel = d + e.name; if (e.isDirectory()) { if (![".git", "pins", "site-src", "node_modules"].includes(e.name)) walk(rel + "/"); } else if (/\.(html|txt|xml|json|js|css|webmanifest)$/.test(e.name) || !e.name.includes(".")) pub.push(rel); } };
  walk("");
  let gitEmails = [];
  try { gitEmails = execSync("git -C " + JSON.stringify(ROOT) + " log --all --format='%ae%n%ce'", { encoding: "utf8" }).split("\n").map((x) => x.trim().toLowerCase()).filter((x) => x && x !== CONTACT); } catch (e) { gitEmails = []; }
  const PERSONAL_HANDLE = ["noe", "no17"].join("");
  for (const f of pub) {
    const t = fs.readFileSync(ROOT + f, "utf8");
    const low = t.toLowerCase();
    if (t.toLowerCase().includes(PERSONAL_HANDLE + ".gumroad.com")) fail(f, "contains the retired Gumroad host " + PERSONAL_HANDLE + ".gumroad.com (use getpaidkitco.gumroad.com)");
    if (t.toLowerCase().includes(PERSONAL_HANDLE + "@gmail.com")) fail(f, "contains a personal email address (personal handle at gmail)");
    if (new RegExp("pinterest\\.com/(?:[a-z]{2}/)?" + PERSONAL_HANDLE, "i").test(t)) fail(f, "links to the old personal Pinterest profile (use https://www.pinterest.com/GetPaidKitCo/)");
    if (/[a-z0-9._%+-]+@gmail\.com/i.test(t)) fail(f, "contains a gmail.com address");
    for (const m of t.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g)) {
      const addr = m[0].toLowerCase();
      if (addr !== CONTACT && !/\.example$/.test(addr)) fail(f, "email address other than " + CONTACT + ": " + m[0]);
    }
    for (const ge of new Set(gitEmails)) if (low.includes(ge)) fail(f, "contains a git author/committer email");
    for (const m of t.matchAll(/mailto:([^"'?\s>]+)/g)) if (m[1].toLowerCase() !== CONTACT) fail(f, "mailto link to an address other than " + CONTACT + ": " + m[1]);
    if (f.endsWith(".html") && !t.includes('href="mailto:' + CONTACT + '"')) fail(f, "footer contact link to " + CONTACT + " missing");
  }
  for (const f of ["index.html", "about/index.html"]) {
    if (!fs.existsSync(ROOT + f)) continue;
    const h = fs.readFileSync(ROOT + f, "utf8");
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])["@graph"] || []);
    const org = ld.find((n) => n["@type"] === "Organization");
    if (!org || org.email !== CONTACT) fail(f, "Organization schema email is not " + CONTACT);
  }
  if (!fs.readFileSync(ROOT + "llms.txt", "utf8").includes(CONTACT)) fail("llms.txt", "contact email missing");
}

// 6. Round 2 checks (2026-12-14): one store per product, shared header/footer, theme, fonts, refund wording, robots
{
  const all = [];
  const walk = (d) => { for (const e of fs.readdirSync(ROOT + d, { withFileTypes: true })) { const rel = d + e.name; if (e.isDirectory()) { if (![".git", "pins", "site-src", "node_modules"].includes(e.name)) walk(rel + "/"); } else if (e.name.endsWith(".html")) all.push(rel); } };
  walk("");
  const REFUND = "30-day refund, no questions asked";
  for (const f of all) {
    const t = fs.readFileSync(ROOT + f, "utf8");
    if (/Also on <a[^>]*gumroad/i.test(t)) fail(f, "\"Also on Gumroad\" link (one store per product)");
    if (/etsy\.com\/listing\//.test(t)) fail(f, "links to an Etsy product listing (product links go to Gumroad; Etsy is only the footer shop link)");
    for (const m of t.matchAll(/<a [^>]*href="https:\/\/www\.etsy\.com\/shop\/[^"]*"[^>]*>([\s\S]*?)<\/a>/g)) if (/refund|money-back|guarantee/i.test(m[1])) fail(f, "refund claim on an Etsy link");
    const hdr = (/<header class="site">[\s\S]*?<\/header>/.exec(t) || [""])[0];
    for (const need of ['class="brand-mark"', 'class="theme-toggle"', ">Templates</a>", ">Free tools</a>", ">Blog</a>", ">Free emails</a>", ">About</a>"]) if (!hdr.includes(need)) fail(f, "header is missing " + need);
    if (/Shop on Etsy/.test(hdr)) fail(f, "header still links to Etsy");
    const headEl = (/<head>[\s\S]*?<\/head>/.exec(t) || [""])[0];
    const ti = headEl.indexOf('localStorage.getItem("gpk-theme")'), ci = headEl.indexOf("/assets/site.css");
    if (ti < 0 || ci < 0 || ti > ci) fail(f, "theme init script missing or after the stylesheet (flash on load)");
    if (!headEl.includes('href="/assets/fonts/inter-latin-var.woff2" as="font" type="font/woff2" crossorigin')) fail(f, "Inter font preload missing");
    const ft = (/<footer class="site">[\s\S]*?<\/footer>/.exec(t) || [""])[0];
    if ((ft.match(/class="fcol"/g) || []).length !== 3) fail(f, "footer needs 3 columns");
    if (!strip(ft).includes("not legal or financial advice. Not tax advice. For organizing only; confirm amounts and dates with a tax professional or the IRS.")) fail(f, "footer lacks the merged disclaimer");
    if (!/>Also on Etsy<\/a>/.test(ft)) fail(f, "footer lacks \"Also on Etsy\"");
    for (const m of t.matchAll(/<img\b[^>]*>/g)) { const alt = /\salt="([^"]*)"/.exec(m[0]); if (!alt) fail(f, "image without alt: " + m[0].slice(0, 80)); else if (!alt[1] && !/brand-mark/.test(m[0])) fail(f, "image with empty alt (only the logo next to the brand name may be empty): " + m[0].slice(0, 80)); }
    if (/\u2122|&trade;/.test(t)) fail(f, "trademark symbol");
    if (/We do not claim any legal review/.test(t)) fail(f, "old legal-review wording (moved to the contract as a neutral note)");
    if (/strikethrough|<s>|line-through/i.test(t)) fail(f, "crossed-out price pattern");
  }
  const home = fs.readFileSync(ROOT + "index.html", "utf8");
  const heroBlock = (/<section class="hero"[\s\S]*?<\/section>/.exec(home) || [""])[0];
  if (!heroBlock.includes(REFUND)) fail("index.html", "refund line missing next to the hero button");
  const trust = (/<section class="trust"[\s\S]*?<\/section>/.exec(home) || [""])[0];
  if (!trust.includes(REFUND) || !trust.includes("hello@getpaidkitco.com")) fail("index.html", "trust strip lacks the refund line and contact email");
  if ((home.match(/<section class="trust"/g) || []).length !== 1) fail("index.html", "trust strip should appear once");
  if (!strip(home).includes("Email hello@getpaidkitco.com within 30 days of purchase for a full refund, no questions asked.")) fail("index.html", "refund FAQ answer missing");
  const seasonal = (/<aside class="seasonal"[\s\S]*?<\/aside>/.exec(home) || [""])[0];
  if ((seasonal.match(/<a /g) || []).length !== 1) fail("index.html", "Planning 2027 bar should have exactly one link");
  if (!/Contract \+ Statement of Work[\s\S]{0,200}Template, not legal advice; have a lawyer review for your situation\./.test(home)) fail("index.html", "contract lacks the neutral legal note");
  const order = ["class=\"hero\"", "id=\"start-here\"", "class=\"trust\"", "id=\"free-emails\"", "id=\"free-tools\"", "href=\"/templates/\">Browse all templates", "id=\"faq\""].map((x) => home.indexOf(x));
  if (order.some((x) => x < 0) || order.some((x, i) => i && x < order[i - 1])) fail("index.html", "home sections are missing or out of order: " + order.join(","));
  const css = fs.readFileSync(ROOT + "assets/site.css", "utf8");
  if (!/@font-face\s*\{[^}]*font-family:"Inter"[^}]*inter-latin-var\.woff2/.test(css) || !fs.existsSync(ROOT + "assets/fonts/inter-latin-var.woff2")) fail("assets/site.css", "Inter is not self-hosted");
  for (const m of css.matchAll(/font-size:\s*([\d.]+)(px|rem)/g)) { const px = m[2] === "rem" ? Number(m[1]) * 16 : Number(m[1]); if (px < 14) fail("assets/site.css", "font-size under 14px: " + m[0]); }
  const robots = fs.readFileSync(ROOT + "robots.txt", "utf8");
  const groups = robots.split(/\n(?=User-agent:)/).filter((g) => /User-agent:/.test(g));
  if (!groups.length || groups.some((g) => !/^Disallow: \/visits$/m.test(g))) fail("robots.txt", "every group must Disallow /visits");
  info.push("round 2 checks: " + all.length + " HTML pages");
}

// 7. Round 3 checks (2026-12-14): on-site product pages, "Choose this if" lines and the comparison section
{
  const R3 = Object.fromEntries([["get-paid-system", "get-paid-system"], ["pace-tracker-2027", "2027-weekly-income-pace-tracker"], ["hourly-rate", "hourly-rate-calculator"], ["rate-calculator", "freelance-rate-calculator"], ["invoice-tracker", "invoice-tracker-payment-log"], ["income-goal", "freelance-income-goal-planner"], ["tax-planner-2027", "2027-income-tax-set-aside-planner"], ["invoice-kit", "invoice-follow-up-kit"], ["scope-pack", "scope-creep-protection-pack"], ["proposal-pack", "proposal-generator-pack"]].map(([k, s]) => [k, "templates/" + s + "/index.html"]));
  // every folder under templates/ with an index.html is a product page and must be covered here
  for (const d of fs.readdirSync(ROOT + "templates", { withFileTypes: true })) if (d.isDirectory() && fs.existsSync(ROOT + "templates/" + d.name + "/index.html") && !Object.values(R3).includes("templates/" + d.name + "/index.html")) fail("templates/" + d.name + "/index.html", "product page not covered by round 3 checks");
  if (Object.keys(R3).length !== 10) fail("qa.mjs", "expected 10 product pages, found " + Object.keys(R3).length);
  const OVERLAP = ["hourly-rate", "rate-calculator", "invoice-template", "invoice-tracker", "invoice-kit", "time-tracker", "income-goal", "pace-tracker-2027", "tax-planner-2027"];
  const CHOOSE_ALSO = ["scope-pack", "proposal-pack", "get-paid-system"];
  const rd = (f) => (fs.existsSync(ROOT + f) ? fs.readFileSync(ROOT + f, "utf8") : "");
  const tpl = rd("templates/index.html"), home = rd("index.html"), smap = rd("sitemap.xml");
  let shots = 0;
  for (const [k, f] of Object.entries(R3)) {
    const html = rd(f), p = DATA.products[k], urlPath = "/" + f.replace(/index\.html$/, "");
    if (!html) { fail(f, "product page missing"); continue; }
    const main = (/<main[\s\S]*?<\/main>/.exec(html) || [""])[0];
    // exactly one buy button, to this product's Gumroad page, showing the products.json price; its label names the product
    const buys = [...main.matchAll(/<a class="buy[^"]*" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    if (buys.length !== 1) fail(f, buys.length + " buy buttons in main (need exactly 1)");
    else {
      if (!decode(buys[0][1]).startsWith("https://getpaidkitco.gumroad.com/l/" + p.gumroad + "?")) fail(f, "buy button is not this product's Gumroad link");
      if (!buys[0][2].includes('data-price="' + k + '">$' + p.price + "<")) fail(f, "buy button does not show the products.json price");
      if (!buys[0][0].includes('aria-label="Buy ' + escName(p.name))) fail(f, "buy button label does not name the product");
    }
    if (/etsy\.com/.test(main)) fail(f, "product page links to Etsy in main (Gumroad only; Etsy stays in the footer)");
    for (const need of ["Secure checkout on Gumroad", "30-day refund, no questions asked", "hello@getpaidkitco.com", "Choose this if", ".xlsx"]) if (!strip(main).includes(need)) fail(f, "product page is missing \"" + need + "\"");
    if ((main.match(/Secure checkout on Gumroad/g) || []).length !== 1) fail(f, "\"Secure checkout on Gumroad\" should appear once");
    for (const h of ["See inside", "What\u2019s inside", "Who it\u2019s for", "Formats, license and refund", "Questions"]) if (!new RegExp("<h2[^>]*>" + h.replace("\u2019", "(&rsquo;|\u2019)") + "</h2>").test(main)) fail(f, "product page is missing the section \"" + h + "\"");
    // 3 to 5 see-inside screenshots from the real files: both sizes exist, real dimensions, descriptive alt
    const ins = (/<div class="inside[^"]*">([\s\S]*?)<\/div>/.exec(main) || [, ""])[1];
    const imgs = [...ins.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    if (imgs.length < 3 || imgs.length > 5) fail(f, imgs.length + " see-inside screenshots (need 3 to 5)");
    for (const t of imgs) {
      shots++;
      const src = (/\ssrc="([^"]+)"/.exec(t) || [])[1] || "", alt = (/\salt="([^"]*)"/.exec(t) || [])[1] || "";
      if (!src.startsWith("/assets/img/inside/" + k + "/")) fail(f, "see-inside image outside assets/img/inside/" + k + ": " + src);
      for (const s of [src, src.replace("-800.webp", "-1600.webp")]) if (!exists(s.slice(1))) fail(f, "see-inside image file missing: " + s);
      if (alt.length < 60) fail(f, "see-inside image alt too short: " + alt);
      if (!/\swidth="\d+"/.test(t) || !/\sheight="\d+"/.test(t) || !/loading="lazy"/.test(t)) fail(f, "see-inside image needs width, height and lazy loading");
    }
    const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])["@graph"] || []).flat();
    const types = lds.map((n) => n["@type"]);
    for (const t of ["Product", "BreadcrumbList", "FAQPage"]) if (!types.includes(t)) fail(f, "product page is missing " + t + " schema");
    const bc = lds.find((n) => n["@type"] === "BreadcrumbList");
    if (bc && (bc.itemListElement.length !== 3 || bc.itemListElement[1].item !== ORIGIN + "/templates/")) fail(f, "breadcrumb should be Home > Templates > product");
    if (!smap.includes("<loc>" + ORIGIN + urlPath + "</loc>")) fail("sitemap.xml", "missing " + urlPath);
    // linked from its /templates/ card (the stretched name link)
    const card = (new RegExp('<article class="pcard[^"]*" data-card="' + k + '"[^>]*>([\\s\\S]*?)</article>').exec(tpl) || [, ""])[1];
    if (!card.includes('<a class="stretch" href="' + urlPath + '"')) fail("templates/index.html", "card " + k + " does not link to its product page");
    if (home.includes('data-card="' + k + '"')) { const hc = (new RegExp('<article class="pcard[^"]*" data-card="' + k + '"[^>]*>([\\s\\S]*?)</article>').exec(home) || [, ""])[1]; if (!hc.includes('href="' + urlPath + '"')) fail("index.html", "home card " + k + " does not link to its product page"); }
  }
  // The Pace Tracker download was renamed (Dec 14, 2026); no page may tell buyers it carries the old "2027 Income Goal Planner" name. The Gumroad slug keeps the old name on purpose.
  for (const k of Object.keys(R3)) if (/2027 Income Goal Planner/i.test(strip(rd(R3[k])))) fail(R3[k], "mentions the old Pace Tracker name \"2027 Income Goal Planner\"");
  if (/2027 Income Goal Planner/i.test(strip(tpl)) || /2027 Income Goal Planner/i.test(strip(home))) fail("templates/index.html", "mentions the old Pace Tracker name");
  if (!home.includes('href="/templates/get-paid-system/"')) fail("index.html", "home hero does not link to the Get Paid System page");
  // "Choose this if" on every overlapping card, and the comparison section on /templates/
  for (const k of [...OVERLAP, ...CHOOSE_ALSO]) {
    const card = (new RegExp('<article class="pcard[^"]*" data-card="' + k + '"[^>]*>([\\s\\S]*?)</article>').exec(tpl) || [, ""])[1];
    if (!card.includes('<p class="pcard-choose"><strong>Choose this if</strong>')) fail("templates/index.html", "card " + k + " has no \"Choose this if\" line");
  }
  const cmp = (/<section class="compare" id="compare"[\s\S]*?<\/section>/.exec(tpl) || [""])[0];
  if (!cmp) fail("templates/index.html", "missing the \"Which one do I need?\" section");
  else {
    if (!tpl.includes('href="#compare"')) fail("templates/index.html", "no jump link to #compare");
    for (const k of OVERLAP) if (!cmp.includes('data-price="' + k + '"')) fail("templates/index.html", "comparison is missing " + k);
    for (const id of ["cmp-rates", "cmp-invoices", "cmp-goals"]) if (!cmp.includes('id="' + id + '"')) fail("templates/index.html", "comparison group missing: " + id);
  }
  info.push("round 3 checks: " + Object.keys(R3).length + " product pages, " + shots + " see-inside screenshots, " + OVERLAP.length + " overlapping products");
}

// 4b. Structured data sweep over EVERY built page (not just changed ones), so the Search Console Merchant listing /
// Product snippet errors cannot come back. Rules from Google's merchant-listing and product-snippet docs:
// Product only on single-product pages (templates/<slug>/), each with name, image, one Offer (price > 0, USD, InStock, url),
// free instant-delivery shippingDetails and our 30-day MerchantReturnPolicy; list pages carry plain on-site ItemLists only;
// never review or aggregateRating.
{
  const all = [], sd = { pages: 0, products: 0, lists: 0 };
  const walk = (d) => { for (const e of fs.readdirSync(ROOT + d, { withFileTypes: true })) { const rel = d + e.name; if (e.isDirectory()) { if (![".git", "pins", "site-src", "node_modules"].includes(e.name)) walk(rel + "/"); } else if (e.name.endsWith(".html")) all.push(rel); } };
  walk("");
  const isProductPage = (f) => /^templates\/[a-z0-9-]+\/index\.html$/.test(f);
  for (const f of all) {
    const html = fs.readFileSync(ROOT + f, "utf8");
    let nodes = [];
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { const j = JSON.parse(m[1]); nodes = nodes.concat(j["@graph"] || [j]); } catch (e) { fail(f, "structured data: JSON-LD does not parse"); } }
    if (!nodes.length) continue;
    sd.pages++;
    const deep = JSON.stringify(nodes);
    if (/"(aggregateRating|review)"\s*:/.test(deep)) fail(f, "structured data: review or aggregateRating present (never allowed)");
    const prods = nodes.filter((n) => n["@type"] === "Product");
    if (/"@type":"Product"/.test(deep.replace(/\s/g, "")) && !prods.length) fail(f, "structured data: nested Product outside a product page");
    if (prods.length && !isProductPage(f)) fail(f, "structured data: Product on a non-product page");
    if (isProductPage(f) && prods.length !== 1) fail(f, "structured data: product page needs exactly one Product, found " + prods.length);
    for (const p of prods) {
      sd.products++;
      const o = p.offers || {}, rp = o.hasMerchantReturnPolicy || {}, s = o.shippingDetails || {}, dt = s.deliveryTime || {};
      const img = [].concat(p.image || []);
      const key = Object.keys(DATA.products).find((k) => DATA.products[k].name === p.name);
      const errs = [];
      if (!p.name || !key) errs.push("name");
      if (!img.length || img.some((u) => !String(u).startsWith(ORIGIN + "/"))) errs.push("image");
      if (!p.description || !p.sku || !p.brand) errs.push("description/sku/brand");
      if (Array.isArray(p.offers) || o["@type"] !== "Offer" || !(Number(o.price) > 0) || (key && Number(o.price) !== DATA.products[key].price) || o.priceCurrency !== "USD" || o.availability !== "https://schema.org/InStock" || !/^https:\/\//.test(o.url || "")) errs.push("offers");
      if (rp["@type"] !== "MerchantReturnPolicy" || rp.applicableCountry !== "US" || rp.returnPolicyCategory !== "https://schema.org/MerchantReturnFiniteReturnWindow" || rp.merchantReturnDays !== 30 || rp.returnFees !== "https://schema.org/FreeReturn" || rp.returnMethod) errs.push("hasMerchantReturnPolicy");
      if (s["@type"] !== "OfferShippingDetails" || !s.shippingRate || s.shippingRate.value !== "0" || s.shippingRate.currency !== "USD" || !s.shippingDestination || s.shippingDestination.addressCountry !== "US" || ["handlingTime", "transitTime"].some((t) => !dt[t] || dt[t].maxValue !== 0 || dt[t].unitCode !== "DAY")) errs.push("shippingDetails");
      if (errs.length) fail(f, "structured data: Product " + (p.name || "?") + " invalid for merchant listings: " + errs.join(", "));
    }
    for (const n of nodes.filter((x) => x["@type"] === "ItemList")) {
      sd.lists++;
      for (const x of n.itemListElement || []) if (x.item || x.offers || !x.name || !String(x.url || "").startsWith(ORIGIN + "/")) fail(f, "structured data: ItemList entry " + (x.name || "?") + " must be a plain ListItem with an on-site url");
    }
    for (const n of nodes) if (n.offers && n["@type"] !== "Product" && !(n["@type"] === "WebApplication" && n.offers.price === "0")) fail(f, "structured data: offers on a " + n["@type"]);
  }
  if (sd.products !== Object.keys(PRODUCT_PAGE).length) fail("structured data", "expected " + Object.keys(PRODUCT_PAGE).length + " Product nodes site-wide (one per product page), found " + sd.products);
  info.push("structured data sweep: " + sd.pages + " pages with JSON-LD, " + sd.products + " Product nodes (product pages only), " + sd.lists + " ItemLists");
}

// 5. Tool acceptance tests
try { const out = execSync("node " + JSON.stringify(ROOT + "site-src/test-tools.mjs"), { encoding: "utf8" }); info.push("tool tests: " + out.trim().split("\n").pop()); }
catch (e) { fail("site-src/test-tools.mjs", "tool tests failed\n" + (e.stdout || "")); }

console.log(info.join("\n"));
if (warns.length) console.log("\nWARNINGS (" + warns.length + ")\n" + warns.join("\n"));
console.log("\n" + (fails.length ? "FAILURES (" + fails.length + ")\n" + fails.join("\n") : "QA PASSED: 0 failures"));
process.exit(fails.length ? 1 : 0);
