import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import type { Loan } from "@/lib/server/data/types";
import { approveLoan, createLoan, disburse, recordRepayment } from "@/lib/server/services/loans";
import { updateSettings } from "@/lib/server/services/settings";
import { now } from "@/lib/server/time";

// Loans against the emulator: the rate comes from settings, is fixed onto the loan when it is
// raised, and a running loan is never re-priced. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const OFFICE = 1;
const SAVER = 1;

const loan = async (id: number) => (await db().collection("loans").doc(String(id)).get()).data() as Loan;

const consent = { consent_given: 1, home_address: "14 Apapa Road", state_of_residence: "Lagos" };

const raise = (kind: string, amount: number, extra: Record<string, unknown> = {}) =>
  createLoan(
    {
      kind,
      customerId: SAVER,
      amount,
      termMonths: 6,
      purpose: "Stock",
      itemDescription: null,
      itemCost: null,
      status: "pending",
      kyc: consent,
      ...extra,
    },
    OFFICE,
  );

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  const stamp = now();
  await db().collection("staff").doc(String(OFFICE)).set({
    id: OFFICE, staffCode: "BG-S-0001", fullName: "Office", phone: "", email: "office@example.com",
    role: "super_admin", marketId: null, dailyTarget: 0, status: "active", passwordHash: null,
    pinHash: null, lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("customers").doc(String(SAVER)).set({
    id: SAVER, code: "BG-C-0001", fullName: "Adaeze", phone: "08030000002", email: "adaeze@example.com",
    marketId: 1, collectorId: null, status: "active", requestedBy: null, approvedBy: OFFICE,
    approvedAt: stamp, createdAt: stamp, updatedAt: stamp, lastPostedAt: null,
  });
});

beforeEach(async () => {
  for (const name of ["loans", "settings", "counters", "audit_log", "messages"]) {
    const found = await db().collection(name).get();
    await Promise.all(found.docs.map((doc) => doc.ref.delete()));
  }
});

describe("the rate", () => {
  it("falls back to what the client agreed when nothing is set", async () => {
    expect(await raise("micro_credit", 100_000)).toMatchObject({ interest_rate: 4 });
    expect(await raise("business_goal", 100_000)).toMatchObject({ interest_rate: 50 });
  });

  it("comes from settings once a super admin sets one", async () => {
    await updateSettings({ micro_credit_rate: 6, business_goal_rate: 45 }, OFFICE);
    expect(await raise("micro_credit", 100_000)).toMatchObject({ interest_rate: 6 });
    expect(await raise("business_goal", 100_000)).toMatchObject({ interest_rate: 45 });
  });

  it("keeps a decimal rate whole", async () => {
    await updateSettings({ micro_credit_rate: 4.5 }, OFFICE);
    const raised = await raise("micro_credit", 100_000);
    expect(raised.interest_rate).toBe(4.5);
    expect((await loan(raised.id)).interestRate).toBe(4.5);
  });

  it("does not re-price a loan that is already running", async () => {
    const raised = await raise("micro_credit", 100_000);
    expect(raised.interest_rate).toBe(4);

    await updateSettings({ micro_credit_rate: 20 }, OFFICE);
    await approveLoan(raised.id, OFFICE);
    await disburse(raised.id, OFFICE);

    const running = await loan(raised.id);
    expect(running.interestRate).toBe(4);
    expect(running.balance).toBe(104_000); // not 120,000
  });

  it("is never taken from whoever fills the form", async () => {
    const raised = await createLoan(
      {
        kind: "micro_credit", customerId: SAVER, amount: 100_000, termMonths: 6, purpose: null,
        itemDescription: null, itemCost: null, status: "pending", kyc: consent,
        // A form that tries to name its own rate is simply ignored.
        ...({ interestRate: 0 } as Record<string, unknown>),
      },
      OFFICE,
    );
    expect((await loan(raised.id)).interestRate).toBe(4);
  });

  it("refuses anything that is not one of the two", async () => {
    await expect(raise("fixed_deposit", 50_000)).rejects.toThrow(/micro credit or business goal/);
    await expect(raise("", 50_000)).rejects.toThrow(/micro credit or business goal/);
  });
});

describe("running a loan", () => {
  it("goes out at principal plus the flat rate, and comes back down as it is repaid", async () => {
    const raised = await raise("business_goal", 200_000);
    await approveLoan(raised.id, OFFICE);
    await disburse(raised.id, OFFICE);
    expect((await loan(raised.id)).balance).toBe(300_000); // 50% flat

    expect(await recordRepayment(raised.id, 100_000, OFFICE, null)).toMatchObject({ balance: 200_000, repaid: false });
    expect(await recordRepayment(raised.id, 200_000, OFFICE, null)).toMatchObject({ balance: 0, repaid: true });
    expect((await loan(raised.id)).status).toBe("repaid");
  });

  it("will not pay out before the saver has consented", async () => {
    const raised = await createLoan(
      {
        kind: "micro_credit", customerId: SAVER, amount: 50_000, termMonths: 3, purpose: null,
        itemDescription: null, itemCost: null, status: "pending", kyc: {},
      },
      OFFICE,
    );
    await expect(approveLoan(raised.id, OFFICE)).rejects.toThrow(/consent is not recorded/);
  });

  it("only lends to an active saver", async () => {
    await db().collection("customers").doc(String(SAVER)).update({ status: "paused" });
    await expect(raise("micro_credit", 10_000)).rejects.toThrow(/active saver/);
    await db().collection("customers").doc(String(SAVER)).update({ status: "active" });
  });
});
