package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestSmsirSendOTP(t *testing.T) {
	var got map[string]any
	var key string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		key = r.Header.Get("X-API-KEY")
		_ = json.NewDecoder(r.Body).Decode(&got)
		_, _ = w.Write([]byte(`{"status":1,"message":"موفق","data":{"messageId":1,"cost":1}}`))
	}))
	defer srv.Close()
	old := smsirURL
	smsirURL = srv.URL
	defer func() { smsirURL = old }()

	s := &smsirSender{apiKey: "k", template: "123456"}
	if err := s.SendOTP("09121234567", "12345"); err != nil {
		t.Fatal(err)
	}
	params := got["parameters"].([]any)[0].(map[string]any)
	if key != "k" || got["mobile"] != "09121234567" || got["templateId"].(float64) != 123456 || params["name"] != "CODE" || params["value"] != "12345" {
		t.Fatalf("bad request: key=%q body=%v", key, got)
	}

	if err := (&smsirSender{apiKey: "k", template: "abc"}).SendOTP("09121234567", "1"); err == nil {
		t.Fatal("non-numeric template should fail")
	}
	if err := (&smsirSender{apiKey: "k", template: "1"}).SendChatNotice("09121234567"); err == nil {
		t.Fatal("missing chat template should fail")
	}
}

func TestSmsirError(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
		_, _ = w.Write([]byte(`{"status":0,"message":"کلید نامعتبر"}`))
	}))
	defer srv.Close()
	old := smsirURL
	smsirURL = srv.URL
	defer func() { smsirURL = old }()
	if err := (&smsirSender{apiKey: "bad", template: "1"}).SendOTP("09121234567", "1"); err == nil {
		t.Fatal("expected error")
	}
}
