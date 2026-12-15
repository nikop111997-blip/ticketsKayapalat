
import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "kayapalat_admin_session";
const SESSION_DURATION = 12 * 60 * 60 * 1000;

function createSignature(payload) {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
}

function safeCompare(a, b) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  return (
    first.length === second.length &&
    crypto.timingSafeEqual(first, second)
  );
}

export function verifyAdminPassword(password) {
  const expected = process.env.ADMIN_DASHBOARD_SECRET;

  if (!expected || typeof password !== "string") {
    return false;
  }

  return safeCompare(password, expected);
}

export function createAdminSession() {
  const issuedAt = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ issuedAt })
  ).toString("base64url");

  return `${payload}.${createSignature(payload)}`;
}

export function verifyAdminSession(token) {
  if (typeof token !== "string") return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;

  if (!payload || !signature) return false;

  const expectedSignature = createSignature(payload);

  if (!safeCompare(signature, expectedSignature)) {
    return false;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    const issuedAt = decoded.issuedAt;
    const now = Date.now();

    return (
      Number.isSafeInteger(issuedAt) &&
      issuedAt <= now &&
      now - issuedAt < SESSION_DURATION
    );
  } catch {
    return false;
  }
}

export async function setAdminSession() {
  const cookieStore = await cookies();

  cookieStore.set(
    COOKIE_NAME,
    createAdminSession(),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_DURATION / 1000,
    }
  );
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  return verifyAdminSession(token);
}

export async function clearAdminSession() {
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
