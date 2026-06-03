import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: {
      allowedOrigins: ["localhost:3000"],
    },
  },
  images: {
    remotePatterns: [],
  },
  allowedDevOrigins: ["debra-belonoid-allowably.ngrok-free.dev"],
};

export default nextConfig;
