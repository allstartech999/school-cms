package db

import (
	"context"
	"school-cms/tenant"
	"testing"
)

func TestFromContextFallbackAndOverride(t *testing.T) {
	origDB := DB
	t.Cleanup(func() { DB = origDB })

	defaultDB, err := InitTestDB()
	if err != nil {
		t.Fatalf("failed to init default test db: %v", err)
	}
	tenantDB, err := InitTestDB()
	if err != nil {
		t.Fatalf("failed to init tenant test db: %v", err)
	}

	DB = defaultDB

	// Single-tenant fallback
	if got := FromContext(context.Background()); got != defaultDB {
		t.Fatalf("expected default DB fallback")
	}

	// Tenant override
	ctx := tenant.WithTenant(context.Background(), &tenant.Context{
		Slug: "school-a",
		DB:   tenantDB,
	})
	if got := FromContext(ctx); got != tenantDB {
		t.Fatalf("expected tenant DB override")
	}
}
