import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Headers every response carries. See docs/technical-design.md, "Security and privacy".
const securityHeaders = [
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The build leaves the tests out, so one that can't load doesn't stop the app from
  // building and hide the end-to-end results. `npm run typecheck` checks everything.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  async headers() {
    const privatePage = [{ key: "Cache-Control", value: "private, no-store" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      // Pages that depend on who is asking are never cached.
      ...["/sign-in", "/games/:path*", "/account"].map((source) => ({ source, headers: privatePage })),
    ];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
