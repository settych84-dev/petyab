import type { Ad } from "./types";

export function isExpired(ad: Pick<Ad, "status" | "expires_at">) {
  return ad.status === "approved" && !!ad.expires_at && new Date(ad.expires_at.replace(" ", "T")) < new Date();
}

/** وضعیتی که به کاربر نشان می‌دهیم (منقضی شده هم یک وضعیت حساب می‌شود) */
export function displayStatus(ad: Pick<Ad, "status" | "expires_at">) {
  return isExpired(ad) ? "expired" : ad.status;
}

/** چند روز تا پایان آگهی مانده (منفی یعنی گذشته) */
export function daysLeft(ad: Pick<Ad, "expires_at">) {
  if (!ad.expires_at) return null;
  return Math.ceil((new Date(ad.expires_at.replace(" ", "T")).getTime() - Date.now()) / 864e5);
}
