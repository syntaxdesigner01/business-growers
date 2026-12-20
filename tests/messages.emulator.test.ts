import { beforeAll, describe, expect, it, vi } from "vitest";
import { sendMail } from "@/lib/server/mail/mailer";
import { db } from "@/lib/server/db";
import { seed } from "@/scripts/seed-data";
import { Browser } from "./browser";

// The office can read stored messages on the Communication screen (GET /api/messages), so a PIN
// or a reset link must reach the person's inbox and nowhere else. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => true, sendMail: vi.fn(async () => true) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const COLLECTOR_ID = 4;
let office: Browser;
let admin: Browser;

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
  office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
  admin = await Browser.signIn("admin@businessgrowers.local", "admin12345", "admin");
});

const mailed = () => vi.mocked(sendMail).mock.calls.at(-1)![2] as string;

/** Everything a plain admin can read, as one string. */
async function whatAdminsSee(): Promise<string> {
  const result = await admin.get("/messages?limit=500");
  expect(result.status).toBe(200);
  return JSON.stringify(result.data.messages);
}

describe("stored messages", () => {
  it("never hold the PIN sent when a collector is activated", async () => {
    await db().collection("staff").doc(String(COLLECTOR_ID)).update({ status: "pending" });
    vi.mocked(sendMail).mockClear();
    expect((await office.post(`/staff/${COLLECTOR_ID}/activate`)).status).toBe(200);

    const pin = /PIN[^A-Z0-9]{0,20}([A-Z0-9]{4})\b/.exec(mailed())?.[1];
    expect(pin, "the email should carry the PIN").toBeDefined();
    const seen = await whatAdminsSee();
    expect(seen).not.toContain(pin);
    expect(seen).toContain("[hidden]");
  });

  it("never hold the PIN set by a credential reset", async () => {
    vi.mocked(sendMail).mockClear();
    expect((await office.post(`/staff/${COLLECTOR_ID}/credential`)).status).toBe(200);

    // The office cannot choose a collector's PIN, so read the one that was generated.
    const pin = /PIN is: ([A-Z0-9]{4})\b/.exec(mailed())?.[1];
    expect(pin, "the email should carry the PIN").toBeDefined();
    const seen = await whatAdminsSee();
    expect(seen).not.toContain(pin);
    expect(seen).toContain("[hidden]");
  });

  it("are the only place anything else is stored: no PIN or reset token in any body", async () => {
    const everything = (await db().collection("messages").get()).docs.map((d) => d.get("body") as string).join("\n");
    expect(everything).not.toMatch(/reset=[0-9a-f]{64}/);
    expect(everything).not.toMatch(/PIN is: [A-Z0-9]{4}\b/);
  });
});
