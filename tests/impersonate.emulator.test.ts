import { beforeAll, describe, expect, it, vi } from "vitest";
import { Browser } from "./browser";
import { db } from "@/lib/server/db";
import { seed } from "@/scripts/seed-data";
import { POST as startRoute } from "@/app/api/impersonate/[id]/start/route";
import { POST as stopRoute } from "@/app/api/impersonate/stop/route";

// Viewing a collector's app, read-only. The point of this file is the refusals: a guard
// nobody has tested is a guess. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const IFUNANYA = 3; // collector
const NICEZ = 4; // another collector
const ADMIN = 2;

// The start/stop routes set cookies, so they live outside the dispatch table.
const callStart = (who: Browser, id: number) =>
  who.route(startRoute as never, "POST", `/api/impersonate/${id}/start`, undefined, { id: String(id) });
const callStop = (who: Browser) => who.route(stopRoute as never, "POST", "/api/impersonate/stop");

const auditActions = async () =>
  (await db().collection("audit_log").get()).docs
    .map((d) => d.data())
    .filter((a) => String(a.action).startsWith("impersonate."));

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
});

describe("who may view someone else's app", () => {
  it("lets a super admin in, and the session genuinely becomes that collector", async () => {
    const office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
    const opened = await callStart(office, IFUNANYA);
    expect(opened.status).toBe(200);

    // No second code path: the ordinary collector endpoints now answer, scoped to that round.
    const today = await office.get("/collector/today");
    expect(today.status).toBe(200);
    expect(today.data.collector.id).toBe(IFUNANYA);
    // Saver reads are scoped to that collector's own round, by the filter that was always
    // there — no second code path had to learn about any of this.
    const savers = await office.get("/customers");
    expect(savers.status).toBe(200);
    expect(savers.data.customers.every((c: { collector_id: number }) => c.collector_id === IFUNANYA)).toBe(true);
    // And an admin-only endpoint is shut to them, because they really are a collector now.
    expect((await office.get("/withdrawals")).status).toBe(403);
  });

  it("refuses a plain admin", async () => {
    const admin = await Browser.signIn("admin@businessgrowers.local", "admin12345", "admin");
    const no = await callStart(admin, IFUNANYA);
    expect(no.status).toBe(403);
  });

  it("refuses a target who is not a collector", async () => {
    const office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
    const no = await callStart(office, ADMIN);
    expect(no.status).toBe(400);
    expect(no.error).toMatch(/Only a collector's app/i);
  });

  it("refuses nesting, so the way back stays unambiguous", async () => {
    const office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
    expect((await callStart(office, IFUNANYA)).status).toBe(200);
    const nested = await callStart(office, NICEZ);
    expect(nested.status).not.toBe(200);
  });

  it("says plainly that a suspended account has no app, rather than dumping them at a login", async () => {
    await db().collection("staff").doc(String(NICEZ)).update({ status: "suspended" });
    const office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
    const no = await callStart(office, NICEZ);
    expect(no.status).toBe(409);
    expect(no.error).toMatch(/suspended/i);
    await db().collection("staff").doc(String(NICEZ)).update({ status: "active" });
  });
});

describe("the view is read-only, and that is one rule in one place", () => {
  it("refuses every write, naming who is being viewed", async () => {
    const office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
    expect((await callStart(office, IFUNANYA)).status).toBe(200);

    // Writes a collector would ordinarily be allowed to make.
    const posted = await office.post("/postings", { card_id: 1, days: 1 });
    expect(posted.status).toBe(403);
    expect(posted.error).toMatch(/Leave the view to make changes/);
    expect((await office.post("/remittances", { handed_in: 100 })).status).toBe(403);
    expect((await office.post("/customers", { full_name: "X", phone: "08030000000" })).status).toBe(403);
  });

  it("still lets them leave, because leaving is itself a write", async () => {
    const office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
    expect((await callStart(office, IFUNANYA)).status).toBe(200);

    const left = await callStop(office);
    expect(left.status).toBe(200);
    // Back as themselves: the admin console answers again.
    expect((await office.get("/customers")).status).toBe(200);
  });

  it("refuses to leave a view nobody is in", async () => {
    const office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
    const no = await callStop(office);
    expect(no.status).toBe(400);
  });
});

describe("the trail", () => {
  it("names both people at both ends", async () => {
    const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
    await fetch(`${base}/databases/(default)/documents/audit_log`, { method: "DELETE" });

    const office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
    await callStart(office, IFUNANYA);
    await callStop(office);

    const rows = await auditActions();
    const started = rows.find((a) => a.action === "impersonate.start");
    const stopped = rows.find((a) => a.action === "impersonate.stop");
    expect(started?.details).toMatchObject({ viewer: "Admin Super", viewed: "Ifunanya Q. Ezieke" });
    expect(stopped?.details).toMatchObject({ viewer: "Admin Super", viewed: "Ifunanya Q. Ezieke" });
  });
});
