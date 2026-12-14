package main

// کارهای مخصوص آگهی: «پیدا شد»، تمدید، نردبان، بازدید، و کارهای مدیر (تأیید، رد، آمار)

import (
	"net/http"
	"os"
	"time"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

func isAdmin(e *core.RequestEvent) bool {
	return e.HasSuperuserAuth() || (e.Auth != nil && e.Auth.GetBool("is_admin"))
}

// تعداد روزهای اعتبار آگهی از تنظیمات سایت
func adDays(app core.App) int {
	recs, err := app.FindRecordsByFilter("site_settings", "", "", 1, 0)
	if err == nil && len(recs) > 0 && recs[0].GetInt("ad_days") > 0 {
		return recs[0].GetInt("ad_days")
	}
	return 30
}

func findAd(e *core.RequestEvent) (*core.Record, error) {
	ad, err := e.App.FindRecordById("ads", e.Request.PathValue("id"))
	if err != nil {
		return nil, apis.NewNotFoundError("آگهی پیدا نشد.", nil)
	}
	return ad, nil
}

func findOwnAd(e *core.RequestEvent) (*core.Record, error) {
	ad, err := findAd(e)
	if err != nil {
		return nil, err
	}
	if e.Auth == nil || ad.GetString("owner") != e.Auth.Id {
		return nil, apis.NewForbiddenError("این آگهی مال شما نیست.", nil)
	}
	return ad, nil
}

func registerAdHooks(app core.App) {
	// ثبت آگهی: وضعیت همیشه «در انتظار بررسی»
	app.OnRecordCreateRequest("ads").BindFunc(func(e *core.RecordRequestEvent) error {
		if !isAdmin(e.RequestEvent) {
			e.Record.Set("status", "pending")
			e.Record.Set("vip", false)
			e.Record.Set("views", 0)
		}
		return e.Next()
	})

	// ویرایش آگهی توسط صاحبش: دوباره به صف بررسی می‌رود
	app.OnRecordUpdateRequest("ads").BindFunc(func(e *core.RecordRequestEvent) error {
		if !isAdmin(e.RequestEvent) {
			e.Record.Set("status", "pending")
			e.Record.Set("reject_reason", "")
		}
		return e.Next()
	})
}

func registerAdRoutes(se *core.ServeEvent) {
	devPayment := os.Getenv("PETYAB_DEV_PAYMENT") == "1"
	auth := apis.RequireAuth("users")

	// شمارش بازدید (بدون نیاز به ورود)
	se.Router.POST("/api/ads/{id}/view", func(e *core.RequestEvent) error {
		_, err := e.App.DB().NewQuery("UPDATE ads SET views = views + 1 WHERE id = {:id}").
			Bind(dbx.Params{"id": e.Request.PathValue("id")}).Execute()
		if err != nil {
			return err
		}
		return e.NoContent(http.StatusNoContent)
	})

	// «پیدا شد»
	se.Router.POST("/api/ads/{id}/resolve", func(e *core.RequestEvent) error {
		ad, err := findOwnAd(e)
		if err != nil {
			return err
		}
		if ad.GetString("status") != "approved" {
			return apis.NewBadRequestError("فقط آگهی منتشرشده را می‌شود «پیدا شد» کرد.", nil)
		}
		ad.Set("status", "resolved")
		if err := e.App.Save(ad); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, ad)
	}).Bind(auth)

	// تمدید رایگان (برای آگهی منقضی یا نزدیک به انقضا)
	se.Router.POST("/api/ads/{id}/renew", func(e *core.RequestEvent) error {
		ad, err := findOwnAd(e)
		if err != nil {
			return err
		}
		if ad.GetString("status") != "approved" {
			return apis.NewBadRequestError("فقط آگهی منتشرشده تمدید می‌شود.", nil)
		}
		exp := ad.GetDateTime("expires_at").Time()
		if time.Until(exp) > 3*24*time.Hour {
			return apis.NewBadRequestError("تمدید از ۳ روز مانده به پایان آگهی ممکن است.", nil)
		}
		now := time.Now()
		ad.Set("expires_at", now.AddDate(0, 0, adDays(e.App)))
		ad.Set("bumped_at", now)
		if err := e.App.Save(ad); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, ad)
	}).Bind(auth)

	// نردبان (پولی). تا وقتی درگاه پرداخت وصل نیست، فقط در حالت آزمایشی کار می‌کند
	se.Router.POST("/api/ads/{id}/bump", func(e *core.RequestEvent) error {
		ad, err := findOwnAd(e)
		if err != nil {
			return err
		}
		if ad.GetString("status") != "approved" {
			return apis.NewBadRequestError("فقط آگهی منتشرشده نردبان می‌شود.", nil)
		}
		if !devPayment {
			return apis.NewApiError(http.StatusPaymentRequired, "پرداخت آنلاین هنوز فعال نشده است.", nil)
		}
		bump(ad, e.App)
		if err := e.App.Save(ad); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, ad)
	}).Bind(auth)

	// ---------- مدیر ----------
	adminOnly := func(e *core.RequestEvent) error {
		if !isAdmin(e) {
			return apis.NewForbiddenError("فقط مدیر سایت دسترسی دارد.", nil)
		}
		return e.Next()
	}

	se.Router.POST("/api/admin/ads/{id}/approve", func(e *core.RequestEvent) error {
		ad, err := findAd(e)
		if err != nil {
			return err
		}
		now := time.Now()
		ad.Set("status", "approved")
		ad.Set("reject_reason", "")
		ad.Set("expires_at", now.AddDate(0, 0, adDays(e.App)))
		ad.Set("bumped_at", now)
		if err := e.App.Save(ad); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, ad)
	}).BindFunc(adminOnly)

	se.Router.POST("/api/admin/ads/{id}/reject", func(e *core.RequestEvent) error {
		var body struct {
			Reason string `json:"reason"`
		}
		_ = e.BindBody(&body)
		ad, err := findAd(e)
		if err != nil {
			return err
		}
		ad.Set("status", "rejected")
		ad.Set("reject_reason", body.Reason)
		if err := e.App.Save(ad); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, ad)
	}).BindFunc(adminOnly)

	se.Router.POST("/api/admin/ads/{id}/bump", func(e *core.RequestEvent) error {
		ad, err := findAd(e)
		if err != nil {
			return err
		}
		bump(ad, e.App)
		if err := e.App.Save(ad); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, ad)
	}).BindFunc(adminOnly)

	se.Router.GET("/api/admin/stats", func(e *core.RequestEvent) error {
		count := func(where dbx.Expression) int64 {
			n, _ := e.App.CountRecords("ads", where)
			return n
		}
		today := types.NowDateTime().Time().Truncate(24 * time.Hour)
		return e.JSON(http.StatusOK, map[string]any{
			"pending":  count(dbx.HashExp{"status": "pending"}),
			"active":   count(dbx.NewExp("status = 'approved' AND expires_at > {:now}", dbx.Params{"now": types.NowDateTime().String()})),
			"resolved": count(dbx.HashExp{"status": "resolved"}),
			"today":    count(dbx.NewExp("created >= {:t}", dbx.Params{"t": today.UTC().Format(types.DefaultDateLayout)})),
			"total":    count(nil),
		})
	}).BindFunc(adminOnly)
}

// نردبان: آگهی بالای لیست می‌رود و اگر منقضی شده بود، دوباره فعال می‌شود
func bump(ad *core.Record, app core.App) {
	now := time.Now()
	ad.Set("bumped_at", now)
	if ad.GetDateTime("expires_at").Time().Before(now) {
		ad.Set("expires_at", now.AddDate(0, 0, adDays(app)))
	}
}
