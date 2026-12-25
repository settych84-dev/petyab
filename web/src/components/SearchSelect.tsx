"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

// برای جستجو: ی و ک عربی، فاصله و نیم‌فاصله و «آ» اول یکسان در نظر گرفته می‌شوند
export const normFa = (s: string) =>
  s.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\s\u200c]/g, "").replace(/^آ/, "ا");

/**
 * فهرست کشویی با جستجو (برای استان و شهر).
 * با کلیک همه‌ی گزینه‌ها باز می‌شود، با تایپ کردن فیلتر می‌شود.
 * اگر `name` بدهید، مقدار در یک فیلد مخفی برای فرم‌های ساده HTML هم فرستاده می‌شود.
 */
export default function SearchSelect({
  options,
  value,
  onChange,
  name,
  allLabel,
  placeholder,
  className = "",
  emptyText = "چیزی پیدا نشد.",
  aliases,
  footer,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  name?: string;
  /** اگر داده شود، گزینه‌ی «همه» (مقدار خالی) اول فهرست می‌آید */
  allLabel?: string;
  placeholder?: string;
  className?: string;
  emptyText?: string;
  aliases?: Record<string, string>;
  /** چیزی که پایین فهرست نشان داده می‌شود (مثل «شهر من در فهرست نیست») */
  footer?: (query: string, close: () => void) => React.ReactNode;
}) {
  const [query, setQuery] = useState(value);
  const [typing, setTyping] = useState(false);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  // وقتی مقدار از بیرون عوض شود (مثلاً با عوض شدن استان)، متن کادر هم عوض می‌شود
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    setQuery(value);
    setTyping(false);
  }

  const items = useMemo(() => {
    const all = allLabel !== undefined ? ["", ...options] : options;
    const q = normFa(query);
    if (!typing || !q) return all;
    const alias = aliases?.[query.trim()];
    return options.filter((o) => normFa(o).includes(q) || o === alias);
  }, [options, allLabel, query, typing, aliases]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-i="${hi}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [hi, open]);

  const close = () => {
    setOpen(false);
    setTyping(false);
    setQuery(value);
  };
  const pick = (v: string) => {
    onChange(v);
    setQuery(v);
    setLast(v);
    setTyping(false);
    setOpen(false);
  };
  const openList = () => {
    setOpen(true);
    setTyping(false);
    const i = (allLabel !== undefined ? ["", ...options] : options).indexOf(value);
    setHi(Math.max(0, i));
  };

  return (
    <div
      ref={box}
      className="relative"
      onBlur={(e) => {
        if (box.current?.contains(e.relatedTarget as Node)) return;
        if (typing && query.trim()) {
          const q = normFa(query);
          const exact = options.find((o) => normFa(o) === q) ?? aliases?.[query.trim()];
          if (exact && options.includes(exact)) return pick(exact);
        }
        close();
      }}
    >
      {name && <input type="hidden" name={name} value={value} />}
      <input
        ref={input}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        autoComplete="off"
        className={`${className} pl-8`}
        value={query}
        placeholder={value === "" && allLabel ? allLabel : placeholder}
        onFocus={(e) => { e.target.select(); openList(); }}
        onClick={() => { if (!open) openList(); }}
        onChange={(e) => {
          setQuery(e.target.value);
          setTyping(true);
          setOpen(true);
          setHi(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); if (!open) openList(); else setHi((h) => Math.min(items.length - 1, h + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
          else if (e.key === "Enter") { if (open) { e.preventDefault(); if (items[hi] !== undefined) pick(items[hi]); } }
          else if (e.key === "Escape") close();
        }}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="باز کردن فهرست"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => { if (open) close(); else input.current?.focus(); }}
        className="absolute inset-y-0 left-0 flex w-8 items-center justify-center text-stone-400"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="absolute right-0 left-0 z-30 mt-1 max-h-72 min-w-48 overflow-y-auto rounded-xl border border-stone-200 bg-white py-1 text-sm font-normal text-stone-800 shadow-xl"
        >
          {items.map((o, i) => (
            <li key={o || "__all"}>
              <button
                type="button"
                role="option"
                data-i={i}
                aria-selected={o === value}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHi(i)}
                onClick={() => pick(o)}
                className={`block w-full px-3 py-2.5 text-right ${i === hi ? "bg-brand-50" : ""} ${o === value ? "font-bold text-brand-700" : ""}`}
              >
                {o === "" ? allLabel : o}
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="px-3 py-2 text-stone-400">{emptyText}</li>}
          {footer?.(query, close)}
        </ul>
      )}
    </div>
  );
}
