import type { NextRequest } from "next/server";
import { fail } from "@/lib/server/api/response";
import { dispatch } from "@/lib/server/api/routes";

// Every /api path without a route file of its own is looked up in the route table.
async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return (await dispatch(request, (await context.params).path)) ?? fail("No such endpoint.", 404);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
