import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "admin_session";
export const ADMIN_SESSION_SECONDS = 72 * 60 * 60;

export type AdminSessionClaims = {
  sub: string;
  email: string;
  sid: string;
  iat: number;
  exp: number;
};

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 bytes");
  }
  return secret;
}

function signature(payload: string): string {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

export function createAdminSessionToken(
  identity: Pick<AdminSessionClaims, "sub" | "email" | "sid">,
  now = Math.floor(Date.now() / 1000),
): string {
  const claims: AdminSessionClaims = {
    ...identity,
    email: identity.email.toLowerCase(),
    iat: now,
    exp: now + ADMIN_SESSION_SECONDS,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function hashAdminOtp(userId: string, code: string): string {
  return createHmac("sha256", getSecret())
    .update(`admin-email-code:${userId}:${code.toUpperCase()}`)
    .digest("hex");
}

function verifyToken(token: string): AdminSessionClaims | null {
  const [payload, suppliedSignature, extra] = token.split(".");
  if (!payload || !suppliedSignature || extra) return null;

  let expectedSignature: Buffer;
  try {
    expectedSignature = Buffer.from(signature(payload), "base64url");
  } catch {
    return null;
  }
  const receivedSignature = Buffer.from(suppliedSignature, "base64url");
  if (
    expectedSignature.length !== receivedSignature.length ||
    !timingSafeEqual(expectedSignature, receivedSignature)
  ) return null;

  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AdminSessionClaims;
    const now = Math.floor(Date.now() / 1000);
    if (
      typeof claims.sub !== "string" ||
      typeof claims.email !== "string" ||
      typeof claims.sid !== "string" ||
      !Number.isInteger(claims.iat) ||
      !Number.isInteger(claims.exp) ||
      claims.exp <= now ||
      claims.exp - claims.iat !== ADMIN_SESSION_SECONDS
    ) return null;
    return claims;
  } catch {
    return null;
  }
}

export async function getAdminSessionClaims(): Promise<AdminSessionClaims | null> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}
