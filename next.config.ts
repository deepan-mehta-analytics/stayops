import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.TEST_BUILD_FOLDER || ".next",         // browser tests build beside the normal copy, not over it
  allowedDevOrigins: ["host.docker.internal"],              // allow Docker MCP browser to load JS bundles in dev
};

export default nextConfig;
