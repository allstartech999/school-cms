package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"school-cms/auth"
	"school-cms/db"
	"school-cms/models"
	"testing"
	"time"
)

func TestAdminCustomDomain_StandaloneAndDedicatedProxy(t *testing.T) {
	origDB := db.DB
	defer func() { db.DB = origDB }()

	tmpDB, err := db.OpenSQLiteDB(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	db.DB = tmpDB
	if err := db.DB.AutoMigrate(&models.User{}, &models.Setting{}); err != nil {
		t.Fatal(err)
	}
	admin := models.User{Username: "schooladmin", Password: "hashed-not-used", Role: "admin", Name: "School Admin"}
	if err := db.DB.Create(&admin).Error; err != nil {
		t.Fatal(err)
	}
	tok, err := auth.GenerateToken(admin.ID, admin.Username, admin.Role, time.Hour)
	if err != nil {
		t.Fatal(err)
	}

	// 1. Standalone self-hosted mode -> available: false
	t.Setenv("MANAGER_URL", "")
	t.Setenv("SCHOOL_SLUG", "")
	t.Setenv("SCHOOL_DOMAIN_TOKEN", "")
	SetCustomDomainTenantManager(nil)

	reqStandalone := httptest.NewRequest(http.MethodGet, "/api/v1/admin/custom-domain", nil)
	reqStandalone.Header.Set("Authorization", "Bearer "+tok)
	wStandalone := httptest.NewRecorder()
	AdminGetCustomDomain(wStandalone, reqStandalone)
	if wStandalone.Code != http.StatusOK {
		t.Fatalf("expected 200 standalone GET, got %d: %s", wStandalone.Code, wStandalone.Body.String())
	}
	var sa map[string]any
	_ = json.Unmarshal(wStandalone.Body.Bytes(), &sa)
	if sa["available"] != false {
		t.Fatalf("expected available=false in standalone mode, got %+v", sa)
	}

	// 2. Dedicated managed mode -> proxies with X-School-Domain-Token to exact school slug
	var gotPath, gotTok string
	mockMgr := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotPath = r.URL.Path
		gotTok = r.Header.Get("X-School-Domain-Token")
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"status":"pending","pending_custom_domain":"www.demo.ac.th"}`))
	}))
	defer mockMgr.Close()

	t.Setenv("MANAGER_URL", mockMgr.URL)
	t.Setenv("SCHOOL_SLUG", "demo-school")
	t.Setenv("SCHOOL_DOMAIN_TOKEN", "scd_secret_token")

	req := httptest.NewRequest(http.MethodPost, "/api/v1/admin/custom-domain/request", bytes.NewBufferString(`{"custom_domain":"www.demo.ac.th"}`))
	req.Header.Set("Authorization", "Bearer "+tok)
	wProxy := httptest.NewRecorder()
	AdminRequestCustomDomain(wProxy, req)
	if wProxy.Code != http.StatusOK {
		t.Fatalf("expected 200 proxied request, got %d: %s", wProxy.Code, wProxy.Body.String())
	}
	if gotPath != "/api/v1/self-service/schools/demo-school/custom-domain/request" || gotTok != "scd_secret_token" {
		t.Fatalf("unexpected proxy call path=%q token=%q", gotPath, gotTok)
	}
}
