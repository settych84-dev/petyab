package main

// ورود با شماره موبایل و رمز عبور (وقتی PETYAB_AUTH_MODE=password است، مثلاً تا وقتی پیامک وصل نشده)
// بار اول که شماره‌ای وارد می‌شود، حساب ساخته می‌شود و رمزی که کاربر دو بار نوشته، رمز حسابش می‌شود.
// امنیت:
// - حساب‌های موجود فقط با رمز خودشان باز می‌شوند (حساب‌های ساخته‌شده با پیامک رمز تصادفی دارند و با این روش باز نمی‌شوند).
// - این حساب‌ها phone_verified=false هستند و مدیر نمی‌شوند.
// - وقتی دوباره پیامک وصل شود، این مسیر بسته می‌شود و اولین ورود با کد پیامکی، رمز قبلی را باطل می‌کند.

import (
	"net/http"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
)

const (
	pwMinLen     = 8
	pwMaxFails   = 8
	pwLockWindow = 15 * time.Minute
)

// شمارش تلاش‌های ناموفق برای هر شماره و هر IP (در حافظه؛ با ری‌استارت پاک می‌شود)
type failCounter struct {
	mu sync.Mutex
	m  map[string][]time.Time
}

func (f *failCounter) blocked(key string) bool {
	f.mu.Lock()
	defer f.mu.Unlock()
	cut := time.Now().Add(-pwLockWindow)
	list := f.m[key][:0]
	for _, t := range f.m[key] {
		if t.After(cut) {
			list = append(list, t)
		}
	}
	f.m[key] = list
	return len(list) >= pwMaxFails
}

func (f *failCounter) add(key string) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.m[key] = append(f.m[key], time.Now())
}

func registerPasswordLogin(se *core.ServeEvent) {
	fails := &failCounter{m: map[string][]time.Time{}}

	se.Router.POST("/api/phone/password", func(e *core.RequestEvent) error {
		if authMode() != "password" {
			return apis.NewBadRequestError("ورود با رمز فعال نیست.", nil)
		}
		var body struct {
			Phone    string `json:"phone"`
			Password string `json:"password"`
			Confirm  string `json:"confirm"`
		}
		if err := e.BindBody(&body); err != nil {
			return apis.NewBadRequestError("درخواست نامعتبر است.", nil)
		}
		phone := normalizePhone(body.Phone)
		if !iranMobile.MatchString(phone) {
			return apis.NewBadRequestError("شماره موبایل درست نیست. مثال: 09121234567", nil)
		}
		ipKey, phoneKey := "ip:"+e.RealIP(), "phone:"+phone
		if fails.blocked(ipKey) || fails.blocked(phoneKey) {
			return apis.NewTooManyRequestsError("تلاش‌های ناموفق زیاد بود. ۱۵ دقیقه دیگر دوباره امتحان کنید.", nil)
		}
		if n := utf8.RuneCountInString(body.Password); n < pwMinLen || n > 72 {
			return apis.NewBadRequestError("رمز باید حداقل ۸ حرف یا عدد باشد.", nil)
		}

		user, _ := e.App.FindFirstRecordByData("users", "phone", phone)
		if user == nil {
			// حساب جدید: اول از کاربر می‌خواهیم رمز را دوباره بنویسد
			if body.Confirm == "" {
				return e.JSON(http.StatusOK, map[string]any{"need_confirm": true})
			}
			if body.Confirm != body.Password {
				return apis.NewBadRequestError("رمز و تکرار آن یکی نیستند.", nil)
			}
			users, err := e.App.FindCollectionByNameOrId("users")
			if err != nil {
				return err
			}
			user = core.NewRecord(users)
			user.Set("phone", phone)
			user.SetEmail(phone + "@phone.petyab.local") // ایمیل ساختگی؛ ورود فقط با موبایل است
			user.SetPassword(body.Password)
			user.SetVerified(true)
			user.Set("phone_verified", false)
			if err := e.App.Save(user); err != nil {
				return err
			}
		} else if !user.ValidatePassword(body.Password) {
			fails.add(ipKey)
			fails.add(phoneKey)
			return apis.NewBadRequestError("رمز درست نیست.", nil)
		}

		if err := syncAdmin(e.App, user, phone); err != nil {
			return err
		}
		return apis.RecordAuthResponse(e, user, "password", nil)
	})
}
