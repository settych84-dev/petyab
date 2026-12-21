/// <reference path="../pb_data/types.d.ts" />
// روش تماس آگهی (تلفن و چت / فقط چت / فقط تلفن) و چت داخل سایت
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const ads = app.findCollectionByNameOrId("ads");

  // "" یا both = تلفن و چت، chat = فقط چت (شماره نمایش داده نمی‌شود)، phone = فقط تلفن
  ads.fields.add(new SelectField({ name: "contact_method", maxSelect: 1, values: ["both", "chat", "phone"] }));
  app.save(ads);

  // هر گفتگو بین صاحب آگهی و یک نفر دیگر است. نوشتن فقط از راه مسیرهای سرور (chat.go) انجام می‌شود
  const party = "owner = @request.auth.id || starter = @request.auth.id";
  const conversations = new Collection({
    type: "base",
    name: "conversations",
    // مدیر فقط گفتگوهای گزارش‌شده را می‌بیند
    listRule: `${party} || (@request.auth.is_admin = true && reported = true)`,
    viewRule: `${party} || (@request.auth.is_admin = true && reported = true)`,
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      // اگر آگهی پاک شود، گفتگو تا یک ماه بعد از آخرین پیام می‌ماند
      { type: "relation", name: "ad", maxSelect: 1, collectionId: ads.id, cascadeDelete: false },
      { type: "text", name: "ad_title", max: 120 },
      { type: "select", name: "ad_kind", maxSelect: 1, values: ["lost", "found"] },
      { type: "relation", name: "owner", required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
      { type: "relation", name: "starter", required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
      { type: "text", name: "last_message", max: 120 },
      { type: "date", name: "last_message_at" },
      { type: "number", name: "owner_unread", min: 0, onlyInt: true },
      { type: "number", name: "starter_unread", min: 0, onlyInt: true },
      { type: "relation", name: "blocked_by", maxSelect: 1, collectionId: users.id, cascadeDelete: false },
      { type: "bool", name: "reported" },
      { type: "relation", name: "reported_by", maxSelect: 1, collectionId: users.id, cascadeDelete: false },
      { type: "bool", name: "notified" },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_conv_ad_starter ON conversations (ad, starter) WHERE ad != ''",
      "CREATE INDEX idx_conv_owner ON conversations (owner, last_message_at)",
      "CREATE INDEX idx_conv_starter ON conversations (starter, last_message_at)",
    ],
  });
  app.save(conversations);

  const cparty = "conversation.owner = @request.auth.id || conversation.starter = @request.auth.id";
  const messages = new Collection({
    type: "base",
    name: "chat_messages",
    listRule: `${cparty} || (@request.auth.is_admin = true && conversation.reported = true)`,
    viewRule: `${cparty} || (@request.auth.is_admin = true && conversation.reported = true)`,
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { type: "relation", name: "conversation", required: true, maxSelect: 1, collectionId: conversations.id, cascadeDelete: true },
      { type: "relation", name: "sender", required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
      { type: "text", name: "text", required: true, max: 1000 },
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE INDEX idx_chat_messages_conv ON chat_messages (conversation, created)"],
  });
  app.save(messages);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("chat_messages"));
  app.delete(app.findCollectionByNameOrId("conversations"));
  const ads = app.findCollectionByNameOrId("ads");
  ads.fields.removeByName("contact_method");
  app.save(ads);
});
