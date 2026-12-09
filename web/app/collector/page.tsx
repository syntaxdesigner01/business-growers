import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import { CollectorScreen } from "@/components/screens";
import { requireRole } from "@/lib/server/pages";

export const metadata: Metadata = { title: "Business Growers — Collector app" };

export default async function Page() {
  await requireRole(["collector"], "/collector/login", "/collector");
  return (
    <>
      <PageStyles view="Collector" />
      <CollectorScreen />
    </>
  );
}
