import type { NextConfig } from "next";

// Old addresses that still work, as in public/index.php of the PHP app: the phone-only pages under
// /m, and the design-file names (/Admin.html and the older /Admin.dc.html).
const GONE: Record<string, string> = {
  "/m": "/",
  "/m/about": "/about",
  "/m/contact": "/contact",
  "/m/privacy": "/privacy",
  "/m/staff/login": "/collector/login",
  "/m/collector": "/collector",
};

const DESIGN_FILES: Record<string, string> = {
  Main: "/", About: "/about", Contact: "/contact", Privacy: "/privacy",
  AdminLogin: "/staff/login", CollectorLogin: "/collector/login", Admin: "/admin", Collector: "/collector",
  // Names from when each page came in a desktop and a phone version.
  Mobile: "/", MobileAbout: "/about", MobileContact: "/contact", MobilePrivacy: "/privacy",
  CollectorApp: "/collector", CollectorDesk: "/collector",
};

const nextConfig: NextConfig = {
  // Cache Components is deliberately off: nearly every screen is live data behind a sign-in.
  poweredByHeader: false,
  // Lets a phone on the same Wi-Fi open the dev server (http://<this PC's address>:3000). Without this the
  // page loads but its scripts are blocked, so the menu, forms and counters are dead. Dev only.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  // The screens were written for a browser that renders once and then patches. Strict mode's
  // second dev-only mount would double every data load for no benefit.
  reactStrictMode: false,
  async redirects() {
    return [
      ...Object.entries(GONE).map(([source, destination]) => ({ source, destination, permanent: true })),
      ...Object.entries(DESIGN_FILES).flatMap(([name, destination]) => [
        { source: `/${name}.html`, destination, permanent: true },
        { source: `/${name}.dc.html`, destination, permanent: true },
      ]),
    ];
  },
};

export default nextConfig;
