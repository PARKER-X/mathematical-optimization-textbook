import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // SolverLab solves its first model while the site is built, with the solver as Node finds it
  serverExternalPackages: ["highs"],
};

export default nextConfig;
