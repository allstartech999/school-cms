package storage

import (
	"bytes"
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"school-cms/tenant"
	"testing"
)

func TestFiloStorageScopesOwnerAndPathPerTenant(t *testing.T) {
	var gotAPIKey, gotOwner, gotPath string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotAPIKey = r.Header.Get("X-API-Key")
		if err := r.ParseMultipartForm(1 << 20); err != nil {
			t.Errorf("failed to parse multipart: %v", err)
		}
		gotOwner = r.FormValue("owner_id")
		gotPath = r.FormValue("path")
		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, `{"id":"f1","view_url":"https://filo.local/view/f1"}`)
	}))
	defer srv.Close()

	provider, err := NewFiloStorageProvider(map[string]interface{}{
		"filo_endpoint":    srv.URL,
		"filo_api_key":     "shared-filo-key-123",
		"filo_project_key": "school-cms",
	})
	if err != nil {
		t.Fatalf("failed to create Filo provider: %v", err)
	}

	// 1. Multi-tenant context scopes owner_id & path while reusing shared API key
	ctxA := tenant.WithTenant(context.Background(), &tenant.Context{Slug: "ppks"})
	if _, _, err := provider.Save(ctxA, "logo.png", bytes.NewReader([]byte("img")), 3, "image/png"); err != nil {
		t.Fatalf("save failed: %v", err)
	}
	if gotAPIKey != "shared-filo-key-123" {
		t.Fatalf("expected shared API key, got %q", gotAPIKey)
	}
	if gotOwner != "ppks" {
		t.Fatalf("expected owner_id 'ppks', got %q", gotOwner)
	}
	if gotPath != "school-cms/ppks/media" {
		t.Fatalf("expected path 'school-cms/ppks/media', got %q", gotPath)
	}

	// 2. Single-tenant context preserves legacy defaults
	if _, _, err := provider.Save(context.Background(), "logo.png", bytes.NewReader([]byte("img")), 3, "image/png"); err != nil {
		t.Fatalf("save failed: %v", err)
	}
	if gotOwner != "school-admin" || gotPath != "school-cms/media" {
		t.Fatalf("unexpected single-tenant fields: owner=%q path=%q", gotOwner, gotPath)
	}
}
