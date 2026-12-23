import { Timestamp } from "firebase-admin/firestore";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as forgot } from "@/app/api/auth/forgot-password/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";
import { POST as loginAdmin } from "@/app/api/login/admin/route";
import { POST as loginSuperAdmin } from "@/app/api/login/super-admin/route";
import { POST as loginCollector } from "@/app/api/login/collector/route";
import { POST as logout } from "@/app/api/logout/route";
import { GET as session } from "@/app/api/session/route";
import { sha256 } from "@/lib/server/auth/hash";
import { signInKey } from "@/lib/server/services/sign-in";
import { throttleRef } from "@/lib/server/auth/throttle";
import { db } from "@/lib/server/db";
import { sendMail } from "@/lib/server/mail/mailer";
import { seed } from "@/scripts/seed-data";

// Needs `npm run emulator`. Mail is captured instead of sent.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => true, sendMail: vi.fn(async () => true) }));
const deferred: Promise<void>[] = [];
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => deferred.push(task()) }));

const SUPER = "superadmin@businessgrowers.local";
const ADMIN = "admin@businessgrowers.local";
const COLLECTOR = "ifunanya@businessgrowers.local";
const COLLECTOR_PASSWORD = "Collect0r!";

type Handler = (request: NextRequest, segment?: { params: Promise<Record<string, string>> }) => Promise<Response>;

/** A browser: keeps cookies and the CSRF token, like zd-api.js does. */
class Browser {
  cookies = new Map<string, string>();
  csrf = "";

  async call(handler: Handler, body?: unknown, params: Record<string, string> = {}) {
    const headers = new Headers();
    headers.set("cookie", [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "));
    if (body !== undefined) {
      headers.set("content-type", "application/json");
      headers.set("x-csrf-token", this.csrf);
    }
    const request = new NextRequest("http://localhost/api/x", {
      method: body === undefined ? "GET" : "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const response = (await handler(request, { params: Promise.resolve(params) })) as Response & {
      cookies?: { getAll(): { name: string; value: string }[] };
    };
    for (const { name, value } of response.cookies?.getAll() ?? []) {
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }
    const json = await response.json();
    if (json.data?.csrf) this.csrf = json.data.csrf;
    await Promise.all(deferred.splice(0));
    return { status: response.status, ...json };
  }

  static async open() {
    const browser = new Browser();
    await browser.call(session);
    return browser;
  }

  /** The super admin, through the super admin's own door — there is one per role now. */
  static async admin(email = SUPER, password = "super12345") {
    const browser = await Browser.open();
    const door = email === SUPER ? loginSuperAdmin : loginAdmin;
    expect((await browser.call(door, { email, password })).status).toBe(200);
    return browser;
  }

  signedIn = async () => (await this.call(session)).data.signed_in as boolean;
}

const lastMail = () => {
  const call = vi.mocked(sendMail).mock.calls.at(-1)!;
  return { to: call[0], text: call[2] };
};
const linkToken = (text: string) => /reset=([0-9a-f]{64})/.exec(text)![1];
const storedBodies = async () => (await db().collection("messages").get()).docs.map((d) => d.get("body") as string);

beforeEach(async () => {
  vi.mocked(sendMail).mockClear();
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
});

describe("sign in", () => {
  it("signs an admin in with PHP's own password hash and starts a session", async () => {
    const browser = await Browser.open();
    const before = browser.csrf;
    const result = await browser.call(loginSuperAdmin, { email: SUPER.toUpperCase(), password: "super12345" });

    expect(result.data.redirect).toBe("/admin");
    expect(result.data.staff).toMatchObject({ code: "BG-S-0001", role: "super_admin", is_super: true });
    expect(JSON.stringify(result.data)).not.toContain("$2y$");
    expect(browser.csrf).not.toBe(before);
    expect(await browser.signedIn()).toBe(true);

    // Only a hash of the cookie is stored.
    const token = browser.cookies.get("bg_session")!;
    expect((await db().collection("sessions").doc(sha256(token)).get()).exists).toBe(true);
    expect((await db().collection("sessions").doc(token).get()).exists).toBe(false);
  });

  it("signs a collector in with a password, including one on leave", async () => {
    const browser = await Browser.open();
    const result = await browser.call(loginCollector, { email: "musa@businessgrowers.local", password: COLLECTOR_PASSWORD });
    expect(result.data.redirect).toBe("/collector");
  });

  it.each([
    ["wrong password", loginAdmin, { email: ADMIN, password: "nope" }],
    ["unknown email", loginAdmin, { email: "x@y.z", password: "nope" }],
  ])("refuses %s", async (_name, route, body) => {
    const browser = await Browser.open();
    expect(await browser.call(route, body)).toMatchObject({ status: 401, error: "That email and password do not match." });
  });

  // Everyone shares one password field now, so the *right* password at the *wrong* door is
  // recognised, not rejected — the account is told where it belongs, same as sign-in.ts's own
  // "wrong door" rule for any other role. It is only ever shown to someone who already proved
  // they know the password, which is what keeps it from being an account-existence oracle.
  it("tells a collector's right password, offered at the office door, where to go instead", async () => {
    const browser = await Browser.open();
    expect(await browser.call(loginAdmin, { email: COLLECTOR, password: COLLECTOR_PASSWORD })).toMatchObject({
      status: 403,
      error: expect.stringContaining("/collector/login"),
    });
  });

  it("tells an admin's right password, offered at the collector door, where to go instead", async () => {
    const browser = await Browser.open();
    expect(await browser.call(loginCollector, { email: ADMIN, password: "admin12345" })).toMatchObject({
      status: 403,
      error: expect.stringContaining("/staff/login"),
    });
  });

  it.each(["suspended", "pending"])("refuses a %s account", async (status) => {
    await db().collection("staff").doc("2").update({ status });
    const browser = await Browser.open();
    expect((await browser.call(loginAdmin, { email: ADMIN, password: "admin12345" })).status).toBe(403);
    expect(await browser.signedIn()).toBe(false);
  });

  it("locks out after 5 failures, even for the right password, then lets go", async () => {
    const browser = await Browser.open();
    for (let i = 0; i < 5; i++) {
      expect((await browser.call(loginAdmin, { email: ADMIN, password: "nope" })).status).toBe(401);
    }
    expect((await browser.call(loginAdmin, { email: ADMIN, password: "admin12345" })).status).toBe(429);

    await throttleRef(signInKey("admin", ADMIN)).update({ expiresAt: Timestamp.fromMillis(Date.now() - 1) });
    expect((await browser.call(loginAdmin, { email: ADMIN, password: "admin12345" })).status).toBe(200);
  });

  it("counts guesses sent all at once", async () => {
    const browser = await Browser.open();
    const results = await Promise.all(
      Array.from({ length: 12 }, () => browser.call(loginCollector, { email: COLLECTOR, password: "wrong-one!" })),
    );
    expect(results.filter((r) => r.status === 401)).toHaveLength(5);
    expect(results.filter((r) => r.status === 429)).toHaveLength(7);
  });

  it("refuses a CSRF token from before signing in", async () => {
    const browser = await Browser.open();
    const old = browser.csrf;
    await browser.call(loginSuperAdmin, { email: SUPER, password: "super12345" });
    browser.cookies.set("bg_csrf", old);
    browser.csrf = old;
    expect(await browser.call(logout, {})).toMatchObject({ status: 403, code: "csrf" });
  });
});

describe("sessions", () => {
  it("ends on logout, even if the old cookie is replayed", async () => {
    const browser = await Browser.admin();
    const token = browser.cookies.get("bg_session")!;
    await browser.call(logout, {});
    expect(browser.cookies.has("bg_session")).toBe(false);
    browser.cookies.set("bg_session", token);
    expect(await browser.signedIn()).toBe(false);
  });

  it("ends as soon as the person is suspended", async () => {
    const browser = await Browser.admin(ADMIN, "admin12345");
    await db().collection("staff").doc("2").update({ status: "suspended" });
    expect(await browser.signedIn()).toBe(false);
    expect((await db().collection("sessions").get()).size).toBe(0);
  });

  it("ends after 12 idle hours, and activity moves the clock on", async () => {
    const browser = await Browser.admin();
    const ref = db().collection("sessions").doc(sha256(browser.cookies.get("bg_session")!));
    const minutes = (n: number) => Timestamp.fromMillis(Date.now() + n * 60_000);

    await ref.update({ lastSeenAt: minutes(-60), expiresAt: minutes(5) });
    expect(await browser.signedIn()).toBe(true);
    expect((await ref.get()).get("expiresAt").toMillis()).toBeGreaterThan(Date.now() + 11 * 3600_000);

    await ref.update({ expiresAt: minutes(-1) });
    expect(await browser.signedIn()).toBe(false);
  });
});

// Every role resets its password the same way now — a collector included, now that the
// 4-character PIN is gone. One self-service flow, enforced by assertStrongPassword.
describe("password reset", () => {
  it("emails a link that works once and signs the person out everywhere", async () => {
    const signedIn = await Browser.admin(ADMIN, "admin12345");
    const browser = await Browser.open();
    expect((await browser.call(forgot, { email: ADMIN })).data).toEqual({ sent: true });
    expect(lastMail().to).toBe(ADMIN);
    const token = linkToken(lastMail().text);

    // The office can read stored messages, so the link must not be in them.
    expect((await storedBodies()).join()).not.toContain(token);
    expect((await storedBodies()).join()).toContain("reset=[hidden]");

    expect((await browser.call(resetPassword, { token, password: "short" })).status).toBe(400);
    expect((await browser.call(resetPassword, { token, password: "a-new-password-1A!" })).status).toBe(200);
    expect(await signedIn.signedIn()).toBe(false);
    expect((await browser.call(loginAdmin, { email: ADMIN, password: "admin12345" })).status).toBe(401);
    expect((await browser.call(loginAdmin, { email: ADMIN, password: "a-new-password-1A!" })).status).toBe(200);
    expect(await browser.call(resetPassword, { token, password: "another-1Aone!" })).toMatchObject({ status: 409 });
  });

  it("a collector gets the same self-service link, no office step needed", async () => {
    const browser = await Browser.open();
    expect((await browser.call(forgot, { email: COLLECTOR })).data).toEqual({ sent: true });
    expect(lastMail().to).toBe(COLLECTOR);
    const token = linkToken(lastMail().text);

    expect((await browser.call(resetPassword, { token, password: "Newer-Pass9!" })).status).toBe(200);
    expect((await browser.call(loginCollector, { email: COLLECTOR, password: COLLECTOR_PASSWORD })).status).toBe(401);
    expect((await browser.call(loginCollector, { email: COLLECTOR, password: "Newer-Pass9!" })).status).toBe(200);
  });

  it.each([
    ["short", "too short"],
    ["alllowercase1!", "no uppercase"],
    ["ALLUPPERCASE1!", "no lowercase"],
    ["NoDigitsHere!", "no digit"],
    ["NoSymbolHere1", "no symbol"],
  ])("rejects a password that is %s (%s)", async (password) => {
    const browser = await Browser.open();
    await browser.call(forgot, { email: ADMIN });
    const token = linkToken(lastMail().text);
    expect((await browser.call(resetPassword, { token, password })).status).toBe(400);
  });

  it("says the same for an unknown address, and sends nothing", async () => {
    const browser = await Browser.open();
    expect((await browser.call(forgot, { email: "nobody@x.y" })).data).toEqual({ sent: true });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("sends at most 3 links in 15 minutes", async () => {
    const browser = await Browser.open();
    for (let i = 0; i < 5; i++) await browser.call(forgot, { email: ADMIN });
    expect(sendMail).toHaveBeenCalledTimes(3);
  });

  it("refuses an expired or made-up link", async () => {
    const browser = await Browser.open();
    await browser.call(forgot, { email: ADMIN });
    const token = linkToken(lastMail().text);
    await db().collection("staff_resets").doc(sha256(token)).update({ expiresAt: Timestamp.fromMillis(0) });
    expect((await browser.call(resetPassword, { token, password: "a-new-password-1A!" })).status).toBe(409);
    expect((await browser.call(resetPassword, { token: "made-up", password: "a-new-password-1A!" })).status).toBe(404);
  });
});
