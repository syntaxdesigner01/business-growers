import { beforeAll, describe, expect, it, vi } from "vitest";
import { Browser } from "./browser";
import { db } from "@/lib/server/db";
import { seed } from "@/scripts/seed-data";

// A door each: the super admin's, the office's and the collector's. A role may only come in
// through its own, and being told which one is the right door must never reveal that an account
// exists — see lib/server/services/sign-in.ts. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const SUPER = { email: "superadmin@businessgrowers.local", password: "super12345" };
const ADMIN = { email: "admin@businessgrowers.local", password: "admin12345" };
const COLLECTOR = { email: "ifunanya@businessgrowers.local", password: "Collect0r!" };

/** Knocks on one door with one set of details, so every combination can be tried. */
async function knock(door: "super_admin" | "admin" | "collector", body: Record<string, string>) {
  const browser = await Browser.open();
  return browser.door(door, body);
}

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
});

describe("each role comes in through its own door", () => {
  it("lets the super admin in at /admin/login", async () => {
    const result = await knock("super_admin", SUPER);
    expect(result.status).toBe(200);
    expect(result.data.staff).toMatchObject({ role: "super_admin", is_super: true });
    expect(result.data.redirect).toBe("/admin");
  });

  it("lets an admin in at /staff/login", async () => {
    const result = await knock("admin", ADMIN);
    expect(result.status).toBe(200);
    expect(result.data.staff).toMatchObject({ role: "admin", is_super: false });
  });

  it("lets a collector in at /collector/login", async () => {
    const result = await knock("collector", COLLECTOR);
    expect(result.status).toBe(200);
    expect(result.data.redirect).toBe("/collector");
  });
});

describe("the wrong door", () => {
  it("turns the super admin away from the staff door, and says where to go", async () => {
    const result = await knock("admin", SUPER);
    expect(result.status).toBe(403);
    expect(result.error).toContain("/admin/login");
  });

  it("turns an admin away from the super admin's door", async () => {
    const result = await knock("super_admin", ADMIN);
    expect(result.status).toBe(403);
    expect(result.error).toContain("/staff/login");
  });

  it("sends a collector's right password, offered at the office door, back to its own", async () => {
    for (const door of ["super_admin", "admin"] as const) {
      const result = await knock(door, { email: COLLECTOR.email, password: COLLECTOR.password });
      // Everyone shares one password field now, so the right password proves the account —
      // which is exactly what earns the real door in the reply, never a plain 401.
      expect(result.status, door).toBe(403);
      expect(result.error).toContain("/collector/login");
    }
  });

  it("sends office staff's right password, offered at the collector door, back to its own", async () => {
    const result = await knock("collector", { email: ADMIN.email, password: ADMIN.password });
    expect(result.status).toBe(403);
    expect(result.error).toContain("/staff/login");
  });
});

describe("what a stranger can learn", () => {
  it("says nothing about who exists when the password is wrong", async () => {
    // The right email at the wrong door, but with a wrong password, must read exactly the same
    // as an address nobody holds. Otherwise the door message is an account-existence oracle.
    const wrongPassword = await knock("admin", { email: SUPER.email, password: "not-the-password" });
    const noSuchPerson = await knock("admin", { email: "nobody@businessgrowers.local", password: "not-the-password" });

    expect(wrongPassword.status).toBe(401);
    expect(noSuchPerson.status).toBe(401);
    expect(wrongPassword.error).toBe(noSuchPerson.error);
    expect(wrongPassword.error).not.toContain("/admin/login");
  });

  it("only names the right door to someone who already had the password", async () => {
    const correct = await knock("admin", SUPER);
    expect(correct.status).toBe(403);
    expect(correct.error).toContain("/admin/login");
  });
});

describe("signing out", () => {
  it("sends each role back to its own door", async () => {
    for (const [who, door] of [
      [SUPER, "/admin/login"],
      [ADMIN, "/staff/login"],
    ] as const) {
      const browser = await Browser.signIn(who.email, who.password, who.email === SUPER.email ? "super_admin" : "admin");
      const out = await browser.signOut();
      expect(out.data.redirect, who.email).toBe(door);
    }
    const agent = await Browser.signIn(COLLECTOR.email, COLLECTOR.password, true);
    expect((await agent.signOut()).data.redirect).toBe("/collector/login");
  });
});
