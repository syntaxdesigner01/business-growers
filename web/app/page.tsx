import type { Metadata } from "next";
import { PageStyles } from "@/components/PageStyles";
import Main from "@/components/views/Main";

export const metadata: Metadata = { title: "Business Growers" };

export default function Home() {
  return (
    <>
      <PageStyles view="Main" />
      <Main />
    </>
  );
}
