/// <reference path="../pb_data/types.d.ts" />

// پیام‌های فرم «تماس با ما»؛ هر کسی می‌تواند بفرستد، فقط مدیر می‌بیند
migrate((app) => {
  const admin = "@request.auth.is_admin = true";
  app.save(new Collection({
    type: "base",
    name: "messages",
    createRule: "@request.body.read:isset = false",
    listRule: admin,
    viewRule: admin,
    updateRule: admin,
    deleteRule: admin,
    fields: [
      { type: "text", name: "name", max: 60 },
      { type: "text", name: "phone", required: true, max: 15 },
      { type: "select", name: "subject", required: true, maxSelect: 1, values: ["report", "suggestion", "problem", "delete_account", "other"] },
      { type: "text", name: "body", required: true, min: 5, max: 2000 },
      { type: "text", name: "ad_link", max: 300 },
      { type: "bool", name: "read" },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
  }));
}, (app) => {
  app.delete(app.findCollectionByNameOrId("messages"));
});
