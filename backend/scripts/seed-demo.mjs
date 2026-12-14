// چند آگهی نمونه برای آزمایش سایت روی کامپیوتر خودمان می‌سازد.
// اجرا:  node scripts/seed-demo.mjs <ایمیل ادمین> <رمز ادمین>
const PB = process.env.PB_URL ?? "http://127.0.0.1:8090";
const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error("Usage: node scripts/seed-demo.mjs <admin-email> <admin-password>");
  process.exit(1);
}

async function api(path, body, token) {
  const res = await fetch(`${PB}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: token } : {}) },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`${path}: ${JSON.stringify(data)}`);
  return data;
}

const { token } = await api("/api/collections/_superusers/auth-with-password", { identity: email, password });

const user = await api("/api/collections/users/records", {
  email: `demo${Date.now()}@petyab.local`,
  password: "demo-pass-123",
  passwordConfirm: "demo-pass-123",
  name: "کاربر نمونه",
  phone: `0912${Math.floor(1e6 + Math.random() * 9e6)}`,
}, token);

const days = (n) => new Date(Date.now() - n * 864e5).toISOString().replace("T", " ");
const ads = [
  { kind: "lost", species: "cat", title: "گربه طوسی با قلاده قرمز گم شده", pet_name: "ملوس", breed: "اسکاتیش", color: "طوسی", gender: "female", age: "۲ سال", province: "تهران", city: "تهران", area: "سعادت‌آباد", event_date: days(1), reward: 2000000, vip: true, location: { lat: 35.778, lon: 51.377 }, description: "اسمش ملوسه، خیلی آرومه و به اسمش واکنش نشون میده. از پنجره طبقه دوم رفته بیرون." },
  { kind: "found", species: "dog", title: "سگ تریر کوچک پیدا شده", breed: "تریر", color: "قهوه‌ای روشن", gender: "male", province: "البرز", city: "کرج", area: "گوهردشت", event_date: days(2), location: { lat: 35.836, lon: 50.938 }, description: "کنار پارک پیدا شده، قلاده آبی داره. پیش ما در امانه تا صاحبش پیدا بشه." },
  { kind: "lost", species: "dog", title: "هاسکی نر با چشم‌های آبی", breed: "هاسکی", color: "سفید و مشکی", gender: "male", age: "۳ سال", province: "اصفهان", city: "اصفهان", area: "خیابان چهارباغ", event_date: days(4), reward: 5000000, location: { lat: 32.651, lon: 51.668 }, description: "میکروچیپ داره. هر کس دیده لطفاً تماس بگیره." },
  { kind: "lost", species: "bird", title: "طوطی کاسکو گم شده", pet_name: "کوکو", breed: "کاسکو", color: "خاکستری با دم قرمز", province: "خراسان رضوی", city: "مشهد", area: "وکیل‌آباد", event_date: days(0), location: { lat: 36.311, lon: 59.53 }, description: "چند کلمه حرف می‌زنه، اسمش «کوکو»ئه." },
  { kind: "found", species: "other", title: "خرگوش سفید پیدا شده", color: "سفید", province: "تهران", city: "تهران", area: "پونک", event_date: days(3), description: "توی پارکینگ ساختمون پیدا شد." },
  { kind: "lost", species: "cat", title: "گربه نارنجی گم شده — پیدا شد", color: "نارنجی", province: "گیلان", city: "رشت", event_date: days(10), status: "resolved", description: "ممنون از همه، پیدا شد!" },
];

for (const ad of ads) {
  await api("/api/collections/ads/records", {
    status: "approved", expires_at: days(-30), bumped_at: days(0), contact_phone: "09120000000", views: Math.floor(Math.random() * 300), ...ad, owner: user.id,
  }, token);
}
console.log(`ساخته شد: ${ads.length} آگهی نمونه`);
