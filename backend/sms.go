package main

// ارسال پیامک کد تأیید.
// پنل پیامک با متغیرهای محیطی تنظیم می‌شود:
//   SMS_PROVIDER=kavenegar
//   SMS_API_KEY=...        کلید API پنل
//   SMS_TEMPLATE=...       نام قالب «ارسال سریع/وریفای» که در پنل ساخته‌اید

import (
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"time"
)

type SMSSender interface {
	SendOTP(phone, code string) error
}

func newSMSSender() SMSSender {
	switch os.Getenv("SMS_PROVIDER") {
	case "kavenegar":
		return &kavenegarSender{apiKey: os.Getenv("SMS_API_KEY"), template: os.Getenv("SMS_TEMPLATE")}
	default:
		return noSMS{}
	}
}

type noSMS struct{}

func (noSMS) SendOTP(string, string) error {
	return errors.New("هیچ پنل پیامکی تنظیم نشده (SMS_PROVIDER)")
}

type kavenegarSender struct{ apiKey, template string }

func (k *kavenegarSender) SendOTP(phone, code string) error {
	u := fmt.Sprintf("https://api.kavenegar.com/v1/%s/verify/lookup.json?%s", url.PathEscape(k.apiKey),
		url.Values{"receptor": {phone}, "token": {code}, "template": {k.template}}.Encode())
	client := &http.Client{Timeout: 10 * time.Second}
	res, err := client.Get(u)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		b, _ := io.ReadAll(io.LimitReader(res.Body, 500))
		return fmt.Errorf("kavenegar %d: %s", res.StatusCode, b)
	}
	return nil
}
