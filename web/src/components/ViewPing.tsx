"use client";

import { useEffect } from "react";
import { PB_URL } from "@/lib/pb";

/** یک بازدید برای آگهی ثبت می‌کند (هر آگهی یک بار در هر نشست مرورگر) */
export default function ViewPing({ id }: { id: string }) {
  useEffect(() => {
    const key = `viewed:${id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    fetch(`${PB_URL}/api/ads/${id}/view`, { method: "POST" }).catch(() => {});
  }, [id]);
  return null;
}
