package main

// امنیت: پنهان کردن شماره تماس از ربات‌ها، سقف تعداد آگهی، و مسدود کردن کاربر

import (
	"net/http"
	"sync"
	"time"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

const (
	maxActiveAds = 3 // حداکثر آگهی فعال هم‌زمان برای هر کاربر
	maxAdsPerDay = 5 // حداکثر آگهی ثبت‌شده در ۲۴ ساعت
)

var errBanned = apis.NewForbiddenError("حساب شما مسدود شده است. برای پیگیری از صفحه‌ی «تماس با ما» پیام بدهید.", nil)

func authIsAdmin(auth *core.Record) bool {
	return auth != nil && (auth.IsSuperuser() || auth.GetBool("is_admin"))
}

// شرط «آگهی فعال»: در انتظار بررسی، یا منتشرشده و منقضی‌نشده
func activeExp() dbx.Expression {
	return dbx.NewExp("(status = 'pending' OR (status = 'approved' AND expires_at > {:now}))",
		dbx.Params{"now": types.NowDateTime().String()})
}

// تعداد آگهی‌های فعال دیگرِ همین کاربر با همین نوع و همین حیوان
func similarCount(app core.App, ad *core.Record) int64 {
	n, _ := app.CountRecords("ads",
		dbx.HashExp{"owner": ad.GetString("owner"), "kind": ad.GetString("kind"), "species": ad.GetString("species")},
		dbx.Not(dbx.HashExp{"id": ad.Id}),
		activeExp(),
	)
	return n
}

func registerSecurityHooks(app core.App) {
	// شماره تماس فقط با دکمه‌ی «نمایش شماره» داده می‌شود (نه در لیست آگهی‌ها)
	app.OnRecordEnrich("ads").BindFunc(func(e *core.RecordEnrichEvent) error {
		var auth *core.Record
		if e.RequestInfo != nil {
			auth = e.RequestInfo.Auth
		}
		if authIsAdmin(auth) {
			// برای مدیر: تعداد آگهی‌های مشابه فعالِ همین کاربر
			if e.Record.GetString("status") == "pending" {
				e.Record.WithCustomData(true)
				e.Record.Set("similar_count", similarCount(e.App, e.Record))
			}
			return e.Next()
		}
		if auth == nil || auth.Id != e.Record.GetString("owner") {
			e.Record.Hide("contact_phone")
		}
		return e.Next()
	})

	// کاربر مسدود نمی‌تواند آگهی ویرایش کند
	app.OnRecordUpdateRequest("ads").BindFunc(func(e *core.RecordRequestEvent) error {
		if e.Auth != nil && e.Auth.GetBool("is_banned") && !isAdmin(e.RequestEvent) {
			return errBanned
		}
		return e.Next()
	})

	// سقف آگهی برای هر کاربر، و جلوگیری از آگهی کاربر مسدود
	app.OnRecordCreateRequest("ads").BindFunc(func(e *core.RecordRequestEvent) error {
		if isAdmin(e.RequestEvent) || e.Auth == nil {
			return e.Next()
		}
		if e.Auth.GetBool("is_banned") {
			return errBanned
		}
		active, _ := e.App.CountRecords("ads", dbx.HashExp{"owner": e.Auth.Id}, activeExp())
		if active >= maxActiveAds {
			return apis.NewBadRequestError("شما الان ۳ آگهی فعال دارید که سقف مجاز است. اگر یکی از آن‌ها تمام شده، در «آگهی‌های من» آن را «پیدا شد» کنید یا حذفش کنید.", nil)
		}
		since := types.NowDateTime().Add(-24 * time.Hour).String()
		today, _ := e.App.CountRecords("ads", dbx.HashExp{"owner": e.Auth.Id}, dbx.NewExp("created > {:t}", dbx.Params{"t": since}))
		if today >= maxAdsPerDay {
			return apis.NewBadRequestError("امروز به سقف ثبت آگهی رسیده‌اید. لطفاً فردا دوباره تلاش کنید.", nil)
		}
		return e.Next()
	})
}

// محدودکننده‌ی ساده در حافظه: هر آی‌پی حداکثر n بار در هر بازه
type ipLimiter struct {
	mu     sync.Mutex
	n      int
	window time.Duration
	hits   map[string][]time.Time
}

func newIPLimiter(n int, window time.Duration) *ipLimiter {
	return &ipLimiter{n: n, window: window, hits: map[string][]time.Time{}}
}

func (l *ipLimiter) allow(ip string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now()
	kept := l.hits[ip][:0]
	for _, t := range l.hits[ip] {
		if now.Sub(t) < l.window {
			kept = append(kept, t)
		}
	}
	if len(kept) >= l.n {
		l.hits[ip] = kept
		return false
	}
	l.hits[ip] = append(kept, now)
	if len(l.hits) > 10000 { // جلوی پر شدن حافظه را می‌گیرد
		l.hits = map[string][]time.Time{}
	}
	return true
}

func registerSecurityRoutes(se *core.ServeEvent) {
	phoneLimiter := newIPLimiter(30, time.Hour)

	// نمایش شماره تماس آگهی (با محدودیت تعداد برای جلوگیری از جمع‌آوری شماره‌ها)
	se.Router.GET("/api/ads/{id}/phone", func(e *core.RequestEvent) error {
		ad, err := findAd(e)
		if err != nil {
			return err
		}
		owner := e.Auth != nil && e.Auth.Id == ad.GetString("owner")
		if !owner && !isAdmin(e) {
			live := ad.GetString("status") == "approved" && ad.GetDateTime("expires_at").Time().After(time.Now())
			if !live {
				return apis.NewNotFoundError("شماره این آگهی در دسترس نیست.", nil)
			}
			if ad.GetString("contact_method") == "chat" {
				return apis.NewNotFoundError("صاحب این آگهی فقط چت در سایت را انتخاب کرده است.", nil)
			}
			if !phoneLimiter.allow(e.RealIP()) {
				return apis.NewTooManyRequestsError("تعداد درخواست‌ها زیاد بود. کمی بعد دوباره امتحان کنید.", nil)
			}
		}
		return e.JSON(http.StatusOK, map[string]string{"phone": ad.GetString("contact_phone")})
	})

	// مسدود کردن یا آزاد کردن کاربر توسط مدیر
	se.Router.POST("/api/admin/users/{id}/ban", func(e *core.RequestEvent) error {
		if !isAdmin(e) {
			return apis.NewForbiddenError("فقط مدیر سایت دسترسی دارد.", nil)
		}
		var body struct {
			Banned bool `json:"banned"`
		}
		_ = e.BindBody(&body)
		user, err := e.App.FindRecordById("users", e.Request.PathValue("id"))
		if err != nil {
			return apis.NewNotFoundError("کاربر پیدا نشد.", nil)
		}
		if user.GetBool("is_admin") {
			return apis.NewBadRequestError("مدیر سایت را نمی‌شود مسدود کرد.", nil)
		}
		err = e.App.RunInTransaction(func(tx core.App) error {
			user.Set("is_banned", body.Banned)
			if err := tx.Save(user); err != nil {
				return err
			}
			if !body.Banned {
				return nil
			}
			// آگهی‌های در انتظار و منتشرشده‌ی کاربر مسدود، رد می‌شوند
			ads, err := tx.FindAllRecords("ads",
				dbx.HashExp{"owner": user.Id},
				dbx.In("status", "pending", "approved"),
			)
			if err != nil {
				return err
			}
			for _, ad := range ads {
				ad.Set("status", "rejected")
				ad.Set("reject_reason", "حساب کاربر به دلیل تخلف مسدود شده است.")
				if err := tx.Save(ad); err != nil {
					return err
				}
			}
			return nil
		})
		if err != nil {
			return err
		}
		return e.JSON(http.StatusOK, map[string]any{"id": user.Id, "is_banned": body.Banned})
	})
}
