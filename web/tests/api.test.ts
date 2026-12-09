import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { publicRoute, staffRoute } from "@/lib/server/api/route";
import { createToken, CSRF_COOKIE, currentToken } from "@/lib/server/auth/csrf";
import { can } from "@/lib/server/auth/permissions";
import { getActor, SESSION_COOKIE } from "@/lib/server/auth/session";
import type { Actor } from "@/lib/server/auth/types";

vi.mock("@/lib/server/auth/session", () => ({ SESSION_COOKIE: "bg_session", getActor: vi.fn() }));
vi.mock("@/lib/server/auth/permissions", () => ({ can: vi.fn() }));

const admin: Actor = { id: 2, role: "admin", name: "Admin" };

function request(
  method: string,
  options: { body?: unknown; header?: string; cookie?: string; session?: string; query?: string } = {},
) {
  const headers = new Headers();
  const cookies: string[] = [];
  if (options.cookie) cookies.push(`${CSRF_COOKIE}=${options.cookie}`);
  if (options.session) cookies.push(`${SESSION_COOKIE}=${options.session}`);
  if (cookies.length) headers.set("cookie", cookies.join("; "));
  if (options.header) headers.set("x-csrf-token", options.header);
  if (options.body !== undefined) headers.set("content-type", "application/json");
  return new NextRequest(`http://localhost/api/thing${options.query ?? ""}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

const signed = (body: unknown = {}) => {
  const token = createToken("");
  return request("POST", { body, header: token, cookie: token });
};

beforeEach(() => {
  vi.mocked(getActor).mockResolvedValue(null);
  vi.mocked(can).mockResolvedValue(false);
});

describe("envelope", () => {
  it("wraps a result as ok data and is never cached", async () => {
    const response = await publicRoute(() => ({ n: 1 }))(request("GET"));
    expect(await response.json()).toEqual({ ok: true, data: { n: 1 } });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("hides the detail of an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await publicRoute(() => {
      throw new Error("secret detail");
    })(request("GET"));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ ok: false, error: "Something went wrong. Please try again." });
  });
});

describe("CSRF", () => {
  const handler = vi.fn(() => "done");
  const route = publicRoute(handler);

  beforeEach(() => handler.mockClear());

  it("lets a write through when header and cookie match", async () => {
    expect((await route(signed())).status).toBe(200);
  });

  it.each([
    ["no token", {}],
    ["header only", { header: "a.b" }],
    ["forged pair", { header: "a.b", cookie: "a.b" }],
  ])("refuses a write with %s", async (_name, options) => {
    const response = await route(request("POST", { body: {}, ...options }));
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ ok: false, code: "csrf" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("refuses a token made for another session", async () => {
    const token = createToken("old-session");
    const response = await route(request("POST", { body: {}, header: token, cookie: token, session: "new-session" }));
    expect(response.status).toBe(403);
  });

  it("keeps the held token until the session changes", () => {
    const token = createToken("");
    expect(currentToken(request("GET", { cookie: token }))).toBe(token);
    expect(currentToken(request("GET", { cookie: token, session: "signed-in" }))).not.toBe(token);
  });
});

describe("roles and permissions", () => {
  const route = staffRoute({ roles: ["admin", "super_admin"], permission: "approve_withdrawals" }, () => "done");

  it("refuses a visitor", async () => {
    expect((await route(signed())).status).toBe(401);
  });

  it("refuses the wrong role", async () => {
    vi.mocked(getActor).mockResolvedValue({ ...admin, role: "collector" });
    vi.mocked(can).mockResolvedValue(true);
    expect((await route(signed())).status).toBe(403);
  });

  it("refuses a role without the permission", async () => {
    vi.mocked(getActor).mockResolvedValue(admin);
    const response = await route(signed());
    expect(await response.json()).toEqual({ ok: false, error: "Your role cannot do that." });
  });

  it("allows a role with the permission", async () => {
    vi.mocked(getActor).mockResolvedValue(admin);
    vi.mocked(can).mockResolvedValue(true);
    expect((await route(signed())).status).toBe(200);
  });
});

describe("input", () => {
  const route = publicRoute(({ input }) => ({
    amount: input.requiredInt("amount", 1),
    note: input.string("note"),
    page: input.queryInt("page"),
  }));

  it("reads whole naira, trimmed strings and query numbers", async () => {
    const token = createToken("");
    const response = await route(
      request("POST", { body: { amount: "1500.9", note: "  " }, header: token, cookie: token, query: "?page=2" }),
    );
    expect(await response.json()).toEqual({ ok: true, data: { amount: 1500, note: null, page: 2 } });
  });

  it.each([
    [{}, "`amount` must be a number."],
    [{ amount: "0x10" }, "`amount` must be a number."],
    [{ amount: 0 }, "`amount` must be at least 1."],
  ])("refuses %o", async (body, error) => {
    const response = await route(signed(body));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error });
  });
});
