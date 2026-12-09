import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Business Growers",
  description: "Business Growers Thrift & Credit Co-op",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
