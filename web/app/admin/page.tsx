import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import { AdminScreen } from "@/components/screens";
import { requireRole } from "@/lib/server/pages";

export const metadata: Metadata = { title: "Business Growers — Admin dashboard" };

export default async function Page() {
  await requireRole(["admin", "super_admin"], "/staff/login", "/admin");
  return (
    <>
      <PageStyles view="Admin" />
      <AdminScreen />
    </>
  );
}
