import { NextRequest } from "next/server";
import { expect } from "vitest";
import { POST as loginAdmin } from "@/app/api/login/admin/route";
import { POST as loginCollector } from "@/app/api/login/collector/route";
import { GET as session } from "@/app/api/session/route";
import { dispatch } from "@/lib/server/api/routes";

export type Handler = (request: NextRequest) => Promise<Response>;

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

  static async signIn(email: string, secret: string, collector = false) {
    const browser = new Browser();
    await browser.send(session as Handler, "GET", "/api/session");
    const result = await browser.send(
      (collector ? loginCollector : loginAdmin) as Handler,
      "POST",
      "/api/login",
      collector ? { email, pin: secret } : { email, password: secret },
    );
    expect(result.status).toBe(200);
    return browser;
  }
}

