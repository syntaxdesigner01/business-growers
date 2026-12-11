import { databaseStatus } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    { app: "ok", node: process.version, database: await databaseStatus() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
