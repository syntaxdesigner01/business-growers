import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import type { Card, Commission, Posting, Withdrawal } from "@/lib/server/data/types";
import { openCard } from "@/lib/server/services/cards";
import { approve, post } from "@/lib/server/services/savings";
import { decide, pay, requestWithdrawal } from "@/lib/server/services/withdrawals";
import { now } from "@/lib/server/time";

// Money going out, against the emulator: what is available, the day the co-op keeps, part
// payouts, and the two days' notice. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const OFFICE = 1;
const COLLECTOR = 2;
const SAVER = 1;
const DAILY = 1000;

const card = async (id: number) => (await db().collection("cards").doc(String(id)).get()).data() as Card;
const withdrawal = async (id: number) =>
  (await db().collection("withdrawals").doc(String(id)).get()).data() as Withdrawal;
const commission = async (cardId: number) =>
  (await db().collection("commissions").doc(String(cardId)).get()).data() as Commission | undefined;
const commissionCount = async () => (await db().collection("commissions").get()).size;

async function people() {
  const stamp = now();
  await db().collection("staff").doc(String(OFFICE)).set({
    id: OFFICE, staffCode: "BG-S-0001", fullName: "Office", phone: "", email: "office@example.com",
    role: "super_admin", marketId: null, dailyTarget: 0, status: "active", passwordHash: null,
    lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("staff").doc(String(COLLECTOR)).set({
    id: COLLECTOR, staffCode: "BG-S-0002", fullName: "Ifunanya", phone: "08030000001",
    email: "ify@example.com", role: "collector", marketId: 1, dailyTarget: 50_000, status: "active",
    passwordHash: null, lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("customers").doc(String(SAVER)).set({
    id: SAVER, code: "BG-C-0001", fullName: "Adaeze", phone: "08030000002", email: "adaeze@example.com",
    marketId: 1, collectorId: COLLECTOR, status: "active", requestedBy: null, approvedBy: OFFICE,
    approvedAt: stamp, createdAt: stamp, updatedAt: stamp, lastPostedAt: null,
  });
}

/** A card with `days` boxes already filled and approved. */
async function cardWith(days: number, dailyAmount = DAILY): Promise<number> {
  const opened = await openCard({ customerId: SAVER, dailyAmount }, OFFICE);
  if (days > 0) {
    await post(
      { cardId: opened.id, collectorId: COLLECTOR, days, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
      OFFICE,
    );
    const rows = await db().collection("postings").where("cardId", "==", opened.id).get();
    for (const row of rows.docs) await approve((row.data() as Posting).id, OFFICE);
  }
  return opened.id;
}

const ask = (cardId: number, amount: number) =>
  requestWithdrawal({ cardId, amount, method: "cash", bankName: null, bankAccountNo: null }, OFFICE);

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await people();
});

beforeEach(async () => {
  for (const name of ["cards", "postings", "commissions", "withdrawals", "counters", "audit_log", "messages"]) {
    const found = await db().collection(name).get();
    await Promise.all(found.docs.map((doc) => doc.ref.delete()));
  }
});

describe("what a saver can take", () => {
  it("pays three days back less the co-op's one day", async () => {
    const id = await cardWith(3);
    const asked = await ask(id, 2000);
    expect(asked).toMatchObject({ amount: 2000, commission: DAILY, kind: "full" });
    expect((await commission(id))!).toMatchObject({ amount: DAILY, reason: "withdrawal", withdrawalId: asked.id });
    expect((await card(id)).status).toBe("closed");
  });

  it("will not hand over the day it keeps", async () => {
    const id = await cardWith(3);
    await expect(ask(id, 3000)).rejects.toThrow(/₦2,000 on it to take/);
  });

  it("has nothing to give on a card with no boxes filled", async () => {
    const id = await cardWith(0);
    await expect(ask(id, 100)).rejects.toThrow(/nothing on that card/);
    expect(await commissionCount()).toBe(0);
  });
});

describe("part of a card", () => {
  it("leaves the boxes alone and the card running", async () => {
    const id = await cardWith(10); // ₦10,000 in, ₦9,000 available
    const asked = await ask(id, 4000);
    expect(asked.kind).toBe("partial");
    await decide(asked.id, "approved", OFFICE, true);
    await pay(asked.id, OFFICE);

    const held = await card(id);
    expect(held).toMatchObject({ status: "active", daysPaid: 10, withdrawnAmount: 4000 });
    // ₦10,000 paid in, ₦1,000 kept, ₦4,000 taken — ₦5,000 left.
    const second = await ask(id, 5000);
    expect(second).toMatchObject({ kind: "full", commission: 0 });
    expect(await commissionCount()).toBe(1); // the day is kept once, not on every request
  });

  it("keeps saving on the same card afterwards", async () => {
    const id = await cardWith(10);
    const asked = await ask(id, 4000);
    await decide(asked.id, "approved", OFFICE, true);
    await pay(asked.id, OFFICE);

    const more = await post(
      { cardId: id, collectorId: COLLECTOR, days: 5, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
      OFFICE,
    );
    await approve(more.id, OFFICE);
    const held = await card(id);
    expect(held.daysPaid).toBe(15);
    // ₦15,000 in, ₦1,000 kept, ₦4,000 already taken.
    expect(await ask(id, 10_000)).toMatchObject({ kind: "full" });
  });
});

describe("a card that finished on its own", () => {
  it("pays the thirty days with nothing further kept", async () => {
    const id = await cardWith(31);
    expect(await commissionCount()).toBe(1); // taken when the card completed

    const asked = await ask(id, 30_000);
    expect(asked).toMatchObject({ amount: 30_000, commission: 0, kind: "full" });
    expect(await commissionCount()).toBe(1);
    expect((await commission(id))!.reason).toBe("cycle_complete");
  });
});

describe("the two days' notice", () => {
  it("refuses to pay before the time is up, and allows it after", async () => {
    const id = await cardWith(5);
    const asked = await ask(id, 4000);
    await decide(asked.id, "approved", OFFICE);
    await expect(pay(asked.id, OFFICE)).rejects.toThrow(/notice is not up yet/);

    // The notice runs out.
    await db().collection("withdrawals").doc(String(asked.id)).update({ payableFrom: "2020-01-01 00:00:00" });
    await pay(asked.id, OFFICE);
    expect((await withdrawal(asked.id)).status).toBe("paid");
  });

  it("pays at once when the notice is waived", async () => {
    const id = await cardWith(5);
    const asked = await ask(id, 4000);
    await decide(asked.id, "approved", OFFICE, true);
    await pay(asked.id, OFFICE);

    const paid = await withdrawal(asked.id);
    expect(paid).toMatchObject({ status: "paid", noticeWaivedBy: OFFICE });
    expect(paid.noticeWaivedAt).not.toBeNull();
  });

  it("will not pay a request nobody approved", async () => {
    const id = await cardWith(5);
    const asked = await ask(id, 4000);
    await expect(pay(asked.id, OFFICE)).rejects.toThrow(/Approve the request/);
  });
});

describe("declining a request", () => {
  it("gives the day back and opens the card again", async () => {
    const id = await cardWith(6);
    const asked = await ask(id, 5000);
    expect(asked.commission).toBe(DAILY);
    expect((await card(id)).status).toBe("closed");

    await decide(asked.id, "declined", OFFICE);
    const held = await card(id);
    expect(held).toMatchObject({ status: "active", commissionAmount: 0, commissionTakenAt: null });
    expect(await commission(id)).toBeUndefined();
    expect((await withdrawal(asked.id)).status).toBe("declined");
  });

  it("leaves a day the card itself earned alone", async () => {
    const id = await cardWith(31); // completed, day already kept
    const asked = await ask(id, 10_000);
    await decide(asked.id, "declined", OFFICE);

    expect((await commission(id))!.reason).toBe("cycle_complete");
    expect((await card(id)).commissionAmount).toBe(DAILY);
  });
});

describe("paying twice", () => {
  it("only ever moves the money once", async () => {
    const id = await cardWith(10);
    const asked = await ask(id, 4000);
    await decide(asked.id, "approved", OFFICE, true);
    await pay(asked.id, OFFICE);
    await pay(asked.id, OFFICE);
    expect((await card(id)).withdrawnAmount).toBe(4000);
  });
});

describe("a collector raising a request", () => {
  const OTHER_COLLECTOR = 3;

  it("raises it for a saver on their own round, and it waits for the office", async () => {
    const id = await cardWith(10);
    const asked = await requestWithdrawal(
      { cardId: id, amount: 4000, method: "cash", bankName: null, bankAccountNo: null },
      COLLECTOR,
      COLLECTOR,
    );
    expect(asked).toMatchObject({ amount: 4000, kind: "partial" });
    // Raising is not approving: the office still has to decide, and only then can it be paid.
    expect((await withdrawal(asked.id)).status).toBe("pending");
    await expect(pay(asked.id, OFFICE)).rejects.toThrow(/Approve the request/);
  });

  it("cannot reach a saver on someone else's round", async () => {
    const id = await cardWith(10);
    await expect(
      requestWithdrawal(
        { cardId: id, amount: 4000, method: "cash", bankName: null, bankAccountNo: null },
        OTHER_COLLECTOR,
        OTHER_COLLECTOR,
      ),
    ).rejects.toThrow(/not on your round/);
    expect((await db().collection("withdrawals").get()).size).toBe(0);
  });

  it("is held to what the card actually has on it", async () => {
    const id = await cardWith(3);
    await expect(
      requestWithdrawal(
        { cardId: id, amount: 3000, method: "cash", bankName: null, bankAccountNo: null },
        COLLECTOR,
        COLLECTOR,
      ),
    ).rejects.toThrow(/₦2,000 on it to take/);
  });
});
