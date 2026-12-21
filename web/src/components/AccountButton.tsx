"use client";

import Link from "next/link";
import { faDigits } from "@/lib/format";
import { useAuth } from "@/lib/use-auth";
import { useUnread } from "@/lib/use-unread";

export default function AccountButton() {
  const { user, ready } = useAuth();
  const unread = useUnread();
  if (!ready) return <span className="w-16" />;
  return (
    <span className="flex items-center gap-1">
      {user?.is_admin && (
        <Link href="/admin" className="rounded-lg px-2 py-1.5 hover:bg-stone-100">مدیریت</Link>
      )}
      {user && (
        <Link href="/messages" className="relative rounded-lg px-2 py-1.5 hover:bg-stone-100" aria-label="پیام‌ها">
          💬<span className="hidden sm:inline"> پیام‌ها</span>
          {unread > 0 && (
            <span className="absolute -top-1 -left-1 min-w-5 rounded-full bg-red-500 px-1 text-center text-[11px] font-bold leading-5 text-white">
              {faDigits(unread)}
            </span>
          )}
        </Link>
      )}
      <Link href="/my" className="rounded-lg px-2 py-1.5 hover:bg-stone-100">
        {user ? "حساب من" : "ورود"}
      </Link>
    </span>
  );
}
