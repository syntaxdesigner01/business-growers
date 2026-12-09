import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import About from "@/components/views/About";

export const metadata: Metadata = { title: "Business Growers — About Us" };

export default function Page() {
  return (
    <>
      <PageStyles view="About" />
      <About />
    </>
  );
}
