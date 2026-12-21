// بررسی درستی اطلاعات در فرم (همان قانون‌های سرور در backend/validate.go)

export const MAX_REWARD = 2_000_000_000;
export const MAX_EVENT_AGE_DAYS = 365;

export const latinDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** آیا متن شماره تلفن یا لینک دارد؟ */
export function hasContactInfo(s: string) {
  const d = latinDigits(s);
  const joined = d.replace(/[\s\-.()_/]+/g, "");
  return /(\+98|0098|0)?9\d{9}|0\d{10}/.test(joined) || /(https?:\/\/|www\.|t\.me\/|telegram\.me\/|wa\.me\/|instagram\.com\/)/i.test(d);
}

export const letterCount = (s: string) => (s.match(/\p{L}/gu) ?? []).length;

export const isCityName = (s: string) => s.trim().length >= 2 && /^[\p{L}\p{M}\s\u200c-]+$/u.test(s.trim());

export function isIranMobile(s: string) {
  let p = latinDigits(s).replace(/[^\d+]/g, "");
  p = p.replace(/^(\+98|0098)/, "");
  if (p.length === 10 && p.startsWith("9")) p = "0" + p;
  return /^09\d{9}$/.test(p);
}

/** تاریخ yyyy-mm-dd: در آینده نباشد و بیشتر از یک سال پیش هم نباشد */
export function eventDateError(iso: string) {
  if (!iso) return "تاریخ را انتخاب کنید.";
  const d = new Date(`${iso}T12:00:00Z`).getTime();
  if (d > Date.now() + 36 * 3600_000) return "تاریخ نمی‌تواند در آینده باشد.";
  if (d < Date.now() - MAX_EVENT_AGE_DAYS * 86400_000) return "تاریخ نمی‌تواند بیشتر از یک سال پیش باشد.";
  return "";
}
