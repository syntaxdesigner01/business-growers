import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import { CollectorLoginScreen } from "@/components/screens";
import { skipIfSignedIn } from "@/lib/server/pages";

export const metadata: Metadata = { title: "Business Growers — Collector sign in" };

export default async function Page() {
  await skipIfSignedIn();
  return (
    <>
      <PageStyles view="CollectorLogin" />
      <CollectorLoginScreen />
    </>
  );
}
