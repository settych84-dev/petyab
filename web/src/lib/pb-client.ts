"use client";

import PocketBase from "pocketbase";
import { PB_URL } from "./pb";

// یک اتصال مشترک در مرورگر؛ ورود کاربر در localStorage نگه داشته می‌شود
let client: PocketBase | null = null;
export function browserPb() {
  if (!client) {
    client = new PocketBase(PB_URL);
    client.autoCancellation(false);
    refreshLogin(client);
  }
  return client;
}

/**
 * در هر بازدید، ورود کاربر را تمدید می‌کند تا ۳۰ روز از نو شروع شود.
 * اگر حساب حذف یا ورود باطل شده باشد، کاربر خارج می‌شود.
 */
function refreshLogin(pb: PocketBase) {
  if (!pb.authStore.isValid) return;
  pb.collection("users")
    .authRefresh()
    .catch((err: { status?: number }) => {
      if (err?.status === 401 || err?.status === 403 || err?.status === 404) pb.authStore.clear();
    });
}

/** پیام خطای فارسی سرور را بیرون می‌کشد */
export function errorMessage(err: unknown, fallback = "خطایی پیش آمد. دوباره تلاش کنید.") {
  const e = err as { response?: { message?: string }; message?: string };
  return e?.response?.message || fallback;
}
