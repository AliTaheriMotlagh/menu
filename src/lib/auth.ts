import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";

const COOKIE = "atash_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function sessionSecret() {
  const row = getDb()
    .prepare("SELECT value FROM settings WHERE key = 'session_secret'")
    .get() as { value: string } | undefined;
  return row?.value ?? "fallback-secret";
}

function sign(value: string) {
  return crypto
    .createHmac("sha256", sessionSecret())
    .update(value)
    .digest("base64url");
}

function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export async function getSession(): Promise<{ exp: number } | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!safeEqual(sign(body), signature)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as {
      exp?: number;
    };
    if (!payload.exp || payload.exp < Date.now()) return null;
    return { exp: payload.exp };
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

function passwordRow() {
  return getDb()
    .prepare("SELECT value FROM settings WHERE key = 'password_hash'")
    .get() as { value: string } | undefined;
}

export function verifyPassword(password: string) {
  const row = passwordRow();
  if (!row) return false;
  const [salt, hash] = row.value.split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString("hex");
  return safeEqual(candidate, hash);
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

export async function startSession() {
  const body = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_SECONDS * 1000 })
  ).toString("base64url");
  const token = `${body}.${sign(body)}`;
  const proto = (await headers()).get("x-forwarded-proto") ?? "http";
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: proto === "https",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export function isDefaultPassword() {
  const row = getDb()
    .prepare("SELECT value FROM settings WHERE key = 'password_changed'")
    .get() as { value: string } | undefined;
  return row?.value !== "1" && process.env.ADMIN_PASSWORD == null;
}
