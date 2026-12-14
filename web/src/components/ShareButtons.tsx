"use client";

import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/** دکمه‌های اشتراک‌گذاری آگهی در تلگرام، واتس‌اپ و … */
export default function ShareButtons({ path, text, compact = false }: { path: string; text: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const url = () => (typeof window === "undefined" ? path : new URL(path, window.location.origin).toString());

  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");
  const telegram = () => open(`https://t.me/share/url?url=${encodeURIComponent(url())}&text=${encodeURIComponent(text)}`);
  const whatsapp = () => open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url()}`)}`);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  // اشتراک با منوی خود گوشی (اینستاگرام، ایتا، روبیکا، بله و …)
  const native = async () => {
    try {
      await navigator.share({ title: text, text, url: url() });
    } catch {}
  };
  // فقط در مرورگر معلوم می‌شود که گوشی منوی اشتراک دارد یا نه
  const canNative = useSyncExternalStore(noop, () => "share" in navigator, () => false);

  const btn = `flex items-center justify-center gap-1.5 rounded-xl border font-bold transition ${compact ? "px-3 py-1.5 text-xs" : "px-3 py-2.5 text-sm"}`;

  return (
    <div>
      {!compact && <p className="mb-2 text-sm font-bold text-stone-700">با هم‌محله‌ای‌ها به اشتراک بگذارید تا بیشتر دیده شود:</p>}
      <div className={`grid gap-2 ${compact ? "grid-flow-col auto-cols-max" : "grid-cols-2 sm:grid-cols-4"}`}>
        <button type="button" onClick={telegram} className={`${btn} border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden><path d="M21.9 4.3 18.6 20c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.3-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.4l-5-1.5c-1.1-.3-1.1-1.1.2-1.6L20.6 2.8c.9-.3 1.7.2 1.3 1.5z" /></svg>
          تلگرام
        </button>
        <button type="button" onClick={whatsapp} className={`${btn} border-green-200 bg-green-50 text-green-700 hover:bg-green-100`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z" /></svg>
          واتس‌اپ
        </button>
        <button type="button" onClick={copy} className={`${btn} border-stone-200 bg-white text-stone-700 hover:bg-stone-50`}>
          {copied ? "✓ کپی شد" : "🔗 کپی لینک"}
        </button>
        {canNative && (
          <button type="button" onClick={native} className={`${btn} border-stone-200 bg-white text-stone-700 hover:bg-stone-50`}>
            📤 بقیه برنامه‌ها
          </button>
        )}
      </div>
    </div>
  );
}
