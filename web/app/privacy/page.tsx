import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import Privacy from "@/components/views/Privacy";

export const metadata: Metadata = { title: "Business Growers — Privacy Policy" };

export default function Page() {
  return (
    <>
      <PageStyles view="Privacy" />
      <Privacy />
    </>
  );
}
