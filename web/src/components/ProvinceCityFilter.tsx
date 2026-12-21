"use client";

import { useState } from "react";
import { CITIES } from "@/lib/cities";
import { PROVINCES } from "@/lib/constants";

/** فیلتر استان و شهر در صفحه‌ی آگهی‌ها (شهرها بر اساس استان انتخاب‌شده) */
export default function ProvinceCityFilter({ province, city, className }: { province: string; city: string; className: string }) {
  const [p, setP] = useState(province);
  const [c, setC] = useState(city);
  const cities = CITIES[p] ?? [];
  return (
    <>
      <label className="block text-sm font-bold">
        استان
        <select name="province" value={p} onChange={(e) => { setP(e.target.value); setC(""); }} className={`${className} mt-1 font-normal`}>
          <option value="">همه</option>
          {PROVINCES.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      {p && (
        <label className="block text-sm font-bold">
          شهر
          <select name="city" value={c} onChange={(e) => setC(e.target.value)} className={`${className} mt-1 font-normal`}>
            <option value="">همه‌ی شهرهای {p}</option>
            {cities.map((x) => <option key={x} value={x}>{x}</option>)}
            {c && !cities.includes(c) && <option value={c}>{c}</option>}
          </select>
        </label>
      )}
    </>
  );
}
