import { staffRoute } from "@/lib/server/api/route";
import { sendCollectorCode } from "@/lib/server/services/reset";

/** The one-time code comes back once, for the office to read to the collector by phone. */
export const POST = staffRoute({ roles: ["super_admin"] }, ({ params, actor }) =>
  sendCollectorCode(Number(params.id), actor.id),
);
