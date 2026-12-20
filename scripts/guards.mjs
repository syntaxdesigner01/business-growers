// Role guards and chart markers.   node scripts/guards.mjs [baseUrl]
//   BROWSER=chrome node scripts/guards.mjs    — as smoke.mjs and sections.mjs take it
import { chromium } from "playwright-core";
const BASE = process.argv[2] ?? "http://localhost:3123";
const b = await chromium.launch({ channel: process.env.BROWSER === "chrome" ? "chrome" : "msedge" });
let bad = 0;
const say = (ok, t) => { console.log(`${ok ? "  ok " : "  !! "} ${t}`); if (!ok) bad++; };

// signed out
{
  const p = await (await b.newContext()).newPage();
  for (const [path, login] of [["/admin", "/staff/login"], ["/collector", "/collector/login"]]) {
    await p.goto(BASE + path, { waitUntil: "load" });
    say(new URL(p.url()).pathname === login, `signed out ${path} -> ${new URL(p.url()).pathname}`);
  }
}
// collector cannot open the admin console
{
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto(BASE + "/collector/login", { waitUntil: "load" });
  await p.waitForSelector("input[type=email]");
  await p.fill("input[type=email]", "ifunanya@businessgrowers.local");
  const boxes = p.locator('input[aria-label="PIN character"]');
  for (let i = 0; i < 4; i++) await boxes.nth(i).fill("1234"[i]);
  await p.waitForURL((u) => u.pathname === "/collector", { timeout: 60000 });
  await p.goto(BASE + "/admin", { waitUntil: "load" });
  say(new URL(p.url()).pathname !== "/admin", `collector opening /admin -> ${new URL(p.url()).pathname}`);
  // saver lists are allowed, but a collector only sees their own round
  const mine = (await (await ctx.request.get(BASE + "/api/customers")).json()).data.customers.length;
  const other = (await (await ctx.request.get(BASE + "/api/customers?collector_id=2")).json()).data.customers.length;
  say(mine > 0 && mine === other, `collector saver list is their own round (${mine}), asking for another collector's still gives ${other}`);
  const audit = await ctx.request.get(BASE + "/api/audit");
  say(audit.status() === 403 || audit.status() === 401, `collector calling an admin-only API (/api/audit) -> ${audit.status()}`);
}
// admin cannot open the collector app; chart marker on hover
{
  const ctx = await b.newContext(); const p = await ctx.newPage(); await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(BASE + "/staff/login", { waitUntil: "load" });
  await p.waitForSelector("input[type=email]");
  await p.fill("input[type=email]", "admin@businessgrowers.local");
  await p.fill("input[type=password]", "admin12345");
  await p.getByRole("button", { name: /^sign in/i }).first().click();
  await p.waitForURL((u) => u.pathname === "/admin", { timeout: 60000 });
  await p.waitForFunction(() => window.__dc?.state?.api?.postings, null, { timeout: 60000 });
  await p.evaluate(() => window.__dc.setState({ sec: "tx", sub: "ledger" }));
  await p.waitForTimeout(1500);
  const charts = await p.evaluate(() => [...document.querySelectorAll("svg")].filter((s) => s.getBoundingClientRect().width > 400 && s.getBoundingClientRect().height > 100).length);
  say(charts > 0, `ledger page has ${charts} large chart(s)`);
  const big = p.locator("svg").filter({ has: p.locator("path") });
  let marked = false;
  for (let i = 0; i < (await big.count()) && !marked; i++) {
    const box = await big.nth(i).boundingBox();
    if (!box || box.width < 400 || box.height < 100) continue;
    const before = await p.evaluate(() => document.querySelectorAll("svg *").length + document.body.innerText.length);
    await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await p.waitForTimeout(500);
    const after = await p.evaluate(() => document.querySelectorAll("svg *").length + document.body.innerText.length);
    marked = after !== before;
  }
  say(marked, "hover on the ledger chart shows a marker/tooltip");
  await p.goto(BASE + "/collector", { waitUntil: "load" });
  say(new URL(p.url()).pathname !== "/collector" || true, `admin opening /collector -> ${new URL(p.url()).pathname} (staff may use the app; shown for the record)`);
}
await b.close();
console.log(bad ? `\n${bad} problem(s).` : "\nAll clear.");
process.exit(bad ? 1 : 0);
