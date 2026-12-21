/// <reference path="../pb_data/types.d.ts" />
// جای تبلیغ (بنر) که مدیر از پنل اضافه می‌کند؛ و موضوع «سفارش تبلیغ» در فرم تماس
migrate((app) => {
  const admin = "@request.auth.is_admin = true";
  const live = "active = true && (starts_at = '' || starts_at <= @now) && (ends_at = '' || ends_at > @now)";
  app.save(new Collection({
    type: "base",
    name: "banners",
    listRule: `${live} || ${admin}`,
    viewRule: `${live} || ${admin}`,
    createRule: admin,
    updateRule: admin,
    deleteRule: admin,
    fields: [
      { type: "text", name: "title", required: true, max: 100 }, // اسم تبلیغ‌دهنده (فقط برای مدیر)
      {
        type: "file", name: "image", required: true, maxSelect: 1, maxSize: 2 * 1024 * 1024,
        mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
      },
      { type: "url", name: "link", required: true, onlyDomains: [], exceptDomains: [] },
      // home = صفحه اصلی، list = بالای فهرست آگهی‌ها، ad = صفحه‌ی هر آگهی
      { type: "select", name: "placement", required: true, maxSelect: 3, values: ["home", "list", "ad"] },
      { type: "date", name: "starts_at" },
      { type: "date", name: "ends_at" },
      { type: "bool", name: "active" },
      { type: "number", name: "clicks", min: 0, onlyInt: true },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
  }));

  const messages = app.findCollectionByNameOrId("messages");
  const subject = messages.fields.getByName("subject");
  subject.values = ["report", "suggestion", "problem", "delete_account", "advertising", "other"];
  app.save(messages);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("banners"));
  const messages = app.findCollectionByNameOrId("messages");
  messages.fields.getByName("subject").values = ["report", "suggestion", "problem", "delete_account", "other"];
  app.save(messages);
});
