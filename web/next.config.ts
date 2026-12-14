import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // خروجی مستقل: برای اجرا روی سرور فقط پوشه .next/standalone لازم است
  output: "standalone",
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
