package main

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	"narou-watcher/narou"
)

// TestHandlerFuncSetsNoCacheHeaders は、全 API エンドポイント共通の HandlerFunc 経路で
// no-cache ヘッダが付与されることを検証する(成功・エラーいずれの応答でも)。
func TestHandlerFuncSetsNoCacheHeaders(t *testing.T) {
	openAddress, _ := url.Parse("http://localhost:7676")
	svc := NewNarouApiService(t.TempDir(), "test-session", openAddress, false)

	tests := []struct {
		name    string
		handler NarouApiHandlerType
	}{
		{
			name: "success",
			handler: func(w http.Header, r *http.Request, watcher *narou.NarouWatcher) ([]byte, error) {
				return ReturnJson(w, map[string]bool{"ok": true})
			},
		},
		{
			name: "error",
			handler: func(w http.Header, r *http.Request, watcher *narou.NarouWatcher) ([]byte, error) {
				return nil, errors.New("boom")
			},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/narou/notification", nil)
			rec := httptest.NewRecorder()
			svc.HandlerFunc(tt.handler)(rec, req)

			res := rec.Result()
			if got := res.Header.Get("Cache-Control"); !strings.Contains(got, "no-store") {
				t.Errorf("Cache-Control = %q, want to contain no-store", got)
			}
			if got := res.Header.Get("Pragma"); got != "no-cache" {
				t.Errorf("Pragma = %q, want no-cache", got)
			}
		})
	}
}

// ブラウザから受け取ったログイン cookie は作品ページのホストにも送られなければならない。
func TestHandlerFuncRelaysCookiesToNovelHosts(t *testing.T) {
	openAddress, err := url.Parse("http://localhost:7676/")
	if err != nil {
		t.Fatal(err)
	}
	svc := NewNarouApiService(t.TempDir(), "test-session", openAddress, false)

	tests := []struct {
		url  string
		want bool
	}{
		{"https://syosetu.com/", true},
		{"https://ncode.syosetu.com/", true},
		{"https://novel18.syosetu.com/", true},
		{"https://example.com/", false},
	}

	got := map[string]bool{}
	handler := svc.HandlerFunc(func(w http.Header, r *http.Request, watcher *narou.NarouWatcher) ([]byte, error) {
		for _, tt := range tests {
			u, err := url.Parse(tt.url)
			if err != nil {
				return nil, err
			}
			for _, c := range watcher.Cookies(u) {
				if c.Name == "unrelated" {
					t.Errorf("%v: cookie without the prefix must not be relayed", tt.url)
				}
				if c.Name == "ses" && c.Value == "dummy" {
					got[tt.url] = true
				}
			}
		}
		return nil, nil
	})

	req := httptest.NewRequest(http.MethodGet, "/narou/novels/n0000aa", nil)
	req.AddCookie(&http.Cookie{Name: "narou-ses", Value: "dummy"})
	req.AddCookie(&http.Cookie{Name: "unrelated", Value: "dummy"})
	rec := httptest.NewRecorder()
	handler(rec, req)

	for _, tt := range tests {
		if got[tt.url] != tt.want {
			t.Errorf("%v: login cookie sent = %v, want %v", tt.url, got[tt.url], tt.want)
		}
	}

	// ブラウザ側の cookie は削除されず維持される
	kept := false
	for _, c := range rec.Result().Cookies() {
		if c.Name == "narou-ses" && c.Value == "dummy" && c.MaxAge > 0 {
			kept = true
		}
	}
	if !kept {
		t.Error("narou-ses must be kept in the browser")
	}
}
