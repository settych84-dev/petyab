/// <reference path="../pb_data/types.d.ts" />

// ورود با موبایل و رمز (تا وقتی پیامک وصل نیست):
// - phone_verified: آیا مالکیت شماره با کد پیامکی ثابت شده؟ (فقط سرور تعیین می‌کند)
//   مدیر شدن فقط برای شماره‌ی تأییدشده ممکن است تا کسی نتواند با ثبت‌نام زودتر، شماره‌ی مدیر را صاحب شود.
// - ورود مستقیم PocketBase با ایمیل و رمز بسته می‌شود؛ ورود فقط از مسیرهای /api/phone/ است.
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  users.fields.add(new BoolField({ name: "phone_verified" }));
  users.updateRule = users.updateRule + " && @request.body.phone_verified:isset = false";
  users.passwordAuth.enabled = false;
  app.save(users);
  // حساب‌های قبلی همه با کد پیامکی ساخته شده‌اند
  app.db().newQuery("UPDATE users SET phone_verified = TRUE").execute();
}, (app) => {
  const users = app.findCollectionByNameOrId("users");
  users.updateRule = users.updateRule.replace(" && @request.body.phone_verified:isset = false", "");
  users.fields.removeByName("phone_verified");
  users.passwordAuth.enabled = true;
  app.save(users);
});
