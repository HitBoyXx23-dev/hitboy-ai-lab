import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Export a static site: Vercel only serves the app. No server functions or inference APIs.
  output: "export",
  trailingSlash: true,
  poweredByHeader: false
};

export default nextConfig;
