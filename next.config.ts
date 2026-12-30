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

// The only third-party origins anything on this site actually loads from — Google Fonts, for
// the stylesheet and the font files it names. Cloudinary never appears here: saver and staff
// photos go through our own /api/photos/:kind/:id gate, the browser never talks to Cloudinary
// directly. Loose enough not to break the hand-built inline SVG charts and the one sanctioned
// use of a computed per-row inline style (docs/design_architecture.md §1a) — both are same-
// document, not externally loaded, so neither needs a CSP allowance of its own.
// `'unsafe-inline'` on script-src is a real gap — Next.js inlines its own hydration/RSC payload
// scripts with no nonce support configured, and blocking them breaks every page outright. A
// nonce-based CSP would close it properly; until then, this still stops the thing a CSP is
// usually asked to stop in practice — loading a script from somewhere that isn't this origin —
// and the app has no `dangerouslySetInnerHTML` anywhere, so there's no obvious way for someone
// else's HTML to reach the page and exploit the gap.
// Dev mode's own hot-reload (webpack/Turbopack's react-refresh) runs through eval(), which a CSP
// this strict refuses outright — that's a dev-tooling fact, not a production one, so the
// allowance is dev-only and never ships.
const DEV = process.env.NODE_ENV !== "production";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${DEV ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  `connect-src 'self'${DEV ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Meaningless over plain HTTP, so only sent in production — local dev is never HTTPS.
  ...(DEV ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  // Cache Components is deliberately off: nearly every screen is live data behind a sign-in.
  poweredByHeader: false,
  // Lets a phone on the same Wi-Fi open the dev server (http://<this PC's address>:3000). Without this the
  // page loads but its scripts are blocked, so the menu, forms and counters are dead. Dev only.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  // The screens were written for a browser that renders once and then patches. Strict mode's
  // second dev-only mount would double every data load for no benefit.
  reactStrictMode: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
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
