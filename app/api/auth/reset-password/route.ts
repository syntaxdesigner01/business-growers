import { publicRoute } from "@/lib/server/api/route";
import { resetPassword } from "@/lib/server/services/reset";

export const POST = publicRoute(async ({ input }) => {
  await resetPassword(input.required("token"), input.required("password"));
  return { reset: true };
});
