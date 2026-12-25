import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/**/*": ["./demo-cache/**/*"],
  },
};

export default nextConfig;
