import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Business Growers",
  description: "Business Growers Thrift & Credit Co-op",
  icons: { icon: "/assets/img/logo-lady.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0D0D0D",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Caveat:wght@600;700&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=JetBrains+Mono:wght@500&display=swap"
        />
        <link rel="stylesheet" href="/assets/css/app.css" precedence="default" />
        <link rel="stylesheet" href="/assets/css/base.css" precedence="default" />
      </head>
      <body>
        <div id="app">{children}</div>
        <noscript>
          <p style={{ padding: 24, fontFamily: "sans-serif" }}>Please turn on JavaScript to use Business Growers.</p>
        </noscript>
      </body>
    </html>
  );
}
