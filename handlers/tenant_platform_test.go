package handlers

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"school-cms/db"
	"school-cms/tenant"
	"testing"
	"time"

	"gorm.io/gorm"
)

func newTestTenantManager(t *testing.T) *tenant.Manager {
	t.Helper()
	tmpDir := t.TempDir()
	regDB, err := db.OpenSQLiteDB(filepath.Join(tmpDir, "registry.db"))
	if err != nil {
		t.Fatal(err)
	}
	reg, err := tenant.NewRegistry(regDB)
	if err != nil {
		t.Fatal(err)
	}
	mgr, err := tenant.NewManager(reg, tenant.ManagerConfig{
		DataRoot:    filepath.Join(tmpDir, "tenants"),
		BaseDomain:  "krufame.work",
		MaxOpenDBs:  8,
		IdleTimeout: 5 * time.Minute,
		OpenDB: func(dbPath string) (*gorm.DB, error) {
			d, err := db.OpenSQLiteDB(dbPath)
			if err != nil {
				return nil, err
			}
			if err := db.AutoMigrateAll(d); err != nil {
				return nil, err
			}
			return d, nil
		},
	})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(mgr.Close)
	return mgr
}

func TestPlatformSignupAskAndExport(t *testing.T) {
	mgr := newTestTenantManager(t)
	t.Setenv("PLATFORM_ADMIN_TOKEN", "super-secret-platform-token")
	t.Setenv("SIGNUP_TOKEN", "")

	// Reset rate limiter for isolated test run
	signupRateMu.Lock()
	signupRateTable = make(map[string]signupRateEntry)
	signupRateMu.Unlock()

	signupH := NewTenantSignupHandler(mgr)
	askH := NewCaddyAskHandler(mgr)
	exportH := NewTenantExportHandler(mgr)

	// 1. Reserved slug rejected
	badBody := `{"slug":"admin","name":"Bad","admin_user":"admin","admin_pass":"password123"}`
	wBad := httptest.NewRecorder()
	signupH(wBad, httptest.NewRequest(http.MethodPost, "/api/v1/platform/signup", bytes.NewBufferString(badBody)))
	if wBad.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for reserved slug, got %d", wBad.Code)
	}

	// 2. Valid signup succeeds and ignores spoofed domain field
	goodBody := `{"slug":"myschool","name":"My School","domain":"evil.example.com","admin_user":"admin","admin_pass":"password123"}`
	wOK := httptest.NewRecorder()
	signupH(wOK, httptest.NewRequest(http.MethodPost, "/api/v1/platform/signup", bytes.NewBufferString(goodBody)))
	if wOK.Code != http.StatusCreated {
		t.Fatalf("expected 201 for valid signup, got %d: %s", wOK.Code, wOK.Body.String())
	}
	var resp map[string]any
	_ = json.Unmarshal(wOK.Body.Bytes(), &resp)
	if resp["url"] != "https://myschool.krufame.work" {
		t.Fatalf("expected domain derived from BASE_DOMAIN, got %v", resp["url"])
	}

	// 3. Duplicate slug rejected
	wDup := httptest.NewRecorder()
	signupH(wDup, httptest.NewRequest(http.MethodPost, "/api/v1/platform/signup", bytes.NewBufferString(goodBody)))
	if wDup.Code != http.StatusConflict {
		t.Fatalf("expected 409 for duplicate slug, got %d", wDup.Code)
	}

	// 4. Caddy ask endpoint (loopback allowed, external IP rejected)
	reqAskOK := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=myschool.krufame.work", nil)
	reqAskOK.RemoteAddr = "127.0.0.1:54321"
	wAskOK := httptest.NewRecorder()
	askH(wAskOK, reqAskOK)
	if wAskOK.Code != http.StatusOK {
		t.Fatalf("expected 200 for active domain from loopback, got %d", wAskOK.Code)
	}
	reqAskExt := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=myschool.krufame.work", nil)
	reqAskExt.RemoteAddr = "203.0.113.10:54321"
	wAskExt := httptest.NewRecorder()
	askH(wAskExt, reqAskExt)
	if wAskExt.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for caddy-ask from external IP, got %d", wAskExt.Code)
	}
	reqAsk404 := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=unknown.krufame.work", nil)
	reqAsk404.RemoteAddr = "127.0.0.1:54321"
	wAsk404 := httptest.NewRecorder()
	askH(wAsk404, reqAsk404)
	if wAsk404.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for unknown domain, got %d", wAsk404.Code)
	}

	// 5. Seed a file in uploads and a file in .cache to verify export skips .cache
	upDir := mgr.TenantUploadDir("myschool")
	_ = os.MkdirAll(filepath.Join(upDir, ".cache"), 0755)
	_ = os.WriteFile(filepath.Join(upDir, "logo.png"), []byte("pngdata"), 0644)
	_ = os.WriteFile(filepath.Join(upDir, ".cache", "thumb.webp"), []byte("cached"), 0644)

	// Export without token -> 401
	reqUnauth := httptest.NewRequest(http.MethodGet, "/api/v1/platform/tenants/myschool/export", nil)
	reqUnauth.SetPathValue("slug", "myschool")
	wUnauth := httptest.NewRecorder()
	exportH(wUnauth, reqUnauth)
	if wUnauth.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without platform token, got %d", wUnauth.Code)
	}

	// Export with token -> valid tar.gz with data/school-cms.db and uploads/logo.png, no .cache
	reqExp := httptest.NewRequest(http.MethodGet, "/api/v1/platform/tenants/myschool/export", nil)
	reqExp.SetPathValue("slug", "myschool")
	reqExp.Header.Set("X-Platform-Token", "super-secret-platform-token")
	wExp := httptest.NewRecorder()
	exportH(wExp, reqExp)
	if wExp.Code != http.StatusOK {
		t.Fatalf("expected 200 for export, got %d: %s", wExp.Code, wExp.Body.String())
	}

	gzr, err := gzip.NewReader(bytes.NewReader(wExp.Body.Bytes()))
	if err != nil {
		t.Fatalf("invalid gzip stream: %v", err)
	}
	defer gzr.Close()
	tr := tar.NewReader(gzr)
	files := make(map[string]bool)
	for {
		hdr, err := tr.Next()
		if err == io.EOF {
			break
		}
		if err != nil {
			t.Fatalf("invalid tar entry: %v", err)
		}
		files[hdr.Name] = true
	}
	if !files["data/school-cms.db"] {
		t.Fatalf("expected data/school-cms.db in export, got %v", files)
	}
	if !files["uploads/logo.png"] {
		t.Fatalf("expected uploads/logo.png in export, got %v", files)
	}
	if files["uploads/.cache/thumb.webp"] {
		t.Fatalf("export must exclude uploads/.cache/*, got %v", files)
	}
}
