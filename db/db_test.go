package db

import (
	"os"
	"school-cms/models"
	"testing"
)

func TestSafetyGuardDivertsToIsolatedDB(t *testing.T) {
	// Calling InitDB() during testing must NEVER connect to PostgreSQL / production host
	database, err := InitDB()
	if err != nil {
		t.Fatalf("expected InitDB() to safely initialize in-memory test database, got error: %v", err)
	}

	if database == nil {
		t.Fatal("expected non-nil database instance")
	}

	dialectorName := database.Dialector.Name()
	if dialectorName != "sqlite" {
		t.Fatalf("CRITICAL SAFETY FAILURE: expected sqlite in test mode, got dialector: %s", dialectorName)
	}

	// Verify that production DB environment variables were not used
	if os.Getenv("ALLOW_LIVE_DB_TEST") == "true" {
		t.Errorf("ALLOW_LIVE_DB_TEST should not be true by default")
	}
}

func TestEnsureBootstrapAgentKeyIdempotent(t *testing.T) {
	database, err := InitTestDB()
	if err != nil {
		t.Fatalf("InitTestDB: %v", err)
	}

	const key = "mgr_school_0123456789abcdef0123456789"
	t.Setenv("BOOTSTRAP_AGENT_KEY", key)

	if err := EnsureBootstrapAgentKey(database); err != nil {
		t.Fatalf("first EnsureBootstrapAgentKey: %v", err)
	}
	if err := EnsureBootstrapAgentKey(database); err != nil {
		t.Fatalf("second EnsureBootstrapAgentKey: %v", err)
	}

	var count int64
	database.Model(&models.AgentKey{}).Where("key = ?", key).Count(&count)
	if count != 1 {
		t.Fatalf("expected exactly 1 bootstrap agent key, got %d", count)
	}

	// Respect admin revocation (inactive key stays inactive)
	if err := database.Model(&models.AgentKey{}).Where("key = ?", key).Update("is_active", false).Error; err != nil {
		t.Fatalf("deactivate key: %v", err)
	}
	if err := EnsureBootstrapAgentKey(database); err != nil {
		t.Fatalf("third EnsureBootstrapAgentKey: %v", err)
	}
	var ak models.AgentKey
	if err := database.Where("key = ?", key).First(&ak).Error; err != nil {
		t.Fatalf("fetch key: %v", err)
	}
	if ak.IsActive {
		t.Fatalf("expected revoked bootstrap agent key to remain inactive")
	}
}
