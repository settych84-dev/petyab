/// <reference path="../pb_data/types.d.ts" />
// ورود کاربر ۳۰ روز معتبر می‌ماند؛ سایت در هر بازدید آن را تمدید می‌کند
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  users.authToken.duration = 30 * 24 * 60 * 60;
  app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId("users");
  users.authToken.duration = 7 * 24 * 60 * 60;
  app.save(users);
});
