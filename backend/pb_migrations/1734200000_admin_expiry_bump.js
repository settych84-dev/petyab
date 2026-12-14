/// <reference path="../pb_data/types.d.ts" />

// مدیریت سایت، انقضای ۳۰ روزه آگهی‌ها، نردبان و تنظیمات سایت
migrate((app) => {
  // --- کاربران: ادمین بودن (فقط سرور تعیین می‌کند) ---
  const users = app.findCollectionByNameOrId("users");
  users.fields.add(new BoolField({ name: "is_admin" }));
  users.updateRule =
    "id = @request.auth.id && @request.body.phone:isset = false && @request.body.email:isset = false && @request.body.verified:isset = false && @request.body.is_admin:isset = false";
  app.save(users);

  // --- آگهی‌ها ---
  const ads = app.findCollectionByNameOrId("ads");
  ads.fields.add(new DateField({ name: "expires_at" }));
  ads.fields.add(new DateField({ name: "bumped_at" }));

  const admin = "@request.auth.is_admin = true";
  // در لیست: آگهی‌های تأییدشده‌ای که منقضی نشده‌اند و آگهی‌های «پیدا شد»
  ads.listRule = `(status = 'approved' && expires_at > @now) || status = 'resolved' || owner = @request.auth.id || ${admin}`;
  // با لینک مستقیم، آگهی منقضی هم دیده می‌شود
  ads.viewRule = `status = 'approved' || status = 'resolved' || owner = @request.auth.id || ${admin}`;
  ads.createRule =
    "@request.auth.id != '' && @request.body.owner = @request.auth.id && @request.body.status = 'pending' && @request.body.vip:isset = false && @request.body.views:isset = false && @request.body.expires_at:isset = false && @request.body.bumped_at:isset = false";
  // صاحب آگهی فقط متن و عکس را عوض می‌کند (وضعیت با دکمه‌های مخصوص عوض می‌شود)؛ بعد از ویرایش، آگهی دوباره بررسی می‌شود
  ads.updateRule =
    `${admin} || (owner = @request.auth.id && @request.body.status:isset = false && @request.body.vip:isset = false && @request.body.views:isset = false && @request.body.owner:isset = false && @request.body.expires_at:isset = false && @request.body.bumped_at:isset = false && @request.body.reject_reason:isset = false)`;
  ads.deleteRule = `owner = @request.auth.id || ${admin}`;
  ads.addIndex("idx_ads_bumped", false, "bumped_at", "");
  app.save(ads);

  // --- تنظیمات سایت (یک رکورد) ---
  const settings = new Collection({
    type: "base",
    name: "site_settings",
    listRule: "",
    viewRule: "",
    updateRule: admin,
    fields: [
      { type: "number", name: "bump_price", min: 0, onlyInt: true },
      { type: "number", name: "ad_days", min: 1, onlyInt: true },
    ],
  });
  app.save(settings);
  const rec = new Record(settings);
  rec.set("bump_price", 50000);
  rec.set("ad_days", 30);
  app.save(rec);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("site_settings"));
  const ads = app.findCollectionByNameOrId("ads");
  ads.fields.removeByName("expires_at");
  ads.fields.removeByName("bumped_at");
  ads.removeIndex("idx_ads_bumped");
  app.save(ads);
  const users = app.findCollectionByNameOrId("users");
  users.fields.removeByName("is_admin");
  app.save(users);
});
