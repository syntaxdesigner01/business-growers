import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is deliberately off: nearly every screen is live data behind a sign-in.
  poweredByHeader: false,
};

export default nextConfig;
