import { faDigits } from "@/lib/format";

const STEPS = ["انتخاب دسته", "مشخصات آگهی", "بررسی و انتشار"];

/** نوار مراحل بالای فرم */
export default function Stepper({ current }: { current: number }) {
  return (
    <ol className="mb-8 flex items-center">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-black transition ${
                  done ? "bg-brand-600 text-white" : active ? "bg-brand-100 text-brand-700 ring-2 ring-brand-600" : "bg-stone-100 text-stone-400"
                }`}
              >
                {done ? "✓" : faDigits(i + 1)}
              </span>
              <span className={`whitespace-nowrap text-xs sm:text-sm ${active ? "font-bold text-stone-800" : "text-stone-500"}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`mx-2 mb-6 h-1 flex-1 rounded-full ${done ? "bg-brand-600" : "bg-stone-200"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
