package middleware

import (
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"school-cms/db"
	"school-cms/models"
	"school-cms/tenant"
	"strings"
	"testing"
	"time"

	"gorm.io/gorm"
)

func TestTenantResolverIsolationAndLRU(t *testing.T) {
	tmpDir := t.TempDir()
	regDB, err := db.OpenSQLiteDB(filepath.Join(tmpDir, "registry.db"))
	if err != nil {
		t.Fatalf("failed to open registry db: %v", err)
	}
	reg, err := tenant.NewRegistry(regDB)
	if err != nil {
		t.Fatalf("failed to create registry: %v", err)
	}

	mgr, err := tenant.NewManager(reg, tenant.ManagerConfig{
		DataRoot:    filepath.Join(tmpDir, "tenants"),
		BaseDomain:  "krufame.work",
		MaxOpenDBs:  2,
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
		t.Fatalf("failed to create manager: %v", err)
	}
	defer mgr.Close()

	// Provision 3 schools with maxOpen=2 to also verify LRU eviction
	for _, slug := range []string{"school-a", "school-b", "school-c"} {
		if _, err := mgr.Provision(tenant.ProvisionOptions{Slug: slug, Name: slug}); err != nil {
			t.Fatalf("provision %s failed: %v", slug, err)
		}
	}
	if got := mgr.OpenCount(); got != 2 {
		t.Fatalf("expected LRU pool capped at 2 open DBs, got %d", got)
	}

	// Write distinct post to school-a and school-b via TenantResolver
	handler := TenantResolver(mgr)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		database := db.FromContext(r.Context())
		tc := tenant.FromContext(r.Context())
		if r.Method == http.MethodPost {
			database.Create(&models.Post{Title: "Hello from " + tc.Slug, Slug: "hello-" + tc.Slug})
			w.WriteHeader(http.StatusCreated)
			return
		}
		var count int64
		database.Model(&models.Post{}).Count(&count)
		if count != 1 {
			t.Errorf("tenant %s expected 1 post, got %d", tc.Slug, count)
		}
		w.WriteHeader(http.StatusOK)
	}))

	// Create posts
	for _, host := range []string{"school-a.krufame.work:8080", "school-b.krufame.work"} {
		req := httptest.NewRequest(http.MethodPost, "/api/v1/posts", nil)
		req.Host = host
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, req)
		if w.Code != http.StatusCreated {
			t.Fatalf("POST %s returned %d", host, w.Code)
		}
	}

	// Read back isolated posts
	for _, host := range []string{"school-a.krufame.work", "school-b.krufame.work"} {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/posts", nil)
		req.Host = host
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("GET %s returned %d", host, w.Code)
		}
	}

	// Unknown host -> 404
	req404 := httptest.NewRequest(http.MethodGet, "/", nil)
	req404.Host = "nonexistent.krufame.work"
	w404 := httptest.NewRecorder()
	handler.ServeHTTP(w404, req404)
	if w404.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for unknown host, got %d", w404.Code)
	}

	// Suspended tenant -> 403 (JSON when no text/html Accept)
	if err := reg.UpdateStatus("school-b", tenant.StatusSuspended); err != nil {
		t.Fatalf("failed to suspend school-b: %v", err)
	}
	req403 := httptest.NewRequest(http.MethodGet, "/", nil)
	req403.Host = "school-b.krufame.work"
	w403 := httptest.NewRecorder()
	handler.ServeHTTP(w403, req403)
	if w403.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for suspended tenant, got %d", w403.Code)
	}
	if !strings.Contains(w403.Body.String(), "School website is suspended") {
		t.Fatalf("expected JSON error body for non-HTML request, got %q", w403.Body.String())
	}

	// Suspended tenant -> 403 (styled HTML page for browser requests)
	req403HTML := httptest.NewRequest(http.MethodGet, "/", nil)
	req403HTML.Host = "school-b.krufame.work"
	req403HTML.Header.Set("Accept", "text/html,application/xhtml+xml")
	w403HTML := httptest.NewRecorder()
	handler.ServeHTTP(w403HTML, req403HTML)
	if w403HTML.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for suspended tenant HTML, got %d", w403HTML.Code)
	}
	if ct := w403HTML.Header().Get("Content-Type"); !strings.HasPrefix(ct, "text/html") {
		t.Fatalf("expected text/html content type, got %q", ct)
	}
	bodyHTML := w403HTML.Body.String()
	for _, want := range []string{"School CMS Manager", "เว็บไซต์หยุดให้บริการชั่วคราว", "school-b.krufame.work"} {
		if !strings.Contains(bodyHTML, want) {
			t.Fatalf("expected suspended HTML page to contain %q", want)
		}
	}

	// Suspended tenant -> API route always returns JSON even if Accept includes text/html
	req403API := httptest.NewRequest(http.MethodGet, "/api/v1/posts", nil)
	req403API.Host = "school-b.krufame.work"
	req403API.Header.Set("Accept", "text/html,application/json")
	w403API := httptest.NewRecorder()
	handler.ServeHTTP(w403API, req403API)
	if w403API.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for suspended tenant API, got %d", w403API.Code)
	}
	if strings.Contains(w403API.Body.String(), "<!doctype html>") {
		t.Fatalf("expected JSON response for /api/ path, got HTML")
	}

	// Idle eviction closes entries older than IdleTimeout
	if evicted := mgr.EvictIdle(time.Now().Add(10 * time.Minute)); evicted != 2 {
		t.Fatalf("expected 2 evicted idle DBs, got %d", evicted)
	}
	if mgr.OpenCount() != 0 {
		t.Fatalf("expected 0 open DBs after eviction, got %d", mgr.OpenCount())
	}

	// Single-tenant pass-through when mgr == nil
	pass := TenantResolver(nil)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if tenant.FromContext(r.Context()) != nil {
			t.Errorf("expected nil tenant in single-tenant pass-through")
		}
		w.WriteHeader(http.StatusOK)
	}))
	wPass := httptest.NewRecorder()
	pass.ServeHTTP(wPass, httptest.NewRequest(http.MethodGet, "/", nil))
	if wPass.Code != http.StatusOK {
		t.Fatalf("expected 200 for pass-through, got %d", wPass.Code)
	}
}

func TestWriteSuspendedPageEscapesHost(t *testing.T) {
	w := httptest.NewRecorder()
	writeSuspendedPage(w, `<script>alert("x")</script>.example.com`)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403, got %d", w.Code)
	}
	body := w.Body.String()
	if strings.Contains(body, "<script>") {
		t.Fatalf("expected host header to be HTML-escaped, got unescaped script tag")
	}
	if !strings.Contains(body, "&lt;script&gt;") {
		t.Fatalf("expected escaped host string in body")
	}
}
