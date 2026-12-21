import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import AccountButton from "./AccountButton";

export default function Header() {
  return (
    <header className="sticky top-0 z-20 print:hidden border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-xl font-black text-brand-600">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pets/logo.svg" alt="" className="h-8 w-8" />
          {SITE_NAME}
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium text-stone-700 sm:gap-3">
          <Link href="/ads?kind=lost" className="hidden rounded-lg px-2 py-1.5 hover:bg-stone-100 sm:inline">گمشده‌ها</Link>
          <Link href="/ads?kind=found" className="hidden rounded-lg px-2 py-1.5 hover:bg-stone-100 sm:inline">پیداشده‌ها</Link>
          <AccountButton />
          <Link
            href="/new"
            className="rounded-xl bg-brand-600 px-3 py-2 font-bold text-white shadow-sm hover:bg-brand-700"
          >
            ثبت آگهی
          </Link>
        </nav>
      </div>
    </header>
  );
}
