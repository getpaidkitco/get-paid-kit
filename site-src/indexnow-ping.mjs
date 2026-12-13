// Tell IndexNow engines (Bing and others) about changed URLs. Run AFTER the deploy is live.
// Dry run by default (prints the request). Send it with: node site-src/indexnow-ping.mjs --send [url ...]
// With no URLs it submits every URL in sitemap.xml. A 200 or 202 response means the submission was received.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const src = fs.readFileSync(ROOT + "site-src/build.mjs", "utf8"); // read the constants without running the build
const INDEXNOW_KEY = /INDEXNOW_KEY = "([0-9a-f]{8,128})"/.exec(src)[1];
const SITE_ORIGIN = /SITE_ORIGIN: "([^"]+)"/.exec(src)[1];
const args = process.argv.slice(2);
const send = args.includes("--send");
let urls = args.filter((a) => a.startsWith("https://"));
if (!urls.length) urls = [...fs.readFileSync(ROOT + "sitemap.xml", "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const host = new URL(SITE_ORIGIN).hostname;
const body = { host, key: INDEXNOW_KEY, keyLocation: SITE_ORIGIN + "/" + INDEXNOW_KEY + ".txt", urlList: urls };
console.log((send ? "POST" : "DRY RUN (add --send to post)") + " https://api.indexnow.org/indexnow\n" + JSON.stringify(body, null, 2));
if (send) {
  const res = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(body) });
  console.log("status", res.status);
  process.exit(res.status === 200 || res.status === 202 ? 0 : 1);
}
