/** تبدیل عددهای انگلیسی به فارسی */
export function faDigits(input: string | number) {
  return String(input).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

/** «۳ ساعت پیش» و مانند آن */
export function timeAgo(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso.replace(" ", "T")).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "همین الان";
  if (min < 60) return `${faDigits(min)} دقیقه پیش`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${faDigits(h)} ساعت پیش`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${faDigits(d)} روز پیش`;
  return persianDate(iso);
}

/** تاریخ شمسی، مثل «۲۳ آذر ۱۴۰۵» */
export function persianDate(iso: string) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso.replace(" ", "T")));
}

export function toman(n: number) {
  return `${faDigits(n.toLocaleString("en-US"))} تومان`.replace(/,/g, "٬");
}
