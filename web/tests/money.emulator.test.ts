import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST as loginAdmin } from "@/app/api/login/admin/route";
import { POST as loginCollector } from "@/app/api/login/collector/route";
import { GET as session } from "@/app/api/session/route";
import { dispatch } from "@/lib/server/api/routes";
import { db } from "@/lib/server/db";
import { addMonths, today } from "@/lib/server/time";
import { seed } from "@/scripts/seed-data";

// The money rules of context.md, driven through the API against the emulator.
// Needs `npm run emulator`. Seeded once; every test opens the accounts it needs.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const SAVER = 3; // active, on collector 3's round
const OTHER_SAVER = 2; // active, on another round

type Handler = (request: NextRequest) => Promise<Response>;

class Browser {
  cookies = new Map<string, string>();
  csrf = "";

  private async send(handler: Handler, method: string, url: string, body?: unknown) {
    const headers = new Headers({ cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ") });
    if (method !== "GET") {
      headers.set("content-type", "application/json");
      headers.set("x-csrf-token", this.csrf);
    }
    const request = new NextRequest(`http://localhost${url}`, {
      method,
      headers,
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
    });
    const response = (await handler(request)) as Response & {
      cookies?: { getAll(): { name: string; value: string }[] };
    };
    for (const { name, value } of response.cookies?.getAll() ?? []) this.cookies.set(name, value);
    const json = await response.json();
    if (json.data?.csrf) this.csrf = json.data.csrf;
    return { status: response.status, ...json };
  }

  api(method: string, path: string, body?: unknown) {
    const segments = path.split("?")[0].slice(1).split("/");
    return this.send(async (request) => (await dispatch(request, segments))!, method, `/api${path}`, body);
  }
  get = (path: string) => this.api("GET", path);
  post = (path: string, body?: unknown) => this.api("POST", path, body);

  static async signIn(email: string, secret: string, collector = false) {
    const browser = new Browser();
    await browser.send(session as Handler, "GET", "/api/session");
    const result = await browser.send(
      (collector ? loginCollector : loginAdmin) as Handler,
      "POST",
      "/api/login",
      collector ? { email, pin: secret } : { email, password: secret },
    );
    expect(result.status).toBe(200);
    return browser;
  }
}

let office: Browser;
let agent: Browser;

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
  office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
  agent = await Browser.signIn("ifunanya@businessgrowers.local", "1234", true);
});

const doc = async (collection: string, id: string | number) =>
  (await db().collection(collection).doc(String(id)).get()).data()!;
const balance = async (accountId: number) => (await doc("accounts", accountId)).balance as number;

async function open(product: string, extra: Record<string, unknown> = {}): Promise<number> {
  const result = await office.post("/accounts", { product, customer_id: SAVER, ...extra });
  expect(result).toMatchObject({ status: 201 });
  return result.data.id;
}

/** Records a collection and approves it. */
async function payIn(accountId: number, amount: number): Promise<number> {
  const posted = await office.post("/postings", { account_id: accountId, amount });
  expect(posted.status).toBe(201);
  expect((await office.post(`/postings/${posted.data.id}/approve`)).status).toBe(200);
  return posted.data.id;
}

async function approvedWithdrawal(accountId: number, amount: number): Promise<number> {
  const asked = await office.post("/withdrawals", { account_id: accountId, amount, allow_early: true });
  expect(asked.status).toBe(201);
  expect((await office.post(`/withdrawals/${asked.data.id}/approve`)).status).toBe(200);
  return asked.data.id;
}

const noticeServed = (withdrawalId: number) =>
  db().collection("withdrawals").doc(String(withdrawalId)).update({ payableFrom: "2000-01-01 00:00:00" });

describe("postings", () => {
  it("move the balance only when approved, and a reversal moves it back", async () => {
    const account = await open("individual_savings");
    const posted = await office.post("/postings", { account_id: account, amount: 5000 });
    expect(await balance(account)).toBe(0);

    await office.post(`/postings/${posted.data.id}/approve`);
    expect(await balance(account)).toBe(5000);
    await office.post(`/postings/${posted.data.id}/approve`);
    expect(await balance(account)).toBe(5000);

    await office.post(`/postings/${posted.data.id}/reverse`, { note: "typed twice" });
    expect(await balance(account)).toBe(0);
    expect(await doc("postings", posted.data.reference)).toMatchObject({ status: "reversed", amount: 5000 });
    expect((await office.post(`/postings/${posted.data.id}/approve`)).status).toBe(409);
  });

  it("two approvals landing together both count", async () => {
    const account = await open("individual_savings");
    const first = await office.post("/postings", { account_id: account, amount: 1000 });
    const second = await office.post("/postings", { account_id: account, amount: 2000 });
    await Promise.all([
      office.post(`/postings/${first.data.id}/approve`),
      office.post(`/postings/${second.data.id}/approve`),
    ]);
    expect(await balance(account)).toBe(3000);
  });

  it("an offline posting synced twice posts once", async () => {
    const account = await open("individual_savings", { collector_id: 3 });
    const queued = { reference: "SAV-261209-TWICE001", account_id: account, amount: 700, posted_at: new Date().toISOString() };

    const first = await agent.post("/sync", { postings: [queued] });
    const second = await agent.post("/sync", { postings: [queued, { account_id: 999999, amount: 1 }] });
    expect(first.data.accepted).toHaveLength(1);
    expect(second.data).toMatchObject({ accepted: [], duplicates: [queued.reference] });
    expect(second.data.failed).toHaveLength(1);

    const stored = await db().collection("postings").where("accountId", "==", account).get();
    expect(stored.size).toBe(1);
  });
});

describe("withdrawals", () => {
  it("cannot be paid before 48 hours, and then pays with nothing deducted", async () => {
    const account = await open("individual_savings");
    await payIn(account, 10000);
    const id = await approvedWithdrawal(account, 10000);

    const early = await office.post(`/withdrawals/${id}/pay`);
    expect(early.status).toBe(409);
    expect(early.error).toContain("48 hours");
    expect(await balance(account)).toBe(10000);

    const stored = await doc("withdrawals", id);
    const hours = (Date.parse(stored.payableFrom.replace(" ", "T")) - Date.parse(stored.noticeAt.replace(" ", "T"))) / 3_600_000;
    expect(hours).toBe(48);

    await noticeServed(id);
    expect((await office.post(`/withdrawals/${id}/pay`)).data).toMatchObject({ amount: 10000, payout: 10000 });
    expect(await balance(account)).toBe(0);
  });

  it("two payouts at once cannot overdraw the account", async () => {
    const account = await open("individual_savings");
    await payIn(account, 8000);
    const ids = [await approvedWithdrawal(account, 6000), await approvedWithdrawal(account, 6000)];
    await Promise.all(ids.map(noticeServed));

    const results = await Promise.all(ids.map((id) => office.post(`/withdrawals/${id}/pay`)));
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await balance(account)).toBe(2000);
  });

  it("the same payout sent twice at once leaves once", async () => {
    const account = await open("individual_savings");
    await payIn(account, 8000);
    const id = await approvedWithdrawal(account, 3000);
    await noticeServed(id);
    await Promise.all([office.post(`/withdrawals/${id}/pay`), office.post(`/withdrawals/${id}/pay`)]);
    expect(await balance(account)).toBe(5000);
  });
});

describe("interest", () => {
  it("is not paid when a term is broken early, and nothing is charged", async () => {
    const account = await open("fixed_deposit", { term_months: 12 });
    await payIn(account, 100000);

    expect((await office.post(`/accounts/${account}/close`)).status).toBe(409);
    const closed = await office.post(`/accounts/${account}/close`, { allow_early: true });
    expect(closed.data).toMatchObject({ amount: 100000, interest: 0, payout: 100000, early: true });
    expect(Date.parse(closed.data.payable_from.replace(" ", "T"))).toBeGreaterThan(Date.now() + 40 * 3_600_000);
  });

  it("is flat for the whole term, paid at maturity with no notice", async () => {
    const account = await open("fixed_deposit", { term_months: 12, opened_on: addMonths(today(), -13) });
    await payIn(account, 100000);
    const closed = await office.post(`/accounts/${account}/close`);
    expect(closed.data).toMatchObject({ amount: 100000, interest: 15000, payout: 115000, early: false });

    await office.post(`/withdrawals/${closed.data.withdrawal_id}/approve`);
    expect((await office.post(`/withdrawals/${closed.data.withdrawal_id}/pay`)).status).toBe(200);
    expect(await doc("accounts", account)).toMatchObject({ balance: 0, interestPaid: 15000 });
  });

  it("carries into a rollover with no fee", async () => {
    const account = await open("fixed_savings", { term_months: 6, opened_on: addMonths(today(), -7) });
    await payIn(account, 50000);
    const rolled = await office.post(`/accounts/${account}/roll-over`);
    expect(rolled.data).toMatchObject({ carried: 51000, interest: 1000 });
    expect(await balance(rolled.data.account_id)).toBe(51000);
    expect(await doc("accounts", account)).toMatchObject({ status: "rolled_over" });
  });

  it("keeps the rate agreed at opening when the catalogue changes", async () => {
    const account = await open("fixed_deposit", { term_months: 6 });
    const product = db().collection("products").doc("6");
    const terms = (await product.get()).data()!.terms;
    await product.update({ terms: terms.map((t: object) => ({ ...t, ratePct: 99 })) });
    try {
      expect((await doc("accounts", account)).ratePct).toBe(6);
      expect((await office.get(`/accounts/${account}`)).data.rate_pct).toBe(6);
    } finally {
      await product.update({ terms });
    }
  });

  it("cannot be edited through the API", async () => {
    const account = await open("fixed_deposit", { term_months: 6 });
    await office.api("PATCH", `/accounts/${account}`, { rate_pct: 50, term_months: 12, note: "x" });
    await office.api("PATCH", "/products/6", { rate_pct: 50, terms: [] });
    expect(await doc("accounts", account)).toMatchObject({ ratePct: 6, termMonths: 6 });
    expect((await doc("products", 6)).terms).toHaveLength(2);
  });
});

describe("cash hand-in", () => {
  it("adds up the round itself, once per day", async () => {
    // The demo data may already hold today's hand-in.
    await db().collection("remittances").doc(`3_${today()}`).delete();
    const round = (await agent.get("/collector/today")).data.round.collected;
    const first = await agent.post("/remittances", { handed_in: 100, expected: 1 });
    expect(first.data).toMatchObject({ expected: round, handed_in: 100 });
    expect((await agent.post("/remittances", { handed_in: 100 })).status).toBe(409);
  });
});

describe("what a collector may not do", () => {
  it("open accounts, approve money or read office lists", async () => {
    for (const [method, path] of [
      ["POST", "/accounts"],
      ["POST", "/baskets"],
      ["POST", "/postings/1/approve"],
      ["POST", "/withdrawals/1/pay"],
      ["GET", "/withdrawals"],
      ["GET", "/loans"],
      ["GET", "/messages"],
    ]) {
      expect((await agent.api(method, path, {})).status, `${method} ${path}`).toBe(403);
    }
  });

  it("see another round's savers", async () => {
    expect((await agent.get(`/customers/${OTHER_SAVER}`)).status).toBe(403);
    const mine = (await agent.get("/customers?collector_id=5")).data.customers;
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((c: { collector_id: number }) => c.collector_id === 3)).toBe(true);
    expect((await agent.get(`/customers/${SAVER}`)).data.kyc).toBeNull();
  });

  it("add a saver who is anything but pending", async () => {
    const added = await agent.post("/customers", { full_name: "New Trader", phone: "08030000999", status: "active" });
    expect(added.status).toBe(201);
    expect((await doc("customers", added.data.id)).status).toBe("pending");
  });
});
