// Headless browser test: fills each tool with the spec's test values, checks the DOM, watches network requests, takes screenshots.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
const ROOT = "/workspace/get-paid-kit-site";
const OUT = "/workspace/site-tools-work/shots";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split("?")[0]);
  let f = path.join(ROOT, u);
  if (f.endsWith("/")) f += "index.html";
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end("nf"); }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
}).listen(8765);
const B = "http://127.0.0.1:8765";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
let pass = 0, fail = 0; const log = [];
const eq = (n, got, want) => { const ok = typeof want === "string" ? String(got).includes(want) : got === want; ok ? pass++ : fail++; log.push((ok ? "PASS " : "FAIL ") + n + (ok ? "" : ": got " + JSON.stringify(got) + " want " + JSON.stringify(want))); };
const external = [], consoleErrors = [], blocked = [], disallowed = [];
const STUB = `window.goatcounter = window.goatcounter || {}; window.__gcEvents = []; window.__gcClicks = []; window.goatcounter.count = function (o) { window.__gcEvents.push(o); }; document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-goatcounter-click]'); if (a) window.__gcClicks.push(a.getAttribute('data-goatcounter-click')); }, true);`;
async function open(p, width) {
  const page = await browser.newPage();
  await page.setViewport({ width: width || 1280, height: 900 });
  // Analytics: record outside requests; block GoatCounter so no test visit is counted. The count.js request gets a local stub that records count() calls.
  await page.setRequestInterception(true);
  page.on("request", (r) => {
    const u = r.url();
    if (u.startsWith("http://127.0.0.1:8765/") || u.startsWith("data:")) return r.continue();
    external.push(p + " -> " + u);
    let host = ""; try { host = new URL(u).hostname; } catch {}
    if (host === "gc.zgo.at") { blocked.push(u); return r.respond({ status: 200, contentType: "application/javascript", body: STUB }); }
    if (host === "getpaidkit.goatcounter.com") { blocked.push(u); return r.abort(); }
    disallowed.push(u); return r.abort();
  });
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(p + ": " + m.text()); });
  page.on("pageerror", (e) => consoleErrors.push(p + ": " + e.message));
  await page.goto(B + p, { waitUntil: "networkidle0" });
  return page;
}
const setv = (page, id, v) => page.evaluate((id, v) => { const el = document.getElementById(id); if (el.type === "checkbox") el.checked = v; else el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }, id, v);
const text = (page, sel) => page.$eval(sel, (e) => e.value !== undefined && e.tagName !== "DIV" && e.tagName !== "TBODY" && e.tagName !== "P" && e.tagName !== "OL" ? e.value : e.innerText);

// Tool 1
let pg = await open("/tools/late-invoice-email-generator/");
for (const [id, v] of [["le-you", "Sam Rivera"], ["le-client", "Dana Cole"], ["le-inv", "1042"], ["le-amount", "1850"], ["le-due", "2027-02-05"], ["le-today", "2027-02-08"]]) await setv(pg, id, v);
await pg.click("button[type=submit]");
eq("T1 status", await text(pg, "#le-status"), "3 days overdue. Stage: First overdue");
eq("T1 body", await text(pg, "#le-body"), "Invoice 1042 for $1,850.00, which was due on February 5, 2027");
const sched = await text(pg, "#le-sched");
for (const d of ["Tue Feb 2, 2027", "Fri Feb 5, 2027", "Mon Feb 8, 2027", "Fri Feb 19, 2027"]) eq("T1 schedule " + d, sched, d);
await setv(pg, "le-fee", true);
eq("T1 fee", await text(pg, "#le-body"), "A late fee of 1.5% per month ($27.75) applies");
eq("T1 fee warning visible", await pg.$eval("#le-feewarn", (e) => !e.hidden), true);
eq("T1 mailto shown", await pg.$eval("#le-mailto", (e) => !e.hidden && e.href.startsWith("mailto:")), true);
await pg.screenshot({ path: OUT + "/tool1-late-invoice-email-generator.png", fullPage: true });
await pg.close();
pg = await open("/tools/late-invoice-email-generator/", 390);
for (const [id, v] of [["le-you", "Sam Rivera"], ["le-client", "Dana Cole"], ["le-inv", "1042"], ["le-amount", "1850"], ["le-due", "2027-02-05"], ["le-today", "2027-02-08"]]) await setv(pg, id, v);
await pg.click("button[type=submit]");
await pg.screenshot({ path: OUT + "/tool1-mobile-390.png", fullPage: true }); await pg.close();

// Tool 2 (defaults)
pg = await open("/tools/freelance-hourly-rate-calculator/");
eq("T2 hourly", await text(pg, "#rc-hourly"), "$83.28"); eq("T2 floor", await text(pg, "#rc-floor"), "$75.71");
eq("T2 day", await text(pg, "#rc-day"), "$499.69"); eq("T2 week", await text(pg, "#rc-week"), "$2,082.03");
const steps = await text(pg, "#rc-steps");
for (const v of ["1,150 h", "$81,066.67", "$87,066.67", "$95,773.33"]) eq("T2 step " + v, steps, v);
const wi = await text(pg, "#rc-whatif");
for (const v of ["$138.80", "$104.10", "$83.28", "$69.40"]) eq("T2 what-if " + v, wi, v);
await setv(pg, "rc-round", "5"); eq("T2 round $5", await text(pg, "#rc-hourly-rounded"), "$85.00");
await setv(pg, "rc-round", "0");
await pg.screenshot({ path: OUT + "/tool2-freelance-hourly-rate-calculator.png", fullPage: true }); await pg.close();

// Tool 3
pg = await open("/tools/invoice-due-date-calculator/");
await setv(pg, "dd-date", "2026-12-21"); await setv(pg, "dd-terms", "30");
eq("T3 due", await text(pg, "#dd-result"), "Due Wednesday, January 20, 2027");
const rem = await text(pg, "#dd-rem");
for (const v of ["Fri Jan 15, 2027", "Moved from Sun Jan 17", "Wed Jan 20, 2027", "Mon Jan 25, 2027", "Moved from Sat Jan 23", "Wed Feb 3, 2027"]) eq("T3 reminder " + v, rem, v);
await pg.screenshot({ path: OUT + "/tool3-invoice-due-date-calculator-net30.png", fullPage: true });
await setv(pg, "dd-terms", "discount"); await setv(pg, "dd-amount", "2000");
const dr = await text(pg, "#dd-result");
for (const v of ["Thursday, December 31, 2026", "Discount: $40.00", "Paid early: $1,960.00", "37.2% a year"]) eq("T3 discount " + v, dr, v);
await setv(pg, "dd-date", "2027-01-04");
eq("T3 invoice numbers", await text(pg, "#in-list"), "INV-2027-0001");
eq("T3 invoice numbers 5", await text(pg, "#in-list"), "INV-2027-0005");
await pg.screenshot({ path: OUT + "/tool3-invoice-due-date-calculator-discount.png", fullPage: true }); await pg.close();

// Tool 4 (defaults)
pg = await open("/tools/freelance-tax-set-aside-calculator/");
const tv = { "#tx-net": "$60,000.00", "#tx-total": "$15,000.00", "#tx-q": "$3,750.00", "#tx-m": "$1,250.00", "#tx-eff": "19.23%", "#tx-perpay": "$384.62",
  "#tx-se-earn": "$55,410.00", "#tx-se-ss": "$6,870.84", "#tx-se-med": "$1,606.89", "#tx-se-total": "$8,477.73", "#tx-se-pct": "14.13%" };
for (const [s, v] of Object.entries(tv)) eq("T4 " + s, await text(pg, s), v);
eq("T4 warn hidden at 25%", await pg.$eval("#tx-warn", (e) => e.hidden), true);
await setv(pg, "tx-pct", "10"); eq("T4 warn shown at 10%", await pg.$eval("#tx-warn", (e) => !e.hidden), true); await setv(pg, "tx-pct", "25");
await pg.screenshot({ path: OUT + "/tool4-freelance-tax-set-aside-calculator.png", fullPage: true });
// M4: threshold after the 92.35% step
await setv(pg, "tx-gross", "420"); await setv(pg, "tx-exp", "0");
eq("T4 M4 net 420 SE tax", await text(pg, "#tx-se-total"), "$0.00");
eq("T4 M4 note visible", await pg.$eval("#tx-se-under", (e) => !e.hidden), true);
eq("T4 M4 note text", await text(pg, "#tx-se-under"), "Net earnings from self-employment under $400 (net profit below about $434)");
await pg.screenshot({ path: OUT + "/tool4-tax-threshold-net420.png", fullPage: true });
await setv(pg, "tx-gross", "434");
eq("T4 M4 net 434 SE tax", await text(pg, "#tx-se-total"), "$61.32");
eq("T4 M4 note hidden at 434", await pg.$eval("#tx-se-under", (e) => e.hidden), true);
await setv(pg, "tx-gross", "78000"); await setv(pg, "tx-exp", "18000");
await pg.close();

// N1: stage-4 confirm date moved off a weekend. today Wed Feb 24, 2027 -> +3 = Sat Feb 27 -> Mon Mar 1
pg = await open("/tools/late-invoice-email-generator/");
for (const [id, v] of [["le-you", "Sam Rivera"], ["le-client", "Dana Cole"], ["le-inv", "1042"], ["le-amount", "1850"], ["le-due", "2027-02-05"], ["le-today", "2027-02-24"]]) await setv(pg, id, v);
await pg.click("button[type=submit]");
eq("T1 N1 stage", await text(pg, "#le-status"), "Second follow-up");
eq("T1 N1 confirm date", await text(pg, "#le-body"), "Could you confirm by March 1, 2027");
await pg.screenshot({ path: OUT + "/tool1-stage4-confirm-date.png", fullPage: true }); await pg.close();



// Analytics checks: script present, click attributes fire GoatCounter events, no disallowed outside hosts.
{
  pg = await open("/tools/freelance-hourly-rate-calculator/");
  eq("GC script on tool page", await pg.evaluate(() => { const els = [...document.querySelectorAll('script[data-goatcounter]')]; return els.length + "|" + els.map((e) => e.getAttribute("data-goatcounter") + "|" + e.getAttribute("src")).join(); }), "1|https://getpaidkit.goatcounter.com/count|https://gc.zgo.at/count.js");
  await pg.click("#rc-copy");
  await new Promise((r) => setTimeout(r, 300));
  const evs = await pg.evaluate(() => (window.__gcEvents || []).map((o) => o.path + ":" + o.event));
  eq("GC tool event tool-rate-copy", evs.join(","), "tool-rate-copy:true");
  const bound = await pg.$eval('a[data-goatcounter-click^="click-gumroad-hourly-rate"]', (a) => typeof window.goatcounter.count === "function");
  eq("GC stub loaded (count available)", bound, true);
  const attrs = await pg.evaluate(() => [...document.querySelectorAll("a[href*='gumroad.com'], a[href*='etsy.com']")].map((a) => a.getAttribute("data-goatcounter-click") + "|" + (a.getAttribute("rel") || "")));
  await pg.$eval('a.buy[data-goatcounter-click="click-gumroad-hourly-rate-calculator"]', (a) => { a.addEventListener("click", (e) => e.preventDefault()); a.click(); });
  await pg.$eval('footer a[data-goatcounter-click="click-etsy-shop"]', (a) => { a.addEventListener("click", (e) => e.preventDefault()); a.click(); });
  eq("GC link clicks carry event names", (await pg.evaluate(() => window.__gcClicks)).join(","), "click-gumroad-hourly-rate-calculator,click-etsy-shop");
  eq("GC every store link has click attr + noopener", attrs.every((x) => /^click-[a-z0-9-]+\|.*noopener/.test(x)) && attrs.length > 0, true);
  await pg.close();
  pg = await open("/");
  eq("GC script on home", await pg.evaluate(() => document.querySelectorAll('script[data-goatcounter]').length), 1);
  await pg.close();
}

// Images: each tool and guide page loads exactly one worked-example image at full size, and og:image points at it
// Round 2: the tax calculator no longer has the static example image (it showed as a blank bordered panel before it loaded)
{ const pgT = await open("/tools/freelance-tax-set-aside-calculator/"); eq("R2 tax tool has no static example figure", await pgT.evaluate(() => document.querySelectorAll("main figure.shot").length), 0); await pgT.close(); }
for (const pth of ["/tools/late-invoice-email-generator/", "/tools/freelance-hourly-rate-calculator/", "/tools/invoice-due-date-calculator/", "/guides/late-invoice-email/", "/guides/freelance-hourly-rate/", "/guides/freelance-taxes-set-aside/", "/guides/net-30-payment-terms/", "/guides/unpaid-invoice-what-to-do/", "/guides/price-a-freelance-project/"]) {
  const pg2 = await open(pth);
  await pg2.evaluate(() => { const i = document.querySelector("main figure.shot img"); if (i) i.loading = "eager"; });
  await pg2.waitForFunction(() => { const i = document.querySelector("main figure.shot img"); return i && i.complete; }, { timeout: 10000 }).catch(() => {});
  const info = await pg2.evaluate(() => { const i = document.querySelectorAll("main figure.shot img"); const og = document.querySelector('meta[property="og:image"]').content; return { n: i.length, w: i[0] && i[0].naturalWidth, alt: i[0] && i[0].alt.length > 30, src: i[0] && i[0].src, og }; });
  eq("IMG one image on " + pth, info.n, 1); eq("IMG loads at 1200px on " + pth, info.w, 1200); eq("IMG has alt on " + pth, info.alt, true);
  eq("IMG og:image is the page image on " + pth, info.og.endsWith(new URL(info.src).pathname), true);
  await pg2.close();
}

// Follow-up: heading order, visible "Last checked", "Not tax advice" on the rate pages, and tool h2 styling matches the old h3 size
for (const pth of ["/tools/late-invoice-email-generator/", "/tools/freelance-hourly-rate-calculator/", "/tools/invoice-due-date-calculator/", "/tools/freelance-tax-set-aside-calculator/"]) {
  const pg3 = await open(pth);
  const lv = await pg3.evaluate(() => [...document.querySelectorAll("main h1, main h2, main h3, main h4")].map((h) => +h.tagName[1]));
  let jump = false; for (let i = 1; i < lv.length; i++) if (lv[i] > lv[i - 1] + 1) jump = true;
  eq("FU heading order has no jump on " + pth, jump, false);
  const styled = await pg3.evaluate(() => [...document.querySelectorAll(".tool h2")].every((h) => getComputedStyle(h).fontSize === "17.6px"));
  eq("FU tool h2 keeps the old h3 size on " + pth, styled, true);
  await pg3.close();
}
for (const pth of ["/tools/freelance-hourly-rate-calculator/", "/tools/freelance-tax-set-aside-calculator/"]) {
  const pg4 = await open(pth);
  eq("FU visible Last checked on " + pth, await pg4.evaluate(() => [...document.querySelectorAll("main p.meta")].some((e) => /^By Get Paid Kit\. Last checked: /.test(e.innerText) && e.getBoundingClientRect().height > 0)), true);
  await pg4.close();
}
{
  const pg5 = await open("/tools/freelance-hourly-rate-calculator/");
  eq("FU Not tax advice on rate calculator hint", await pg5.evaluate(() => document.body.innerText.includes("Your own number. Not tax advice; ask a tax professional.")), true);
  await pg5.close();
  const pg6 = await open("/guides/freelance-hourly-rate/");
  eq("FU Not tax advice on rate guide", await pg6.evaluate(() => document.body.innerText.includes("shows how to find it. Not tax advice.")), true);
  await pg6.close();
}

// Guide + home + indexes
for (const [p, n] of [["/guides/late-invoice-email/", "guide1-late-invoice-email"], ["/", "home"], ["/tools/", "tools-index"], ["/guides/price-a-freelance-project/", "guide6-price-a-freelance-project"]]) {
  pg = await open(p); await pg.screenshot({ path: OUT + "/" + n + ".png", fullPage: true }); await pg.close();
}

// Redesign: header on every page, product cards with loaded images, prices and Buy buttons, hero value sum, no horizontal overflow at 375 and 1280
{
  const paths = ["/", "/templates/", "/templates/get-paid-system/", "/templates/2027-weekly-income-pace-tracker/", "/templates/hourly-rate-calculator/", "/templates/freelance-rate-calculator/", "/templates/invoice-tracker-payment-log/", "/templates/freelance-income-goal-planner/", "/templates/2027-income-tax-set-aside-planner/", "/templates/invoice-follow-up-kit/", "/templates/scope-creep-protection-pack/", "/templates/proposal-generator-pack/", "/tools/", "/guides/", "/about/", "/privacy/", "/404.html", "/tools/late-invoice-email-generator/", "/tools/freelance-hourly-rate-calculator/", "/tools/invoice-due-date-calculator/", "/tools/freelance-tax-set-aside-calculator/", "/guides/late-invoice-email/", "/guides/freelance-hourly-rate/", "/guides/freelance-taxes-set-aside/", "/guides/net-30-payment-terms/", "/guides/unpaid-invoice-what-to-do/", "/guides/price-a-freelance-project/"];
  for (const width of [1280, 375]) for (const pth of paths) {
    const pg = await open(pth, width);
    await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    await pg.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); })));
    const m = await pg.evaluate(() => {
      const cards = [...document.querySelectorAll("article.pcard")];
      return {
        header: !!document.querySelector("header.site nav"),
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        cards: cards.length,
        badCards: cards.filter((c) => { const i = c.querySelector("img"); const b = c.querySelector("a.buy"); return !i || !i.complete || !i.naturalWidth || !c.querySelector(".pcard-price") || !b || b.getBoundingClientRect().height < 40; }).length,
        broken: [...document.images].filter((i) => !i.naturalWidth).length
      };
    });
    eq("RD header on " + pth + " @" + width, m.header, true);
    eq("RD no horizontal overflow on " + pth + " @" + width, m.overflow, false);
    eq("RD product card images/prices/buttons ok on " + pth + " @" + width, m.badCards, 0);
    eq("RD no broken images on " + pth + " @" + width, m.broken, 0);
    if (pth === "/") eq("RD home shows 4 featured product cards @" + width, m.cards, 4);
    if (pth === "/templates/") eq("RD templates page shows all 21 product cards @" + width, m.cards, 21);
    if (/^\/(tools|guides)\/[a-z]/.test(pth)) eq("RD product card present on " + pth + " @" + width, m.cards >= 1, true);
    await pg.close();
  }
  const pg = await open("/", 1280);
  const v = await pg.evaluate(() => { const el = document.querySelector("[data-value-sum]"); return { parts: el ? el.getAttribute("data-value-parts").split(" ").length : 0, sum: el && el.getAttribute("data-value-sum"), text: el && el.textContent, banner: !!document.querySelector(".seasonal"), old: !!document.querySelector("#planning-2027") }; });
  eq("RD hero value line lists 3 kits", v.parts, 3);
  eq("RD hero value line total is $72", v.sum + "|" + v.text, "72|The three kits are $72 bought separately");
  eq("RD seasonal banner present, old strip gone", v.banner && !v.old, true);
  await pg.close();
}

// Round 2 UI checks
{
  // Hero: H1 on one line at desktop; Buy button and price above the fold at 1280x900 and 375x812
  for (const [w, h] of [[1280, 900], [375, 812]]) {
    const p2 = await open("/", w); await p2.setViewport({ width: w, height: h });
    const m = await p2.evaluate(() => { const h1 = document.querySelector(".hero h1"); const b = document.querySelector(".hero a.buy"); const lh = parseFloat(getComputedStyle(h1).lineHeight); return { lines: Math.round(h1.getBoundingClientRect().height / lh), btnBottom: b.getBoundingClientRect().bottom, vh: innerHeight, txt: b.textContent, refund: document.querySelector(".hero-trust").textContent }; });
    if (w === 1280) eq("R2 hero H1 on one line @1280", m.lines, 1);
    eq("R2 hero Buy button above the fold @" + w, m.btnBottom < m.vh, true);
    eq("R2 hero button text @" + w, m.txt, "Get Paid System · $49");
    eq("R2 hero trust line @" + w, m.refund, "Secure checkout on Gumroad30-day refund, no questions asked");
    await p2.close();
  }
  // Self-hosted Inter actually loads
  const pf = await open("/");
  const font = await pf.evaluate(async () => { await document.fonts.ready; return { ok: document.fonts.check("700 16px Inter"), loaded: [...document.fonts].filter((f) => f.family.replace(/"/g, "") === "Inter" && f.status === "loaded").length, ff: getComputedStyle(document.body).fontFamily }; });
  eq("R2 Inter font face loaded", font.loaded >= 1, true);
  eq("R2 body uses Inter", font.ff.startsWith("Inter"), true);
  // Whole card clickable: the point in the middle of a card description hits the card's stretched link
  const hit = await pf.evaluate(() => { const c = document.querySelector("article.pcard .pcard-desc"); const r = c.getBoundingClientRect(); window.scrollTo(0, r.top + scrollY - 200); const r2 = c.getBoundingClientRect(); const el = document.elementFromPoint(r2.left + r2.width / 2, r2.top + r2.height / 2); return el && el.closest("a") && el.closest("a").className; });
  eq("R2 whole card is clickable", hit, "stretch");
  await pf.close();
  // Theme: follows the system, toggle wins and is remembered in localStorage, no cookies
  const pd = await open("/");
  await pd.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
  const bgSys = await pd.evaluate(() => getComputedStyle(document.body).backgroundColor);
  eq("R2 dark mode follows the system", bgSys, "rgb(11, 18, 32)");
  await pd.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  await pd.click(".theme-toggle");
  const st = await pd.evaluate(() => ({ attr: document.documentElement.getAttribute("data-theme"), ls: localStorage.getItem("gpk-theme"), cookie: document.cookie, bg: getComputedStyle(document.body).backgroundColor, pressed: document.querySelector(".theme-toggle").getAttribute("aria-pressed") }));
  eq("R2 toggle switches to dark and stores it", st.attr + "|" + st.ls + "|" + st.bg + "|" + st.pressed, "dark|dark|rgb(11, 18, 32)|true");
  eq("R2 toggle sets no cookies", st.cookie, "");
  await pd.goto(B + "/about/", { waitUntil: "networkidle0" });
  eq("R2 theme remembered on the next page", await pd.evaluate(() => document.documentElement.getAttribute("data-theme") + "|" + getComputedStyle(document.body).backgroundColor), "dark|rgb(11, 18, 32)");
  await pd.evaluate(() => localStorage.removeItem("gpk-theme"));
  await pd.close();
  // No orphan rows in product grids at 1280 (templates and home)
  for (const pth of ["/", "/templates/"]) {
    const pg7 = await open(pth, 1280);
    const bad = await pg7.evaluate(() => [...document.querySelectorAll(".pgrid")].filter((g) => { const cols = getComputedStyle(g).gridTemplateColumns.split(" ").length; return g.children.length % cols !== 0; }).length);
    eq("R2 no orphan grid rows on " + pth, bad, 0);
    await pg7.close();
  }
  // Mobile: 44px tap targets in nav, footer, buttons; breadcrumb separator never alone on a line
  const pm = await open("/guides/freelance-taxes-set-aside/", 375);
  const small = await pm.evaluate(() => [...document.querySelectorAll("header a, header button, footer .fcol a, a.buy, a.btn, button")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height < 44; }).map((e) => e.textContent.trim().slice(0, 30)));
  eq("R2 tap targets at least 44px @375", small.join(", "), "");
  const crumbs = await pm.evaluate(() => [...document.querySelectorAll(".crumbs li")].map((li) => { const t = li.firstElementChild.getBoundingClientRect(); const s = getComputedStyle(li, "::before").content; return { sep: s !== "none", top: t.top, liTop: li.getBoundingClientRect().top }; }));
  eq("R2 breadcrumb separators sit on the same line as their link @375", crumbs.every((c) => !c.sep || Math.abs(c.top - c.liTop) < 14), true);
  await pm.close();
  // Late invoice tool shows a worked result on load
  const pl = await open("/tools/late-invoice-email-generator/");
  eq("R2 late invoice tool pre-filled result", await pl.evaluate(() => !document.getElementById("le-out").hidden && document.getElementById("le-status").innerText), "3 days overdue. Stage: First overdue");
  const al = await pl.evaluate(() => { const ins = [...document.querySelectorAll("#le-form .grid.two > div > input, #le-form .grid.two > div > div.inline")]; const tops = ins.slice(0, 6).map((e) => Math.round(e.getBoundingClientRect().top)); return [tops[0] === tops[1], tops[2] === tops[3], tops[4] === tops[5]].every(Boolean); });
  eq("R2 late invoice inputs aligned in each row", al, true);
  await pl.close();
  // Tool and guide pages: two related cards (matching Gumroad template + free emails)
  for (const pth of ["/tools/freelance-hourly-rate-calculator/", "/guides/net-30-payment-terms/"]) {
    const pr = await open(pth);
    eq("R2 related box on " + pth, await pr.evaluate(() => { const r = document.querySelector(".related"); return !!r && !!r.querySelector("article.pcard a.buy[href*='getpaidkitco.gumroad.com']") && /free emails \(PDF\)/.test(r.querySelector(".freecard a.btn").textContent); }), true);
    await pr.close();
  }
}

// Round 3: product pages, card links, "Choose this if" lines and the comparison section
{
  const PPAGES = [["/templates/get-paid-system/", "get-paid-system", 5], ["/templates/2027-weekly-income-pace-tracker/", "pace-tracker-2027", 4], ["/templates/hourly-rate-calculator/", "hourly-rate", 4], ["/templates/freelance-rate-calculator/", "rate-calculator", 4], ["/templates/invoice-tracker-payment-log/", "invoice-tracker", 4], ["/templates/freelance-income-goal-planner/", "income-goal", 4], ["/templates/2027-income-tax-set-aside-planner/", "tax-planner-2027", 5], ["/templates/invoice-follow-up-kit/", "invoice-kit", 4], ["/templates/scope-creep-protection-pack/", "scope-pack", 5], ["/templates/proposal-generator-pack/", "proposal-pack", 5]];
  for (const [pth, key, nShots] of PPAGES) {
    for (const [w, h] of [[1280, 900], [375, 812]]) {
      const pp = await open(pth, w); await pp.setViewport({ width: w, height: h });
      const m = await pp.evaluate(() => { const b = [...document.querySelectorAll("main a.buy")]; return { buys: b.length, btnBottom: b[0] && b[0].getBoundingClientRect().bottom, vh: innerHeight, txt: b[0] && b[0].textContent, label: b[0] && b[0].getAttribute("aria-label"), href: b[0] && b[0].href, overflow: document.documentElement.scrollWidth > innerWidth + 1, h1: document.querySelectorAll("h1").length, crumbs: [...document.querySelectorAll(".crumbs li")].map((l) => l.textContent.trim()).join(" > ") }; });
      eq("R3 one buy button on " + pth + " @" + w, m.buys, 1);
      eq("R3 buy button above the fold on " + pth + " @" + w, m.btnBottom < m.vh, true);
      eq("R3 buy button goes to Gumroad on " + pth + " @" + w, m.href, "https://getpaidkitco.gumroad.com/l/");
      eq("R3 buy button label names the product on " + pth + " @" + w, /^Buy .+ for \$\d+ on Gumroad$/.test(m.label || ""), true);
      eq("R3 no horizontal overflow on " + pth + " @" + w, m.overflow, false);
      eq("R3 breadcrumb on " + pth + " @" + w, m.crumbs.startsWith("Home > Templates > "), true);
      // Scroll through so every lazy see-inside image loads, then check each one rendered
      await pp.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
      await pp.waitForNetworkIdle({ idleTime: 300 }).catch(() => {});
      await pp.evaluate(() => Promise.all([...document.querySelectorAll(".inside img")].map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); })));
      const shots = await pp.evaluate(() => [...document.querySelectorAll(".inside img")].map((i) => ({ ok: i.complete && i.naturalWidth > 0 && /-(800|1600)\.webp$/.test(i.currentSrc), alt: i.alt.length, nw: i.naturalWidth, src: i.currentSrc.split("/").pop() })));
      eq("R3 " + pth + " has the see-inside screenshots @" + w, shots.length, nShots);
      eq("R3 every see-inside screenshot loaded with alt text on " + pth + " @" + w, shots.every((s) => s.ok && s.alt >= 60), true);
      eq("R3 FAQ accordion on " + pth + " @" + w, await pp.evaluate(() => document.querySelectorAll(".faq details").length >= 3), true);
      if (w === 375) {
        const small = await pp.evaluate(() => [...document.querySelectorAll("main a.buy, .crumbs a")].filter((e) => e.getBoundingClientRect().height < 44 && e.closest(".crumbs") === null).length);
        eq("R3 buy button tap target @375 on " + pth, small, 0);
      }
      await pp.close();
    }
  }
  // Cards on /templates/ link their name to the product page; the buy button still goes to Gumroad
  const pt = await open("/templates/", 1280);
  const links = await pt.evaluate((keys) => keys.map((k) => { const c = document.querySelector('article[data-card="' + k + '"]'); return c.querySelector("a.stretch").getAttribute("href") + "|" + /gumroad/.test(c.querySelector("a.buy").href); }), PPAGES.map((x) => x[1]));
  eq("R3 templates cards link to product pages", links.join(","), PPAGES.map((x) => x[0] + "|true").join(","));
  const chooses = await pt.evaluate(() => document.querySelectorAll("article.pcard .pcard-choose").length);
  eq("R3 'Choose this if' lines on the 9 overlapping cards plus Get Paid System and the scope and proposal kits", chooses, 12);
  const cmp = await pt.evaluate(() => { const s = document.getElementById("compare"); return s ? [...s.querySelectorAll(".cmp")].map((g) => g.querySelectorAll(".cmp-item").length).join(",") : ""; });
  eq("R3 comparison groups on /templates/ (rates, invoices, goals)", cmp, "2,4,3");
  // Clicking the card (not the button) opens the product page
  await pt.evaluate(() => document.querySelector('article[data-card="pace-tracker-2027"]').scrollIntoView({ block: "center" }));
  const d = await pt.evaluate(() => { const r = document.querySelector('article[data-card="pace-tracker-2027"] .pcard-desc').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await Promise.all([pt.waitForNavigation({ waitUntil: "networkidle0" }), pt.mouse.click(d[0], d[1])]);
  eq("R3 card click opens the product page", pt.url(), "/templates/2027-weekly-income-pace-tracker/");
  await pt.close();
  const ph = await open("/", 1280);
  eq("R3 home hero links to its Get Paid System page", await ph.evaluate(() => !!document.querySelector('.hero a[href="/templates/get-paid-system/"]')), true);
  await ph.close();
}

await browser.close(); server.close();
console.log(log.filter((l) => l.startsWith("FAIL")).join("\n"));
console.log(pass + " passed, " + fail + " failed");
const hosts = [...new Set(external.map((s) => { try { return new URL(s.split(" -> ")[1]).hostname; } catch { return s; } }))];
console.log("outside requests seen (all blocked): " + external.length + "; hosts: " + (hosts.join(", ") || "none") + "; blocked: " + blocked.length);
console.log("disallowed outside requests: " + (disallowed.length ? disallowed.join("\n") : "none"));
if (disallowed.length) fail++;
console.log("console errors: " + (consoleErrors.length ? consoleErrors.join("\n") : "none"));
