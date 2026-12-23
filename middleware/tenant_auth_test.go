package middleware

import (
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"school-cms/auth"
	"school-cms/db"
	"school-cms/models"
	"school-cms/tenant"
	"testing"
	"time"
)

func TestCrossTenantJWTAndAgentKeyIsolation(t *testing.T) {
	tmpDir := t.TempDir()
	dbA, err := db.OpenSQLiteDB(filepath.Join(tmpDir, "a.db"))
	if err != nil {
		t.Fatalf("failed to init dbA: %v", err)
	}
	if err := db.AutoMigrateAll(dbA); err != nil {
		t.Fatal(err)
	}
	dbB, err := db.OpenSQLiteDB(filepath.Join(tmpDir, "b.db"))
	if err != nil {
		t.Fatalf("failed to init dbB: %v", err)
	}
	if err := db.AutoMigrateAll(dbB); err != nil {
		t.Fatal(err)
	}

	// Both tenants have an admin user with ID=1 and username="admin"
	userA := models.User{Username: "admin", Password: "x", Name: "Admin A", Role: "admin"}
	userB := models.User{Username: "admin", Password: "x", Name: "Admin B", Role: "admin"}
	if err := dbA.Create(&userA).Error; err != nil {
		t.Fatal(err)
	}
	if err := dbB.Create(&userB).Error; err != nil {
		t.Fatal(err)
	}

	keyA := models.AgentKey{Name: "Key A", Key: "sk-tenant-a-only-123456", IsActive: true}
	if err := dbA.Create(&keyA).Error; err != nil {
		t.Fatal(err)
	}

	tcA := &tenant.Context{Slug: "school-a", DB: dbA}
	tcB := &tenant.Context{Slug: "school-b", DB: dbB}

	tokA, err := auth.GenerateTokenForTenant(userA.ID, userA.Username, userA.Role, "school-a", time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	tokUnscoped, err := auth.GenerateToken(userA.ID, userA.Username, userA.Role, time.Hour)
	if err != nil {
		t.Fatal(err)
	}

	adminHandler := AdminAuth(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	agentHandler := AgentAuth(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})

	// 1. JWT for school-a works on school-a
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/verify", nil)
	req.Header.Set("Authorization", "Bearer "+tokA)
	req = req.WithContext(tenant.WithTenant(req.Context(), tcA))
	w := httptest.NewRecorder()
	adminHandler(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for school-a JWT on school-a, got %d", w.Code)
	}

	// 2. JWT for school-a is REJECTED on school-b
	req = httptest.NewRequest(http.MethodGet, "/api/v1/admin/verify", nil)
	req.Header.Set("Authorization", "Bearer "+tokA)
	req = req.WithContext(tenant.WithTenant(req.Context(), tcB))
	w = httptest.NewRecorder()
	adminHandler(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for school-a JWT on school-b, got %d", w.Code)
	}

	// 3. Unscoped JWT is REJECTED in multi-tenant context
	req = httptest.NewRequest(http.MethodGet, "/api/v1/admin/verify", nil)
	req.Header.Set("Authorization", "Bearer "+tokUnscoped)
	req = req.WithContext(tenant.WithTenant(req.Context(), tcA))
	w = httptest.NewRecorder()
	adminHandler(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for unscoped JWT in multi-tenant mode, got %d", w.Code)
	}

	// 4. Unscoped JWT still works in single-tenant mode
	origDB := db.DB
	db.DB = dbA
	defer func() { db.DB = origDB }()
	req = httptest.NewRequest(http.MethodGet, "/api/v1/admin/verify", nil)
	req.Header.Set("Authorization", "Bearer "+tokUnscoped)
	w = httptest.NewRecorder()
	adminHandler(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for unscoped JWT in single-tenant mode, got %d", w.Code)
	}

	// 5. Agent key for school-a works on school-a and fails on school-b
	req = httptest.NewRequest(http.MethodGet, "/api/v1/agent/posts", nil)
	req.Header.Set("X-Agent-Key", keyA.Key)
	req = req.WithContext(tenant.WithTenant(req.Context(), tcA))
	w = httptest.NewRecorder()
	agentHandler(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for school-a agent key on school-a, got %d", w.Code)
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/agent/posts", nil)
	req.Header.Set("X-Agent-Key", keyA.Key)
	req = req.WithContext(tenant.WithTenant(req.Context(), tcB))
	w = httptest.NewRecorder()
	agentHandler(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for school-a agent key on school-b, got %d", w.Code)
	}
}
