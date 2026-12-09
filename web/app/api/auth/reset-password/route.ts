import { publicRoute } from "@/lib/server/api/route";
import { resetAdminPassword } from "@/lib/server/services/reset";

export const POST = publicRoute(async ({ input }) => {
  await resetAdminPassword(input.required("token"), input.required("password"));
  return { reset: true };
});
