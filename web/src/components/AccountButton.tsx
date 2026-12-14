"use client";

import Link from "next/link";
import { useAuth } from "@/lib/use-auth";

export default function AccountButton() {
  const { user, ready } = useAuth();
  if (!ready) return <span className="w-16" />;
  return (
    <span className="flex items-center gap-1">
      {user?.is_admin && (
        <Link href="/admin" className="rounded-lg px-2 py-1.5 hover:bg-stone-100">مدیریت</Link>
      )}
      <Link href="/my" className="rounded-lg px-2 py-1.5 hover:bg-stone-100">
        {user ? "حساب من" : "ورود"}
      </Link>
    </span>
  );
}
