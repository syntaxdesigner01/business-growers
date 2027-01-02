import { requiredName } from "@/lib/server/person-name";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import { Store } from "@/lib/server/data/store";
import { listCustomers } from "@/lib/server/repositories/customers";
import { createCustomer } from "@/lib/server/services/customers";
import { syncSavers } from "@/lib/server/services/sync";
import { seed } from "@/scripts/seed-data";

// A saver taken down in the market: everything optional, the reference made on the device, and
// the same batch sent twice making exactly one record. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const AGENT = { id: 3, role: "collector" as const, name: "Ifunanya Q. Ezieke" };
const OTHER = { id: 4, role: "collector" as const, name: "NiceZ Brad" };
const OFFICE = { id: 1, role: "super_admin" as const, name: "Admin Super" };

const kycOf = async (id: number) => (await db().collection("customer_kyc").doc(String(id)).get()).data();
const phone = () => "0806" + String(Math.floor(Math.random() * 10_000_000)).padStart(7, "0");

beforeEach(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
});

const row = (ref: string, extra: Record<string, unknown> = {}) => ({
  request_ref: ref, full_name: "Market Woman", phone: phone(), stall: "A01", trade: "Pepper", ...extra,
});

describe("what the collector captured", () => {
  it("is saved with their name on it, and the office can see it came from the field", async () => {
    const result = await syncSavers([row("SVR-261230-AAAA0001", {
      kyc: { bvn: "12345678901", nin: "10987654321", state_of_origin: "Lagos",
        lga_of_origin: "Ikeja", state_of_residence: "Lagos", home_address: "14 Ojuelegba Road" },
    })], AGENT);
    expect(result.accepted).toHaveLength(1);

    const id = result.accepted[0].id;
    const kyc = await kycOf(id);
    expect(kyc).toMatchObject({ bvn: "12345678901", state_of_origin: "Lagos", captured_by: AGENT.id });
    expect(kyc!.captured_at).toBeTruthy();

    // The office's list says it has KYC and who took it down — without carrying the BVN itself.
    const listed = (await listCustomers(new Store(), {})).find((c) => c.id === id)!;
    expect(listed).toMatchObject({ has_kyc: true, captured_by: AGENT.name });
    expect(Object.keys(listed)).not.toContain("bvn");
  });

  it("takes a saver with nothing but a name and a phone", async () => {
    const result = await syncSavers([row("SVR-261230-AAAA0002", { stall: "", trade: "", kyc: {} })], AGENT);
    expect(result.accepted).toHaveLength(1);
    // No KYC row at all rather than a row full of blanks.
    expect(await kycOf(result.accepted[0].id)).toBeUndefined();
  });

  it("records the office's own entry as not having come from the field", async () => {
    const made = await createCustomer({
      name: requiredName({ first_name: "Walked", surname: "In" }), nickname: null, phone: phone(), email: null, marketId: 1,
      stall: null, trade: null, collectorId: 3, card: null,
    }, OFFICE);
    const listed = (await listCustomers(new Store(), {})).find((c) => c.id === made.id)!;
    expect(listed).toMatchObject({ has_kyc: false, captured_by: null });
  });
});

describe("sending the same queue twice", () => {
  it("makes exactly one saver", async () => {
    const batch = [row("SVR-261230-BBBB0001"), row("SVR-261230-BBBB0002")];
    const first = await syncSavers(batch, AGENT);
    expect(first.accepted).toHaveLength(2);
    expect(first.duplicates).toHaveLength(0);

    const again = await syncSavers(batch, AGENT);
    expect(again.accepted).toHaveLength(0);
    expect(again.duplicates).toHaveLength(2);

    const all = await db().collection("customers").where("requestRef", "in", batch.map((b) => b.request_ref)).get();
    expect(all.size).toBe(2);
  });
});

describe("one bad entry never blocks the rest", () => {
  it("reports it by itself and lets the others through", async () => {
    const result = await syncSavers([
      row("SVR-261230-CCCC0001"),
      row("SVR-261230-CCCC0002", { kyc: { bvn: "123" } }), // not 11 digits
      row("SVR-261230-CCCC0003", { phone: "0803" }), // too short
      row("SVR-261230-CCCC0004"),
    ], AGENT);

    expect(result.accepted).toHaveLength(2);
    expect(result.failed).toHaveLength(2);
    expect(result.failed[0].error).toMatch(/11 digits/);
    expect(result.failed[1].error).toMatch(/full phone number/);
    // A rejected row keeps its reference, so the device can show which one went wrong.
    expect(result.failed.map((f) => f.request_ref)).toEqual(["SVR-261230-CCCC0002", "SVR-261230-CCCC0003"]);
  });

  it("refuses a state that is not one of ours", async () => {
    const result = await syncSavers([row("SVR-261230-DDDD0001", { kyc: { state_of_origin: "Narnia" } })], AGENT);
    expect(result.failed[0].error).toMatch(/not a state we know/);
  });
});

describe("the round a record lands on", () => {
  it("comes from the session, never the payload", async () => {
    // The device claims somebody else's round and a different market.
    const result = await syncSavers([row("SVR-261230-EEEE0001", { collector_id: OTHER.id, market_id: 99 })], AGENT);
    const saved = (await db().collection("customers").doc(String(result.accepted[0].id)).get()).data()!;
    expect(saved.collectorId).toBe(AGENT.id);
    expect(saved.requestedBy).toBe(AGENT.id);
    expect(saved.status).toBe("pending");
  });
});
