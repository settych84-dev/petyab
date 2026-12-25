package main

import (
	"log"
	"os"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/plugins/jsvm"
)

func main() {
	app := pocketbase.New()

	// اجرای فایل‌های pb_migrations (ساخت و تغییر جدول‌ها)
	jsvm.MustRegister(app, jsvm.Config{})

	registerVerifyPhoneCmd(app)

	sms := newSMSSender()
	registerAdHooks(app)
	registerCleanup(app)
	registerSecurityHooks(app)
	registerValidationHooks(app)

	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		registerPhoneAuthRoutes(se, sms)
		registerAdRoutes(se)
		registerCleanupRoute(se)
		registerSecurityRoutes(se)
		registerChatRoutes(se, sms)
		registerBannerRoutes(se)
		return se.Next()
	})

	if os.Getenv("PETYAB_DEV_OTP") == "1" {
		log.Println("⚠️  حالت توسعه: کد پیامکی به‌جای ارسال، در خروجی و پاسخ نمایش داده می‌شود")
	}

	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}
