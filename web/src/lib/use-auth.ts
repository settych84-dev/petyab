"use client";

import { useSyncExternalStore } from "react";
import type { RecordModel } from "pocketbase";
import { browserPb } from "./pb-client";

const subscribe = (cb: () => void) => browserPb().authStore.onChange(cb);
// authStore هر بار شیء تازه می‌سازد؛ برای جلوگیری از رندر بی‌پایان، نتیجه را بر اساس توکن نگه می‌داریم
let cache: { key: string; user: RecordModel | null } = { key: "\u0000", user: null };
const getSnapshot = () => {
  const s = browserPb().authStore;
  const user = s.isValid ? s.record : null;
  const key = user ? s.token + JSON.stringify(user) : "";
  if (key !== cache.key) cache = { key, user };
  return cache.user;
};
// در سرور هنوز معلوم نیست کاربر وارد شده یا نه
const getServerSnapshot = () => undefined;

/** کاربر واردشده را برمی‌گرداند و با ورود/خروج به‌روز می‌شود. ready یعنی وضعیت ورود خوانده شده */
export function useAuth() {
  const user: RecordModel | null | undefined = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { user: user ?? null, ready: user !== undefined, logout: () => browserPb().authStore.clear() };
}
