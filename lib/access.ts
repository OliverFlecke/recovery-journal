import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createRemoteJWKSet } from "jose";
import { headers } from "next/headers";
import { verifyAccessToken } from "./access-token";

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

// Returns the verified Cloudflare Access email, or null if the request isn't authorised.
// Fails closed: with CF_ACCESS_* unset (the committed default) every request is rejected.
// Local `next dev` skips the check; for `pnpm preview` put ACCESS_BYPASS=1 in .dev.vars (never deploy it).
export async function getAccessEmail(): Promise<string | null> {
  // Read headers first: it marks the route dynamic, so it is never prerendered at build time.
  const token = (await headers()).get("cf-access-jwt-assertion");
  const { env } = getCloudflareContext();
  if (
    process.env.NODE_ENV === "development" ||
    (env as { ACCESS_BYPASS?: string }).ACCESS_BYPASS === "1"
  )
    return "dev@localhost";

  const team: string = env.CF_ACCESS_TEAM_DOMAIN; // typegen narrows to ""
  const aud: string = env.CF_ACCESS_AUD;
  if (!team || !aud || !token) return null;

  jwks ??= createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`));
  return verifyAccessToken(token, jwks, team, aud);
}

export async function requireAccess(): Promise<string> {
  const email = await getAccessEmail();
  if (!email) throw new Error("Unauthorized");
  return email;
}
