import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import { AdminLoginScreen } from "@/components/screens";
import { skipIfSignedIn } from "@/lib/server/pages";

export const metadata: Metadata = { title: "Business Growers — Super admin sign in" };

// The owner's door. The same screen as /staff/login, which reads the path it is on to know
// which sign-in it is — see components/views/AdminLogin.tsx.
export default async function Page() {
  await skipIfSignedIn();
  return (
    <>
      <PageStyles view="AdminLogin" />
      <AdminLoginScreen />
    </>
  );
}
