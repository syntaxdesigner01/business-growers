import type { Metadata } from "next";
import { SiteStyles } from "@/components/site/SiteStyles";
import { PageStyles } from "@/components/PageStyles";
import About from "@/components/views/About";

export const metadata: Metadata = { title: "Business Growers — About Us" };

export default function Page() {
  return (
    <>
      <SiteStyles />
      <PageStyles view="About" />
      <About />
    </>
  );
}
