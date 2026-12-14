"use client";

import { useEffect, useRef, useState } from "react";
import { jalaaliMonthLength, toGregorian, toJalaali } from "jalaali-js";
import { faDigits } from "@/lib/format";

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const pad = (n: number) => String(n).padStart(2, "0");
/** تاریخ میلادی به شکل yyyy-mm-dd (همان چیزی که در دیتابیس ذخیره می‌شود) */
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function jalaliToIso(jy: number, jm: number, jd: number) {
  const g = toGregorian(jy, jm, jd);
  return `${g.gy}-${pad(g.gm)}-${pad(g.gd)}`;
}
function isoToJalali(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return toJalaali(y, m, d);
}
function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoOf(d);
}

/** انتخاب تاریخ با تقویم شمسی؛ مقدار را به میلادی (yyyy-mm-dd) برمی‌گرداند */
export default function JalaliDatePicker({
  value,
  onChange,
  allowFuture = false,
  className = "",
}: {
  value: string;
  onChange: (iso: string) => void;
  allowFuture?: boolean;
  className?: string;
}) {
  const today = isoOf(new Date());
  const start = isoToJalali(value || today);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ jy: start.jy, jm: start.jm });
  const box = useRef<HTMLDivElement>(null);

  // بستن با کلیک بیرون
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const toggle = () => {
    if (!open) {
      const j = isoToJalali(value || today);
      setView({ jy: j.jy, jm: j.jm });
    }
    setOpen(!open);
  };

  const shift = (delta: number) => {
    let jm = view.jm + delta;
    let jy = view.jy;
    if (jm < 1) { jm = 12; jy--; }
    if (jm > 12) { jm = 1; jy++; }
    setView({ jy, jm });
  };

  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  // روز هفته اولین روز ماه (شنبه = ۰)
  const firstIso = jalaliToIso(view.jy, view.jm, 1);
  const firstWeekday = (new Date(firstIso + "T12:00:00").getDay() + 1) % 7;
  const len = jalaaliMonthLength(view.jy, view.jm);
  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: len }, (_, i) => i + 1)];

  const label = value
    ? (() => {
        const j = isoToJalali(value);
        return `${faDigits(j.jd)} ${MONTHS[j.jm - 1]} ${faDigits(j.jy)}`;
      })()
    : "انتخاب تاریخ";

  const nextMonthDisabled = !allowFuture && jalaliToIso(view.jy, view.jm, len) >= today;

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        className={`${className} flex items-center justify-between text-right ${value ? "" : "text-stone-400"}`}
      >
        <span>{label}</span>
        <span aria-hidden>📅</span>
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-stone-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex gap-2">
            {[["امروز", 0], ["دیروز", 1], ["پریروز", 2]].map(([l, n]) => (
              <button
                key={l}
                type="button"
                onClick={() => pick(daysAgo(n as number))}
                className="flex-1 rounded-lg bg-brand-50 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100"
              >
                {l}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between py-1">
            <button type="button" onClick={() => shift(-1)} className="h-8 w-8 rounded-lg hover:bg-stone-100" aria-label="ماه قبل">›</button>
            <span className="font-bold">{MONTHS[view.jm - 1]} {faDigits(view.jy)}</span>
            <button
              type="button"
              onClick={() => shift(1)}
              disabled={nextMonthDisabled}
              className="h-8 w-8 rounded-lg hover:bg-stone-100 disabled:opacity-30"
              aria-label="ماه بعد"
            >
              ‹
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {WEEKDAYS.map((w) => <span key={w} className="py-1 text-stone-400">{w}</span>)}
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />;
              const iso = jalaliToIso(view.jy, view.jm, d);
              const disabled = !allowFuture && iso > today;
              const selected = iso === value;
              const isToday = iso === today;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={disabled}
                  onClick={() => pick(iso)}
                  className={`h-9 rounded-lg text-sm transition ${
                    selected
                      ? "bg-brand-600 font-bold text-white"
                      : isToday
                        ? "font-bold text-brand-700 ring-1 ring-brand-400"
                        : "hover:bg-stone-100"
                  } disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent`}
                >
                  {faDigits(d)}
                </button>
              );
            })}
          </div>

          {value && (
            <button type="button" onClick={() => pick("")} className="mt-2 w-full text-xs text-stone-400 hover:underline">
              پاک کردن تاریخ
            </button>
          )}
        </div>
      )}
    </div>
  );
}
