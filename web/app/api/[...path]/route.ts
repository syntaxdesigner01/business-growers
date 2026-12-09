import { fail } from "@/lib/server/api/response";

// Any /api path with no route of its own answers in the usual JSON shape.
const notFound = () => fail("No such endpoint.", 404);

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
