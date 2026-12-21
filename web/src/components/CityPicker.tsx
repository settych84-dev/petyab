"use client";

import { useId, useMemo, useRef, useState } from "react";
import { CITIES, CITY_ALIASES } from "@/lib/cities";

// برای جستجو: ی و ک عربی، فاصله و نیم‌فاصله یکسان در نظر گرفته می‌شوند
const norm = (s: string) => s.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\s\u200c]/g, "").replace(/^آ/, "ا");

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
  const cities = useMemo(() => CITIES[province] ?? [], [province]);
  const inList = !value || cities.includes(value);
  const [other, setOther] = useState(!inList);
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();

  // وقتی استان عوض شود، متن جستجو هم با شهر فعلی هماهنگ می‌شود
  const [lastProvince, setLastProvince] = useState(province);
  if (lastProvince !== province) {
    setLastProvince(province);
    setQuery(value);
    setOther(Boolean(value) && !(CITIES[province] ?? []).includes(value));
  }

  const matches = useMemo(() => {
    const q = norm(query);
    // وقتی شهری انتخاب شده و کاربر فقط روی کادر زده، همه‌ی شهرها نشان داده می‌شود
    if (!q || (query === value && value)) return cities;
    const alias = CITY_ALIASES[query.trim()];
    return cities.filter((c) => norm(c).includes(q) || c === alias);
  }, [query, cities, value]);

  if (!province) {
    return <input disabled placeholder="اول استان را انتخاب کنید" className={`${className} bg-stone-50`} />;
  }

  if (other) {
    return (
      <div>
        <input
          className={className}
          value={value}
          maxLength={60}
          placeholder="اسم شهر یا روستا"
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" onClick={() => { setOther(false); setQuery(""); onChange(""); }} className="mt-1 text-xs font-normal text-brand-700 hover:underline">
          انتخاب از فهرست شهرها
        </button>
      </div>
    );
  }

  const pick = (c: string) => {
    onChange(c);
    setQuery(c);
    setOpen(false);
  };

  return (
    <div
      ref={box}
      className="relative"
      onBlur={(e) => {
        if (box.current?.contains(e.relatedTarget as Node)) return;
        setOpen(false);
        // اگر چیزی تایپ شده ولی از فهرست انتخاب نشده
        if (query !== value) {
          const exact = cities.find((c) => norm(c) === norm(query)) ?? CITY_ALIASES[query.trim()];
          if (exact && cities.includes(exact)) pick(exact);
          else setQuery(value);
        }
      }}
    >
      <input
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        className={className}
        value={query}
        placeholder={`جستجو بین ${cities.length.toLocaleString("fa-IR")} شهر`}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          if (value) onChange("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (matches[0]) pick(matches[0]);
          } else if (e.key === "Escape") setOpen(false);
        }}
      />
      {open && (
        <ul id={listId} role="listbox" className="absolute right-0 left-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-stone-200 bg-white py-1 text-sm font-normal shadow-xl">
          {matches.map((c) => (
            <li key={c}>
              <button
                type="button"
                role="option"
                aria-selected={c === value}
                onClick={() => pick(c)}
                className={`block w-full px-3 py-2 text-right hover:bg-brand-50 ${c === value ? "bg-brand-50 font-bold text-brand-700" : ""}`}
              >
                {c}
              </button>
            </li>
          ))}
          {matches.length === 0 && <li className="px-3 py-2 text-stone-400">شهری با این اسم در {province} پیدا نشد.</li>}
          <li className="border-t border-stone-100">
            <button
              type="button"
              onClick={() => { setOther(true); setOpen(false); onChange(query.trim()); }}
              className="block w-full px-3 py-2 text-right text-brand-700 hover:bg-brand-50"
            >
              ✏️ شهر یا روستای من در فهرست نیست
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
