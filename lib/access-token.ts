import { type CryptoKey, type JWTVerifyGetKey, jwtVerify } from "jose";

// Verifies a Cloudflare Access JWT. Returns the user's email, or null if invalid.
// team: "<team>.cloudflareaccess.com"; aud: the Access application's AUD tag.
export async function verifyAccessToken(
  token: string,
  key: CryptoKey | JWTVerifyGetKey,
  team: string,
  aud: string,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, key as CryptoKey, {
      issuer: `https://${team}`,
      audience: aud,
      algorithms: ["RS256"],
    });
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}
