// Walks the signed-in screens in a real browser: every admin section and sub-tab, one 3-dot action,
// and the collector's collect and hand-in.   node scripts/flows.mjs [baseUrl] [width]
// Needs the app running and the emulator seeded.
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3123";
const WIDTH = Number(process.argv[3] ?? 1440);
const browser = await chromium.launch({ channel: "msedge" });
let problems = 0;
const say = (ok, text) => {
  console.log(`${ok ? "  ok " : "  !! "} ${text}`);
  if (!ok) problems++;
};

async function open(path, fill, pin) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.setViewportSize({ width: WIDTH, height: 900 });
  const seen = [];
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && seen.push(m.text().slice(0, 200)));
  page.on("pageerror", (e) => seen.push("pageerror: " + String(e).slice(0, 200)));
  await page.goto(BASE + path, { waitUntil: "load", timeout: 120000 });
  await page.waitForSelector("input", { timeout: 60000 });
  if (pin) {
    await page.fill("input[type=email]", fill);
    const boxes = page.locator('input[aria-label="PIN character"]');
    for (let i = 0; i < pin.length; i++) await boxes.nth(i).fill(pin[i]);
  } else {
    await page.fill("input[type=email]", fill[0]);
    await page.fill("input[type=password]", fill[1]);
  }
  // the collector page signs in by itself once the fourth PIN character is typed
  if (!pin) await page.getByRole("button", { name: /^sign in/i }).first().click();
  await page.waitForURL((u) => u.pathname === (pin ? "/collector" : "/admin"), { timeout: 240000 });
  await page.waitForFunction(() => window.__dc && window.__dc.state && window.__dc.state.api && (window.__dc.state.api.postings || window.__dc.state.api.savers), null, { timeout: 120000 });
  await page.waitForTimeout(3000);
  return { page, seen, context };
}

async function until(page, fn, arg, ms = 40000) {
  await page.waitForFunction(fn, arg, { timeout: ms }).catch(() => {});
}

const wide = () => document.documentElement.scrollWidth <= window.innerWidth + 1;

// ---- Admin: every section and sub-tab
{
  const { page, seen, context } = await open("/staff/login", ["superadmin@businessgrowers.local", "super12345"]);
  const tabs = await page.evaluate(() => {
    // the same map the console builds its tabs from
    return Object.entries({
      dashboard: [],
      people: ["overview", "customers", "team", "onboarding", "savings", "groups"],
      tx: ["overview", "ledger", "withdrawals", "remittance", "packages"],
      credit: ["kyc", "loans"],
      comm: ["overview", "sms", "email"],
      settings: ["overview", "products", "roles", "staff", "pkgsetup", "markets"],
    });
  });
  for (const [sec, subs] of tabs) {
    for (const sub of subs.length ? subs : ["overview"]) {
      const before = seen.length;
      await page.evaluate(([a, b]) => window.__dc.setState({ sec: a, sub: b }), [sec, sub]);
      await page.waitForTimeout(1200);
      const text = (await page.evaluate(() => document.body.innerText)).length;
      const fits = await page.evaluate(`(${wide})()`);
      say(text > 200 && fits && seen.length === before, `admin ${sec}/${sub}: content ${text} chars, ${fits ? "fits" : "SCROLLS SIDEWAYS"}, ${seen.length === before ? "console clean" : "console: " + seen.slice(before).join(" | ")}`);
    }
  }

  // ---- one 3-dot action: approve a pending posting, the pending count must fall
  await page.evaluate(() => window.__dc.setState({ sec: "tx", sub: "ledger" }));
  await page.waitForTimeout(1500);
  const pending = () => page.evaluate(() => (window.__dc.state.api.postings || []).filter((x) => x.status === "pending").length);
  const was = await pending();
  const dots = page.locator('tr:has-text("pending") button[aria-label^="Actions for SAV-"]');
  const found = await dots.count();
  if (found) {
    await dots.first().click();
    const reply = page.waitForResponse((r) => /\/api\/postings\/.+\/approve/.test(r.url()), { timeout: 20000 }).catch(() => null);
    await page.getByRole("menuitem", { name: /approve/i }).first().click();
    const got = await reply;
    say(!!got && got.status() === 200, "ledger Approve request answered " + (got ? got.status() + " " + (await got.text()).slice(0, 120) : "never"));
    await until(page, (n) => (window.__dc.state.api.postings || []).filter((x) => x.status === "pending").length < n, was);
    const now = await pending();
    say(was > 0 && now === was - 1, `ledger 3-dot Approve: pending ${was} -> ${now}`);
  } else say(false, "ledger: no row with a 3-dot menu found");
  await context.close();
}

// ---- Collector: collect, offline collect, hand in cash
{
  // One hand-in is allowed per day, so clear today's from the demo data to be able to test it again.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
  await fetch(`http://127.0.0.1:8085/v1/projects/demo-business-growers/databases/(default)/documents/remittances/3_${today}`, { method: "DELETE", headers: { Authorization: "Bearer owner" } }).catch(() => {});
  const { page, seen, context } = await open("/collector/login", "ifunanya@businessgrowers.local", "1234");
  say(await page.evaluate(`(${wide})()`), "collector home fits");
  const total = () => page.evaluate(() => (window.__dc.state.api.postings || []).length + (window.__dc.state.queued || []).length);
  const queued = () => page.evaluate(() => (window.__dc.state.queued || []).length);

  async function collect(label) {
    // the confirmation toast covers the buttons for a few seconds
    await page.locator("[role=status]").first().waitFor({ state: "hidden", timeout: 15000 }).catch(() => {});
    const start = await total();
    const open = page.locator("button:visible", { hasText: /^\s*(Collect|Collect money)\s*$/ }).first();
    if (await open.count()) await open.click();
    else await page.evaluate(() => window.__dc.renderVals().openCollect()); // the phone has no such label
    await page.waitForTimeout(800);
    // pick the first saver in the list, then a chip, then confirm
    await page.evaluate(() => window.__dc.state.ov === "collect");
    await page.locator("button:visible", { hasText: /Stall / }).first().click();
    await page.getByRole("button", { name: /^₦500$/ }).first().click();
    await page.getByRole("button", { name: /^Collect ₦500$/ }).first().click();
    return start;
  }

  const start = await collect("online");
  await until(page, (n) => (window.__dc.state.api.postings || []).length + (window.__dc.state.queued || []).length > n && (window.__dc.state.queued || []).length === 0, start);
  const q1 = await queued();
  const t1 = await total();
  say(q1 === 0 && t1 === start + 1, `collect online: queue ${q1}, round total ${start} -> ${t1}`);
  await page.evaluate(() => window.__dc.setState({ ov: null }));

  await context.setOffline(true);
  const s2 = await collect("offline");
  await page.waitForTimeout(1500);
  const q2 = await queued();
  say(q2 === 1, `collect offline: ${q2} queued on the device`);
  await page.evaluate(() => window.__dc.setState({ ov: null }));
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await page.waitForFunction(() => (window.__dc.state.queued || []).length === 0, null, { timeout: 30000 }).catch(() => {});
  await until(page, (n) => (window.__dc.state.api.postings || []).length > n, s2);
  const q3 = await queued();
  const t3 = await total();
  say(q3 === 0 && t3 === s2 + 1, `back online: queue ${q3}, round total ${s2} -> ${t3}`);

  // hand in the cash
  await page.evaluate(() => window.__dc.setState({ ov: null, tab: "hand" }));
  await page.waitForTimeout(1000);
  await page.locator("[role=status]").first().waitFor({ state: "hidden", timeout: 15000 }).catch(() => {});
  await page.getByRole("button", { name: /Send to the office/ }).first().click();
  await page.waitForTimeout(3000);
  const body = await page.evaluate(() => document.body.innerText);
  say(/Waiting for the office|Sent\./i.test(body), "hand in cash: sent to the office");
  say(await page.evaluate(`(${wide})()`), "collector fits after the flow");
  say(seen.length === 0, "collector console clean" + (seen.length ? ": " + [...new Set(seen)].join(" | ") : ""));
  await context.close();
}

await browser.close();
console.log(problems === 0 ? "\nAll clear." : `\n${problems} problem(s).`);
process.exit(problems === 0 ? 0 : 1);
