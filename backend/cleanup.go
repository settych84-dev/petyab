package main

// حذف خودکار آگهی‌های قدیمی (هر شب ساعت ۳:۳۰ به وقت تهران)
//
// قانون‌ها:
//   - آگهی منتشرشده‌ای که تاریخش تمام شده و تا ۷ روز بعد هم تمدید نشده → حذف
//   - آگهی «به خانه برگشت»، ۳۰ روز بعد از برگشتن → حذف
//   - آگهی ردشده، ۳۰ روز بعد از رد شدن → حذف
// با حذف آگهی، عکس‌هایش هم از روی سرور پاک می‌شوند.
//   - گفتگوهای چت، یک ماه بعد از آخرین پیام → حذف (chat.go)

import (
	"net/http"
	"time"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

const (
	renewGraceDays = 7  // فرصت تمدید بعد از تمام شدن آگهی
	keepClosedDays = 30 // نگه‌داشتن آگهی‌های برگشته و ردشده
)

func cleanupOldAds(app core.App) (int, error) {
	dt := func(t time.Time) string { return t.UTC().Format(types.DefaultDateLayout) }
	now := time.Now()
	ads, err := app.FindAllRecords("ads",
		dbx.Or(
			dbx.NewExp("status = 'approved' AND expires_at != '' AND expires_at < {:a}", dbx.Params{"a": dt(now.AddDate(0, 0, -renewGraceDays))}),
			dbx.NewExp("status IN ('resolved','rejected') AND updated < {:b}", dbx.Params{"b": dt(now.AddDate(0, 0, -keepClosedDays))}),
		),
	)
	if err != nil {
		return 0, err
	}
	deleted := 0
	for _, ad := range ads {
		if err := app.Delete(ad); err != nil {
			app.Logger().Error("حذف آگهی قدیمی ناموفق", "id", ad.Id, "error", err.Error())
			continue
		}
		deleted++
	}
	if deleted > 0 {
		app.Logger().Info("آگهی‌های قدیمی حذف شدند", "count", deleted)
	}
	return deleted, nil
}

func registerCleanup(app core.App) {
	// ساعت ۰۰:۰۰ به وقت جهانی = ۳:۳۰ بامداد تهران
	app.Cron().MustAdd("cleanup_old_ads", "0 0 * * *", func() {
		_, _ = cleanupOldAds(app)
		_, _ = cleanupOldChats(app)
	})
}

// مدیر می‌تواند پاک‌سازی را همین الان هم اجرا کند
func registerCleanupRoute(se *core.ServeEvent) {
	se.Router.POST("/api/admin/cleanup", func(e *core.RequestEvent) error {
		if !isAdmin(e) {
			return e.ForbiddenError("فقط مدیر سایت دسترسی دارد.", nil)
		}
		n, err := cleanupOldAds(e.App)
		if err != nil {
			return err
		}
		chats, _ := cleanupOldChats(e.App)
		return e.JSON(http.StatusOK, map[string]any{"deleted": n, "chats": chats})
	})
}
