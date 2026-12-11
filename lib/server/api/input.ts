import type { NextRequest } from "next/server";
import { HttpError } from "./errors";

/** A number or a numeric string. Anything else (including "" and "0x1A") is not a number. */
function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !/^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(value)) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** The request's query string and body, read the same way the PHP app read them. */
export class Input {
  constructor(
    private readonly searchParams: URLSearchParams,
    private readonly body: Record<string, unknown>,
    /** Set on multipart requests, for photo uploads. */
    readonly form: FormData | null = null,
  ) {}

  static async from(request: NextRequest): Promise<Input> {
    const type = request.headers.get("content-type") ?? "";
    let body: Record<string, unknown> = {};
    let form: FormData | null = null;

    if (request.method !== "GET" && request.method !== "HEAD") {
      if (type.includes("json")) {
        const decoded: unknown = await request.json().catch(() => null);
        if (decoded !== null && typeof decoded === "object") body = decoded as Record<string, unknown>;
      } else if (type.includes("multipart/form-data") || type.includes("application/x-www-form-urlencoded")) {
        form = await request.formData().catch(() => null);
        form?.forEach((value, key) => {
          if (typeof value === "string") body[key] = value;
        });
      }
    }
    return new Input(request.nextUrl.searchParams, body, form);
  }

  query(key: string): string | null {
    return this.searchParams.get(key) || null;
  }

  queryInt(key: string): number | null {
    const number = toNumber(this.query(key));
    return number === null ? null : Math.trunc(number);
  }

  value(key: string): unknown {
    return Object.hasOwn(this.body, key) ? this.body[key] : undefined;
  }

  all(): Readonly<Record<string, unknown>> {
    return this.body;
  }

  string(key: string): string | null {
    const value = this.value(key);
    if (!["string", "number", "boolean"].includes(typeof value)) return null;
    return String(value).trim() || null;
  }

  required(key: string): string {
    const value = this.string(key);
    if (value === null) throw HttpError.badRequest(`\`${key}\` is required.`);
    return value;
  }

  /** Money is always a whole number of naira. */
  requiredInt(key: string, min = 0): number {
    const number = toNumber(this.value(key));
    if (number === null) throw HttpError.badRequest(`\`${key}\` must be a number.`);
    const whole = Math.trunc(number);
    if (whole < min) throw HttpError.badRequest(`\`${key}\` must be at least ${min}.`);
    return whole;
  }

  optionalInt(key: string): number | null {
    const number = toNumber(this.value(key));
    return number === null ? null : Math.trunc(number);
  }

  oneOf<T extends string>(key: string, allowed: readonly T[]): T | null {
    const value = this.string(key);
    if (value !== null && !(allowed as readonly string[]).includes(value)) {
      throw HttpError.badRequest(`\`${key}\` must be one of: ${allowed.join(", ")}.`);
    }
    return value as T | null;
  }
}
