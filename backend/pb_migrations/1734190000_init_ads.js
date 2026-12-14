/// <reference path="../pb_data/types.d.ts" />

// ساخت جدول آگهی‌ها و اضافه کردن فیلدهای لازم به کاربران
migrate((app) => {
  // --- کاربران: نام و شماره موبایل ---
  const users = app.findCollectionByNameOrId("users");
  users.fields.add(new TextField({ name: "phone", max: 15 }));
  users.addIndex("idx_users_phone", true, "phone", "phone != ''");
  // کاربر فقط اطلاعات خودش را می‌بیند و نمی‌تواند شماره‌اش را خودش عوض کند
  users.listRule = "id = @request.auth.id";
  users.viewRule = "id = @request.auth.id";
  users.updateRule = "id = @request.auth.id && @request.body.phone:isset = false && @request.body.email:isset = false && @request.body.verified:isset = false";
  // ثبت‌نام فقط از راه ورود با موبایل انجام می‌شود
  users.createRule = null;
  app.save(users);

  // --- کدهای یک‌بارمصرف ورود با موبایل (فقط سرور به آن دسترسی دارد) ---
  app.save(new Collection({
    type: "base",
    name: "phone_otps",
    fields: [
      { type: "text", name: "phone", required: true, max: 15 },
      { type: "text", name: "code_hash", required: true },
      { type: "date", name: "expires", required: true },
      { type: "number", name: "attempts", min: 0, onlyInt: true },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_phone_otps_phone ON phone_otps (phone)"],
  }));

  // --- آگهی‌ها ---
  const ads = new Collection({
    type: "base",
    name: "ads",
    // هر کسی آگهی‌های تأییدشده و «پیدا شد»ها را می‌بیند؛ صاحب آگهی همه آگهی‌های خودش را
    listRule: "status = 'approved' || status = 'resolved' || owner = @request.auth.id",
    viewRule: "status = 'approved' || status = 'resolved' || owner = @request.auth.id",
    // فقط کاربر واردشده می‌تواند آگهی بگذارد و آگهی اول در وضعیت «در انتظار بررسی» است
    createRule: "@request.auth.id != '' && @request.body.owner = @request.auth.id && @request.body.status = 'pending' && @request.body.vip:isset = false && @request.body.views:isset = false",
    // صاحب آگهی فقط می‌تواند آن را «پیدا شد» کند یا متن را تغییر دهد، نه تأیید یا VIP
    updateRule: "owner = @request.auth.id && (@request.body.status:isset = false || @request.body.status = 'resolved') && @request.body.vip:isset = false && @request.body.views:isset = false && @request.body.owner:isset = false",
    deleteRule: "owner = @request.auth.id",
    fields: [
      { type: "select", name: "kind", required: true, maxSelect: 1, values: ["lost", "found"] },
      { type: "select", name: "species", required: true, maxSelect: 1, values: ["dog", "cat", "bird", "other"] },
      { type: "text", name: "title", required: true, min: 5, max: 120 },
      { type: "text", name: "description", max: 3000 },
      { type: "text", name: "breed", max: 80 },
      { type: "text", name: "color", max: 80 },
      { type: "select", name: "gender", maxSelect: 1, values: ["male", "female", "unknown"] },
      { type: "text", name: "age", max: 40 },
      { type: "text", name: "province", required: true, max: 60 },
      { type: "text", name: "city", required: true, max: 60 },
      { type: "text", name: "area", max: 120 },
      { type: "geoPoint", name: "location" },
      { type: "date", name: "event_date" },
      {
        type: "file", name: "photos", maxSelect: 3, maxSize: 5 * 1024 * 1024,
        mimeTypes: ["image/jpeg", "image/png", "image/webp"], thumbs: ["400x300", "800x600"],
      },
      { type: "text", name: "contact_phone", max: 15 },
      { type: "number", name: "reward", min: 0, onlyInt: true },
      { type: "select", name: "status", required: true, maxSelect: 1, values: ["pending", "approved", "rejected", "resolved"] },
      { type: "text", name: "reject_reason", max: 300 },
      { type: "bool", name: "vip" },
      { type: "number", name: "views", min: 0, onlyInt: true },
      { type: "relation", name: "owner", required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
    indexes: [
      "CREATE INDEX idx_ads_status_created ON ads (status, created)",
      "CREATE INDEX idx_ads_city ON ads (province, city)",
    ],
  });
  app.save(ads);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("ads"));
  app.delete(app.findCollectionByNameOrId("phone_otps"));
  const users = app.findCollectionByNameOrId("users");
  users.fields.removeByName("phone");
  app.save(users);
});
