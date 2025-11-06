/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";

/** @type {import("next").NextConfig} */
const config = {
  devIndicators: false,
  async rewrites() {
    if (process.env.NEXT_PUBLIC_API_URL) {
      return [
        {
          source: "/api/meeting/:path*",
          destination: `${process.env.NEXT_PUBLIC_API_URL}/api/meeting/:path*`,
        },
      ];
    }
    return [];
  },
};

export default config;
