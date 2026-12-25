"use client";

import { useState } from "react";
import { CITIES } from "@/lib/cities";
import { PROVINCES } from "@/lib/constants";
import SearchSelect from "./SearchSelect";

/** فیلتر استان و شهر در صفحه‌ی آگهی‌ها (شهرها بر اساس استان انتخاب‌شده) */
export default function ProvinceCityFilter({ province, city, className }: { province: string; city: string; className: string }) {
  const [p, setP] = useState(province);
  const [c, setC] = useState(city);
  const cities = CITIES[p] ?? [];
  return (
    <>
      <div className="text-sm font-bold">
        استان
        <div className="mt-1 font-normal">
          <SearchSelect name="province" options={PROVINCES} value={p} onChange={(v) => { setP(v); setC(""); }} allLabel="همه‌ی استان‌ها" className={className} emptyText="استانی با این اسم پیدا نشد." />
        </div>
      </div>
      {p && (
        <div className="text-sm font-bold">
          شهر
          <div className="mt-1 font-normal">
            <SearchSelect
              key={p}
              name="city"
              options={c && !cities.includes(c) ? [...cities, c] : cities}
              value={c}
              onChange={setC}
              allLabel={`همه‌ی شهرهای ${p}`}
              className={className}
              emptyText="شهری با این اسم پیدا نشد."
            />
          </div>
        </div>
      )}
    </>
  );
}
