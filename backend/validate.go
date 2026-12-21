package main

// بررسی درستی اطلاعاتی که کاربر وارد می‌کند (علاوه بر بررسی در خود فرم).
// اگر کسی فرم سایت را دور بزند و مستقیم به سرور درخواست بفرستد، اینجا جلویش گرفته می‌شود.

import (
	"regexp"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
)

var provinces = map[string]bool{}

func init() {
	for _, p := range []string{
		"تهران", "البرز", "اصفهان", "فارس", "خراسان رضوی", "آذربایجان شرقی", "آذربایجان غربی",
		"اردبیل", "ایلام", "بوشهر", "چهارمحال و بختیاری", "خراسان جنوبی", "خراسان شمالی",
		"خوزستان", "زنجان", "سمنان", "سیستان و بلوچستان", "قزوین", "قم", "کردستان", "کرمان",
		"کرمانشاه", "کهگیلویه و بویراحمد", "گلستان", "گیلان", "لرستان", "مازندران", "مرکزی",
		"هرمزگان", "همدان", "یزد",
	} {
		provinces[p] = true
	}
}

const (
	maxReward       = 2_000_000_000 // سقف مژدگانی: ۲ میلیارد تومان
	maxEventAgeDays = 365           // تاریخ گم/پیدا شدن حداکثر یک سال پیش
)

var (
	phoneInText = regexp.MustCompile(`(\+98|0098|0)?9\d{9}|0\d{10}`)
	linkInText  = regexp.MustCompile(`(?i)(https?://|www\.|t\.me/|telegram\.me/|wa\.me/|instagram\.com/)`)
	phoneSeps   = regexp.MustCompile(`[\s\-\.\(\)_/]+`)
	cityPattern = regexp.MustCompile(`^[\p{L}\p{M}\s\x{200c}\-]+$`)
)

// اعداد فارسی و عربی را انگلیسی می‌کند
func latinDigits(s string) string {
	return strings.Map(func(r rune) rune {
		switch {
		case r >= '۰' && r <= '۹':
			return '0' + (r - '۰')
		case r >= '٠' && r <= '٩':
			return '0' + (r - '٠')
		}
		return r
	}, s)
}

// آیا متن شماره تلفن یا لینک دارد؟ (برای جلوگیری از دور زدن «نمایش شماره» و تبلیغ)
func hasContactInfo(s string) bool {
	d := latinDigits(s)
	return phoneInText.MatchString(phoneSeps.ReplaceAllString(d, "")) || linkInText.MatchString(d)
}

func letterCount(s string) int {
	n := 0
	for _, r := range s {
		if unicode.IsLetter(r) {
			n++
		}
	}
	return n
}

func badField(field, msg string) error {
	return apis.NewBadRequestError(msg, map[string]any{field: map[string]string{"code": "invalid", "message": msg}})
}

func validateAd(e *core.RecordRequestEvent) error {
	r := e.Record
	for _, f := range []string{"title", "pet_name", "breed", "color", "age", "city", "area", "description"} {
		r.Set(f, strings.TrimSpace(r.GetString(f)))
	}

	title := r.GetString("title")
	if utf8.RuneCountInString(title) < 5 || letterCount(title) < 3 {
		return badField("title", "عنوان باید حداقل ۵ حرف و یک جمله‌ی واقعی باشد.")
	}
	if !provinces[r.GetString("province")] {
		return badField("province", "استان را از فهرست انتخاب کنید.")
	}
	city := r.GetString("city")
	if utf8.RuneCountInString(city) < 2 || !cityPattern.MatchString(city) {
		return badField("city", "اسم شهر را درست بنویسید (فقط حروف، بدون عدد).")
	}
	if name := r.GetString("pet_name"); name != "" && letterCount(name) < 2 {
		return badField("pet_name", "اسم حیوان را درست بنویسید.")
	}

	labels := map[string]string{"title": "عنوان", "pet_name": "اسم حیوان", "breed": "نژاد", "color": "رنگ", "age": "سن", "area": "محله", "description": "توضیحات"}
	for f, label := range labels {
		if hasContactInfo(r.GetString(f)) {
			return badField(f, "در «"+label+"» شماره تلفن یا لینک ننویسید. راه تماس را در مرحله‌ی بعد انتخاب می‌کنید و شماره‌ی شما با امنیت نمایش داده می‌شود.")
		}
	}

	ev := r.GetDateTime("event_date")
	if ev.IsZero() {
		return badField("event_date", "تاریخ گم شدن یا پیدا شدن را انتخاب کنید.")
	}
	if ev.Time().After(time.Now().Add(36 * time.Hour)) {
		return badField("event_date", "تاریخ نمی‌تواند در آینده باشد.")
	}
	if ev.Time().Before(time.Now().AddDate(0, 0, -maxEventAgeDays)) {
		return badField("event_date", "تاریخ نمی‌تواند بیشتر از یک سال پیش باشد.")
	}

	if r.GetString("kind") != "lost" {
		r.Set("reward", 0)
	}
	if rw := r.GetInt("reward"); rw < 0 || rw > maxReward {
		return badField("reward", "مبلغ مژدگانی درست نیست.")
	}

	// مختصات نقشه باید داخل ایران باشد
	if loc := r.GetGeoPoint("location"); loc.Lat != 0 || loc.Lon != 0 {
		if loc.Lat < 24.5 || loc.Lat > 40 || loc.Lon < 43.5 || loc.Lon > 63.5 {
			return badField("location", "جای انتخاب‌شده روی نقشه باید داخل ایران باشد.")
		}
	}

	switch r.GetString("contact_method") {
	case "both", "chat", "phone":
	case "":
		r.Set("contact_method", "both")
	default:
		return badField("contact_method", "روش تماس را انتخاب کنید.")
	}
	return nil
}

func registerValidationHooks(app core.App) {
	app.OnRecordCreateRequest("ads").BindFunc(func(e *core.RecordRequestEvent) error {
		if err := validateAd(e); err != nil {
			return err
		}
		// شماره تماس همیشه همان شماره‌ای است که با پیامک تأیید شده
		if e.Auth != nil && !isAdmin(e.RequestEvent) {
			e.Record.Set("contact_phone", e.Auth.GetString("phone"))
		}
		return e.Next()
	})

	app.OnRecordUpdateRequest("ads").BindFunc(func(e *core.RecordRequestEvent) error {
		if err := validateAd(e); err != nil {
			return err
		}
		if !isAdmin(e.RequestEvent) {
			e.Record.Set("contact_phone", e.Record.Original().GetString("contact_phone"))
		}
		return e.Next()
	})

	// فرم «تماس با ما»: شماره باید موبایل درست ایران باشد
	app.OnRecordCreateRequest("messages").BindFunc(func(e *core.RecordRequestEvent) error {
		phone := normalizePhone(e.Record.GetString("phone"))
		if !iranMobile.MatchString(phone) {
			return badField("phone", "شماره موبایل درست نیست. مثال: 09121234567")
		}
		e.Record.Set("phone", phone)
		body := strings.TrimSpace(e.Record.GetString("body"))
		if letterCount(body) < 5 {
			return badField("body", "متن پیام را کامل بنویسید.")
		}
		e.Record.Set("body", body)
		return e.Next()
	})
}
