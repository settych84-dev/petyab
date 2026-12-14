import { KIND_LABELS, PROVINCES } from "@/lib/constants";

/** فرم جستجو؛ با فرم ساده HTML کار می‌کند و به صفحه /ads می‌رود */
export default function SearchBar() {
  return (
    <form action="/ads" className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-lg sm:flex-row">
      <input
        name="q"
        placeholder="مثلاً: گربه طوسی، هاسکی، سعادت‌آباد…"
        className="flex-1 rounded-xl px-4 py-3 outline-none focus:bg-stone-50"
      />
      <select name="kind" className="rounded-xl border border-stone-200 px-3 py-3 text-stone-700">
        <option value="">همه آگهی‌ها</option>
        {Object.entries(KIND_LABELS).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      <select name="province" className="rounded-xl border border-stone-200 px-3 py-3 text-stone-700">
        <option value="">همه استان‌ها</option>
        {PROVINCES.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
      <button className="rounded-xl bg-brand-600 px-6 py-3 font-bold text-white hover:bg-brand-700">جستجو</button>
    </form>
  );
}
