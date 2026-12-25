/// <reference path="../pb_data/types.d.ts" />
// روی سرور، PocketBase پشت Nginx اجرا می‌شود. آی‌پی واقعی کاربر از هدر X-Real-IP خوانده می‌شود
// تا محدودیت‌های سرعت برای هر کاربر جدا حساب شود. (اگر این هدر نباشد، آی‌پی مستقیم استفاده می‌شود.)
migrate((app) => {
  const settings = app.settings();
  settings.trustedProxy.headers = ["X-Real-IP"];
  settings.trustedProxy.useLeftmostIP = false;
  app.save(settings);
}, (app) => {
  const settings = app.settings();
  settings.trustedProxy.headers = [];
  app.save(settings);
});
