import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AdGrid, { AdGridSkeleton } from "@/components/AdGrid";
import { searchAds, type AdFilters } from "@/lib/ads";
import { KIND_LABELS, PROVINCES, SPECIES_LABELS } from "@/lib/constants";
import { faDigits } from "@/lib/format";

export const metadata: Metadata = { title: "همه آگهی‌ها" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function AdsPage({ searchParams }: PageProps<"/ads">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-black">آگهی‌ها</h1>
      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-stone-100" />}>
          <Filters searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<AdGridSkeleton count={12} />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

function readFilters(sp: SP): AdFilters {
  return {
    kind: one(sp.kind),
    species: one(sp.species),
    province: one(sp.province),
    q: one(sp.q).trim(),
    page: Math.max(1, Number(one(sp.page)) || 1),
  };
}

async function Filters({ searchParams }: { searchParams: Promise<SP> }) {
  const f = readFilters(await searchParams);
  const select = "w-full rounded-xl border border-stone-200 bg-white px-3 py-2";
  return (
    <form action="/ads" className="h-fit space-y-4 rounded-2xl border border-stone-200 bg-white p-4 md:sticky md:top-20">
      <label className="block text-sm font-bold">
        جستجو
        <input name="q" defaultValue={f.q} placeholder="نژاد، رنگ، محله…" className={`${select} mt-1 font-normal`} />
      </label>
      <label className="block text-sm font-bold">
        نوع آگهی
        <select name="kind" defaultValue={f.kind} className={`${select} mt-1 font-normal`}>
          <option value="">همه</option>
          {Object.entries(KIND_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <label className="block text-sm font-bold">
        حیوان
        <select name="species" defaultValue={f.species} className={`${select} mt-1 font-normal`}>
          <option value="">همه</option>
          {Object.entries(SPECIES_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <label className="block text-sm font-bold">
        استان
        <select name="province" defaultValue={f.province} className={`${select} mt-1 font-normal`}>
          <option value="">همه</option>
          {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <button className="w-full rounded-xl bg-brand-600 py-2 font-bold text-white hover:bg-brand-700">اعمال فیلتر</button>
      <Link href="/ads" className="block text-center text-sm text-stone-500 hover:underline">پاک کردن فیلترها</Link>
    </form>
  );
}

async function Results({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = readFilters(sp);
  const res = await searchAds(f);
  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v && k !== "page") q.set(k, String(v));
    q.set("page", String(p));
    return `/ads?${q}`;
  };
  return (
    <div>
      <p className="mb-3 text-sm text-stone-500">{faDigits(res.totalItems)} آگهی</p>
      <AdGrid ads={res.items} />
      {res.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          {res.page > 1 && <Link href={pageHref(res.page - 1)} className="rounded-lg border px-3 py-1.5 hover:bg-white">قبلی</Link>}
          <span>صفحه {faDigits(res.page)} از {faDigits(res.totalPages)}</span>
          {res.page < res.totalPages && <Link href={pageHref(res.page + 1)} className="rounded-lg border px-3 py-1.5 hover:bg-white">بعدی</Link>}
        </div>
      )}
    </div>
  );
}
