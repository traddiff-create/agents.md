import { createHash, timingSafeEqual } from "crypto";
import type { NextApiRequest, NextApiResponse } from "next";
import { isDemoOrderingEnabled } from "@/lib/silent-ordering/config";
import { setStaffSessionCookie } from "@/lib/silent-ordering/staff-session";

type LoginAttempt = {
  count: number;
  resetAt: number;
  lockedUntil: number;
};

declare global {
  var __wrcStaffLoginAttempts: Map<string, LoginAttempt> | undefined;
}

const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const LOCKOUT_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 6;

function loginAttempts() {
  globalThis.__wrcStaffLoginAttempts ??= new Map();
  return globalThis.__wrcStaffLoginAttempts;
}

function clientKey(req: NextApiRequest) {
  const forwardedFor = req.headers["x-forwarded-for"];
  if (typeof forwardedFor === "string") {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }

  return req.socket.remoteAddress ?? "unknown";
}

function getAttempt(key: string, now: number) {
  const attempts = loginAttempts();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    const next = { count: 0, resetAt: now + ATTEMPT_WINDOW_MS, lockedUntil: 0 };
    attempts.set(key, next);
    return next;
  }

  return current;
}

function recordFailedAttempt(key: string) {
  const now = Date.now();
  const attempt = getAttempt(key, now);
  attempt.count += 1;
  if (attempt.count >= MAX_ATTEMPTS) {
    attempt.lockedUntil = now + LOCKOUT_MS;
  }
}

function clearAttempts(key: string) {
  loginAttempts().delete(key);
}

function safeCompare(left: string, right: string) {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const key = clientKey(req);
  const attempt = getAttempt(key, Date.now());
  if (attempt.lockedUntil > Date.now()) {
    return res.status(429).json({ error: "Too many attempts. Try again soon." });
  }

  const expectedPin = process.env.STAFF_ORDER_PIN;
  if (!expectedPin) {
    if (isDemoOrderingEnabled()) {
      setStaffSessionCookie(res);
      return res.status(200).json({ ok: true, demo: true });
    }

    return res.status(500).json({ error: "Staff ordering PIN is not set." });
  }

  const providedPin = typeof req.body?.pin === "string" ? req.body.pin : "";

  if (!safeCompare(providedPin, expectedPin)) {
    recordFailedAttempt(key);
    return res.status(401).json({ error: "Incorrect staff PIN." });
  }

  clearAttempts(key);
  setStaffSessionCookie(res);
  return res.status(200).json({ ok: true });
}
