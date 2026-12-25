package main

// ورود با شماره موبایل و کد یک‌بارمصرف پیامکی

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"fmt"
	"math/big"
	"net/http"
	"os"
	"regexp"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
)

const (
	otpLength      = 5
	otpTTL         = 2 * time.Minute
	otpResendAfter = 60 * time.Second
	otpMaxAttempts = 5
)

var iranMobile = regexp.MustCompile(`^09\d{9}$`)

// normalizePhone عددهای فارسی/عربی را انگلیسی می‌کند و +98 را به 0 تبدیل می‌کند
func normalizePhone(s string) string {
	var b strings.Builder
	for _, r := range strings.TrimSpace(s) {
		switch {
		case r >= '۰' && r <= '۹':
			b.WriteRune('0' + (r - '۰'))
		case r >= '٠' && r <= '٩':
			b.WriteRune('0' + (r - '٠'))
		case r >= '0' && r <= '9', r == '+':
			b.WriteRune(r)
		}
	}
	p := b.String()
	p = strings.TrimPrefix(p, "+98")
	p = strings.TrimPrefix(p, "0098")
	if len(p) == 10 && strings.HasPrefix(p, "9") {
		p = "0" + p
	}
	return p
}

func hashCode(phone, code string) string {
	sum := sha256.Sum256([]byte(phone + ":" + code))
	return hex.EncodeToString(sum[:])
}

func randomCode() (string, error) {
	max := big.NewInt(1)
	for i := 0; i < otpLength; i++ {
		max.Mul(max, big.NewInt(10))
	}
	n, err := rand.Int(rand.Reader, max)
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%0*d", otpLength, n.Int64()), nil
}

// syncAdmin شماره‌هایی که در ADMIN_PHONES آمده‌اند را مدیر سایت می‌کند (مثلاً ADMIN_PHONES=09121234567,09351234567)
// فقط اگر شماره‌ی حساب تأییدشده باشد (با کد پیامکی یا با دستور verify-phone روی سرور).
func syncAdmin(app core.App, user *core.Record, phone string) error {
	wantAdmin := false
	for _, p := range strings.Split(os.Getenv("ADMIN_PHONES"), ",") {
		if normalizePhone(p) == phone && user.GetBool("phone_verified") {
			wantAdmin = true
		}
	}
	if user.GetBool("is_admin") != wantAdmin {
		user.Set("is_admin", wantAdmin)
		return app.Save(user)
	}
	return nil
}

// authMode روش ورود: "otp" (کد پیامکی، پیش‌فرض) یا "password" (موبایل و رمز، تا وقتی پیامک وصل نیست)
func authMode() string {
	if os.Getenv("PETYAB_AUTH_MODE") == "password" {
		return "password"
	}
	return "otp"
}

func registerPhoneAuthRoutes(se *core.ServeEvent, sms SMSSender) {
	devMode := os.Getenv("PETYAB_DEV_OTP") == "1"
	if authMode() == "password" {
		devMode = false
	}

	// سایت از این‌جا می‌فهمد فرم ورود با کد باشد یا با رمز
	se.Router.GET("/api/auth-mode", func(e *core.RequestEvent) error {
		return e.JSON(http.StatusOK, map[string]any{"mode": authMode()})
	})

	registerPasswordLogin(se)

	// مرحله ۱: درخواست کد
	se.Router.POST("/api/phone/request-otp", func(e *core.RequestEvent) error {
		if authMode() == "password" {
			return apis.NewBadRequestError("ورود با کد پیامکی فعلاً فعال نیست.", nil)
		}
		var body struct {
			Phone string `json:"phone"`
		}
		if err := e.BindBody(&body); err != nil {
			return apis.NewBadRequestError("درخواست نامعتبر است.", nil)
		}
		phone := normalizePhone(body.Phone)
		if !iranMobile.MatchString(phone) {
			return apis.NewBadRequestError("شماره موبایل درست نیست. مثال: 09121234567", nil)
		}

		existing, _ := e.App.FindFirstRecordByData("phone_otps", "phone", phone)
		if existing != nil {
			sentAt := existing.GetDateTime("updated").Time()
			if wait := otpResendAfter - time.Since(sentAt); wait > 0 {
				return apis.NewTooManyRequestsError(
					fmt.Sprintf("لطفاً %d ثانیه دیگر دوباره تلاش کنید.", int(wait.Seconds())+1), nil)
			}
		}

		code, err := randomCode()
		if err != nil {
			return err
		}

		rec := existing
		if rec == nil {
			col, err := e.App.FindCollectionByNameOrId("phone_otps")
			if err != nil {
				return err
			}
			rec = core.NewRecord(col)
			rec.Set("phone", phone)
		}
		rec.Set("code_hash", hashCode(phone, code))
		rec.Set("expires", time.Now().Add(otpTTL))
		rec.Set("attempts", 0)
		if err := e.App.Save(rec); err != nil {
			return err
		}

		if devMode {
			e.App.Logger().Info("کد ورود (حالت توسعه)", "phone", phone, "code", code)
			return e.JSON(http.StatusOK, map[string]any{"ok": true, "ttl": int(otpTTL.Seconds()), "dev_code": code})
		}
		if err := sms.SendOTP(phone, code); err != nil {
			e.App.Logger().Error("ارسال پیامک ناموفق", "phone", phone, "error", err.Error())
			return apis.NewApiError(http.StatusServiceUnavailable, "ارسال پیامک ممکن نشد. کمی بعد دوباره تلاش کنید.", nil)
		}
		return e.JSON(http.StatusOK, map[string]any{"ok": true, "ttl": int(otpTTL.Seconds())})
	})

	// مرحله ۲: بررسی کد و ورود (اگر کاربر وجود نداشت، ساخته می‌شود)
	se.Router.POST("/api/phone/verify", func(e *core.RequestEvent) error {
		if authMode() == "password" {
			return apis.NewBadRequestError("ورود با کد پیامکی فعلاً فعال نیست.", nil)
		}
		var body struct {
			Phone string `json:"phone"`
			Code  string `json:"code"`
		}
		if err := e.BindBody(&body); err != nil {
			return apis.NewBadRequestError("درخواست نامعتبر است.", nil)
		}
		phone := normalizePhone(body.Phone)
		code := normalizePhone(body.Code) // همان تبدیل عدد فارسی به انگلیسی

		rec, _ := e.App.FindFirstRecordByData("phone_otps", "phone", phone)
		if rec == nil || time.Now().After(rec.GetDateTime("expires").Time()) {
			return apis.NewBadRequestError("کد منقضی شده است. دوباره کد بگیرید.", nil)
		}
		if rec.GetInt("attempts") >= otpMaxAttempts {
			return apis.NewTooManyRequestsError("تعداد تلاش‌ها زیاد بود. دوباره کد بگیرید.", nil)
		}
		if subtle.ConstantTimeCompare([]byte(rec.GetString("code_hash")), []byte(hashCode(phone, code))) != 1 {
			rec.Set("attempts", rec.GetInt("attempts")+1)
			_ = e.App.Save(rec)
			return apis.NewBadRequestError("کد وارد شده درست نیست.", nil)
		}
		// کد درست بود؛ دیگر قابل استفاده نیست
		if err := e.App.Delete(rec); err != nil {
			return err
		}

		user, _ := e.App.FindFirstRecordByData("users", "phone", phone)
		if user == nil {
			users, err := e.App.FindCollectionByNameOrId("users")
			if err != nil {
				return err
			}
			user = core.NewRecord(users)
			user.Set("phone", phone)
			user.SetEmail(phone + "@phone.petyab.local") // ایمیل ساختگی؛ ورود فقط با موبایل است
			user.SetRandomPassword()
			user.SetVerified(true)
			user.Set("phone_verified", true)
			if err := e.App.Save(user); err != nil {
				return err
			}
		} else if !user.GetBool("phone_verified") {
			// حسابی که بدون تأیید شماره (با رمز) ساخته شده بود؛ حالا صاحب واقعی شماره ثابت شد:
			// رمز قبلی باطل و همه‌ی ورودهای قبلی بیرون انداخته می‌شوند
			user.SetRandomPassword()
			user.RefreshTokenKey()
			user.Set("phone_verified", true)
			if err := e.App.Save(user); err != nil {
				return err
			}
		}

		if err := syncAdmin(e.App, user, phone); err != nil {
			return err
		}

		return apis.RecordAuthResponse(e, user, "phone", nil)
	})
}
