import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// cacheComponents/partialPrefetching are off: on Workers (OpenNext) every dynamic request hangs
	// ("Worker's code had hung", 500). The app is fully dynamic anyway.
	reactCompiler: true,
	experimental: { authInterrupts: true }, // enables unauthorized() + app/unauthorized.tsx
};

initOpenNextCloudflareForDev(
	process.env.E2E ? { persist: { path: ".wrangler/e2e/v3" } } : undefined,
);

export default nextConfig;
