import type { MetadataRoute } from "next";

// Only collectors realistically install this — the admin console is desk work. The manifest is
// scoped and started at the collector door, so "Add to Home Screen" takes them straight there.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Business Growers Collector",
    short_name: "BG Collector",
    description: "Record today's collection round, even with no network.",
    start_url: "/collector/login",
    scope: "/collector",
    display: "standalone",
    background_color: "#FAF7EE",
    theme_color: "#E3B93C",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
