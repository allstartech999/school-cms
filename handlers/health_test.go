package handlers

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"school-cms/db"
	"testing"
)

func TestGetHealth(t *testing.T) {
	t.Run("uninitialized db returns 503", func(t *testing.T) {
		oldDB := db.DB
		db.DB = nil
		defer func() { db.DB = oldDB }()

		req := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
		rec := httptest.NewRecorder()
		GetHealth(rec, req)

		if rec.Code != http.StatusServiceUnavailable {
			t.Fatalf("expected 503, got %d", rec.Code)
		}
		var body map[string]any
		if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
			t.Fatalf("invalid json: %v", err)
		}
		if body["status"] != "degraded" || body["db"] != "uninitialized" {
			t.Fatalf("unexpected body: %v", body)
		}
	})

	t.Run("healthy db returns 200 with version", func(t *testing.T) {
		oldDB := db.DB
		oldVer := buildVersion
		testDB, err := db.InitTestDB()
		if err != nil {
			t.Fatalf("init test db: %v", err)
		}
		db.DB = testDB
		buildVersion = "v1.0.0-test"
		defer func() {
			db.DB = oldDB
			buildVersion = oldVer
		}()

		req := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
		rec := httptest.NewRecorder()
		GetHealth(rec, req)

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
		}
		var body map[string]any
		if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
			t.Fatalf("invalid json: %v", err)
		}
		if body["status"] != "ok" || body["db"] != "ok" || body["version"] != "v1.0.0-test" {
			t.Fatalf("unexpected body: %v", body)
		}
	})
}
