import assert from "node:assert/strict";
import { test } from "node:test";
import { generateKeyPair, SignJWT } from "jose";
import { verifyAccessToken } from "./access-token.ts";

const team = "t.cloudflareaccess.com";
const sign = (
  key: CryptoKey,
  o: { iss?: string; aud?: string; exp?: string },
) =>
  new SignJWT({ email: "a@b.c" })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(o.iss ?? `https://${team}`)
    .setAudience(o.aud ?? "AUD")
    .setExpirationTime(o.exp ?? "1h")
    .sign(key);

test("access token", async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const other = await generateKeyPair("RS256");
  const ok = (t: string) => verifyAccessToken(t, publicKey, team, "AUD");
  assert.equal(await ok(await sign(privateKey, {})), "a@b.c");
  assert.equal(await ok(await sign(privateKey, { aud: "x" })), null);
  assert.equal(await ok(await sign(privateKey, { iss: "https://evil" })), null);
  assert.equal(await ok(await sign(privateKey, { exp: "-1h" })), null);
  assert.equal(await ok(await sign(other.privateKey, {})), null);
  assert.equal(await ok("garbage"), null);
});
