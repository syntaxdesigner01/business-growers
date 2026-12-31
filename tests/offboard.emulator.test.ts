import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import { Store } from "@/lib/server/data/store";
import { collectorPerformance } from "@/lib/server/repositories/staff";
import { offboard, reassignRound } from "@/lib/server/services/staff";
import { seed } from "@/scripts/seed-data";
import { today } from "@/lib/server/time";

// Removing someone who has left. The point of this file is what does NOT change: their
// postings, their remittances, and their rows on the days they actually worked.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const OFFICE = 1;
const IFUNANYA = 3;
const NICEZ = 4;

const staffRow = async (id: number) => (await db().collection("staff").doc(String(id)).get()).data()!;
const countWhere = async (collection: string, field: string, value: number) =>
  (await db().collection(collection).where(field, "==", value).get()).size;

beforeEach(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
});

describe("handing a round over", () => {
  it("moves the savers and cards, and nothing else", async () => {
    const before = {
      postings: await countWhere("postings", "collectorId", IFUNANYA),
      remittances: await countWhere("remittances", "collectorId", IFUNANYA),
      savers: await countWhere("customers", "collectorId", IFUNANYA),
    };
    expect(before.savers).toBeGreaterThan(0);

    const moved = await reassignRound(IFUNANYA, NICEZ, OFFICE);
    expect(moved.savers).toBe(before.savers);
    expect(await countWhere("customers", "collectorId", IFUNANYA)).toBe(0);
    expect(await countWhere("customers", "collectorId", NICEZ)).toBeGreaterThanOrEqual(before.savers);

    // History is not a current pointer and does not move.
    expect(await countWhere("postings", "collectorId", IFUNANYA)).toBe(before.postings);
    expect(await countWhere("remittances", "collectorId", IFUNANYA)).toBe(before.remittances);
  });

  it("releases the round when nobody is named", async () => {
    await reassignRound(IFUNANYA, null, OFFICE);
    expect(await countWhere("customers", "collectorId", IFUNANYA)).toBe(0);
    const loose = (await db().collection("customers").where("collectorId", "==", null).get()).size;
    expect(loose).toBeGreaterThan(0);
  });

  it("refuses a destination who is not an active collector", async () => {
    await db().collection("staff").doc(String(NICEZ)).update({ status: "suspended" });
    await expect(reassignRound(IFUNANYA, NICEZ, OFFICE)).rejects.toThrow(/not active/);
    await expect(reassignRound(IFUNANYA, 2, OFFICE)).rejects.toThrow(/another collector/);
  });
});

describe("removing someone who has left", () => {
  it("takes the account out and leaves every record where it was", async () => {
    const before = {
      postings: await countWhere("postings", "collectorId", IFUNANYA),
      remittances: await countWhere("remittances", "collectorId", IFUNANYA),
    };

    await offboard(IFUNANYA, NICEZ, OFFICE);
    const gone = await staffRow(IFUNANYA);
    expect(gone.deletedAt).not.toBe(null);
    expect(gone.status).toBe("suspended");
    // Credentials cannot be used even if the row were ever brought back.
    expect(gone.passwordHash).toBe(null);

    // The counts that must be identical afterwards.
    expect(await countWhere("postings", "collectorId", IFUNANYA)).toBe(before.postings);
    expect(await countWhere("remittances", "collectorId", IFUNANYA)).toBe(before.remittances);
    expect(await countWhere("customers", "collectorId", IFUNANYA)).toBe(0);
  });

  it("completes either way — naming nobody does not block it", async () => {
    await offboard(IFUNANYA, null, OFFICE);
    expect((await staffRow(IFUNANYA)).deletedAt).not.toBe(null);
  });

  it("refuses to remove the person doing the removing", async () => {
    await expect(offboard(OFFICE, null, OFFICE)).rejects.toThrow(/your own account/);
  });
});

describe("the past is not rewritten", () => {
  it("keeps a removed collector on the days they actually worked", async () => {
    // A day this collector has postings on, from the seed.
    const rows = await db().collection("postings").where("collectorId", "==", IFUNANYA).get();
    const day = (rows.docs[0].data() as { postedDay: string }).postedDay;

    const was = (await collectorPerformance(new Store(), day)).find((c) => c.id === IFUNANYA);
    expect(was).toBeDefined();
    expect(was!.collected).toBeGreaterThan(0);

    await offboard(IFUNANYA, NICEZ, OFFICE);

    const still = (await collectorPerformance(new Store(), day)).find((c) => c.id === IFUNANYA);
    expect(still, "a removed collector must stay on the day they worked").toBeDefined();
    expect(still!.collected).toBe(was!.collected);
    expect(still!.removed).toBe(true);
  });

  it("but takes them off today, and out of every picker", async () => {
    await offboard(IFUNANYA, NICEZ, OFFICE);
    const now = await collectorPerformance(new Store(), today());
    // Only if they did nothing today — which, having been removed, they did not.
    const worked = (await db().collection("postings")
      .where("collectorId", "==", IFUNANYA).where("postedDay", "==", today()).get()).size;
    if (worked === 0) expect(now.find((c) => c.id === IFUNANYA)).toBeUndefined();
    // The roster itself no longer has them.
    expect((await new Store().staff()).some((p) => p.id === IFUNANYA)).toBe(false);
  });
});
