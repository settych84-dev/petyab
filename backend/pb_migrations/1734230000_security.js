/// <reference path="../pb_data/types.d.ts" />

// امنیت: مسدود کردن کاربر، دیدن کاربران توسط مدیر، و محدودیت سرعت درخواست‌ها
migrate((app) => {
  const admin = "@request.auth.is_admin = true";

  // --- کاربران: مسدود بودن (فقط مدیر تعیین می‌کند) ---
  const users = app.findCollectionByNameOrId("users");
  users.fields.add(new BoolField({ name: "is_banned" }));
  users.listRule = `id = @request.auth.id || ${admin}`;
  users.viewRule = `id = @request.auth.id || ${admin}`;
  users.updateRule =
    "id = @request.auth.id && @request.body.phone:isset = false && @request.body.email:isset = false && @request.body.verified:isset = false && @request.body.is_admin:isset = false && @request.body.is_banned:isset = false";
  app.save(users);

  // (کاربر مسدود نمی‌تواند آگهی بگذارد یا ویرایش کند؛ این در security.go بررسی می‌شود تا پیام واضح بدهد)

  // --- محدودیت سرعت (برای هر آی‌پی) ---
  const settings = app.settings();
  settings.rateLimits.enabled = true;
  settings.rateLimits.rules = [
    // درخواست و بررسی کد پیامکی
    { label: "/api/phone/", audience: "", duration: 600, maxRequests: 10 },
    // فرم تماس با ما
    { label: "messages:create", audience: "", duration: 600, maxRequests: 3 },
    // ثبت آگهی
    { label: "ads:create", audience: "", duration: 3600, maxRequests: 10 },
    // ورود به پنل دیتابیس
    { label: "*:auth", audience: "", duration: 60, maxRequests: 5 },
  ];
  app.save(settings);
}, (app) => {
  const users = app.findCollectionByNameOrId("users");
  users.listRule = "id = @request.auth.id";
  users.viewRule = "id = @request.auth.id";
  users.updateRule = users.updateRule.replace(" && @request.body.is_banned:isset = false", "");
  users.fields.removeByName("is_banned");
  app.save(users);
});
