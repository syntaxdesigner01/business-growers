import { beforeAll, describe, expect, it, vi } from "vitest";
import { Browser } from "./browser";
import { db } from "@/lib/server/db";
import { today } from "@/lib/server/time";
import { seed } from "@/scripts/seed-data";

// The money rules of docs/context.md, driven through the API against the emulator — the same
// way the screens will. Needs `npm run emulator`. Seeded once; every test opens its own cards.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const SAVER = 2; // active, on collector 4's round
const COLLECTOR_SAVER = 3; // active, on collector 3's round
const OTHER_SAVER = 10; // active, on another round
const DAILY = 1000;

let office: Browser;
let agent: Browser;

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
  office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
  agent = await Browser.signIn("ifunanya@businessgrowers.local", "Collect0r!", true);
});

const doc = async (collection: string, id: string | number) =>
  (await db().collection(collection).doc(String(id)).get()).data()!;
const card = async (id: number) => doc("cards", id);
const noticeServed = (withdrawalId: number) =>
  db().collection("withdrawals").doc(String(withdrawalId)).update({ payableFrom: "2000-01-01 00:00:00" });

async function openCard(customerId = SAVER, dailyAmount = DAILY, extra: Record<string, unknown> = {}) {
  const result = await office.post("/cards", { customer_id: customerId, daily_amount: dailyAmount, ...extra });
  expect(result).toMatchObject({ status: 201 });
  return result.data.id as number;
}

/** Marks `days` and approves them. */
async function payIn(cardId: number, days: number) {
  const posted = await office.post("/postings", { card_id: cardId, days });
  expect(posted.status).toBe(201);
  const pending = await db().collection("postings").where("cardId", "==", cardId).where("status", "==", "pending").get();
  for (const row of pending.docs) expect((await office.post(`/postings/${row.data().id}/approve`)).status).toBe(200);
  return posted.data;
}

async function approvedWithdrawal(cardId: number, amount: number, waive = false) {
  const asked = await office.post("/withdrawals", { card_id: cardId, amount });
  expect(asked.status).toBe(201);
  expect((await office.post(`/withdrawals/${asked.data.id}/approve`, { waive_notice: waive })).status).toBe(200);
  return asked.data.id as number;
}

describe("opening a card", () => {
  it("refuses less than the smallest daily amount", async () => {
    const tooSmall = await office.post("/cards", { customer_id: SAVER, daily_amount: 150 });
    expect(tooSmall.status).toBe(400);
    expect(tooSmall.error).toContain("₦200");
  });

  it("fixes the daily amount for the card's life", async () => {
    const id = await openCard();
    await office.api("PATCH", `/cards/${id}`, { daily_amount: 50, note: "changed" });
    expect(await card(id)).toMatchObject({ dailyAmount: DAILY, note: "changed" });
  });
});

describe("postings", () => {
  it("fill boxes only when approved, and a reversal empties them again", async () => {
    const id = await openCard();
    const posted = await office.post("/postings", { card_id: id, days: 5 });
    expect(posted.data).toMatchObject({ days: 5, spill: 0 });
    expect((await card(id)).daysPaid).toBe(0);

    await office.post(`/postings/${posted.data.id}/approve`);
    expect((await card(id)).daysPaid).toBe(5);
    await office.post(`/postings/${posted.data.id}/approve`);
    expect((await card(id)).daysPaid).toBe(5);

    await office.post(`/postings/${posted.data.id}/reverse`, { note: "counted twice" });
    expect((await card(id)).daysPaid).toBe(0);
    expect(await doc("postings", posted.data.reference)).toMatchObject({ status: "reversed", days: 5, amount: 5000 });
    expect((await office.post(`/postings/${posted.data.id}/approve`)).status).toBe(409);
  });

  it("works the amount out from the days, never from the request", async () => {
    const id = await openCard(SAVER, 500);
    const posted = await office.post("/postings", { card_id: id, days: 3, amount: 999_999 });
    expect(await doc("postings", posted.data.reference)).toMatchObject({ days: 3, amount: 1500, dailyAmount: 500 });
  });

  it("refuses a collection that does not say how many days", async () => {
    const id = await openCard();
    expect((await office.post("/postings", { card_id: id, amount: 5000 })).status).toBe(400);
  });

  it("two approvals landing together both count", async () => {
    const id = await openCard();
    const first = await office.post("/postings", { card_id: id, days: 2 });
    const second = await office.post("/postings", { card_id: id, days: 3 });
    await Promise.all([
      office.post(`/postings/${first.data.id}/approve`),
      office.post(`/postings/${second.data.id}/approve`),
    ]);
    expect((await card(id)).daysPaid).toBe(5);
  });

  it("an offline collection synced twice marks once", async () => {
    const id = await openCard(COLLECTOR_SAVER);
    const queued = { reference: "SAV-261209-TWICE001", card_id: id, days: 4, posted_at: new Date().toISOString() };

    const first = await agent.post("/sync", { postings: [queued] });
    const second = await agent.post("/sync", { postings: [queued, { card_id: 999_999, days: 1 }] });
    expect(first.data.accepted).toHaveLength(1);
    expect(second.data).toMatchObject({ accepted: [], duplicates: [queued.reference] });
    expect(second.data.failed).toHaveLength(1);

    expect((await db().collection("postings").where("cardId", "==", id).get()).size).toBe(1);
  });

  it("turns an older app's queue away by name", async () => {
    const id = await openCard(COLLECTOR_SAVER);
    const stale = { reference: "SAV-261209-OLD00001", account_id: id, amount: 1000 };
    const sent = await agent.post("/sync", { postings: [stale] });
    expect(sent.data.failed[0].error).toContain("older version");
    expect((await db().collection("postings").where("cardId", "==", id).get()).size).toBe(0);
  });
});

describe("filling the last box", () => {
  it("keeps one day, leaves thirty payable and opens the next card", async () => {
    const id = await openCard();
    await payIn(id, 30);
    expect((await db().collection("commissions").doc(String(id)).get()).exists).toBe(false);

    await payIn(id, 1);
    const done = await card(id);
    expect(done).toMatchObject({ status: "completed", daysPaid: 31, commissionAmount: DAILY });
    expect(await doc("commissions", id)).toMatchObject({ amount: DAILY, reason: "cycle_complete" });

    const next = await card(done.rolledToCardId);
    expect(next).toMatchObject({ daysPaid: 0, dailyAmount: DAILY, status: "active", rolledFromCardId: id });

    const shown = await office.get(`/cards/${id}`);
    expect(shown.data).toMatchObject({ days_paid: 31, days_left: 0, available: 30_000, commission: DAILY });
  });

  it("spills a payment that runs past the last box", async () => {
    const id = await openCard();
    await payIn(id, 29);
    const posted = await office.post("/postings", { card_id: id, days: 5 });
    expect(posted.data).toMatchObject({ days: 2, spill: 3 });

    const spilled = await doc("postings", `${posted.data.reference}~2`);
    expect(spilled.cardId).not.toBe(id);
    expect(spilled.days).toBe(3);
  });
});

describe("the box strip", () => {
  it("shows every box, filled, pending or empty", async () => {
    const id = await openCard();
    await payIn(id, 4);
    await office.post("/postings", { card_id: id, days: 2 }); // left pending

    const strip = (await office.get(`/cards/${id}/boxes`)).data.boxes;
    expect(strip).toHaveLength(31);
    expect(strip.slice(0, 4).every((b: { status: string }) => b.status === "filled")).toBe(true);
    expect(strip.slice(4, 6).every((b: { status: string }) => b.status === "pending")).toBe(true);
    expect(strip[6]).toMatchObject({ box: 7, status: "empty", posting_id: null });
  });
});

describe("withdrawals", () => {
  it("cannot be paid before the notice is up, and keeps the co-op's day", async () => {
    const id = await openCard();
    await payIn(id, 10);
    const withdrawalId = await approvedWithdrawal(id, 9000);

    const early = await office.post(`/withdrawals/${withdrawalId}/pay`);
    expect(early.status).toBe(409);
    expect(early.error).toContain("notice is not up");

    const stored = await doc("withdrawals", withdrawalId);
    const hours = (Date.parse(stored.payableFrom.replace(" ", "T")) - Date.parse(stored.noticeAt.replace(" ", "T"))) / 3_600_000;
    expect(hours).toBe(48); // two days
    expect(stored.commissionAmount).toBe(DAILY);

    await noticeServed(withdrawalId);
    expect((await office.post(`/withdrawals/${withdrawalId}/pay`)).status).toBe(200);
    expect(await card(id)).toMatchObject({ withdrawnAmount: 9000, status: "closed" });
  });

  it("will not hand over the day the co-op keeps", async () => {
    const id = await openCard();
    await payIn(id, 3);
    const tooMuch = await office.post("/withdrawals", { card_id: id, amount: 3000 });
    expect(tooMuch.status).toBe(400);
    expect(tooMuch.error).toContain("₦2,000");
  });

  it("lets a super admin waive the notice", async () => {
    const id = await openCard();
    await payIn(id, 6);
    const withdrawalId = await approvedWithdrawal(id, 5000, true);
    expect((await office.post(`/withdrawals/${withdrawalId}/pay`)).status).toBe(200);
    expect(await doc("withdrawals", withdrawalId)).toMatchObject({ noticeWaivedBy: 1 });
  });

  it("leaves a part-withdrawn card running", async () => {
    const id = await openCard();
    await payIn(id, 10);
    const withdrawalId = await approvedWithdrawal(id, 4000, true);
    await office.post(`/withdrawals/${withdrawalId}/pay`);
    expect(await card(id)).toMatchObject({ status: "active", daysPaid: 10, withdrawnAmount: 4000 });

    await payIn(id, 5);
    expect((await office.get(`/cards/${id}`)).data).toMatchObject({ days_paid: 15, available: 10_000 });
  });

  it("the same payout sent twice at once leaves once", async () => {
    const id = await openCard();
    await payIn(id, 10);
    const withdrawalId = await approvedWithdrawal(id, 3000, true);
    await Promise.all([
      office.post(`/withdrawals/${withdrawalId}/pay`),
      office.post(`/withdrawals/${withdrawalId}/pay`),
    ]);
    expect((await card(id)).withdrawnAmount).toBe(3000);
  });

  it("gives the day back when the request is declined", async () => {
    const id = await openCard();
    await payIn(id, 6);
    const asked = await office.post("/withdrawals", { card_id: id, amount: 5000 });
    await office.post(`/withdrawals/${asked.data.id}/decline`);
    expect(await card(id)).toMatchObject({ status: "active", commissionAmount: 0, commissionTakenAt: null });
    expect((await db().collection("commissions").doc(String(id)).get()).exists).toBe(false);
  });
});

describe("loans", () => {
  it("take their rate from settings, by repayment frequency, and keep it", async () => {
    const raised = await office.post("/loans", {
      kind: "micro_credit", repayment_frequency: "weekly", customer_id: SAVER, amount: 100_000, term_months: 6,
      interest_rate: 0, // ignored: the rate is not the form's to set
      consent_given: 1,
    });
    expect(raised.status).toBe(201);
    expect(raised.data.interest_rate).toBe(6);

    expect((await office.api("PATCH", "/settings", { settings: { weekly_rate: 25 } })).status).toBe(200);
    try {
      expect((await doc("loans", raised.data.id)).interestRate).toBe(6);
      const next = await office.post("/loans", {
        kind: "micro_credit", repayment_frequency: "weekly", customer_id: SAVER, amount: 50_000, term_months: 3, consent_given: 1,
      });
      expect(next.data.interest_rate).toBe(25);
    } finally {
      await office.api("PATCH", "/settings", { settings: { weekly_rate: 6 } });
    }
  });

  it("refuse a rate outside what a rate can be", async () => {
    const save = (settings: Record<string, unknown>) => office.api("PATCH", "/settings", { settings });
    expect((await save({ weekly_rate: 5000 })).error).toContain("0 to 1000");
    expect((await save({ cycle_days: 1 })).error).toContain("at least 2 boxes");
    expect((await save({ commission_days_per_cycle: 2 })).error).toContain("exactly one day");
    expect((await save({ withdrawal_notice_hours: 48 })).error).toContain("withdrawal_notice_days");
    // The rate the loans above rely on is untouched by any of that.
    expect((await office.get("/settings")).data.settings.weekly_rate).toBe("6");
  });
});

describe("cash hand-in", () => {
  it("adds up the round itself, once per day", async () => {
    await db().collection("remittances").doc(`3_${today()}`).delete();
    const round = (await agent.get("/collector/today")).data.round.collected;
    const first = await agent.post("/remittances", { handed_in: 100, expected: 1 });
    expect(first.data).toMatchObject({ expected: round, handed_in: 100 });
    expect((await agent.post("/remittances", { handed_in: 100 })).status).toBe(409);
  });

  it("gives the round a target from the cards on it", async () => {
    const todayRound = (await agent.get("/collector/today")).data.round;
    expect(todayRound.target).toBeGreaterThan(0);
  });
});

describe("the demo data", () => {
  it("has a card one box from rolling, and it rolls", async () => {
    const [near] = (await db().collection("cards").where("daysPaid", "==", 30).get()).docs;
    expect(near, "seed should leave one card a single box short").toBeDefined();
    const seeded = near.data();
    expect(seeded.status).toBe("active");

    await payIn(seeded.id, 1);

    const done = await card(seeded.id);
    expect(done).toMatchObject({ status: "completed", daysPaid: 31, commissionAmount: seeded.dailyAmount });
    expect(await doc("commissions", seeded.id)).toMatchObject({ amount: seeded.dailyAmount, reason: "cycle_complete" });
    const next = await card(done.rolledToCardId);
    expect(next).toMatchObject({ daysPaid: 0, dailyAmount: seeded.dailyAmount, rolledFromCardId: seeded.id });
  });

  it("has a card that already rolled, and its postings add up", async () => {
    const completed = (await db().collection("cards").where("status", "==", "completed").get()).docs;
    expect(completed.length).toBeGreaterThan(0);

    for (const row of (await db().collection("cards").get()).docs) {
      const held = row.data();
      const marked = (await db().collection("postings").where("cardId", "==", held.id).get()).docs
        .map((p) => p.data())
        .filter((p) => p.status === "approved");
      expect(marked.reduce((sum, p) => sum + p.days, 0), `card ${held.cardNo}`).toBe(held.daysPaid);
      expect(marked.reduce((sum, p) => sum + p.amount, 0)).toBe(held.daysPaid * held.dailyAmount);
      expect(held.daysPaid).toBeLessThanOrEqual(held.cycleDays);
    }
  });

  it("has a saver running three cards at once", async () => {
    const counts = new Map<number, number>();
    for (const row of (await db().collection("cards").get()).docs) {
      const held = row.data();
      counts.set(held.customerId, (counts.get(held.customerId) ?? 0) + 1);
    }
    expect([...counts.values()].some((n) => n >= 3)).toBe(true);
  });
});

describe("what a collector may not do", () => {
  it("open cards, approve money or read office lists", async () => {
    for (const [method, path] of [
      ["POST", "/cards"],
      ["POST", "/postings/1/approve"],
      ["POST", "/withdrawals/1/pay"],
      ["GET", "/withdrawals"],
      ["GET", "/loans"],
      ["GET", "/messages"],
      ["GET", "/commissions"],
    ]) {
      expect((await agent.api(method, path, {})).status, `${method} ${path}`).toBe(403);
    }
  });

  it("see another round's savers", async () => {
    expect((await agent.get(`/customers/${OTHER_SAVER}`)).status).toBe(403);
    const mine = (await agent.get("/customers?collector_id=3")).data.customers;
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((c: { collector_id: number }) => c.collector_id === 3)).toBe(true);
    expect((await agent.get(`/customers/${COLLECTOR_SAVER}`)).data.kyc).toBeNull();
  });

  it("add a saver who is anything but pending", async () => {
    const added = await agent.post("/customers", { full_name: "New Trader", phone: "08030000999", status: "active" });
    expect(added.status).toBe(201);
    expect((await doc("customers", added.data.id)).status).toBe("pending");
  });
});
