import { publicRoute } from "@/lib/server/api/route";
import { confirmCollectorReset } from "@/lib/server/services/reset";

/** The collector's half of the office's two-factor PIN reset. */
export const POST = publicRoute(async ({ input }) => {
  await confirmCollectorReset(input.required("token"), input.required("otp"), input.required("pin"));
  return { confirmed: true };
});
