/// <reference path="../pb_data/types.d.ts" />

// اسم حیوان (برای آگهی‌های گمشده)
migrate((app) => {
  const ads = app.findCollectionByNameOrId("ads");
  ads.fields.add(new TextField({ name: "pet_name", max: 40 }));
  app.save(ads);
}, (app) => {
  const ads = app.findCollectionByNameOrId("ads");
  ads.fields.removeByName("pet_name");
  app.save(ads);
});
