"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { startSession, verifyPassword } from "@/lib/auth";

export type LoginState = { ok: false; message: string } | null;

const attempts = new Map<string, { count: number; reset: number }>();

async function clientKey() {
  const store = await headers();
  return (
    store.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    store.get("x-real-ip") ||
    "local"
  );
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const key = await clientKey();
  const now = Date.now();
  const entry = attempts.get(key);

  if (entry && entry.reset > now && entry.count >= 6) {
    return {
      ok: false,
      message: "تلاش‌های ناموفق زیاد بوده؛ چند دقیقه بعد دوباره امتحان کنید.",
    };
  }

  const password = String(formData.get("password") ?? "");
  if (!password) {
    return { ok: false, message: "رمز عبور را وارد کنید." };
  }

  if (!verifyPassword(password)) {
    const current = entry && entry.reset > now ? entry : { count: 0, reset: now + 600_000 };
    current.count += 1;
    attempts.set(key, current);
    return { ok: false, message: "رمز عبور درست نیست." };
  }

  attempts.delete(key);
  await startSession();
  redirect("/admin");
}
