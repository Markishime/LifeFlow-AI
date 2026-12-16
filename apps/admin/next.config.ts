import path from "path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: process.env.CONTAINER_BUILD === "true" ? "standalone" : undefined,
  outputFileTracingRoot: path.resolve(__dirname, "../.."),
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  transpilePackages: ["@lifeflow/api-contracts"],
};

export default config;
