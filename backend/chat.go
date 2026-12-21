package main

// چت داخل سایت بین صاحب آگهی و کسی که حیوان را دیده یا پیدا کرده.
// شماره‌ی هیچ‌کدام به دیگری نشان داده نمی‌شود. همه‌ی نوشتن‌ها از همین مسیرها انجام می‌شود.

import (
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

const (
	maxChatText         = 1000 // حداکثر طول هر پیام
	maxNewChatsPerDay   = 10   // هر کاربر در ۲۴ ساعت حداکثر با ۱۰ آگهی تازه گفتگو شروع می‌کند
	keepChatDays        = 30   // گفتگو تا یک ماه بعد از آخرین پیام می‌ماند
	emptyChatKeepPeriod = 24 * time.Hour
)

func findConversation(e *core.RequestEvent) (*core.Record, error) {
	c, err := e.App.FindRecordById("conversations", e.Request.PathValue("id"))
	if err != nil || e.Auth == nil || (c.GetString("owner") != e.Auth.Id && c.GetString("starter") != e.Auth.Id) {
		return nil, apis.NewNotFoundError("گفتگو پیدا نشد.", nil)
	}
	return c, nil
}

func preview(s string) string {
	s = strings.Join(strings.Fields(s), " ")
	if utf8.RuneCountInString(s) > 100 {
		return string([]rune(s)[:100]) + "…"
	}
	return s
}

func registerChatRoutes(se *core.ServeEvent, sms SMSSender) {
	auth := apis.RequireAuth("users")
	sendLimiter := newIPLimiter(30, 10*time.Minute) // بر اساس کاربر: ۳۰ پیام در ۱۰ دقیقه

	notBanned := func(e *core.RequestEvent) error {
		if e.Auth != nil && e.Auth.GetBool("is_banned") {
			return errBanned
		}
		return e.Next()
	}

	// شروع گفتگو با صاحب یک آگهی (اگر قبلاً شروع شده، همان را برمی‌گرداند)
	se.Router.POST("/api/chat/start", func(e *core.RequestEvent) error {
		var body struct {
			Ad string `json:"ad"`
		}
		_ = e.BindBody(&body)
		ad, err := e.App.FindRecordById("ads", body.Ad)
		if err != nil {
			return apis.NewNotFoundError("آگهی پیدا نشد.", nil)
		}
		if ad.GetString("owner") == e.Auth.Id {
			return apis.NewBadRequestError("این آگهی مال خودتان است.", nil)
		}
		existing, _ := e.App.FindFirstRecordByFilter("conversations", "ad = {:ad} && starter = {:me}",
			dbx.Params{"ad": ad.Id, "me": e.Auth.Id})
		if existing != nil {
			return e.JSON(http.StatusOK, map[string]string{"id": existing.Id})
		}
		live := ad.GetString("status") == "approved" && ad.GetDateTime("expires_at").Time().After(time.Now())
		if !live {
			return apis.NewBadRequestError("این آگهی دیگر فعال نیست.", nil)
		}
		if ad.GetString("contact_method") == "phone" {
			return apis.NewBadRequestError("صاحب این آگهی فقط تماس تلفنی را انتخاب کرده است.", nil)
		}
		since := types.NowDateTime().Add(-24 * time.Hour).String()
		n, _ := e.App.CountRecords("conversations", dbx.HashExp{"starter": e.Auth.Id}, dbx.NewExp("created > {:t}", dbx.Params{"t": since}))
		if n >= maxNewChatsPerDay {
			return apis.NewTooManyRequestsError("امروز با آگهی‌های زیادی گفتگو شروع کرده‌اید. لطفاً فردا دوباره تلاش کنید.", nil)
		}
		col, err := e.App.FindCollectionByNameOrId("conversations")
		if err != nil {
			return err
		}
		c := core.NewRecord(col)
		c.Set("ad", ad.Id)
		c.Set("ad_title", ad.GetString("title"))
		c.Set("ad_kind", ad.GetString("kind"))
		c.Set("owner", ad.GetString("owner"))
		c.Set("starter", e.Auth.Id)
		if err := e.App.Save(c); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, map[string]string{"id": c.Id})
	}).Bind(auth).BindFunc(notBanned)

	// فرستادن پیام
	se.Router.POST("/api/chat/{id}/send", func(e *core.RequestEvent) error {
		c, err := findConversation(e)
		if err != nil {
			return err
		}
		if c.GetString("blocked_by") != "" {
			return apis.NewForbiddenError("این گفتگو مسدود شده است و پیام جدید فرستاده نمی‌شود.", nil)
		}
		var body struct {
			Text string `json:"text"`
		}
		_ = e.BindBody(&body)
		text := strings.TrimSpace(body.Text)
		if text == "" {
			return apis.NewBadRequestError("پیام خالی است.", nil)
		}
		if utf8.RuneCountInString(text) > maxChatText {
			return apis.NewBadRequestError("پیام خیلی طولانی است (حداکثر ۱۰۰۰ حرف).", nil)
		}
		if !sendLimiter.allow(e.Auth.Id) {
			return apis.NewTooManyRequestsError("پیام‌های زیادی پشت سر هم فرستادید. چند دقیقه صبر کنید.", nil)
		}

		col, err := e.App.FindCollectionByNameOrId("chat_messages")
		if err != nil {
			return err
		}
		m := core.NewRecord(col)
		m.Set("conversation", c.Id)
		m.Set("sender", e.Auth.Id)
		m.Set("text", text)

		fromStarter := c.GetString("starter") == e.Auth.Id
		notify := fromStarter && !c.GetBool("notified")
		err = e.App.RunInTransaction(func(tx core.App) error {
			if err := tx.Save(m); err != nil {
				return err
			}
			c.Set("last_message", preview(text))
			c.Set("last_message_at", time.Now())
			if fromStarter {
				c.Set("owner_unread", c.GetInt("owner_unread")+1)
			} else {
				c.Set("starter_unread", c.GetInt("starter_unread")+1)
			}
			if notify {
				c.Set("notified", true)
			}
			return tx.Save(c)
		})
		if err != nil {
			return err
		}

		// پیامک فقط برای اولین پیام هر گفتگو، به صاحب آگهی
		if notify {
			owner, _ := e.App.FindRecordById("users", c.GetString("owner"))
			if owner != nil && owner.GetString("phone") != "" {
				app := e.App
				phone := owner.GetString("phone")
				go func() {
					if err := sms.SendChatNotice(phone); err != nil {
						app.Logger().Warn("پیامک خبر پیام جدید ارسال نشد", "error", err.Error())
					}
				}()
			}
		}
		return e.JSON(http.StatusOK, m)
	}).Bind(auth).BindFunc(notBanned)

	// خوانده شدن پیام‌ها
	se.Router.POST("/api/chat/{id}/read", func(e *core.RequestEvent) error {
		c, err := findConversation(e)
		if err != nil {
			return err
		}
		field := "starter_unread"
		if c.GetString("owner") == e.Auth.Id {
			field = "owner_unread"
		}
		if c.GetInt(field) != 0 {
			c.Set(field, 0)
			if err := e.App.Save(c); err != nil {
				return err
			}
		}
		return e.NoContent(http.StatusNoContent)
	}).Bind(auth)

	// مسدود کردن یا آزاد کردن طرف مقابل
	se.Router.POST("/api/chat/{id}/block", func(e *core.RequestEvent) error {
		c, err := findConversation(e)
		if err != nil {
			return err
		}
		var body struct {
			Blocked bool `json:"blocked"`
		}
		_ = e.BindBody(&body)
		by := c.GetString("blocked_by")
		switch {
		case body.Blocked && by == "":
			c.Set("blocked_by", e.Auth.Id)
		case !body.Blocked && by == e.Auth.Id:
			c.Set("blocked_by", "")
		case !body.Blocked && by != "":
			return apis.NewForbiddenError("طرف مقابل این گفتگو را مسدود کرده است.", nil)
		}
		if err := e.App.Save(c); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, c)
	}).Bind(auth)

	// گزارش گفتگو به مدیر (فقط گفتگوی گزارش‌شده برای مدیر قابل دیدن است)
	se.Router.POST("/api/chat/{id}/report", func(e *core.RequestEvent) error {
		c, err := findConversation(e)
		if err != nil {
			return err
		}
		c.Set("reported", true)
		c.Set("reported_by", e.Auth.Id)
		if err := e.App.Save(c); err != nil {
			return err
		}
		return e.JSON(http.StatusOK, c)
	}).Bind(auth)

	// مدیر: بستن گزارش بعد از بررسی
	se.Router.POST("/api/admin/chats/{id}/dismiss", func(e *core.RequestEvent) error {
		if !isAdmin(e) {
			return apis.NewForbiddenError("فقط مدیر سایت دسترسی دارد.", nil)
		}
		c, err := e.App.FindRecordById("conversations", e.Request.PathValue("id"))
		if err != nil {
			return apis.NewNotFoundError("گفتگو پیدا نشد.", nil)
		}
		c.Set("reported", false)
		if err := e.App.Save(c); err != nil {
			return err
		}
		return e.NoContent(http.StatusNoContent)
	}).Bind(auth)
}

// گفتگوهایی که یک ماه پیامی نداشته‌اند، و گفتگوهای خالی بعد از یک روز، پاک می‌شوند
func cleanupOldChats(app core.App) (int, error) {
	dt := func(t time.Time) string { return t.UTC().Format(types.DefaultDateLayout) }
	now := time.Now()
	old, err := app.FindAllRecords("conversations",
		dbx.Or(
			dbx.NewExp("last_message_at != '' AND last_message_at < {:a}", dbx.Params{"a": dt(now.AddDate(0, 0, -keepChatDays))}),
			dbx.NewExp("last_message_at = '' AND created < {:b}", dbx.Params{"b": dt(now.Add(-emptyChatKeepPeriod))}),
		),
	)
	if err != nil {
		return 0, err
	}
	n := 0
	for _, c := range old {
		if err := app.Delete(c); err == nil {
			n++
		}
	}
	return n, nil
}
