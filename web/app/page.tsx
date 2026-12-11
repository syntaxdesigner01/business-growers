import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import { SiteStyles } from "@/components/site/SiteStyles";
import Main from "@/components/views/Main";

export const metadata: Metadata = { title: "Business Growers" };

export default function Home() {
  return (
    <>
      <SiteStyles />
      <PageStyles view="Main" />
      <Main />
    </>
  );
}
