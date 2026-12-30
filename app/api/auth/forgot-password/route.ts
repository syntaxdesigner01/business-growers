import { publicRoute } from "@/lib/server/api/route";
import { forgotPassword } from "@/lib/server/services/reset";

export const POST = publicRoute(async ({ input }) => {
  await forgotPassword(input.required("email"));
  return { sent: true };
});
