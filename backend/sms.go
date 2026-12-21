package main

// ارسال پیامک کد تأیید.
// پنل پیامک با متغیرهای محیطی تنظیم می‌شود:
//   SMS_PROVIDER=smsir     (یا kavenegar)
//   SMS_API_KEY=...        کلید API پنل
//   SMS_TEMPLATE=...       شناسه (sms.ir: عدد) یا نام (کاوه‌نگار) قالب کد تأیید
//   SMS_CHAT_TEMPLATE=...  (اختیاری) قالب پیامک «برای آگهی شما پیام جدید آمده»
//
// در sms.ir، متغیر قالب کد تأیید باید #CODE# باشد، مثلاً:
//   کد ورود شما به پت یاب: #CODE#
// قالب پیام جدید (اختیاری) هم یک متغیر #SITE# دارد، مثلاً:
//   برای آگهی شما در پت یاب پیام جدید آمده. ببینید: #SITE#

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

type SMSSender interface {
	SendOTP(phone, code string) error
	// خبر دادن به صاحب آگهی که برایش پیام آمده
	SendChatNotice(phone string) error
}

func newSMSSender() SMSSender {
	switch os.Getenv("SMS_PROVIDER") {
	case "smsir":
		return &smsirSender{apiKey: os.Getenv("SMS_API_KEY"), template: os.Getenv("SMS_TEMPLATE"), chatTemplate: os.Getenv("SMS_CHAT_TEMPLATE")}
	case "kavenegar":
		return &kavenegarSender{apiKey: os.Getenv("SMS_API_KEY"), template: os.Getenv("SMS_TEMPLATE"), chatTemplate: os.Getenv("SMS_CHAT_TEMPLATE")}
	default:
		return noSMS{}
	}
}

type noSMS struct{}

func (noSMS) SendOTP(string, string) error {
	return errors.New("هیچ پنل پیامکی تنظیم نشده (SMS_PROVIDER)")
}

func (noSMS) SendChatNotice(string) error {
	return errors.New("هیچ پنل پیامکی تنظیم نشده (SMS_PROVIDER)")
}

type kavenegarSender struct{ apiKey, template, chatTemplate string }

func (k *kavenegarSender) SendOTP(phone, code string) error {
	return k.lookup(phone, code, k.template)
}

func (k *kavenegarSender) SendChatNotice(phone string) error {
	if k.chatTemplate == "" {
		return errors.New("SMS_CHAT_TEMPLATE تنظیم نشده")
	}
	return k.lookup(phone, "petyaab.ir", k.chatTemplate)
}

func (k *kavenegarSender) lookup(phone, token, template string) error {
	u := fmt.Sprintf("https://api.kavenegar.com/v1/%s/verify/lookup.json?%s", url.PathEscape(k.apiKey),
		url.Values{"receptor": {phone}, "token": {token}, "template": {template}}.Encode())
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

// ---------- sms.ir (ارسال سریع / وریفای) ----------

var smsirURL = "https://api.sms.ir/v1/send/verify"

type smsirSender struct{ apiKey, template, chatTemplate string }

func (s *smsirSender) SendOTP(phone, code string) error {
	return s.verify(phone, s.template, "CODE", code)
}

func (s *smsirSender) SendChatNotice(phone string) error {
	if s.chatTemplate == "" {
		return errors.New("SMS_CHAT_TEMPLATE تنظیم نشده")
	}
	return s.verify(phone, s.chatTemplate, "SITE", "petyaab.ir")
}

func (s *smsirSender) verify(phone, template, param, value string) error {
	id, err := strconv.Atoi(strings.TrimSpace(template))
	if err != nil {
		return fmt.Errorf("شناسه‌ی قالب sms.ir باید عدد باشد: %q", template)
	}
	body, _ := json.Marshal(map[string]any{
		"mobile":     phone,
		"templateId": id,
		"parameters": []map[string]string{{"name": param, "value": value}},
	})
	req, err := http.NewRequest(http.MethodPost, smsirURL, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("X-API-KEY", s.apiKey)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	res, err := (&http.Client{Timeout: 10 * time.Second}).Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 2000))
	var out struct {
		Status  int    `json:"status"`
		Message string `json:"message"`
	}
	_ = json.Unmarshal(raw, &out)
	if res.StatusCode != http.StatusOK || out.Status != 1 {
		return fmt.Errorf("sms.ir %d (status %d): %s", res.StatusCode, out.Status, out.Message)
	}
	return nil
}
