/// <reference path="../pb_data/types.d.ts" />

// نردبان پولی حذف شد؛ همه‌ی خدمات سایت رایگان است
migrate((app) => {
  const settings = app.findCollectionByNameOrId("site_settings");
  settings.fields.removeByName("bump_price");
  app.save(settings);
}, (app) => {
  const settings = app.findCollectionByNameOrId("site_settings");
  settings.fields.add(new NumberField({ name: "bump_price", min: 0, onlyInt: true }));
  app.save(settings);
});
