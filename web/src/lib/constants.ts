import type { AdKind, Species } from "./types";

export const SITE_NAME = "پت یاب";
export const SITE_TAGLINE = "آگهی حیوانات گمشده و پیداشده در سراسر ایران";

export const KIND_LABELS: Record<AdKind, string> = {
  lost: "گمشده",
  found: "پیدا شده",
};

// رنگ برچسب هر نوع آگهی
export const KIND_STYLES: Record<AdKind, string> = {
  lost: "bg-red-100 text-red-700",
  found: "bg-emerald-100 text-emerald-700",
};

export const SPECIES_LABELS: Record<Species, string> = {
  dog: "سگ",
  cat: "گربه",
  bird: "پرنده",
  other: "سایر",
};

/** تصویر هر حیوان (برای فرم ثبت آگهی و آگهی‌های بدون عکس) */
export const SPECIES_IMAGE: Record<Species, string> = {
  dog: "/pets/dog.webp",
  cat: "/pets/cat.webp",
  bird: "/pets/bird.webp",
  other: "/pets/other.webp",
};
/** رنگ پس‌زمینه‌ی کادر، هم‌رنگ تصویر هر حیوان */
export const SPECIES_BG: Record<Species, string> = {
  dog: "#e8cd89",
  cat: "#e8b2b2",
  bird: "#aacbdc",
  other: "#aa9cc0",
};

export const GENDER_LABELS: Record<string, string> = {
  male: "نر",
  female: "ماده",
  unknown: "نامشخص",
};

export const PROVINCES = [
  "تهران", "البرز", "اصفهان", "فارس", "خراسان رضوی", "آذربایجان شرقی", "آذربایجان غربی",
  "اردبیل", "ایلام", "بوشهر", "چهارمحال و بختیاری", "خراسان جنوبی", "خراسان شمالی",
  "خوزستان", "زنجان", "سمنان", "سیستان و بلوچستان", "قزوین", "قم", "کردستان", "کرمان",
  "کرمانشاه", "کهگیلویه و بویراحمد", "گلستان", "گیلان", "لرستان", "مازندران", "مرکزی",
  "هرمزگان", "همدان", "یزد",
];

export const CONTACT_METHODS: { value: "both" | "chat" | "phone"; label: string; hint: string }[] = [
  { value: "both", label: "📞 تماس تلفنی و 💬 چت", hint: "هم شماره‌تان (بعد از هشدار) نمایش داده می‌شود، هم می‌شود در سایت پیام داد" },
  { value: "chat", label: "💬 فقط چت در سایت", hint: "شماره‌تان به هیچ‌کس نشان داده نمی‌شود" },
  { value: "phone", label: "📞 فقط تماس تلفنی", hint: "فقط شماره‌تان (بعد از هشدار) نمایش داده می‌شود" },
];

export const STATUS_LABELS: Record<string, string> = {
  pending: "در انتظار بررسی",
  approved: "منتشر شده",
  rejected: "رد شده",
  resolved: "به خانه برگشت 🏠",
  expired: "منقضی شده",
};

export const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-700",
  resolved: "bg-stone-800 text-white",
  expired: "bg-stone-200 text-stone-600",
};

export const REJECT_REASONS = [
  "عکس نامناسب یا غیرواقعی",
  "اطلاعات ناقص یا نادرست",
  "آگهی تبلیغاتی یا فروش حیوان",
  "آگهی تکراری",
  "محتوای نامناسب",
];

// اطلاعات تماس سایت (قبل از انتشار، اطلاعات واقعی جایگزین شود)
export const CONTACT = {
  email: "", // بعد از خرید دامنه: info@دامنه
  phone: "",
  telegram: "",
  city: "تهران",
};

export const MESSAGE_SUBJECTS: Record<string, string> = {
  report: "گزارش آگهی مشکوک یا کلاهبرداری",
  problem: "مشکل در استفاده از سایت",
  suggestion: "پیشنهاد یا انتقاد",
  delete_account: "درخواست حذف حساب",
  advertising: "سفارش تبلیغ در سایت",
  other: "سایر",
};
