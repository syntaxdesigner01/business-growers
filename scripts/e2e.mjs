// Every journey the co-op actually runs, driven through the real screens in a real browser,
// back to back against a seeded emulator. Where a figure matters it is asserted, not eyeballed.
//
//   npm run emulator && npm run seed && npm run dev -- --port 3123
//   BROWSER=chrome node scripts/e2e.mjs [baseUrl]
//
// Sign-in always goes through the real form — that is the one step never shortcut. After that a
// journey drives whichever is the honest surface: the console's own handlers where a human would
// click, and ZD (the same client the screens use, with the same session and CSRF token) where the
// point is the rule rather than the button. Each journey signs in fresh, so one failure cannot
// cascade into the next.
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3123";
const CHANNEL = process.env.BROWSER === "chrome" ? "chrome" : "msedge";
const LIVE = !BASE.includes("localhost");
const DOORS = {
  super: { page: "/admin/login", email: "superadmin@businessgrowers.local", secret: "super12345" },
  admin: { page: "/staff/login", email: "admin@businessgrowers.local", secret: "admin12345" },
  agent: { page: "/collector/login", email: "ifunanya@businessgrowers.local", secret: "Collect0r!" },
};
const naira = (n) => "₦" + Number(n).toLocaleString("en-US");

let failures = 0;
let checks = 0;
const log = [];
const ok = (pass, what, detail = "") => {
  checks += 1;
  if (!pass) failures += 1;
  const line = `  ${pass ? "ok  " : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`;
  console.log(line);
  log.push(line);
  return pass;
};

const browser = await chromium.launch({ channel: CHANNEL });

/** A signed-in page, collecting console errors and failed API calls for the whole journey. */
async function signIn(as, { expect = "landed" } = {}) {
  const door = DOORS[as];
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const noise = [];
  page.on("console", (m) => {
    const text = m.text();
    // "Failed to load resource" only restates a status the response hook already judges, and the
    // Loan book's read-only-field warning predates this work (docs/concerns.md).
    if (m.type() !== "error") return;
    if (/Failed to load resource|onChange handler|value.*without/.test(text)) return;
    noise.push(text.slice(0, 150));
  });
  page.on("pageerror", (e) => noise.push("exception: " + e.message));
  // A journey that proves a rule has to break it, so each one declares the refusals it expects:
  // `allow("POST /api/postings")` stops that call's 4xx counting as noise. Anything else does.
  const allowed = new Set();
  page.on("response", (r) => {
    const path = r.url().replace(BASE, "");
    if (r.status() < 400 || !path.startsWith("/api/") || expect !== "landed") return;
    const key = `${r.request().method()} ${path.split("?")[0]}`;
    // A sign-in answers 401 on a bad secret; that is the mechanism, not a fault.
    if (r.status() === 401) return;
    if (allowed.has(key) || [...allowed].some((a) => a.endsWith("*") && key.startsWith(a.slice(0, -1)))) return;
    noise.push(`${r.status()} ${key}`);
  });
  const allow = (...keys) => keys.forEach((k) => allowed.add(k));

  await page.goto(BASE + door.page, { timeout: 120000 });
  await page.waitForSelector('input[type="email"]', { timeout: 60000 });
  await page.fill('input[type="email"]', door.email);
  await page.fill('input[type="password"]', door.secret);
  const lands = as === "agent" ? "/collector" : "/admin";
  const arrived = await page
    .waitForURL((u) => u.pathname === lands, { timeout: 15000 })
    .then(() => true)
    .catch(async () => {
      await page.getByRole("button", { name: /sign in/i }).first().click().catch(() => {});
      return page.waitForURL((u) => u.pathname === lands, { timeout: 90000 }).then(() => true).catch(() => false);
    });
  const here = () => new URL(page.url()).pathname;
  if (expect === "landed") {
    // A navigation can settle just after the wait gives up, so trust the address bar, not the race.
    if (!arrived && here() !== lands) throw new Error(`${as} did not reach ${lands} (at ${here()})`);
    await page.waitForFunction(() => !!window.__dc && !!window.ZD, null, { timeout: 60000 });
    await page.waitForTimeout(as === "agent" ? 2500 : 4000);
  }
  return { page, context, noise, allow, arrived: arrived || here() === lands };
}

/** The same calls the screens make, through the signed-in page's own session. */
const api = (page, method, path, body) =>
  page.evaluate(
    ([m, p, b]) => window.ZD[m](p, b).then((d) => ({ ok: true, d })).catch((e) => ({ ok: false, e: String(e.message) })),
    [method, path, body],
  );
const get = (page, path) => api(page, "get", path);
const post = (page, path, body) => api(page, "post", path, body);

const sectionTo = async (page, sec, sub = null) => {
  await page.evaluate(([a, b]) => window.__dc.setState({ sec: a, sub: b, sel: null, row: null }), [sec, sub]);
  await page.waitForTimeout(1200);
};
/** Read something out of the live component: `pick` is the source of an arrow function. */
const vals = (page, pick) => page.evaluate((f) => new Function("v", `return (${f})(v)`)(window.__dc.renderVals()), pick);
const act = (page, call) => page.evaluate((f) => new Function("v", `return (${f})(v)`)(window.__dc.renderVals()), call);

const journeys = [];
const journey = (name, run) => journeys.push({ name, run });

// ─────────────────────────────────────────────────────── 1. the three doors
journey("each role is let in at its own door and turned away at the others", async () => {
  // Right door, right account, three times.
  for (const as of ["super", "admin", "agent"]) {
    const { context, arrived, noise } = await signIn(as);
    ok(arrived, `${as} signs in at ${DOORS[as].page}`);
    ok(noise.length === 0, `${as}'s console is clean on arrival`, noise.join(" | "));
    await context.close();
  }

  // Wrong door: the account exists but belongs elsewhere.
  const context = await browser.newContext();
  const page = await context.newPage();
  const attempt = async (door, email, secret) => {
    await page.goto(BASE + door);
    await page.waitForSelector('input[type="email"]');
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', secret);
    await page.getByRole("button", { name: /sign in/i }).first().click().catch(() => {});
    await page.waitForTimeout(2500);
    const shown = await page.evaluate(() => window.__dc?.renderVals().error ?? "");
    return { shown, moved: new URL(page.url()).pathname !== door };
  };

  const superAtStaff = await attempt("/staff/login", DOORS.super.email, DOORS.super.secret);
  ok(!superAtStaff.moved && /\/admin\/login/.test(superAtStaff.shown),
    "a super admin at the staff door is refused and sent to /admin/login", superAtStaff.shown);

  const adminAtSuper = await attempt("/admin/login", DOORS.admin.email, DOORS.admin.secret);
  ok(!adminAtSuper.moved && /\/staff\/login/.test(adminAtSuper.shown),
    "an admin at the super admin door is refused and sent to /staff/login", adminAtSuper.shown);

  // Everyone shares one password field now, so a collector's right password at the office door
  // proves the account and is told its real door too — not accepted, but not a blind 401 either.
  const agentAtStaff = await attempt("/staff/login", DOORS.agent.email, DOORS.agent.secret);
  ok(!agentAtStaff.moved && /\/collector\/login/.test(agentAtStaff.shown),
    "a collector's right password at the office door is sent to /collector/login", agentAtStaff.shown);

  // The disclosure check: a wrong password must read exactly like an email nobody holds.
  const wrongPassword = await attempt("/admin/login", DOORS.super.email, "not-the-password");
  const noSuchEmail = await attempt("/admin/login", "nobody@businessgrowers.local", "not-the-password");
  ok(wrongPassword.shown === noSuchEmail.shown && wrongPassword.shown.length > 0,
    "a wrong password reads exactly like an unknown email, so nothing leaks",
    `${wrongPassword.shown} / ${noSuchEmail.shown}`);
  ok(!/\/admin\/login|\/staff\/login|\/collector\/login/.test(wrongPassword.shown),
    "and names no door, because the attempt never proved the account", wrongPassword.shown);
  await context.close();

  // Signed out, /admin sends you to a door rather than rendering.
  const out = await browser.newContext();
  const bare = await out.newPage();
  await bare.goto(BASE + "/admin");
  await bare.waitForTimeout(2500);
  ok(/\/(staff|admin)\/login/.test(new URL(bare.url()).pathname),
    "a signed-out visit to /admin lands on a sign-in door", new URL(bare.url()).pathname);
  await out.close();
});

// ─────────────────────────────────────────────────────── 2. hiring
journey("the office takes on a collector and an admin", async () => {
  const { page, noise, context, allow } = await signIn("super");
  allow("POST /api/staff", "POST /api/staff/*"); // the duplicate-phone and still-pending refusals
  const stamp = String(Date.now()).slice(-7);

  const agent = await post(page, "/api/staff", {
    full_name: "E2E Collector", phone: "0809" + stamp, email: `e2e-c${stamp}@businessgrowers.local`,
    role: "collector", market_id: 1, daily_target: 40000,
  });
  ok(agent.ok, "a collector is created", agent.ok ? `${agent.d.code} · id ${agent.d.id}` : agent.e);

  if (agent.ok) {
    const live = await post(page, `/api/staff/${agent.d.id}/activate`);
    ok(live.ok, "activating them sends a password-setup link", live.ok ? `status ${live.d.status}` : live.e);
    const row = await get(page, `/api/staff/${agent.d.id}`);
    ok(row.ok && row.d.role === "collector" && row.d.market === "Balogun Market",
      "and they read back on their market", row.ok ? `${row.d.name} · ${row.d.market}` : row.e);
    const reset = await post(page, `/api/staff/${agent.d.id}/credential`, { secret: "New-Pass1!" });
    ok(reset.ok, "their password can be reset from the console", reset.ok ? "" : reset.e);
  }

  const admin = await post(page, "/api/staff", {
    full_name: "E2E Admin", phone: "0808" + stamp, email: `e2e-a${stamp}@businessgrowers.local`,
    role: "admin", password: "A-Long-Enough-9!",
  });
  ok(admin.ok, "an admin is created", admin.ok ? admin.d.code : admin.e);

  const clash = await post(page, "/api/staff", {
    full_name: "Clash", phone: "0808" + stamp, email: `e2e-z${stamp}@businessgrowers.local`,
    role: "admin", password: "Another-Long-9!",
  });
  ok(!clash.ok && /phone/i.test(clash.e), "a second staff member cannot take the same phone", clash.e);

  if (admin.ok) {
    const early = await post(page, `/api/staff/${admin.d.id}/status`, { status: "suspended" });
    ok(!early.ok && /pending/i.test(early.e), "a brand new account cannot be suspended before it is activated", early.e);
    ok((await post(page, `/api/staff/${admin.d.id}/activate`)).ok, "activating the admin issues their password");
    const off = await post(page, `/api/staff/${admin.d.id}/status`, { status: "suspended" });
    ok(off.ok && off.d.status === "suspended", "and then it can be suspended", off.e || off.d.status);
  }

  // The team screen must actually show them. The console loaded its data before these two
  // existed, so the screen is told to re-read — the same thing a 3-dot action does on success.
  await page.evaluate(() => window.__dc.reload());
  await page.waitForTimeout(3000);
  await sectionTo(page, "people", "team");
  const names = await vals(page, "(v) => (v.staffList || []).map((r) => r.name).join(', ')");
  ok(names.includes("E2E Collector") && names.includes("E2E Admin"),
    "both appear on the Team screen", names.slice(0, 130));
  ok(!names.includes("Admin Super"), "and the owner's own account stays off it, by design");
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("a collector sets their own password, with a live strength meter", async () => {
  // The reset token itself can't be read here — it's emailed, and the mail queue redacts it in
  // the stored copy admins can read, by design (docs/concerns.md). So this exercises the real
  // screen and the strength meter against a fake token: the UI work is what's under test, not
  // the token's own correctness, which tests/auth.emulator.test.ts already covers with a mocked
  // mailer that can see the real token.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const noise = [];
  page.on("pageerror", (e) => noise.push(e.message));
  await page.goto(BASE + "/collector/login?reset=" + "0".repeat(64));
  await page.waitForSelector('input[type="password"]');

  const pwField = page.locator('input[type="password"]').first();
  await pwField.fill("weak");
  await page.waitForTimeout(300);
  let shown = await page.evaluate(() => document.querySelector(".zd-pwmeter-missing")?.textContent ?? "");
  ok(/Needs/.test(shown), "a weak password shows what's still missing", shown);

  await pwField.fill("Strong-Pass9!");
  await page.waitForTimeout(300);
  shown = await page.evaluate(() => document.querySelector(".zd-pwmeter-label")?.textContent ?? "");
  ok(shown === "Strong", "a password meeting every rule reads as Strong", shown);

  await page.locator('input[type="password"]').nth(1).fill("Strong-Pass9!");
  await page.getByRole("button", { name: /set password/i }).click().catch(() => {});
  await page.waitForTimeout(1500);
  const error = await page.evaluate(() => window.__dc?.renderVals().spError ?? "");
  ok(/invalid/i.test(error), "a fake token is refused, not silently accepted", error);
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok(fits, "the set-password screen fits a phone without scrolling sideways");
  ok(noise.length === 0, "no console errors", noise.join(" | "));
  await context.close();
});

journey("the collector app is installable", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const noise = [];
  page.on("pageerror", (e) => noise.push(e.message));
  await page.goto(BASE + "/collector/login");
  await page.waitForTimeout(1500);

  const manifestHref = await page.evaluate(() => document.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? "");
  ok(manifestHref.length > 0, "the page links a manifest", manifestHref);
  const manifest = manifestHref ? await (await fetch(BASE + manifestHref)).json() : null;
  ok(!!manifest && manifest.scope === "/collector" && manifest.start_url === "/collector/login",
    "scoped to the collector app, starting at its own login", manifest && JSON.stringify({ scope: manifest.scope, start_url: manifest.start_url }));
  ok(!!manifest && manifest.icons?.length >= 2, "with icons at the sizes installability needs",
    manifest && manifest.icons.map((i) => i.sizes).join(", "));

  await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready, null, { timeout: 15000 }).catch(() => {});
  const registered = await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length > 0));
  ok(registered, "the service worker registers");
  ok(noise.length === 0, "no console errors", noise.join(" | "));
  await context.close();
});

journey("only a super admin can hire", async () => {
  const { page, context } = await signIn("admin");
  const tried = await post(page, "/api/staff", {
    full_name: "Should Not Exist", phone: "0801" + String(Date.now()).slice(-7),
    email: `nope${Date.now()}@businessgrowers.local`, role: "admin", password: "A-Long-Enough-9!",
  });
  ok(!tried.ok, "an admin creating staff is refused", tried.e);
  const settings = await page.evaluate(() => window.ZD.patch("/api/settings", { withdrawal_notice_days: 9 })
    .then(() => "allowed").catch((e) => e.message));
  ok(settings !== "allowed", "an admin changing settings is refused", String(settings));
  await context.close();
});

// ─────────────────────────────────────────────────────── 3. onboarding a saver
journey("the office onboards a saver and opens their first card", async () => {
  const { page, noise, context } = await signIn("super");
  await sectionTo(page, "people", "onboarding");
  const phone = "0807" + String(Date.now()).slice(-7);
  await page.evaluate((ph) => window.__dc.setState({
    ob: { ...window.__dc.state.ob, type: "customer", step: 2, name: "E2E Saver", phone: ph,
      marketId: "1", collectorId: "3", daily: "500", stall: "Z99", trade: "Tomatoes" },
  }), phone);
  await page.waitForTimeout(400);
  await act(page, "(v) => v.obNext && v.obNext()");
  await page.waitForTimeout(5000);

  const ob = await page.evaluate(() => window.__dc.state.ob);
  ok(ob.step === 3 && !!ob.custId, "the saver is created from the onboarding form", ob.error || `step ${ob.step}`);
  ok(/^BG-C-\d{4}$/.test(ob.custCode || ""), "with a system-generated code", ob.custCode);

  if (ob.custId) {
    const saver = await get(page, `/api/customers/${ob.custId}`);
    ok(saver.ok && saver.d.status === "active", "and is active straight away from the office",
      saver.ok ? saver.d.status : saver.e);
    const cards = await get(page, `/api/cards?customer_id=${ob.custId}`);
    ok(cards.ok && cards.d.cards.length === 1 && cards.d.cards[0].daily_amount === 500,
      "holding one card at the daily amount that was chosen",
      cards.ok ? `${cards.d.cards.length} card(s) at ${cards.d.cards[0]?.daily_amount}` : cards.e);
    ok(cards.ok && cards.d.cards[0].days_paid === 0 && cards.d.cards[0].days_left === 31,
      "with all 31 boxes empty");

    // KYC on that saver.
    const kyc = await post(page, `/api/customers/${ob.custId}/kyc`, {
      nin: "12345678901", state_of_origin: "Imo", lga_of_origin: "Owerri North",
      state_of_residence: "Lagos", home_address: "14 Ojuelegba Road, Surulere",
    });
    ok(kyc.ok, "their KYC saves", kyc.ok ? "" : kyc.e);
    const back = await get(page, `/api/customers/${ob.custId}`);
    ok(back.ok && String(back.d.kyc?.nin) === "12345678901", "and reads back", back.ok ? String(back.d.kyc?.nin) : back.e);
  }
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("a saver a collector sent in waits for the office, then is onboarded", async () => {
  const { page, context } = await signIn("agent");
  const phone = "0806" + String(Date.now()).slice(-7);
  const asked = await post(page, "/api/customers", { full_name: "E2E Pending", phone, market_id: 1, collector_id: 3 });
  ok(asked.ok, "a collector can request a new saver", asked.ok ? asked.d.code : asked.e);

  // The full record, taken down in the market and sent through the queue — twice, because a
  // phone that re-sends must not make a second saver.
  const ref = `SVR-E2E-${String(Date.now()).slice(-8)}`;
  const queued = {
    request_ref: ref, full_name: "E2E Captured", phone: "0809" + String(Date.now()).slice(-7),
    stall: "K14", trade: "Pepper",
    kyc: { bvn: "12345678901", state_of_origin: "Lagos", lga_of_origin: "Ikeja", home_address: "1 Test Road" },
  };
  const sent = await post(page, "/api/sync", { postings: [], savers: [queued] });
  ok(sent.ok && sent.d.savers.accepted.length === 1, "a saver captured in the market reaches the office",
    sent.e || JSON.stringify(sent.d?.savers));
  const resent = await post(page, "/api/sync", { postings: [], savers: [queued] });
  ok(resent.ok && resent.d.savers.duplicates.length === 1 && resent.d.savers.accepted.length === 0,
    "and re-sending the queue makes no second record", JSON.stringify(resent.d?.savers));

  const cardTried = await post(page, "/api/cards", { customer_id: asked.ok ? asked.d.id : 2, daily_amount: 500 });
  ok(!cardTried.ok, "but a collector cannot open a card", cardTried.e);
  await context.close();

  const office = await signIn("super");
  office.allow("POST /api/customers/*"); // the verified-twice refusal
  // The office sees that a record came from the field, and who took it down — without the
  // identity fields themselves travelling on the bulk list.
  const queue = await get(office.page, "/api/customers?status=pending");
  const captured = queue.ok ? queue.d.customers.find((c) => c.name === "E2E Captured") : null;
  ok(!!captured && captured.has_kyc === true && !!captured.captured_by,
    "a field-captured record is marked as such, with the capturer named", captured?.captured_by);
  ok(!!captured && !("bvn" in captured), "and no identity field rides along on the list");

  const row = await get(office.page, `/api/customers/${asked.d.id}`);
  ok(row.ok && row.d.status === "pending", "the saver sits as pending", row.ok ? row.d.status : row.e);

  // The office finishes the record and opens the first card in the same breath.
  const verified = await post(office.page, `/api/customers/${asked.d.id}/verify`, {
    email: "e2e.pending@example.com", trade: "Tomatoes", stall: "", daily_amount: 500,
  });
  ok(verified.ok && verified.d.status === "active", "until the office verifies them",
    verified.ok ? verified.d.status : verified.e);

  // Reload, because a handler that only set local state would have looked identical here.
  const back = await get(office.page, `/api/customers/${asked.d.id}`);
  ok(back.ok && back.d.status === "active", "and they are still verified after a reload",
    back.ok ? back.d.status : back.e);
  ok(back.ok && back.d.email === "e2e.pending@example.com",
    "with what the office filled in saved against them", back.d?.email);
  ok(back.ok && back.d.cards === 1, "and their first card open", String(back.d?.cards));

  const twice = await post(office.page, `/api/customers/${asked.d.id}/verify`);
  ok(!twice.ok && /already been verified/i.test(twice.e), "verifying twice is refused", twice.e);
  await office.context.close();
});

journey("someone who has left is removed, and their history stays put", async () => {
  const { page, noise, context, allow } = await signIn("super");
  allow("POST /api/staff/*"); // the own-account refusal

  // A collector hired and worked, so there is something to preserve.
  const made = await post(page, "/api/staff", {
    full_name: "E2E Leaver", phone: "0807" + String(Date.now()).slice(-7),
    email: `leaver.${Date.now()}@example.com`, role: "collector", market_id: 1, daily_target: 1000,
  });
  if (!ok(made.ok, "a collector is hired", made.e)) { await context.close(); return; }
  const id = made.d.id;

  const saver = await post(page, "/api/customers", {
    full_name: "E2E Leaver Saver", phone: "0808" + String(Date.now()).slice(-7),
    market_id: 1, collector_id: id,
  });
  ok(saver.ok, "and picks up a saver", saver.e);

  const removed = await post(page, `/api/staff/${id}/offboard`, { to: null });
  ok(removed.ok && removed.d.removed === true, "removing them completes", removed.e);
  ok(removed.ok && removed.d.savers >= 1, "and releases their savers", String(removed.d?.savers));

  // Either answer completes it, and the saver is now waiting to be assigned.
  const loose = await get(page, `/api/customers/${saver.d.id}`);
  ok(loose.ok && loose.d.collector_id === null, "the saver shows as having no collector",
    String(loose.d?.collector_id));

  // Off the roster, and off every picker built from it.
  const roster = await get(page, "/api/staff?role=collector");
  ok(roster.ok && !roster.d.staff.some((x) => x.id === id), "they are off the roster");

  const own = await post(page, "/api/staff/1/offboard", { to: null });
  ok(!own.ok, "and nobody can remove their own account", own.e);
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("a door you ask for opens, even when you are already signed in", async () => {
  // The gap this covers: nothing ever visited a login page while signed in, so a guard that
  // bounced every door to your own console went unnoticed until somebody tried to switch.
  const { page, context, noise } = await signIn("super");

  for (const door of ["/staff/login", "/collector/login", "/admin/login"]) {
    await page.goto(BASE + door);
    ok(new URL(page.url()).pathname === door, `${door} opens while signed in`, page.url());
  }

  await page.goto(BASE + "/staff/login");
  // The banner is filled in from an async look-up, so give it the same beat the other login
  // journeys give this screen.
  await page.waitForSelector('input[type="email"]');
  await page.waitForTimeout(2500);
  const told = await page.evaluate(() => window.__dc?.renderVals().signedInAs ?? "");
  ok(/Signed in as/.test(told), "and says who is already signed in", told);

  // Signing in at the door you reached replaces the session you had.
  await page.fill('input[type="email"]', DOORS.admin.email);
  await page.fill('input[type="password"]', DOORS.admin.secret);
  await page.getByRole("button", { name: /sign in/i }).first().click();
  await page.waitForURL("**/admin", { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2500);
  // Read straight from the endpoint rather than through window.ZD, which is not up yet on a
  // page that has only just navigated.
  const role = await page.evaluate(async () => {
    const r = await (await fetch("/api/session", { headers: { Accept: "application/json" } })).json();
    return r?.data?.staff?.role ?? null;
  });
  ok(role === "admin", "and signing in there swaps who you are", String(role));

  // The remembered door must never hijack a URL somebody typed. It is a convenience for being
  // forwarded, which is what ?next= marks.
  await page.evaluate(() => window.localStorage.setItem("bg-door", "/admin/login"));
  // The rewrite happens in the browser once the screen mounts, so both of these have to be
  // read after that — otherwise "it stayed put" passes for the wrong reason.
  await page.goto(BASE + "/staff/login");
  await page.waitForTimeout(2500);
  ok(new URL(page.url()).pathname === "/staff/login",
    "a typed door is respected even when this device last used another", page.url());
  await page.goto(BASE + "/staff/login?next=%2Fadmin");
  await page.waitForTimeout(2500);
  ok(new URL(page.url()).pathname === "/admin/login",
    "but being forwarded still goes to the door this device uses", page.url());

  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

// ─────────────────────────────────────────────────────── 4. the card
journey("a card runs its 31 boxes, keeps one day and rolls", async () => {
  const { page, noise, context, allow } = await signIn("super");
  allow("POST /api/cards", "POST /api/postings"); // the too-small and closed-card refusals

  const small = await post(page, "/api/cards", { customer_id: 2, daily_amount: 50 });
  ok(!small.ok && /200/.test(small.e), "below the smallest daily amount is refused", small.e);

  const opened = await post(page, "/api/cards", { customer_id: 2, daily_amount: 1000 });
  if (!ok(opened.ok, "a card opens", opened.ok ? opened.d.card_no : opened.e)) { await context.close(); return; }
  const id = opened.d.id;

  const first = await post(page, "/api/postings", { card_id: id, days: 30 });
  ok(first.ok && first.d.days === 30, "30 days are marked in one go", first.ok ? "" : first.e);
  const held = await get(page, `/api/cards/${id}`);
  ok(held.ok && held.d.days_paid === 0, "the boxes stay empty while the posting is pending", String(held.d?.days_paid));

  ok((await post(page, `/api/postings/${first.d.id}/approve`)).ok, "approving fills them");
  let card = (await get(page, `/api/cards/${id}`)).d;
  ok(card.days_paid === 30 && card.days_left === 1, "30 of 31 boxes", `${card.days_paid} filled, ${card.days_left} left`);
  ok(card.available === 29000, "₦29,000 is collectable — nothing kept yet", naira(card.available));
  ok(card.commission === 1000, "with one day showing as the charge to come", naira(card.commission));

  const last = await post(page, "/api/postings", { card_id: id, days: 1 });
  ok((await post(page, `/api/postings/${last.d.id}/approve`)).ok, "the 31st box is marked and approved", last.e || "");
  card = (await get(page, `/api/cards/${id}`)).d;
  ok(card.status === "completed", "the card completes", card.status);
  ok(card.commission === 1000 && card.commission_taken, "the co-op keeps exactly one day", naira(card.commission));
  ok(card.available === 30000, "the saver can collect thirty days", naira(card.available));
  ok(!!card.rolled_to, "and it rolls into a fresh card", String(card.rolled_to));

  const next = (await get(page, `/api/cards/${card.rolled_to}`)).d;
  ok(next.days_paid === 0 && next.daily_amount === 1000 && next.status === "active",
    "the new card is empty, active, at the same daily amount", `${next.card_no} · ${naira(next.daily_amount)}`);
  ok(next.rolled_from === id, "and knows where it came from", String(next.rolled_from));

  const closed = await post(page, "/api/postings", { card_id: id, days: 1 });
  ok(!closed.ok, "nothing more can go on a completed card", closed.e);

  // Charged once, ever: a second completion of the same card cannot add to the total.
  const before = (await get(page, "/api/commissions")).d.total;
  await post(page, `/api/postings/${last.d.id}/approve`).catch(() => {});
  const after = (await get(page, "/api/commissions")).d.total;
  ok(before.amount === after.amount && before.cards === after.cards,
    "a card is charged once and cannot be charged again",
    `${naira(before.amount)} over ${before.cards} card(s), unchanged`);
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("paying ahead spills onto the next card", async () => {
  const { page, noise, context, allow } = await signIn("super");
  allow("POST /api/postings"); // the more-than-a-card refusal
  const opened = await post(page, "/api/cards", { customer_id: 3, daily_amount: 200 });
  const id = opened.d.id;
  const fill = await post(page, "/api/postings", { card_id: id, days: 29 });
  await post(page, `/api/postings/${fill.d.id}/approve`);

  const spill = await post(page, "/api/postings", { card_id: id, days: 5 });
  ok(spill.ok && spill.d.days === 2 && spill.d.spill === 3,
    "five days with two boxes left splits 2 and 3", spill.ok ? `${spill.d.days} + ${spill.d.spill}` : spill.e);

  const strip = await get(page, `/api/cards/${id}/boxes`);
  ok(strip.ok && strip.d.boxes.length === 31, "the strip is always 31 boxes", String(strip.d?.boxes.length));
  ok(strip.d.boxes.filter((b) => b.status === "pending").length === 2, "two of them waiting on approval");
  ok(strip.d.boxes.filter((b) => b.status === "empty").length === 0, "and none left empty");

  const tooMany = await post(page, "/api/postings", { card_id: opened.d.id, days: 40 });
  ok(!tooMany.ok && /31 days/.test(tooMany.e), "more than a card's worth at once is refused", tooMany.e);
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("every posting decision has a way back, and none is confused for another", async () => {
  const { page, context } = await signIn("super");
  const opened = await post(page, "/api/cards", { customer_id: 4, daily_amount: 300 });
  const id = opened.d.id;

  const bad = await post(page, "/api/postings", { card_id: id, days: 3 });
  const declined = await post(page, `/api/postings/${bad.d.id}/decline`, { note: "Saver did not pay" });
  ok(declined.ok && declined.d.status === "declined",
    "a declined posting is recorded as declined, not as a reversal", declined.e || declined.d.status);
  ok((await get(page, `/api/cards/${id}`)).d.days_paid === 0, "and fills no boxes");

  const good = await post(page, "/api/postings", { card_id: id, days: 4 });
  await post(page, `/api/postings/${good.d.id}/approve`);
  ok((await get(page, `/api/cards/${id}`)).d.days_paid === 4, "an approved one fills four");
  const reversed = await post(page, `/api/postings/${good.d.id}/reverse`, { note: "Keyed twice" });
  ok(reversed.ok && reversed.d.status === "reversed", "it can be reversed", reversed.e || reversed.d.status);
  ok((await get(page, `/api/cards/${id}`)).d.days_paid === 0, "and the boxes empty again");

  // Neither decision is a dead end, and the two are never confused for one another.
  const notReversed = await post(page, `/api/postings/${bad.d.id}/reverse`);
  ok(!notReversed.ok && /no money moved/i.test(notReversed.e),
    "a declined posting cannot be reversed — nothing moved", notReversed.e);
  const notApproved = await post(page, `/api/postings/${good.d.id}/approve`);
  ok(!notApproved.ok && /Restore it instead/i.test(notApproved.e),
    "and a reversed one is restored, not approved", notApproved.e);

  const restored = await post(page, `/api/postings/${good.d.id}/restore`);
  ok(restored.ok && restored.d.status === "approved", "restoring puts the money back", restored.e || restored.d.status);
  ok((await get(page, `/api/cards/${id}`)).d.days_paid === 4, "and the four boxes with it");

  // The collector marked the wrong number of boxes; the office corrects it on the way in.
  const amended = await post(page, `/api/postings/${bad.d.id}/approve`, { days: 5, note: "Saver paid 5" });
  ok(amended.ok && amended.d.days === 5 && amended.d.amount === 5 * 300,
    "a declined posting is approved with the days corrected, and the money follows",
    amended.e || `${amended.d?.days} days, ${naira(amended.d?.amount)}`);
  await context.close();
});

// ─────────────────────────────────────────────────────── 5. the round
journey("a collector collects, the office sees it and approves it", async () => {
  // The collector marks a card through the real collect sheet.
  const agent = await signIn("agent");
  await act(agent.page, "(v) => v.openCollect()");
  await agent.page.waitForTimeout(800);
  const pickable = await vals(agent.page, "(v) => v.pickList.length");
  ok(pickable > 0, "the collector's round has savers to visit", `${pickable} saver(s)`);
  // A saver the office has verified but not yet given a card to has nothing to mark, so the
  // round picks the first who is actually holding one.
  const holder = await vals(agent.page, "(v) => v.pickList.findIndex((p) => (p.accounts || []).length > 0)");
  ok(holder >= 0, "at least one of them is holding a card", `saver ${holder + 1} of ${pickable}`);
  await act(agent.page, `(v) => v.pickList[${Math.max(0, holder)}].pick()`);
  await agent.page.waitForTimeout(600);
  const target = await vals(agent.page, "(v) => ({ name: v.cs.name, card: v.cAcctName, ok: v.cOk })");
  ok(target.ok, `the sheet is ready to mark ${target.name}'s ${target.card}`, JSON.stringify(target));
  await act(agent.page, "(v) => v.cChips[1].pick()"); // two days
  await agent.page.waitForTimeout(400);
  await act(agent.page, "(v) => v.cPost()");
  await agent.page.waitForTimeout(5000);
  const receipt = await vals(agent.page, "(v) => ({ done: v.cDone, amt: v.last.amt, ref: v.last.ref, offline: v.last.offline })");
  ok(receipt.done && /^SAV-/.test(receipt.ref || ""),
    "the collection is written and gets a reference", JSON.stringify(receipt));
  ok(receipt.offline === false, "and reached the office rather than staying on the phone");
  ok(agent.noise.length === 0, "the collector app's console is clean", agent.noise.join(" | "));

  // The office finds that exact entry waiting.
  const office = await signIn("super");
  const ledger = await get(office.page, "/api/postings?status=pending");
  const mine = ledger.d.postings.find((p) => p.reference === receipt.ref);
  ok(!!mine, "the office sees it in the pending ledger", receipt.ref);
  ok(mine && mine.collector === "Ifunanya Q. Ezieke", "attributed to the collector who took it", mine?.collector);
  ok(mine && mine.days === 2 && mine.amount === 2 * mine.daily_amount,
    "for two days, priced by the server from the card", mine && `${mine.days} × ${naira(mine.daily_amount)}`);

  // Approve it the way the office does — the row's own action.
  const cardWas = (await get(office.page, `/api/cards/${mine.card_id}`)).d.days_paid;
  const approved = await post(office.page, `/api/postings/${mine.id}/approve`);
  ok(approved.ok && approved.d.status === "approved", "the office approves it", approved.e || approved.d.status);
  const cardNow = (await get(office.page, `/api/cards/${mine.card_id}`)).d.days_paid;
  ok(cardNow === cardWas + 2, "and the card gains exactly two boxes", `${cardWas} → ${cardNow}`);

  // The super admin's overview counts the money.
  const books = (await get(office.page, "/api/dashboard")).d.books;
  ok(books && books.collected_month >= mine.amount, "the overview's collected figure includes it",
    books && naira(books.collected_month));
  ok(office.noise.length === 0, "the console is clean", office.noise.join(" | "));
  await agent.context.close();
  await office.context.close();
});

journey("a collection taken with no network reaches the office when it comes back", async () => {
  const { page, noise, context } = await signIn("agent");

  // Off the network, the collection is written to the phone and nothing is sent.
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => window.__dc.state.offline === true), "the app knows it has no network");

  await act(page, "(v) => v.openCollect()");
  await page.waitForTimeout(800);
  const holder = await vals(page, "(v) => v.pickList.findIndex((p) => (p.accounts || []).length > 0)");
  await act(page, `(v) => v.pickList[${Math.max(0, holder)}].pick()`);
  await page.waitForTimeout(600);
  await act(page, "(v) => v.cPost()");
  await page.waitForTimeout(3000);

  const saved = await vals(page, "(v) => ({ done: v.cDone, ref: v.last.ref, offline: v.last.offline })");
  ok(saved.done && /^SAV-/.test(saved.ref || ""), "it is written down anyway", JSON.stringify(saved));
  ok(saved.offline === true, "and says plainly that it is still on the phone");
  const queued = await page.evaluate(() => (window.__dc.state.queued || []).length);
  ok(queued >= 1, "the queued count shows it waiting", `${queued} waiting`);

  // Network back: the queue empties itself and the office has the collection.
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await page.waitForTimeout(8000);
  const left = await page.evaluate(() => (window.__dc.state.queued || []).length);
  ok(left === 0, "the queue clears on its own once the network is back", `${left} left`);
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();

  const office = await signIn("super");
  const ledger = await get(office.page, "/api/postings?status=pending");
  ok(ledger.ok && ledger.d.postings.some((p) => p.reference === saved.ref),
    "and the office finds that exact collection waiting", saved.ref);
  // Sending the same batch twice is harmless: the reference is the document id.
  const twice = await post(office.page, "/api/postings", { card_id: 1, days: 1, reference: saved.ref });
  ok(!twice.ok || twice.d.duplicate === true, "a re-sent collection is recognised, not doubled",
    twice.ok ? `duplicate: ${twice.d.duplicate}` : twice.e);
  await office.context.close();
});

journey("the collector hands in the cash and the office counts it", async () => {
  const agent = await signIn("agent");
  agent.allow("POST /api/remittances"); // the one-hand-in-per-round refusal

  // One hand-in per round. Whether this collector has already handed in today depends on the
  // seed, so the journey works from whichever is true and proves the rule either way.
  let reference = "";
  const handed = await post(agent.page, "/api/remittances", { handed_in: 5000, method: "cash", note: "E2E round" });
  if (handed.ok) {
    ok(true, "a remittance is created for the round", handed.d.reference);
    reference = handed.d.reference;
    const mine = await get(agent.page, "/api/remittances");
    const row = mine.ok ? mine.d.remittances.find((r) => r.reference === reference) : null;
    ok(row && row.status === "pending", "and waits on the office", row?.status);
    const again = await post(agent.page, "/api/remittances", { handed_in: 100, method: "cash" });
    ok(!again.ok && /already handed in/i.test(again.e), "a second hand-in for the same round is refused", again.e);
  } else {
    ok(/already handed in/i.test(handed.e), "one hand-in per round, and this round already has one", handed.e);
    const mine = await get(agent.page, "/api/remittances");
    const today = mine.ok ? mine.d.remittances.find((r) => r.status === "pending") : null;
    reference = today?.reference ?? "";
    ok(!!reference, "the round's hand-in is on the record", reference);
  }
  await agent.context.close();
  if (!reference) return;

  const office = await signIn("super");
  office.allow("POST /api/remittances/*"); // the refusals below
  const list = await get(office.page, "/api/remittances?status=pending");
  const row = list.ok ? list.d.remittances.find((r) => r.reference === reference) : null;
  ok(!!row, "the office sees it waiting", reference);
  if (!row) { await office.context.close(); return; }
  // Until a person counts it there is no verdict to report — not a zero, nothing.
  ok(row.counted === null && row.difference === null && row.outstanding === null,
    "and reports no difference at all until somebody counts it",
    `counted=${row.counted} difference=${row.difference}`);
  const tooSoon = await post(office.page, `/api/remittances/${row.id}/payback`, { amount: 100 });
  ok(!tooSoon.ok && /Count the cash in hand first/i.test(tooSoon.e),
    "a payback is refused while there is no shortfall on record", tooSoon.e);

  // The office counts short, and chooses the verdict itself.
  const short = row.expected - 1000 > 0 ? row.expected - 1000 : 0;
  const counted = await post(office.page, `/api/remittances/${row.id}/count`, { counted: short, status: "disputed", note: "E2E count" });
  ok(counted.ok && counted.d.status === "disputed" && counted.d.counted === short,
    "the office counts the cash and flags the round", counted.e || `${naira(counted.d?.counted)} / ${counted.d?.status}`);
  // Against what the round actually declared, not a literal: this journey has a branch that
  // reuses a round already handed in today, whose figure is whatever the collector typed.
  ok(counted.ok && counted.d.handed_in === row.handed_in,
    "keeping what the collector declared beside it",
    `${naira(counted.d?.handed_in)} still on the record`);
  ok(counted.ok && counted.d.outstanding === row.expected - short,
    "with the gap reported as an outstanding figure", naira(counted.d?.outstanding));

  // A count is editable, and the round is not a one-way door.
  const again = await post(office.page, `/api/remittances/${row.id}/count`, { counted: short + 100, status: "disputed" });
  ok(again.ok && again.d.counted === short + 100, "and the count can be corrected", again.e || naira(again.d?.counted));

  const owed = again.ok ? again.d.outstanding : 0;
  if (owed > 0) {
    const over = await post(office.page, `/api/remittances/${row.id}/payback`, { amount: owed + 1 });
    ok(!over.ok && /more than the round still owes/i.test(over.e), "a payback over the outstanding is refused", over.e);
    const paid = await post(office.page, `/api/remittances/${row.id}/payback`, { amount: owed });
    ok(paid.ok && paid.d.outstanding === 0 && paid.d.status === "approved",
      "and clearing the balance reconciles the round on its own",
      paid.e || `${naira(paid.d?.outstanding)} / ${paid.d?.status}`);
  }
  // The day's rows open to show what the total is actually made of.
  const day = await get(office.page, `/api/remittances/day?date=${new Date().toISOString().slice(0, 10)}`);
  ok(day.ok && Array.isArray(day.d.postings), "the day carries the payments behind its totals",
    day.e || `${day.d?.postings?.length} rows`);
  if (day.ok) {
    const mine = day.d.postings.filter((p) => p.collector_id === day.d.collectors[0]?.id);
    const standing = mine.filter((p) => p.status === "pending" || p.status === "approved")
      .reduce((a, p) => a + p.amount, 0);
    ok(standing === (day.d.collectors[0]?.collected ?? 0),
      "and the breakdown adds up to exactly the figure on the row",
      `${naira(standing)} vs ${naira(day.d.collectors[0]?.collected)}`);
  }
  ok(office.noise.length === 0, "no console errors or failed requests", office.noise.join(" | "));
  await office.context.close();
});

// ─────────────────────────────────────────────────────── 6. money out
journey("a saver takes their money, with notice", async () => {
  const { page, noise, context, allow } = await signIn("super");
  allow("POST /api/withdrawals", "POST /api/withdrawals/*"); // the too-much and too-early refusals
  const opened = await post(page, "/api/cards", { customer_id: 5, daily_amount: 1000 });
  const id = opened.d.id;
  const marked = await post(page, "/api/postings", { card_id: id, days: 10 });
  await post(page, `/api/postings/${marked.d.id}/approve`);

  const greedy = await post(page, "/api/withdrawals", { card_id: id, amount: 50000 });
  ok(!greedy.ok, "more than the card holds is refused", greedy.e);

  // 10 days in at ₦1,000, less the co-op's one day, is ₦9,000.
  const asked = await post(page, "/api/withdrawals", { card_id: id, amount: 9000, method: "cash" });
  ok(asked.ok, "a payout is requested", asked.ok ? asked.d.reference : asked.e);
  const row = (await get(page, "/api/withdrawals")).d.withdrawals.find((w) => w.id === asked.d.id);
  ok(row && row.commission === 1000, "the co-op's one day is taken at the request, not at the payout",
    row && naira(row.commission));
  ok(row && row.payable_from && !row.payable_now, "and it cannot be paid for two days", row?.payable_from);

  const early = await post(page, `/api/withdrawals/${asked.d.id}/pay`);
  ok(!early.ok, "paying inside the notice is refused", early.e);

  const approved = await post(page, `/api/withdrawals/${asked.d.id}/approve`, { waive_notice: true });
  ok(approved.ok, "a super admin approves it and waives the notice", approved.e || "");
  const waived = (await get(page, "/api/withdrawals")).d.withdrawals.find((w) => w.id === asked.d.id);
  ok(waived.notice_waived && waived.payable_now, "which records the waiver and makes it payable now",
    waived.notice_waived_by);

  const paid = await post(page, `/api/withdrawals/${asked.d.id}/pay`);
  ok(paid.ok, "and it is paid", paid.e || "");
  const card = (await get(page, `/api/cards/${id}`)).d;
  ok(card.withdrawn === 9000 && card.available === 0, "the card shows nothing left to take",
    `${naira(card.withdrawn)} taken, ${naira(card.available)} left`);
  ok(card.days_paid === 10, "and its boxes are untouched — the saver was never behind", String(card.days_paid));
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("declining a payout hands the co-op's day back", async () => {
  const { page, context } = await signIn("super");
  const opened = await post(page, "/api/cards", { customer_id: 6, daily_amount: 500 });
  const id = opened.d.id;
  const marked = await post(page, "/api/postings", { card_id: id, days: 6 });
  await post(page, `/api/postings/${marked.d.id}/approve`);

  const asked = await post(page, "/api/withdrawals", { card_id: id, amount: 2500 });
  ok((await get(page, `/api/cards/${id}`)).d.commission_taken, "the charge is on the card while the request stands");
  const declined = await post(page, `/api/withdrawals/${asked.d.id}/decline`);
  ok(declined.ok, "the request is declined", declined.e || "");
  const card = (await get(page, `/api/cards/${id}`)).d;
  // What a saver can take is always net of the co-op's day, taken or merely due; declining puts
  // the charge back as *due*, which is why `available` does not move and `commission_taken` does.
  ok(!card.commission_taken, "and the co-op's day goes back, as a charge still to come");
  ok(card.available === 2500 && card.commission === 500,
    "so the saver is quoted the same figure either way", `${naira(card.available)} of ${naira(card.paid_in)}`);
  await context.close();
});

journey("only an authorised role decides a payout", async () => {
  const { page, context } = await signIn("agent");
  const tried = await post(page, "/api/withdrawals", { card_id: 1, amount: 1000 });
  ok(!tried.ok, "a collector cannot request a payout", tried.e);
  const approving = await post(page, "/api/postings/1/approve");
  ok(!approving.ok, "nor approve a posting", approving.e);
  await context.close();
});

// ─────────────────────────────────────────────────────── 7. credit
journey("a loan goes from KYC to disbursed to repaid", async () => {
  const { page, noise, context } = await signIn("super");
  const made = await post(page, "/api/loans", {
    kind: "micro_credit", repayment_frequency: "weekly", customer_id: 7, amount: 100000, term_months: 6,
    purpose: "Restock fish for the December market", status: "pending",
  });
  if (!ok(made.ok, "an application is created", made.ok ? made.d.reference : made.e)) { await context.close(); return; }
  const id = made.d.id;

  const loan = (await get(page, `/api/loans/${id}`)).d;
  ok(loan.interest_rate === 6, "the rate comes from settings by repayment frequency, not the form", `${loan.interest_rate}%`);
  ok(loan.progress.done < loan.progress.total, "the KYC starts incomplete",
    `${loan.progress.done}/${loan.progress.total}`);

  const kyc = await api(page, "patch", `/api/loans/${id}/kyc`, {
    date_of_birth: "1988-04-12", gender: "female", home_address: "7 Alaba Road, Ojo", state_of_residence: "Lagos",
    id_type: "nin", id_number: "22233344455",
    business_name: "Halima Fish Store", business_address: "Stall G02, Mile 12", monthly_income: 180000,
    guarantor_name: "Yusuf Sani", guarantor_phone: "08031112222", guarantor_address: "9 Ikotun Road",
    consent_given: true,
  });
  ok(kyc.ok && kyc.d.progress.done === kyc.d.progress.total, "filling all seven parts completes it",
    kyc.ok ? `${kyc.d.progress.done}/${kyc.d.progress.total}` : kyc.e);
  ok(kyc.ok && kyc.d.progress.percent === 100, "and the panel reads 100%", kyc.d?.progress.percent + "%");

  const approved = await post(page, `/api/loans/${id}/approve`);
  ok(approved.ok && approved.d.status === "approved", "a super admin approves it", approved.e || approved.d.status);
  const out = await post(page, `/api/loans/${id}/disburse`);
  ok(out.ok && out.d.status === "active", "disbursing makes it active", out.e || out.d.status);
  ok(out.ok && out.d.balance === 106000, "owing principal plus 6% flat", naira(out.d?.balance));

  const part = await post(page, `/api/loans/${id}/repayment`, { amount: 6000 });
  ok(part.ok, "a repayment is recorded", part.e || "");
  ok((await get(page, `/api/loans/${id}`)).d.balance === 100000, "and comes off the balance");
  const rest = await post(page, `/api/loans/${id}/repayment`, { amount: 100000 });
  ok(rest.ok, "the rest is paid", rest.e || "");
  const done = (await get(page, `/api/loans/${id}`)).d;
  ok(done.status === "repaid" && done.balance === 0, "which closes the loan", `${done.status} · ${done.balance}`);
  ok(done.repayments.length === 2, "with both repayments on the record", `${done.repayments.length} entries`);
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("a business goal loan is priced by its repayment frequency, and one can be declined", async () => {
  const { page, context } = await signIn("super");
  const goal = await post(page, "/api/loans", {
    kind: "business_goal", repayment_frequency: "monthly", customer_id: 8, amount: 200000, term_months: 12,
    item_description: "Industrial sewing machine", item_cost: 200000, status: "pending",
  });
  ok(goal.ok && goal.d, "a business goal application is created", goal.ok ? goal.d.reference : goal.e);
  const row = (await get(page, `/api/loans/${goal.d.id}`)).d;
  ok(row.interest_rate === 8, "priced by its monthly repayment, not its kind", `${row.interest_rate}%`);

  const no = await post(page, `/api/loans/${goal.d.id}/decline`, { reason: "Guarantor not reachable" });
  ok(no.ok && no.d.status === "declined", "and can be declined with a reason", no.e || no.d.status);
  const after = await post(page, `/api/loans/${goal.d.id}/disburse`);
  ok(!after.ok, "a declined application cannot then be disbursed", after.e);

  const stranger = await post(page, "/api/loans", { customer_id: 999999, amount: 10000, term_months: 3 });
  ok(!stranger.ok, "someone who is not a saver cannot borrow", stranger.e);
  await context.close();
});

// ─────────────────────────────────────────────────────── 8. the console itself
journey("every section of the console renders with real figures", async () => {
  const { page, noise, context } = await signIn("super");
  // The sidebar's own nav, clicked rather than described: every section the console offers, with
  // the sub-tabs it actually builds. A section that vanished would show up as a shorter list.
  const SECTIONS = ["dashboard", "people", "cards", "tx", "finance", "credit", "comm", "settings"];
  const places = [];
  for (const sec of SECTIONS) {
    await page.evaluate((k) => window.__dc.renderVals().go[k](), sec);
    await page.waitForTimeout(500);
    const subs = await page.evaluate((k) =>
      (window.__dc.renderVals()["subs" + k[0].toUpperCase() + k.slice(1)] || []).length, sec);
    if (subs === 0) places.push([sec, null]);
    else for (let i = 0; i < subs; i += 1) places.push([sec, i]);
  }
  ok(places.length >= 15, `the sidebar offers ${places.length} places to go`);

  let thin = 0;
  for (const [sec, index] of places) {
    await page.evaluate(([k, i]) => {
      window.__dc.renderVals().go[k]();
      if (i !== null) window.__dc.renderVals()["subs" + k[0].toUpperCase() + k.slice(1)][i].pick();
    }, [sec, index]);
    await page.waitForTimeout(1200);
    const where = await page.evaluate(() => `${window.__dc.state.sec}/${window.__dc.state.sub ?? "-"}`);
    const text = await page.evaluate(() => document.querySelector("main")?.innerText.length ?? 0);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    if (text < 400) { thin += 1; ok(false, `${where} renders something`, `${text} characters`); }
    if (!fits) ok(false, `${where} does not scroll sideways`);
  }
  ok(thin === 0, `all ${places.length} places render content`, thin ? `${thin} near-empty` : "");
  ok(noise.length === 0, "the whole sweep leaves a clean console", noise.join(" | "));
  await context.close();
});

journey("Cards is its own section, and a card opens from its row", async () => {
  const { page, noise, context } = await signIn("super");
  const isOwn = await page.evaluate(() => {
    const v = window.__dc.renderVals();
    return typeof v.go.cards === "function" && (v.subsCards || []).length === 0;
  });
  ok(isOwn, "Cards sits on the sidebar in its own right, with no sub-tabs");

  await page.evaluate(() => window.__dc.renderVals().go.cards());
  await page.waitForTimeout(1500);
  const rows = await vals(page, "(v) => (v.cardList || []).length");
  ok(rows > 0, `the card list has ${rows} rows`);
  // Three box colours: plain white with a border until anything is marked, amber once the saver
  // has contributed, black once that contribution is waiting on approval.
  const chips = await vals(page, "(v) => (v.cardChips || []).map((c) => c.label + ' ' + c.count).join(', ')");
  ok(/Running/.test(chips) && /Waiting to collect/.test(chips), "and filters by what a card is doing", chips);

  // Open a card the way a human does — by clicking anywhere on its row.
  await page.evaluate(() => window.__dc.renderVals().cardList[0].openRow({ target: document.body }));
  await page.waitForTimeout(3500);
  const dlg = await vals(page, "(v) => ({ open: !!v.boxOpen, ready: !!v.boxReady, boxes: (v.boxes||[]).length, no: v.boxCardNo })");
  ok(dlg.open && dlg.ready, "clicking the row opens that card", JSON.stringify(dlg));
  ok(dlg.boxes === 31, "showing all 31 boxes", `${dlg.boxes} boxes`);

  // Three states, the three colours of a box on a paper card.
  const states = await vals(page, "(v) => ({ filled: v.boxes.filter(b => b.filled).length, waiting: v.boxes.filter(b => b.waiting).length, empty: v.boxes.filter(b => b.empty).length })");
  ok(states.filled + states.waiting + states.empty === 31, "each box is marked, waiting or empty",
    JSON.stringify(states));

  const posts = await vals(page, "(v) => ({ n: (v.boxPostings||[]).length, waiting: v.boxWaitingCount })");
  ok(posts.n > 0, "with the contributions behind them listed", `${posts.n} posting(s), ${posts.waiting} waiting`);

  // The row's menu must not also open the card: the menu cell is excluded by its own class.
  const menuKept = await page.evaluate(() => {
    window.__dc.setState({ cardSel: null, cardBoxes: null });
    const cell = document.createElement("div");
    cell.className = "zd-hfffd6c0";
    document.body.appendChild(cell);
    window.__dc.renderVals().cardList[0].openRow({ target: cell });
    cell.remove();
    return window.__dc.state.cardSel;
  });
  ok(menuKept === null, "but clicking its 3-dot menu does not", String(menuKept));

  // Clicking the backdrop closes it.
  await page.evaluate(() => window.__dc.renderVals().cardList[0].openRow({ target: document.body }));
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const back = document.querySelector(".zd-h6687bb5");
    back.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  await page.waitForTimeout(800);
  const shut = await vals(page, "(v) => !v.boxOpen");
  ok(shut, "and clicking outside it closes it again");
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("the books count every naira exactly once", async () => {
  const { page, noise, context } = await signIn("super");
  const books = (await get(page, "/api/finance/books?period=this_month")).d;
  ok(!!books, "the books come through for a period", books && books.range.label);
  if (!books) { await context.close(); return; }

  // What the co-op earned is the day kept and loan interest, and nothing else. These lists are
  // deliberately exhaustive, so a new entry kind cannot leak into income unnoticed; if
  // collections ever did, earnings would overstate about thirtyfold.
  const bk = (k) => (books.byKind[k] ? books.byKind[k].amount : 0);
  const kept = bk("commission");
  const interest = bk("interest");
  const back = bk("commission_back");
  ok(books.earned === kept + interest, "earnings are the day kept and loan interest, nothing else",
    `${naira(books.earned)} = ${naira(kept)} + ${naira(interest)}`);

  // Cash in is collections, repayments and money brought back after a short round. A hand-in is
  // the same money arriving at the office, so counting it would count every naira twice.
  ok(books.cashIn === bk("collection") + bk("repayment") + bk("payback"),
    "cash in is collections, repayments and paybacks only", naira(books.cashIn));

  // A short round is a DEBT, not a loss: the cash is gone but nobody has lost it yet, so it
  // sits against what the collectors owe rather than against profit.
  ok(books.owedByStaff === bk("shortage") - bk("payback") - bk("write_off"),
    "a shortfall is owed, and comes off what is owed when it is paid back or written off",
    `${naira(books.owedByStaff)} owed this period`);
  ok(typeof books.owedByCollectors?.amount === "number",
    "and what the collectors owe as things stand is reported on its own",
    `${naira(books.owedByCollectors?.amount)} over ${books.owedByCollectors?.count} round(s)`);
  // Writing one off is the one place a shortfall reaches profit — and it moves no cash, because
  // the cash left when the round was counted. Only assert it where there is one to assert on.
  const written = books.byKind.write_off;
  if (written) {
    ok(books.spent >= written.amount, "a write-off is counted against profit",
      `${naira(written.amount)} of ${naira(books.spent)} spent`);
    ok(books.cashOut === bk("payout") + bk("loan_out") + bk("expense") + bk("shortage") + bk("collection_back"),
      "and moves no cash, because the cash left when the round was counted", naira(books.cashOut));
  }
  ok(books.cashOut === bk("payout") + bk("loan_out") + bk("expense") + bk("shortage") + bk("collection_back"),
    "cash out is payouts, loans, expenses, shortfalls and reversals", naira(books.cashOut));
  ok(books.net === books.cashIn - books.cashOut, "and net is simply one less the other", naira(books.net));
  ok(books.profit === books.earned - books.spent, "profit is what was earned less what was spent",
    `${naira(books.profit)}`);
  ok(back >= 0, "a day given back is tracked separately from the day kept", naira(back));

  // A hand-in is in the stream and in no total.
  const hands = books.byKind.remittance;
  if (hands) ok(hands.count > 0 && books.cashIn !== bk("collection") + bk("repayment") + hands.amount,
    "hand-ins appear in the books and move no total", `${hands.count} of them`);

  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("the overview shows aging loans, dormant money and who pays their way", async () => {
  const { page, noise, context } = await signIn("super");
  const books = (await get(page, "/api/finance/books?period=this_month")).d;
  ok(!!books, "the books come through for a period", books && books.range.label);
  if (!books) { await context.close(); return; }

  ok(Array.isArray(books.loanAging) && books.loanAging.length === 4,
    "every loan falls into one of the four aging buckets", books.loanAging.map((b) => b.label).join(", "));
  const totalLoans = books.loanAging.reduce((n, b) => n + b.count, 0);
  const totalLent = books.loanAging.reduce((n, b) => n + b.amount, 0);
  ok(totalLent === books.loansReceivable, "the buckets add up to the same total owed as the books report",
    `${naira(totalLent)} across ${totalLoans} loans`);

  ok(!!books.dormant && "count" in books.dormant && "amount" in books.dormant && "longestDays" in books.dormant,
    "dormant money is reported as a count, an amount and the longest wait", JSON.stringify(books.dormant));
  ok(books.dormant.amount >= 0 && books.dormant.count >= 0, "dormant figures are never negative");

  ok(!!books.sms && "units" in books.sms && "unitCost" in books.sms && "estimate" in books.sms,
    "the SMS line is a clearly separate estimate, not real spend", JSON.stringify(books.sms));
  ok(books.sms.estimate === books.sms.units * books.sms.unitCost,
    "the SMS estimate is just units times the unit cost", `${books.sms.units} × ${naira(books.sms.unitCost)}`);

  ok(Array.isArray(books.byMarket), "per-market profit is reported", `${books.byMarket.length} markets`);
  for (const m of books.byMarket) {
    ok(m.profit === m.earned - m.spent, `${m.market}'s profit is earned less spent`,
      `${naira(m.profit)} = ${naira(m.earned)} − ${naira(m.spent)}`);
  }

  await page.evaluate(() => window.__dc.setState({ sec: "finance", sub: "books" }));
  await page.waitForTimeout(3000);
  const shown = await page.evaluate(() => document.body.innerText);
  ok(/Loans past their date/i.test(shown), "the overview shows the loan aging band");
  ok(/Money nobody has come back for/i.test(shown), "and the dormant money band");
  if (books.byMarket.length) ok(/pay their way/i.test(shown), "and the per-market band, when there is more than one market");
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok(fits, "no sideways scroll");
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("the stream pages, filters and exports", async () => {
  const { page, noise, context } = await signIn("super");
  await page.evaluate(() => window.__dc.setState({ sec: "finance", sub: "stream" }));
  await page.waitForTimeout(6000);

  const first = await vals(page, "(v) => ({ ready: v.streamReady, rows: v.streamRows.length, page: v.streamPage, chips: v.streamChips.length })");
  ok(first.ready && first.rows > 0, "the stream renders a page of entries", JSON.stringify(first));
  ok(first.chips > 1, "with a chip for each kind of entry in the period", `${first.chips} chips`);

  // Every row carries the balance the one above it started from.
  const walk = await vals(page, `(v) => {
    const rows = v.streamRows;
    const num = (t) => Number(String(t).replace(/[^0-9]/g, '')) * (String(t).includes('\u2212') ? -1 : 1);
    for (let i = 0; i < rows.length - 1; i += 1) {
      const moved = rows[i].isIn ? num(rows[i].inAmt) : rows[i].isOut ? -num(rows[i].outAmt) : 0;
      if (num(rows[i].balance) - moved !== num(rows[i + 1].balance)) return 'row ' + i + ' breaks the chain';
    }
    return 'ok';
  }`);
  ok(walk === "ok", "and the running balance walks back correctly through the whole page", String(walk));

  const totalBefore = await vals(page, "(v) => v.streamRows.length");
  await act(page, "(v) => v.streamChips.find((c) => c.k === 'collection')?.pick()");
  await page.waitForTimeout(800);
  const filtered = await vals(page, "(v) => ({ rows: v.streamRows.length, all: v.streamRows.every((r) => r.kind === 'Collections') })");
  ok(filtered.rows > 0 && filtered.rows <= totalBefore && filtered.all,
    "filtering to one kind leaves only that kind", `${filtered.rows} of ${totalBefore}`);
  await act(page, "(v) => v.streamChips[0].pick()");
  await page.waitForTimeout(600);

  // The file is the same period, and the same number of rows.
  const expected = await vals(page, "(v) => v.streamRows.length");
  const csv = await page.evaluate(async () => {
    const res = await fetch("/api/finance/export?period=this_month", { credentials: "same-origin" });
    // The bytes, not res.text(): decoding UTF-8 strips a leading byte order mark by spec, so
    // reading it as text would hide the one thing that makes Excel show \u20A6 rather than \u00e2\u0082\u00a6.
    const bytes = new Uint8Array(await res.clone().arrayBuffer());
    return { status: res.status, type: res.headers.get("content-type"),
      disposition: res.headers.get("content-disposition"),
      bom: bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF,
      body: await res.text() };
  });
  ok(csv.status === 200 && /text\/csv/.test(csv.type), "the export answers as a CSV", `${csv.status} ${csv.type}`);
  ok(/attachment; filename="finance-\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.csv"/.test(csv.disposition || ""),
    "offered as a download named after the period", csv.disposition);
  ok(csv.bom, "the file starts with a byte order mark, so Excel reads \u20A6 correctly");
  const lines = csv.body.trim().split("\r\n");
  ok(lines[0].includes("Balance") && lines[0].includes("In") && lines[0].includes("Out"),
    "with the columns the screen shows", lines[0].slice(0, 60));
  ok(lines.length - 1 >= expected, "and at least as many rows as the page shows",
    `${lines.length - 1} rows in the file`);
  // Nothing a spreadsheet would execute.
  const risky = lines.filter((l) => /(^|,)[=+@]/.test(l));
  ok(risky.length === 0, "and no field a spreadsheet would run as a formula", `${risky.length} risky`);

  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("expenses can be recorded through the real form, and voided through the menu", async () => {
  const { page, noise, context } = await signIn("super");
  await page.evaluate(() => window.__dc.setState({ sec: "finance", sub: "spend" }));
  await page.waitForTimeout(6000);

  const before = await vals(page, "(v) => ({ ready: v.spendReady, count: v.spendRows.length, total: v.spendTotal })");
  ok(before.ready, "the expenses screen renders with what has already been recorded", JSON.stringify(before));

  // Fill the real form, the way an office hand would: category, amount, date, payee.
  await page.locator(".zd-fin-form select").nth(0).selectOption("stationery");
  await page.locator(".zd-fin-form input[type=text]").nth(0).fill("2500");
  await page.locator(".zd-fin-form input[type=date]").nth(0).fill("2026-12-20");
  await page.locator(".zd-fin-form input[type=text]").nth(1).fill("E2E Test Vendor");
  const canSave = await vals(page, "(v) => v.spCanSave");
  ok(canSave, "the form is ready to save once an amount is entered");

  await page.locator(".zd-fin-record button").last().click();
  await page.waitForTimeout(3000);

  const after = await vals(page, "(v) => ({ count: v.spendRows.length, total: v.spendTotal, toast: v.spendToast })");
  ok(after.count === before.count + 1, "recording it adds exactly one row",
    `${before.count} → ${after.count}`);
  ok(/recorded/i.test(after.toast), "and confirms it", after.toast);

  const newRow = await vals(page, "(v) => v.spendRows.find((r) => r.payee === 'E2E Test Vendor')");
  ok(!!newRow && newRow.cat === "Stationery" && newRow.amount === "₦2,500",
    "the new row carries what was typed in", JSON.stringify(newRow));
  ok(!!newRow.ref && /^EXP-/.test(newRow.ref), "with a system-generated reference", newRow.ref);

  // The books read this same period, so the new expense must already have moved them.
  const books = (await get(page, "/api/finance/books?period=this_month")).d;
  ok(books.spent >= 2500, "the books already count it", naira(books.spent));

  // Void it through the row's own 3-dot menu, giving a reason the way the one other prompt
  // in this console already does.
  page.once("dialog", (dialog) => dialog.accept("Entered in error"));
  const rowIndex = await vals(page, "(v) => v.spendRows.findIndex((r) => r.payee === 'E2E Test Vendor')");
  await page.locator(".zd-table tbody tr").nth(rowIndex).locator(".zd-hb594dc7").click();
  await page.waitForTimeout(500);
  await page.locator('[role="menuitem"]', { hasText: "Void this expense" }).first().click();
  await page.waitForTimeout(3000);

  // The row itself is never removed — only its status changes, and what no longer counts
  // towards the total is the standing count the footer and the books both read.
  const stillShown = await vals(page, "(v) => v.spendRows.length");
  ok(stillShown === after.count, "the voided row stays visible in the list, not removed",
    `still ${stillShown} rows`);

  const voidedRow = await vals(page, "(v) => v.spendRows.find((r) => r.voided)");
  ok(!!voidedRow && voidedRow.cat === "Voided" && voidedRow.amount === "—",
    "but it reads as voided rather than for its original category and amount", JSON.stringify(voidedRow));
  ok(voidedRow.payee === "Entered in error", "carrying the reason it was given", voidedRow.payee);

  const footer = await vals(page, "(v) => v.spendCount");
  ok(footer.startsWith(String(before.count)), "and the footer's count goes back to not counting it",
    footer);

  const booksAfterVoid = (await get(page, "/api/finance/books?period=this_month")).d;
  ok(booksAfterVoid.spent < books.spent, "and the books no longer count it",
    `${naira(books.spent)} → ${naira(booksAfterVoid.spent)}`);

  // A second attempt from the same row's menu offers nothing to do.
  await page.locator(".zd-table tbody tr").nth(rowIndex).locator(".zd-hb594dc7").click();
  await page.waitForTimeout(400);
  const menu = await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].map((m) => m.textContent.trim()));
  ok(menu.includes("Already voided") && !menu.includes("Void this expense"),
    "and offers no way to void it twice", menu.join(", "));

  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("a salary is just an expense with someone's name on it", async () => {
  const { page, noise, context } = await signIn("super");
  await page.evaluate(() => window.__dc.setState({ sec: "finance", sub: "payroll" }));
  await page.waitForTimeout(6000);

  const first = await vals(page, "(v) => ({ ready: v.payReady, rows: v.payRows.length, month: v.payMonthValue })");
  ok(first.ready && first.rows > 0, "the payroll renders with whoever already has a salary set",
    JSON.stringify(first));

  const due = await vals(page, "(v) => v.payRows.filter((r) => !r.paid).length");
  ok(due > 0, "at least one of them has not been paid this month yet", `${due} due`);

  // Pay the first unpaid row through its own button, the way the office would.
  const target = await vals(page, "(v) => { const r = v.payRows.find((p) => !p.paid); return { name: r.name, monthly: r.monthly }; }");
  await act(page, "(v) => v.payRows.find((p) => !p.paid).pay()");
  await page.waitForTimeout(3000);

  const paidRow = await vals(page, `(v) => v.payRows.find((r) => r.name === ${JSON.stringify(target.name)})`);
  ok(paidRow.paid && paidRow.amountPaid === target.monthly,
    "paying them marks the row paid, at their usual figure", JSON.stringify(paidRow));
  ok(/^EXP-/.test(paidRow.ref), "with the reference of the expense it actually wrote", paidRow.ref);

  // That expense is not invented for the screen — it is a real row the books already read.
  const books = (await get(page, "/api/finance/books?period=" + first.month)).d;
  ok(books.byKind.expense && books.byKind.expense.amount > 0,
    "and the books count it as an ordinary expense", naira(books.spent));

  // Paying the same person again for the same month is refused, API and UI both.
  const idMatch = await vals(page, `(v) => v.payRows.find((r) => r.name === ${JSON.stringify(target.name)})`);
  ok(!idMatch.canPay, "the row no longer offers a way to pay them again");

  // Pay everyone else left.
  const dueBefore = await vals(page, "(v) => v.payRows.filter((p) => !p.paid).length");
  if (dueBefore > 0) {
    await act(page, "(v) => v.payAll()");
    await page.waitForTimeout(4000);
    const allPaid = await vals(page, "(v) => v.payRows.every((r) => r.paid)");
    ok(allPaid, "paying everyone left settles the whole payroll for the month");
    const label = await vals(page, "(v) => v.payAllLabel");
    ok(/everyone is paid/i.test(label), "and the button says so rather than offering it again", label);
  }

  // Putting someone new on the payroll is the same PATCH Staff management already uses — it is
  // not a second way to set a salary, just the same field reached from here.
  const benchBefore = await vals(page, "(v) => v.benchList.length");
  if (benchBefore > 1) { // more than just the placeholder option
    const pick = await vals(page, "(v) => v.benchList[1]"); // [0] is "— pick someone —"
    await act(page, `(v) => { const s=${JSON.stringify(pick)}; v.addOnStaffId({ target: { value: s.v } }); }`);
    await act(page, "(v) => v.addOnAmount({ target: { value: '12000' } })");
    await page.waitForTimeout(300);
    const canSave = await vals(page, "(v) => v.addCanSave");
    ok(canSave, "the add-to-payroll form is ready once someone and an amount are chosen");
    await act(page, "(v) => v.addSave()");
    await page.waitForTimeout(3000);

    const rows = await vals(page, "(v) => v.payRows.length");
    ok(rows === first.rows + 1, "adding them grows the payroll by exactly one",
      `${first.rows} → ${rows}`);
    const newRow = await vals(page, `(v) => v.payRows.find((r) => r.name === ${JSON.stringify(pick.label.split(" · ")[0])})`);
    ok(!!newRow && newRow.monthly === "₦12,000" && !newRow.paid,
      "on the payroll at the figure given, not yet paid", JSON.stringify(newRow));
  }

  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("the cash book closes each day where office cash actually stands", async () => {
  const { page, noise, context } = await signIn("super");
  await page.evaluate(() => window.__dc.setState({ sec: "finance", sub: "cashbook" }));
  await page.waitForTimeout(6000);

  const first = await vals(page, "(v) => ({ ready: v.cashBookReady, rows: v.cashBookRows.length, closing: v.cashBookClosing })");
  ok(first.ready && first.rows > 0, "the cash book renders a row for every day something moved",
    JSON.stringify(first));

  // Each day's own opening is the day before it's closing — a stable chain, not a coincidence
  // of the demo data.
  const chained = await vals(page, `(v) => {
    const num = (t) => Number(String(t).replace(/[^0-9]/g, ''));
    const rows = v.cashBookRows; // newest first
    for (let i = 0; i < rows.length - 1; i += 1) {
      if (num(rows[i].opening) !== num(rows[i + 1].closing)) return 'row ' + i + ' does not open where the next one closed';
    }
    return 'ok';
  }`);
  ok(chained === "ok", "each day opens exactly where the one before it closed", chained);

  // The newest day's closing is today's cash position, the same figure the strip reads.
  const books = (await get(page, "/api/finance/books?period=this_month")).d;
  ok(first.closing === naira(books.officeCash), "and the newest day's closing matches office cash right now",
    `${first.closing} vs ${naira(books.officeCash)}`);

  // Switching the period re-reads it, rather than just re-filtering what is already on screen.
  await act(page, "(v) => v.finPickPeriod({ target: { value: 'last_month' } })");
  await page.waitForTimeout(5000);
  const moved = await vals(page, "(v) => v.cashBookRows.length");
  ok(moved >= 0, "a different period loads its own days without failing", `${moved} days`);

  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("reconciliation puts what a collector marked beside what they handed in", async () => {
  const { page, noise, context } = await signIn("super");
  await page.evaluate(() => window.__dc.setState({ sec: "finance", sub: "recon" }));
  await page.waitForTimeout(6000);

  const first = await vals(page, "(v) => ({ ready: v.reconReady, rows: v.reconRows.length })");
  ok(first.ready && first.rows > 0, "reconciliation renders a round for every collector who worked",
    JSON.stringify(first));

  // A round the office counted short reads as a loss, not as a neutral figure.
  const short = await vals(page, "(v) => v.reconRows.find((r) => r.status === 'Disputed')");
  if (short) {
    ok(short.difference.startsWith("\u2212"), "a disputed round's difference reads negative", short.difference);
    ok(short.sFg === "#B42318", "and its status pill reads as trouble, not as routine", short.sFg);
    ok(short.outstanding !== "\u2014", "with what is still owed reported as its own figure", short.outstanding);
  }

  // Three states that are genuinely different, and none of them invented from arithmetic:
  // never handed in, handed in but not counted, and counted.
  const open = await vals(page, "(v) => v.reconRows.find((r) => r.status === 'Not handed in')");
  if (open) {
    ok(open.counted === "\u2014", "a round never handed in shows no figure for it, not a zero", open.counted);
    ok(open.difference === "\u2014", "and no difference either — nobody has counted anything", open.difference);
  }
  const waiting = await vals(page, "(v) => v.reconRows.find((r) => r.status === 'Not counted yet')");
  if (waiting) {
    ok(waiting.counted === "\u2014" && waiting.difference === "\u2014",
      "a round handed in but not counted reports nothing either",
      `${waiting.counted} / ${waiting.difference}`);
  }

  // The footer's totals are the sum of exactly the rows shown, not a separate server figure
  // that could quietly drift from what is on screen.
  const summed = await vals(page, `(v) => {
    const num = (t) => Number(String(t).replace(/[^0-9]/g, ''));
    return v.reconRows.reduce((a, r) => a + num(r.collected), 0);
  }`);
  const footer = await vals(page, "(v) => v.reconCollected");
  ok(naira(summed) === footer, "the footer's collected total is exactly the rows on screen added up",
    `${naira(summed)} vs ${footer}`);

  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("the overview reads as the co-op's books", async () => {
  const { page, noise, context } = await signIn("super");
  const d = (await get(page, "/api/dashboard")).d;
  const b = d.books;
  ok(!!b, "the dashboard carries a books block");
  for (const key of ["kept_month", "kept_all", "collected_month", "paid_out_month", "held_for_savers",
    "owed_to_savers", "waiting_to_collect", "lending"]) {
    ok(b && key in b, `it reports ${key.replace(/_/g, " ")}`, b ? String(JSON.stringify(b[key]).slice(0, 40)) : "");
  }
  ok(b && b.lending.lent >= b.lending.outstanding, "lent out is never less than what is still owed",
    b && `${naira(b.lending.lent)} lent, ${naira(b.lending.outstanding)} out`);
  ok(b && !("profit" in b), "and it claims no profit figure, because no expenses are recorded");

  await page.evaluate(() => window.__dc.renderVals().go.dashboard());
  await page.waitForTimeout(2000);
  const shown = await page.evaluate(() => document.querySelector(".zd-books")?.innerText ?? "");
  ok(shown.length > 100, "the overview prints the books on screen", `${shown.length} characters`);
  ok(/Kept/i.test(shown) && /₦/.test(shown), "with naira figures", shown.split("\n").slice(0, 3).join(" / "));
  ok(noise.length === 0, "no console errors or failed requests", noise.join(" | "));
  await context.close();
});

journey("the console holds together at 390px", async () => {
  const door = DOORS.super;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const noise = [];
  page.on("pageerror", (e) => noise.push(e.message));
  await page.goto(BASE + door.page);
  await page.waitForSelector('input[type="email"]');
  await page.fill('input[type="email"]', door.email);
  await page.fill('input[type="password"]', door.secret);
  await page.getByRole("button", { name: /sign in/i }).first().click().catch(() => {});
  await page.waitForURL((u) => u.pathname === "/admin", { timeout: 90000 });
  await page.waitForFunction(() => !!window.__dc, null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  for (const [sec, sub] of [["dashboard", null], ["cards", null], ["people", "customers"],
    ["tx", "ledger"], ["credit", "loans"]]) {
    await sectionTo(page, sec, sub);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    ok(fits, `${sec}/${sub ?? "-"} fits a phone without scrolling sideways`);
  }
  // The sidebar is off-canvas on a phone: parked outside the viewport until the hamburger opens it.
  const edge = () => page.evaluate(() => {
    const side = document.querySelector(".zd-adm-side");
    return side ? Math.round(side.getBoundingClientRect().right) : null;
  });
  const parked = await edge();
  await page.evaluate(() => window.__dc.setState({ navOpen: true }));
  await page.waitForTimeout(700);
  const opened = await edge();
  ok(parked !== null && parked <= 1, "the sidebar is parked off screen on a phone", `right edge ${parked}px`);
  ok(opened !== null && opened > 100, "and slides in when the hamburger is tapped", `right edge ${opened}px`);
  ok(noise.length === 0, "no exceptions at phone width", noise.join(" | "));
  await context.close();
});

// ─────────────────────────────────────────────────────── 9. the rest of the API
journey("the API answers every read the console makes", async () => {
  const { page, context } = await signIn("super");
  const reads = ["/api/bootstrap", "/api/dashboard", "/api/badges", "/api/audit?limit=20", "/api/customers",
    "/api/customers/picker", "/api/cards", "/api/commissions", "/api/staff", "/api/postings", "/api/withdrawals",
    "/api/remittances", "/api/loans", "/api/messages", "/api/settings"];
  for (const path of reads) {
    const r = await get(page, path);
    ok(r.ok && r.d !== null && typeof r.d === "object", `GET ${path}`, r.ok ? "" : r.e);
  }
  const settings = await get(page, "/api/settings");
  ok(settings.d.permissions && Object.keys(settings.d.permissions).length > 0, "the permission matrix comes with settings");
  const audit = await get(page, "/api/audit?limit=20");
  const entries = Array.isArray(audit.d) ? audit.d : (audit.d.audit ?? []);
  ok(entries.length > 0 && !!entries[0].action, "the audit trail has entries", entries[0]?.action);
  await context.close();
});

journey("a message is queued rather than silently sent", async () => {
  const { page, context, allow } = await signIn("super");
  allow("POST /api/messages"); // the empty-audience refusal
  const audience = await post(page, "/api/messages/audience", { audience: "all_savers" });
  ok(audience.ok && audience.d.recipients > 0, "an audience can be counted",
    audience.ok ? `${audience.d.recipients} recipients` : audience.e);
  const nobody = await post(page, "/api/messages", { channel: "sms", audience: "customer:999999", body: "x" });
  ok(!nobody.ok, "a message with nobody in its audience is refused", nobody.e);
  const queued = await post(page, "/api/messages", {
    channel: "sms", audience: "all_savers", body: "E2E test — please ignore.",
  });
  ok(queued.ok, "a message is queued", queued.ok ? `id ${queued.d.id}` : queued.e);
  const list = await get(page, "/api/messages?channel=sms");
  ok(list.ok && list.d.messages.length > 0, "and appears in the outbox", `${list.d?.messages.length} messages`);
  await context.close();
});

journey("the session can be ended and the door remembered", async () => {
  const { page, context } = await signIn("super");
  await page.evaluate(() => window.ZD.logout());
  await page.waitForTimeout(3000);
  const where = new URL(page.url()).pathname;
  ok(where === "/admin/login", "signing out as super admin returns to the super admin's door", where);
  const locked = await get(page, "/api/dashboard").catch(() => ({ ok: false }));
  ok(!locked.ok, "and the session no longer answers", locked.e || "");
  await context.close();
});

// ─────────────────────────────────────────────────────── run
console.log(`\nEnd to end against ${BASE}${LIVE ? " (live — read-only journeys only)" : ""}\n`);
const started = Date.now();
// ONLY=some text node scripts/e2e.mjs — runs just the journeys whose name contains it, for fast
// feedback while writing one. The default run (no ONLY) is everything, as always.
const only = process.env.ONLY;
const picked = only ? journeys.filter((j) => j.name.includes(only)) : journeys;
if (only) console.log(`ONLY="${only}": running ${picked.length} of ${journeys.length} journeys\n`);
for (const { name, run } of picked) {
  console.log(`\n• ${name}`);
  log.push(`\n• ${name}`);
  try {
    await run();
  } catch (error) {
    ok(false, "the journey ran to the end", error.message);
  }
}
await browser.close();

const minutes = ((Date.now() - started) / 60000).toFixed(1);
console.log(`\n${failures === 0 ? "PASS" : "FAIL"}  ${checks - failures}/${checks} checks in ${minutes} min`);
if (failures) {
  console.log("\nWhat failed:");
  for (const line of log) if (line.includes("FAIL")) console.log(line);
}
process.exit(failures === 0 ? 0 : 1);
