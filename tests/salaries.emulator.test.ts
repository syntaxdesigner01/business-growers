import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import { Store } from "@/lib/server/data/store";
import { payrollFor } from "@/lib/server/repositories/payroll";
import { payAllDue, paySalary } from "@/lib/server/services/salaries";
import { now } from "@/lib/server/time";

// Paying someone is an ordinary expense wearing a staffId, guarded by one thing: the id of
// salary_payments/{staffId}_{month} is itself the "already paid" check. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const OFFICE = 1; // super_admin, paid — the owner belongs on their own payroll too
const ADMIN = 2;  // admin, paid
const COLLECTOR = 3; // collector, not on the payroll
const MONTH = "2026-12";

const wipe = async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
};

async function person(id: number, name: string, salary: number | null, marketId: number | null = null) {
  const stamp = now();
  await db().collection("staff").doc(String(id)).set({
    id, staffCode: `BG-S-000${id}`, fullName: name, phone: `0803000000${id}`, email: `${name.toLowerCase()}@example.com`,
    role: id === OFFICE ? "super_admin" : id === ADMIN ? "admin" : "collector",
    marketId, dailyTarget: 0, monthlySalary: salary, status: "active",
    passwordHash: null, pinHash: null, lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
}

describe("paying the payroll", () => {
  beforeEach(async () => {
    await wipe();
    await db().collection("markets").doc("1").set({ id: 1, name: "Balogun Market", lga: "Lagos Island", state: "Lagos" });
    await person(OFFICE, "Office", 60_000);
    await person(ADMIN, "Admin", 45_000, 1);
    await person(COLLECTOR, "Collector", null, 1); // not on the payroll
  });

  it("writes an ordinary expense, with the right category and staff member", async () => {
    const paid = await paySalary(ADMIN, MONTH, null, null, OFFICE);
    expect(paid.amount).toBe(45_000);
    expect(paid.reference).toMatch(/^EXP-/);

    const row = await db().collection("expenses").get();
    const expense = row.docs.find((d) => d.data().reference === paid.reference)!.data();
    expect(expense).toMatchObject({ category: "salaries", amount: 45_000, staffId: ADMIN, marketId: 1 });
  });

  it("shows up on the payroll screen as paid", async () => {
    await paySalary(ADMIN, MONTH, null, null, OFFICE);
    const { rows } = await payrollFor(new Store(), MONTH);
    const admin = rows.find((r) => r.id === ADMIN)!;
    expect(admin.paid).toBe(true);
    expect(admin.amount_paid).toBe(45_000);
    expect(admin.reference).toMatch(/^EXP-/);

    const office = rows.find((r) => r.id === OFFICE)!;
    expect(office.paid).toBe(false);
  });

  it("refuses to pay someone who is not on the payroll", async () => {
    await expect(paySalary(COLLECTOR, MONTH, null, null, OFFICE)).rejects.toThrow(/not on the payroll/i);
  });

  it("refuses to pay the same person twice for the same month", async () => {
    await paySalary(ADMIN, MONTH, null, null, OFFICE);
    await expect(paySalary(ADMIN, MONTH, null, null, OFFICE)).rejects.toThrow(/already been paid/i);
  });

  it("allows an amount that differs from the usual salary, with a note explaining why", async () => {
    // A late joiner, paid for part of the month.
    await expect(paySalary(ADMIN, MONTH, 20_000, null, OFFICE))
      .rejects.toThrow(/different from the usual salary/i);

    const paid = await paySalary(ADMIN, MONTH, 20_000, "Joined mid-month", OFFICE);
    expect(paid.amount).toBe(20_000);
    expect(paid.expected).toBe(45_000);

    const { rows } = await payrollFor(new Store(), MONTH);
    const admin = rows.find((r) => r.id === ADMIN)!;
    expect(admin.amount_paid).toBe(20_000);
    expect(admin.expected).toBe(45_000);
    expect(admin.note).toBe("Joined mid-month");
  });

  it("pays everyone due in one call, and skips anyone already paid", async () => {
    await paySalary(OFFICE, MONTH, null, null, OFFICE);
    const result = await payAllDue(MONTH, OFFICE);
    // Office was already paid, so only Admin was left to pay.
    expect(result.paid).toHaveLength(1);
    expect(result.paid[0].staffId).toBe(ADMIN);

    const { rows } = await payrollFor(new Store(), MONTH);
    expect(rows.every((r) => r.paid)).toBe(true);
  });

  it("does nothing, and fails nothing, when everybody is already paid", async () => {
    await payAllDue(MONTH, OFFICE);
    const second = await payAllDue(MONTH, OFFICE);
    expect(second.paid).toHaveLength(0);
  });

  it("lists who is not yet on the payroll at all", async () => {
    const { offPayroll } = await payrollFor(new Store(), MONTH);
    expect(offPayroll.map((p) => p.id)).toEqual([COLLECTOR]);
  });

  it("writes an audit entry naming the month and the figure", async () => {
    const paid = await paySalary(ADMIN, MONTH, null, null, OFFICE);
    const log = await db().collection("audit_log").where("action", "==", "salary.pay").get();
    const entry = log.docs.find((d) => d.data().subject === `staff:${ADMIN}`)!.data();
    expect(entry.details).toMatchObject({ month: MONTH, amount: 45_000, reference: paid.reference });
  });
});
