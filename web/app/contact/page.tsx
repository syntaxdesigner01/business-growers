import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import Contact from "@/components/views/Contact";

export const metadata: Metadata = { title: "Business Growers — Contact Us" };

export default function Page() {
  return (
    <>
      <PageStyles view="Contact" />
      <Contact />
    </>
  );
}
