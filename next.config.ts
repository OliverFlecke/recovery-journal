import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents/partialPrefetching are off: on Workers (OpenNext) every dynamic request hangs
  // ("Worker's code had hung", 500). The app is fully dynamic anyway.
  reactCompiler: true,
  experimental: { authInterrupts: true }, // enables unauthorized() + app/unauthorized.tsx
};

initOpenNextCloudflareForDev();

export default nextConfig;
