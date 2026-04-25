import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import type { NextApiRequest, NextApiResponse } from "next";
import { isDemoOrderingEnabled } from "./config";

const COOKIE_NAME = "wrc_staff_session";
const SESSION_SECONDS = 12 * 60 * 60;

declare global {
  var __wrcSilentOrderingDemoSessionSecret: string | undefined;
}

function getSecret() {
  const secret = process.env.STAFF_SESSION_SECRET;
  if (secret) {
    return secret;
  }

  if (isDemoOrderingEnabled()) {
    globalThis.__wrcSilentOrderingDemoSessionSecret ??=
      randomBytes(32).toString("base64url");
    return globalThis.__wrcSilentOrderingDemoSessionSecret;
  }

  throw new Error("STAFF_SESSION_SECRET is required.");
}

function sign(value: string) {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

function parseCookies(cookieHeader: string | undefined) {
  const cookies = new Map<string, string>();
  for (const part of cookieHeader?.split(";") ?? []) {
    const [key, ...value] = part.trim().split("=");
    if (key) {
      cookies.set(key, value.join("="));
    }
  }
  return cookies;
}

function verifyToken(token: string | undefined) {
  if (!token) {
    return false;
  }

  const [payload, signature] = token.split(".");
  if (!payload || !signature) {
    return false;
  }

  const expected = sign(payload);
  const expectedBuffer = Buffer.from(expected);
  const signatureBuffer = Buffer.from(signature);

  if (
    expectedBuffer.length !== signatureBuffer.length ||
    !timingSafeEqual(expectedBuffer, signatureBuffer)
  ) {
    return false;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof session.exp === "number" && session.exp > Date.now();
  } catch {
    return false;
  }
}

export function isStaffRequest(req: NextApiRequest) {
  const cookies = parseCookies(req.headers.cookie);
  return verifyToken(cookies.get(COOKIE_NAME));
}

export function setStaffSessionCookie(res: NextApiResponse) {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_SECONDS * 1000 })
  ).toString("base64url");
  const token = `${payload}.${sign(payload)}`;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure}`
  );
}

export function clearStaffSessionCookie(res: NextApiResponse) {
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}
