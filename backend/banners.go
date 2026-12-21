package main

// تبلیغات: شمارش کلیک روی بنر و رفتن به سایت تبلیغ‌دهنده

import (
	"net/http"
	"net/url"
	"time"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
)

func registerBannerRoutes(se *core.ServeEvent) {
	clickLimiter := newIPLimiter(1, time.Hour) // هر نفر در هر ساعت یک کلیک حساب می‌شود (جلوی کلیک ساختگی)

	se.Router.GET("/api/banners/{id}/click", func(e *core.RequestEvent) error {
		b, err := e.App.FindRecordById("banners", e.Request.PathValue("id"))
		if err != nil {
			return apis.NewNotFoundError("تبلیغ پیدا نشد.", nil)
		}
		u, err := url.Parse(b.GetString("link"))
		if err != nil || (u.Scheme != "https" && u.Scheme != "http") {
			return apis.NewNotFoundError("لینک تبلیغ درست نیست.", nil)
		}
		if clickLimiter.allow(e.RealIP() + b.Id) {
			_, _ = e.App.DB().NewQuery("UPDATE banners SET clicks = clicks + 1 WHERE id = {:id}").
				Bind(dbx.Params{"id": b.Id}).Execute()
		}
		return e.Redirect(http.StatusFound, u.String())
	})
}
