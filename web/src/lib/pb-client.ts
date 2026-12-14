"use client";

import PocketBase from "pocketbase";
import { PB_URL } from "./pb";

// یک اتصال مشترک در مرورگر؛ ورود کاربر در localStorage نگه داشته می‌شود
let client: PocketBase | null = null;
export function browserPb() {
  if (!client) {
    client = new PocketBase(PB_URL);
    client.autoCancellation(false);
  }
  return client;
}

/** پیام خطای فارسی سرور را بیرون می‌کشد */
export function errorMessage(err: unknown, fallback = "خطایی پیش آمد. دوباره تلاش کنید.") {
  const e = err as { response?: { message?: string }; message?: string };
  return e?.response?.message || fallback;
}
