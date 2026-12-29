import { createHmac, timingSafeEqual } from "node:crypto";

export const AUTH_COOKIE = "marietta_admin_token";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function sessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("ADMIN_SESSION_SECRET must be at least 32 characters.");
  return secret;
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("hex");
}

export function createAdminSession(): string {
  const issuedAt = Math.floor(Date.now() / 1000).toString();
  return `${issuedAt}.${sign(issuedAt)}`;
}

export function verifyAdminSession(token: string | undefined): boolean {
  if (!token) return false;
  const [issuedAt, signature, extra] = token.split(".");
  if (!issuedAt || !signature || extra || !/^\d+$/.test(issuedAt) || !/^[a-f0-9]{64}$/.test(signature)) return false;
  const age = Math.floor(Date.now() / 1000) - Number(issuedAt);
  if (age < 0 || age > SESSION_SECONDS) return false;
  try {
    return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(sign(issuedAt), "hex"));
  } catch {
    return false;
  }
}

export function validAdminCredentials(email: string, password: string): boolean {
  const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedEmail || !expectedPassword || !process.env.ADMIN_SESSION_SECRET) {
    throw new Error("Admin credentials are not configured.");
  }
  const emailDigest = createHmac("sha256", sessionSecret()).update(email.trim().toLowerCase()).digest();
  const expectedEmailDigest = createHmac("sha256", sessionSecret()).update(expectedEmail).digest();
  const passwordDigest = createHmac("sha256", sessionSecret()).update(password).digest();
  const expectedPasswordDigest = createHmac("sha256", sessionSecret()).update(expectedPassword).digest();
  return timingSafeEqual(emailDigest, expectedEmailDigest) && timingSafeEqual(passwordDigest, expectedPasswordDigest);
}
