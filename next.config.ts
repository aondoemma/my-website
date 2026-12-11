import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config) => {
    config.watchOptions = {
      ignored: ["**/node_modules/**", "/data/**", "/"],
      poll: 1000,
    };
    return config;
  },
};

export default nextConfig;
