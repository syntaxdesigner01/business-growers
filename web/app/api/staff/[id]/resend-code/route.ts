import { staffRoute } from "@/lib/server/api/route";
import { resendCollectorCode } from "@/lib/server/services/reset";

export const POST = staffRoute({ roles: ["super_admin"] }, async ({ params, actor }) => {
  await resendCollectorCode(Number(params.id), actor.id);
  return { resent: true };
});
