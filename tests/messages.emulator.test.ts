import { beforeAll, describe, expect, it, vi } from "vitest";
import { sendMail } from "@/lib/server/mail/mailer";
import { db } from "@/lib/server/db";
import { seed } from "@/scripts/seed-data";
import { Browser } from "./browser";

// The office can read stored messages on the Communication screen (GET /api/messages), so a
// reset link must reach the person's inbox and nowhere else. Needs `npm run emulator`.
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
  it("never hold the reset token sent when a collector is activated", async () => {
    await db().collection("staff").doc(String(COLLECTOR_ID)).update({ status: "pending", passwordHash: null });
    vi.mocked(sendMail).mockClear();
    expect((await office.post(`/staff/${COLLECTOR_ID}/activate`)).status).toBe(200);

    const token = /reset=([0-9a-f]{64})/.exec(mailed())?.[1];
    expect(token, "the email should carry a reset link").toBeDefined();
    const seen = await whatAdminsSee();
    expect(seen).not.toContain(token);
    expect(seen).toContain("reset=[hidden]");
  });

  it("never hold the password the office sets for someone else", async () => {
    vi.mocked(sendMail).mockClear();
    expect((await office.post(`/staff/${COLLECTOR_ID}/credential`, { secret: "A-New-Pass9!" })).status).toBe(200);

    const seen = await whatAdminsSee();
    expect(seen).not.toContain("A-New-Pass9!");
  });

  it("are the only place anything else is stored: no reset token in any body", async () => {
    const everything = (await db().collection("messages").get()).docs.map((d) => d.get("body") as string).join("\n");
    expect(everything).not.toMatch(/reset=[0-9a-f]{64}/);
  });
});
