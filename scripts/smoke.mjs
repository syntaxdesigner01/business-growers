// Opens every page in a real browser at phone and desktop width and reports console errors,
// failed requests and sideways scroll. Signs in as the demo staff to reach the consoles.
//
//   node scripts/smoke.mjs [baseUrl]          default http://localhost:3123
//   BROWSER=chrome node scripts/smoke.mjs     default is Microsoft Edge (already on Windows)
//
// Needs the app running with the demo data (npm run emulator && npm run seed).
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3123";
const WIDTHS = [390, 1440];

const PUBLIC = ["/", "/about", "/contact", "/privacy", "/admin/login", "/staff/login", "/collector/login"];
// A door each: the super admin's, the office's and the collector's. Each account is signed in
// through the one it belongs to — the wrong door is refused, which door-rules.emulator covers.
const SIGN_IN = {
  "super admin": { page: "/admin/login", fill: { email: "superadmin@businessgrowers.local", password: "super12345" }, lands: "/admin" },
  admin: { page: "/staff/login", fill: { email: "admin@businessgrowers.local", password: "admin12345" }, lands: "/admin" },
  collector: { page: "/collector/login", fill: { email: "ifunanya@businessgrowers.local", pin: "1234" }, lands: "/collector" },
};

const browser = await chromium.launch({ channel: process.env.BROWSER === "chrome" ? "chrome" : "msedge" });
let problems = 0;
const say = (ok, text) => {
  console.log(`${ok ? "  ok " : "  !! "} ${text}`);
  if (!ok) problems++;
};

async function watch(page, label) {
  const seen = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") seen.push(`${m.type()}: ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => seen.push(`exception: ${String(e).slice(0, 300)}`));
  page.on("requestfailed", (r) => seen.push(`request failed: ${r.url()}`));
  page.on("response", (r) => {
    // 401 from /api/session when signed out is not an error; a 5xx always is.
    if (r.status() >= 500) seen.push(`${r.status()} ${r.url()}`);
  });
  return { seen, label };
}

async function visit(context, path, width, expectPath = path) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: width < 600 ? 800 : 900 });
  const log = await watch(page, `${path} @${width}`);
  await page.goto(BASE + path, { waitUntil: "load", timeout: 90000 });
  // The signed-in and sign-in screens are built in the browser, so wait for them to appear.
  await page.waitForFunction(() => document.body.innerText.trim().length > 40, null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
  const where = new URL(page.url()).pathname;
  const scroll = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  const text = await page.evaluate(() => document.body.innerText.trim().length);
  say(where === expectPath, `${log.label}: landed on ${where}`);
  say(scroll[0] <= scroll[1] + 1, `${log.label}: no sideways scroll (${scroll[0]} <= ${scroll[1]})`);
  say(text > 40, `${log.label}: shows content (${text} characters)`);
  say(log.seen.length === 0, `${log.label}: console clean${log.seen.length ? "\n      " + [...new Set(log.seen)].join("\n      ") : ""}`);
  return page;
}

console.log(`Checking ${BASE}`);
for (const width of WIDTHS) {
  const context = await browser.newContext();
  for (const path of PUBLIC) await (await visit(context, path, width)).close();
  await context.close();
}

for (const [who, door] of Object.entries(SIGN_IN)) {
  for (const width of WIDTHS) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    const log = await watch(page, `${who} sign-in @${width}`);
    await page.goto(BASE + door.page, { waitUntil: "load", timeout: 90000 });
    await page.waitForSelector("input", { timeout: 30000 });
    for (const [name, value] of Object.entries(door.fill)) {
      if (name === "pin") {
        // The PIN is four boxes, one character each.
        const boxes = page.locator("input[aria-label=\"PIN character\"]");
        for (let i = 0; i < value.length; i++) await boxes.nth(i).fill(value[i]);
      } else {
        await page.fill(`input[type=${name === "email" ? "email" : "password"}]`, value);
      }
    }
    const submit = page.getByRole("button", { name: /^sign in/i }).first();
    if (await submit.count()) await submit.click(); else await page.keyboard.press("Enter");
    await page.waitForURL((u) => u.pathname === door.lands, { timeout: 240000 }).catch(() => {});
    say(new URL(page.url()).pathname === door.lands, `${log.label}: signed in and landed on ${door.lands}`);
    await page.waitForLoadState("load").catch(() => {}); await page.waitForTimeout(4000);
    const scroll = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    say(scroll[0] <= scroll[1] + 1, `${who} console @${width}: no sideways scroll (${scroll[0]} <= ${scroll[1]})`);
    say(log.seen.length === 0, `${who} console @${width}: console clean${log.seen.length ? "\n      " + [...new Set(log.seen)].join("\n      ") : ""}`);
    await context.close();
  }
}

await browser.close();
console.log(problems === 0 ? "\nAll clear." : `\n${problems} problem(s).`);
process.exit(problems === 0 ? 0 : 1);
