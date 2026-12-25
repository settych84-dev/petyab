"use client";

import { useState } from "react";
import { CITIES, CITY_ALIASES } from "@/lib/cities";
import SearchSelect from "./SearchSelect";

/** انتخاب شهر از فهرست شهرهای استان، با جستجو؛ و گزینه‌ی «سایر» برای نوشتن دستی */
export default function CityPicker({
  province,
  value,
  onChange,
  className = "",
}: {
  province: string;
  value: string;
  onChange: (city: string) => void;
  className?: string;
}) {
  const cities = CITIES[province] ?? [];
  const [other, setOther] = useState(Boolean(value) && !cities.includes(value));

  // وقتی استان عوض شود، حالت «نوشتن دستی» هم دوباره بررسی می‌شود
  const [lastProvince, setLastProvince] = useState(province);
  if (lastProvince !== province) {
    setLastProvince(province);
    setOther(Boolean(value) && !(CITIES[province] ?? []).includes(value));
  }

  if (!province) {
    return <input disabled placeholder="اول استان را انتخاب کنید" className={`${className} bg-stone-50`} />;
  }

  if (other) {
    return (
      <div>
        <input className={className} value={value} maxLength={60} placeholder="اسم شهر یا روستا" onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => { setOther(false); onChange(""); }} className="mt-1 text-xs font-normal text-brand-700 hover:underline">
          انتخاب از فهرست شهرها
        </button>
      </div>
    );
  }

  return (
    <SearchSelect
      key={province}
      className={className}
      options={cities}
      aliases={CITY_ALIASES}
      value={value}
      onChange={onChange}
      placeholder={`انتخاب یا جستجو بین ${cities.length.toLocaleString("fa-IR")} شهر`}
      emptyText={`شهری با این اسم در ${province} پیدا نشد.`}
      footer={(query, close) => (
        <li className="border-t border-stone-100">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { close(); setOther(true); onChange(query.trim() === value ? "" : query.trim()); }}
            className="block w-full px-3 py-2.5 text-right text-brand-700 hover:bg-brand-50"
          >
            ✏️ شهر یا روستای من در فهرست نیست
          </button>
        </li>
      )}
    />
  );
}
