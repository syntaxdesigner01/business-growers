import type { Metadata } from "next";
import { SiteStyles } from "@/components/site/SiteStyles";
import { PageStyles } from "@/components/PageStyles";
import Privacy from "@/components/views/Privacy";

export const metadata: Metadata = { title: "Business Growers — Privacy Policy" };

export default function Page() {
  return (
    <>
      <SiteStyles />
      <PageStyles view="Privacy" />
      <Privacy />
    </>
  );
}
