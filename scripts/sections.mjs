// Opens every section of the admin console and reports console errors, failed requests and
// sections that render almost nothing. smoke.mjs only lands on /admin; this walks inside it,
// which is where a deleted section or a half-removed renderVals key actually shows up.
//
//   node scripts/sections.mjs [baseUrl]       default http://localhost:3123
//   BROWSER=chrome node scripts/sections.mjs  default is Microsoft Edge
//
// Needs the app running with the demo data (npm run emulator && npm run seed).
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3123";
const SECTIONS = [
  ["dashboard", "dashboard"], ["people", "overview"], ["people", "customers"], ["people", "team"],
  ["people", "onboarding"], ["cards", "cards"], ["tx", "overview"], ["tx", "ledger"],
  ["tx", "withdrawals"], ["tx", "remittance"], ["history", "history"], ["credit", "kyc"], ["credit", "loans"],
  // Finance's other five screens arrive with M5–M8; each joins this list as it is built,
  // so the sweep only ever asserts on something that exists.
  ["finance", "books"], ["finance", "stream"], ["finance", "spend"], ["finance", "payroll"],
  ["finance", "cashbook"], ["finance", "recon"],
  ["comm", "overview"], ["comm", "sms"], ["comm", "email"],
  ["settings", "overview"], ["settings", "roles"], ["settings", "staff"], ["settings", "markets"],
];

const browser = await chromium.launch({ channel: process.env.BROWSER === "chrome" ? "chrome" : "msedge" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
page.on("pageerror", (e) => errors.push("exception: " + e.message));
page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url().replace(BASE, "")}`); });

await page.goto(`${BASE}/admin/login`);
await page.fill('input[type="email"]', "superadmin@businessgrowers.local");
await page.fill('input[type="password"]', "super12345");
await page.getByRole("button", { name: /^sign in/i }).first().click();
await page.waitForURL((u) => u.pathname === "/admin", { timeout: 60000 });
await page.waitForTimeout(4000);

let problems = 0;
for (const [sec, sub] of SECTIONS) {
  errors.length = 0;
  // __dc is the live component — see "Debug a screen" in docs/project_guide.md.
  await page.evaluate(([a, b]) => window.__dc.setState({ sec: a, sub: b, sel: null }), [sec, sub]);
  await page.waitForTimeout(550);
  const seen = await page.evaluate(() => ({
    title: document.querySelector("main h1, main h2")?.textContent?.trim() ?? "",
    text: (document.querySelector("main")?.innerText ?? "").length,
  }));
  // A section that renders under 300 characters has lost its markup, not just its data.
  const ok = errors.length === 0 && seen.text > 300;
  if (!ok) problems++;
  console.log(`${ok ? "  ok " : "  !! "} ${(sec + "/" + sub).padEnd(20)} ${String(seen.text).padStart(5)} chars  ${seen.title.slice(0, 30)}`);
  if (!ok) console.log("       " + (errors.join("\n       ") || "almost no content"));
}

await browser.close();
console.log(problems === 0 ? "\nEvery section opens clean." : `\n${problems} section(s) with problems.`);
process.exit(problems === 0 ? 0 : 1);
