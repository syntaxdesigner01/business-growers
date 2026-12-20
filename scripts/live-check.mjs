// A read-only pass over the live site, for after a deploy:
//
//   BROWSER=chrome node --env-file=.env.local scripts/live-check.mjs [https://host]
//
// It signs in as the super admin (ADMIN_EMAIL / ADMIN_PASSWORD) and reads. It creates no savers,
// no cards, no postings, no loans — nothing but its own session — because this is the real
// ledger and a test record in it would have to be explained to the co-op forever. Writes belong
// in scripts/e2e.mjs against the emulator.
import { chromium } from "playwright-core";

const BASE = (process.argv[2] ?? "https://businessgrow.com.ng").replace(/\/$/, "");
const CHANNEL = process.env.BROWSER === "chrome" ? "chrome" : "msedge";
const EMAIL = (process.env.ADMIN_EMAIL ?? "").trim();
const PASSWORD = process.env.ADMIN_PASSWORD ?? "";
if (!EMAIL || !PASSWORD) {
  console.error("ADMIN_EMAIL and ADMIN_PASSWORD are needed. Run with --env-file=.env.local.");
  process.exit(1);
}

let failures = 0;
let checks = 0;
const ok = (pass, what, detail = "") => {
  checks += 1;
  if (!pass) failures += 1;
  console.log(`  ${pass ? "ok  " : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
};

console.log(`\nLive, read-only, against ${BASE}\n`);
const browser = await chromium.launch({ channel: CHANNEL });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const noise = [];
page.on("console", (m) => {
  const t = m.text();
  if (m.type() === "error" && !/Failed to load resource|onChange handler/.test(t)) noise.push(t.slice(0, 150));
});
page.on("pageerror", (e) => noise.push("exception: " + e.message));
page.on("response", (r) => {
  const path = r.url().replace(BASE, "");
  if (r.status() >= 400 && path.startsWith("/api/") && r.status() !== 401) noise.push(`${r.status()} ${path}`);
});

// ---- the public pages, which are what wins new savers
console.log("• the public site");
for (const path of ["/", "/about", "/contact", "/privacy"]) {
  const response = await page.goto(BASE + path, { timeout: 90000 });
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok(response.status() === 200 && fits, `${path} serves and does not scroll sideways`, String(response.status()));
}
const health = await (await page.request.get(BASE + "/health")).json();
ok(health.app === "ok" && health.database?.ok === true, "/health reports the database reachable", JSON.stringify(health));

// ---- the three doors are present and each turns away the wrong role
console.log("\n• the three doors");
for (const path of ["/admin/login", "/staff/login", "/collector/login"]) {
  const response = await page.goto(BASE + path, { timeout: 90000 });
  ok(response.status() === 200, `${path} is there`, String(response.status()));
}
await page.goto(BASE + "/admin");
await page.waitForTimeout(2500);
ok(/\/(admin|staff)\/login/.test(new URL(page.url()).pathname),
  "a signed-out visit to /admin is sent to a door", new URL(page.url()).pathname);

// ---- sign in, which is the one write: a session
console.log("\n• the owner signs in");
await page.goto(BASE + "/admin/login", { timeout: 90000 });
await page.waitForSelector('input[type="email"]', { timeout: 60000 });
await page.fill('input[type="email"]', EMAIL);
await page.fill('input[type="password"]', PASSWORD);
await page.getByRole("button", { name: /sign in/i }).first().click();
const landed = await page.waitForURL((u) => u.pathname === "/admin", { timeout: 90000 })
  .then(() => true).catch(() => false);
ok(landed, "the super admin reaches the console", landed ? "" : await page.evaluate(() => window.__dc?.renderVals().error ?? ""));
if (!landed) {
  await browser.close();
  console.log(`\nFAIL  ${checks - failures}/${checks} checks`);
  process.exit(1);
}
await page.waitForFunction(() => !!window.__dc && !!window.ZD, null, { timeout: 60000 });
await page.waitForTimeout(6000);

// ---- the reads every screen makes
console.log("\n• what the console reads");
const reads = ["/api/bootstrap", "/api/dashboard", "/api/badges", "/api/customers", "/api/cards", "/api/staff",
  "/api/postings", "/api/withdrawals", "/api/remittances", "/api/loans", "/api/commissions", "/api/settings",
  "/api/messages", "/api/audit?limit=20"];
for (const path of reads) {
  const r = await page.evaluate((p) => window.ZD.get(p).then(() => "ok").catch((e) => e.message), path);
  ok(r === "ok", `GET ${path}`, r === "ok" ? "" : r);
}

// ---- every section of the console, with nothing clicked that writes
console.log("\n• every section renders");
const SECTIONS = ["dashboard", "people", "cards", "tx", "credit", "comm", "settings"];
const places = [];
for (const sec of SECTIONS) {
  await page.evaluate((k) => window.__dc.renderVals().go[k](), sec);
  await page.waitForTimeout(400);
  const subs = await page.evaluate((k) =>
    (window.__dc.renderVals()["subs" + k[0].toUpperCase() + k.slice(1)] || []).length, sec);
  if (subs === 0) places.push([sec, null]);
  else for (let i = 0; i < subs; i += 1) places.push([sec, i]);
}
let thin = 0;
for (const [sec, index] of places) {
  await page.evaluate(([k, i]) => {
    window.__dc.renderVals().go[k]();
    if (i !== null) window.__dc.renderVals()["subs" + k[0].toUpperCase() + k.slice(1)][i].pick();
  }, [sec, index]);
  await page.waitForTimeout(900);
  const where = await page.evaluate(() => `${window.__dc.state.sec}/${window.__dc.state.sub ?? "-"}`);
  // A live database with nothing in it yet is the normal state before launch: a table with no
  // rows still renders its empty state, which is a few hundred characters rather than a few
  // thousand. So the bar here is "this section rendered at all", far below the emulator run's,
  // where the seed guarantees there is something to show.
  const shape = await page.evaluate(() => {
    const main = document.querySelector("main");
    return {
      length: main?.innerText.trim().length ?? 0,
      rows: (main?.querySelectorAll("table tbody tr") ?? []).length,
    };
  });
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  if (shape.length < 120 && shape.rows === 0) {
    thin += 1;
    ok(false, `${where} renders its screen`, `${shape.length} characters, ${shape.rows} row(s)`);
  }
  if (!fits) ok(false, `${where} does not scroll sideways`);
}
ok(thin === 0, `all ${places.length} places in the console render`, thin ? `${thin} did not` : "");

// ---- the figures the owner will read off the overview
const books = await page.evaluate(() => window.ZD.get("/api/dashboard").then((d) => d.books).catch(() => null));
ok(!!books, "the overview's books come through");
if (books) {
  console.log(`      kept all time ${books.kept_all?.amount ?? "?"} · held for savers ${books.held_for_savers}`
    + ` · lent ${books.lending?.lent} · still owed ${books.lending?.outstanding}`);
}

ok(noise.length === 0, "no console errors or failed requests anywhere in the pass", noise.join(" | "));
await page.evaluate(() => window.ZD.logout()).catch(() => {});
await browser.close();
console.log(`\n${failures === 0 ? "PASS" : "FAIL"}  ${checks - failures}/${checks} checks\n`);
process.exit(failures === 0 ? 0 : 1);
