import Link from "next/link";
import type { AdKind } from "@/lib/types";

/** ترفندهای رایج کلاهبرداری در آگهی‌های حیوان گمشده */
export const SCAM_TIPS = [
  "پیش از دیدن حضوری حیوان، هیچ پولی (بیعانه، هزینه‌ی غذا، کرایه‌ی ماشین یا پیک) واریز نکنید.",
  "مژدگانی را فقط بعد از تحویل گرفتن حیوان، حضوری بپردازید.",
  "قبل از قرار گذاشتن، یک عکس یا ویدیوی تازه از حیوان بخواهید که نشانه‌های خاصش در آن پیدا باشد.",
  "کد پیامکی، رمز کارت یا اطلاعات بانکی خود را به هیچ‌کس ندهید و روی لینک پرداختی که برایتان می‌فرستند کلیک نکنید.",
  "برای تحویل، در یک مکان عمومی و شلوغ قرار بگذارید و تنها نروید.",
];

export function SafetyTips({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
      <p className="font-bold">⚠️ مراقب کلاهبرداری باشید</p>
      <ul className="mt-2 list-disc space-y-1 pr-5 text-sm leading-7">
        {(compact ? SCAM_TIPS.slice(0, 3) : SCAM_TIPS).map((t) => <li key={t}>{t}</li>)}
      </ul>
      {compact && (
        <Link href="/rules" className="mt-2 inline-block text-xs underline">نکته‌های بیشتر</Link>
      )}
    </div>
  );
}

/** پیام ایمنی برای صاحب آگهی، بعد از ثبت */
export function OwnerSafetyNote({ kind }: { kind: AdKind }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-right text-sm leading-7 text-amber-900">
      <p className="font-bold">⚠️ یک هشدار مهم</p>
      {kind === "lost" ? (
        <p className="mt-1">
          متأسفانه بعضی‌ها به دروغ زنگ می‌زنند و می‌گویند حیوانتان پیش آن‌هاست، بعد بیعانه، کرایه یا بخشی از مژدگانی را
          پیش از تحویل می‌خواهند. <b>تا حیوانتان را حضوری نبینید، هیچ پولی واریز نکنید.</b> اول یک عکس یا ویدیوی تازه
          بخواهید و برای تحویل در مکان عمومی قرار بگذارید. کد پیامکی را هم به هیچ‌کس ندهید.
        </p>
      ) : (
        <p className="mt-1">
          ممکن است کسی به دروغ ادعا کند صاحب این حیوان است. <b>از او عکس‌های قبلی حیوان، نشانه‌های خاصش یا مدرک
          (مثل کارت واکسن) بخواهید</b> و برای تحویل در مکان عمومی قرار بگذارید. اگر کسی از شما پول خواست یا کد پیامکی
          خواست، به ما گزارش بدهید.
        </p>
      )}
    </div>
  );
}
