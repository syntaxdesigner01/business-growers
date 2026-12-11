import { publicRoute } from "@/lib/server/api/route";
import { forgotAdminPassword } from "@/lib/server/services/reset";

export const POST = publicRoute(async ({ input }) => {
  await forgotAdminPassword(input.required("email"));
  return { sent: true };
});
