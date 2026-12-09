import { NextResponse } from "next/server";

// One shape out: { ok: true, data } or { ok: false, error }.
const headers = { "Cache-Control": "no-store" };

export function ok(data: unknown = null, status = 200) {
  return NextResponse.json({ ok: true, data }, { status, headers });
}

export function fail(error: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error, ...extra }, { status, headers });
}
