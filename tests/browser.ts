import { NextRequest } from "next/server";
import { expect } from "vitest";
import { POST as loginAdmin } from "@/app/api/login/admin/route";
import { POST as loginCollector } from "@/app/api/login/collector/route";
import { POST as loginSuperAdmin } from "@/app/api/login/super-admin/route";
import { POST as logoutRoute } from "@/app/api/logout/route";
import { GET as session } from "@/app/api/session/route";
import { dispatch } from "@/lib/server/api/routes";

export type Handler = (request: NextRequest) => Promise<Response>;

/** Which door. `true`/`false` are kept so older call sites still read sensibly. */
export type Door = "super_admin" | "admin" | "collector" | boolean;

export class Browser {
  cookies = new Map<string, string>();
  csrf = "";

  private async send(handler: Handler, method: string, url: string, body?: unknown) {
    const headers = new Headers({ cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ") });
    if (method !== "GET") {
      // A form sets its own content type, with the boundary.
      if (!(body instanceof FormData)) headers.set("content-type", "application/json");
      headers.set("x-csrf-token", this.csrf);
    }
    const request = new NextRequest(`http://localhost${url}`, {
      method,
      headers,
      body: method === "GET" ? undefined : body instanceof FormData ? body : JSON.stringify(body ?? {}),
    });
    const response = (await handler(request)) as Response & {
      cookies?: { getAll(): { name: string; value: string }[] };
    };
    for (const { name, value } of response.cookies?.getAll() ?? []) this.cookies.set(name, value);
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("json")) return { status: response.status, type, bytes: new Uint8Array(await response.arrayBuffer()) };
    const json = await response.json();
    if (json.data?.csrf) this.csrf = json.data.csrf;
    return { status: response.status, ...json };
  }

  /** Knocks on one sign-in door. Those are route files, so they are not in the dispatch table. */
  door(kind: "super_admin" | "admin" | "collector", body: Record<string, string>) {
    const handler = kind === "collector" ? loginCollector : kind === "admin" ? loginAdmin : loginSuperAdmin;
    return this.send(handler as Handler, "POST", "/api/login", body);
  }

  /**
   * Any other standalone route file — the ones that set cookies and so cannot live in the
   * dispatch table. `params` is what the segment would have supplied.
   */
  route(handler: Handler, method: string, url: string, body?: unknown, params: Record<string, string> = {}) {
    const wrapped = ((request: NextRequest) =>
      (handler as (r: NextRequest, s: unknown) => Promise<Response>)(
        request, { params: Promise.resolve(params) },
      )) as Handler;
    return this.send(wrapped, method, url, body);
  }

  /** Signs out. Another route file, so it does not go through the dispatch table either. */
  signOut() {
    return this.send(logoutRoute as Handler, "POST", "/api/logout");
  }

  api(method: string, path: string, body?: unknown) {
    const segments = path.split("?")[0].slice(1).split("/");
    return this.send(async (request) => (await dispatch(request, segments))!, method, `/api${path}`, body);
  }
  get = (path: string) => this.api("GET", path);
  post = (path: string, body?: unknown) => this.api("POST", path, body);

  /** Someone who has opened the site but not signed in. */
  static async open() {
    const browser = new Browser();
    await browser.send(session as Handler, "GET", "/api/session");
    return browser;
  }

  /**
   * Signs in through the door that role belongs to. There are three now, and a role offered at
   * the wrong one is refused — so the caller says which, rather than this guessing.
   */
  static async signIn(email: string, secret: string, door: Door = "super_admin") {
    const kind: Door = door === true ? "collector" : door === false ? "admin" : door;
    const handler = kind === "collector" ? loginCollector : kind === "admin" ? loginAdmin : loginSuperAdmin;
    const browser = new Browser();
    await browser.send(session as Handler, "GET", "/api/session");
    const result = await browser.send(handler as Handler, "POST", "/api/login", { email, password: secret });
    expect(result.status, `${email} at the ${kind} door`).toBe(200);
    return browser;
  }
}

