package db

import (
	"encoding/json"
	"os"
	"path/filepath"
	"school-cms/auth"
	"school-cms/models"
	"testing"
)

func TestResolveDBDriver(t *testing.T) {
	t.Setenv("DB_DRIVER", "")
	t.Setenv("DB_HOST", "")
	t.Setenv("DATABASE_URL", "")
	if got := ResolveDBDriver(); got != "sqlite" {
		t.Errorf("expected default auto driver 'sqlite', got %q", got)
	}

	t.Setenv("DB_HOST", "db.example.com")
	if got := ResolveDBDriver(); got != "postgres" {
		t.Errorf("expected auto driver 'postgres' when DB_HOST is set, got %q", got)
	}

	t.Setenv("DB_HOST", "")
	t.Setenv("DATABASE_URL", "postgres://user:pass@host/db")
	if got := ResolveDBDriver(); got != "postgres" {
		t.Errorf("expected auto driver 'postgres' when DATABASE_URL is set, got %q", got)
	}

	t.Setenv("DB_DRIVER", "sqlite")
	if got := ResolveDBDriver(); got != "sqlite" {
		t.Errorf("expected explicit DB_DRIVER=sqlite to override DATABASE_URL, got %q", got)
	}

	t.Setenv("DATABASE_URL", "")
	t.Setenv("DB_DRIVER", "postgres")
	if got := ResolveDBDriver(); got != "postgres" {
		t.Errorf("expected explicit DB_DRIVER=postgres, got %q", got)
	}
}

func TestOpenSQLiteDB_FileCreationAndWAL(t *testing.T) {
	dir := t.TempDir()
	dbFile := filepath.Join(dir, "nested", "school-cms.db")

	database, err := OpenSQLiteDB(dbFile)
	if err != nil {
		t.Fatalf("OpenSQLiteDB failed: %v", err)
	}

	if _, err := os.Stat(dbFile); err != nil {
		t.Fatalf("expected sqlite file to be created at %s: %v", dbFile, err)
	}

	var journalMode string
	if err := database.Raw("PRAGMA journal_mode;").Scan(&journalMode).Error; err != nil {
		t.Fatalf("failed to check PRAGMA journal_mode: %v", err)
	}
	if journalMode != "wal" {
		t.Errorf("expected journal_mode 'wal', got %q", journalMode)
	}

	// Write a setting and verify persistence across reopen
	if err := database.Save(&models.Setting{Key: "school_name", Value: "โรงเรียนทดสอบ SQLite"}).Error; err != nil {
		t.Fatalf("failed to save setting: %v", err)
	}
	sqlDB, _ := database.DB()
	_ = sqlDB.Close()

	reopened, err := OpenSQLiteDB(dbFile)
	if err != nil {
		t.Fatalf("failed to reopen sqlite db: %v", err)
	}
	defer func() {
		s, _ := reopened.DB()
		_ = s.Close()
	}()

	var s models.Setting
	if err := reopened.Where("key = ?", "school_name").First(&s).Error; err != nil {
		t.Fatalf("setting did not persist across reopen: %v", err)
	}
	if s.Value != "โรงเรียนทดสอบ SQLite" {
		t.Errorf("unexpected persisted value: %q", s.Value)
	}
}

func TestEnsureSetupStatus_ExistingDBVsFreshDB(t *testing.T) {
	fresh, err := OpenSQLiteDB(filepath.Join(t.TempDir(), "fresh.db"))
	if err != nil {
		t.Fatalf("OpenSQLiteDB failed: %v", err)
	}
	EnsureSetupStatus(fresh)
	if IsSetupCompleted(fresh) {
		t.Errorf("expected fresh DB not to be marked setup completed")
	}

	// Simulate an existing DB with a user
	if err := fresh.Create(&models.User{Username: "admin", Password: "hashed", Name: "Admin", Role: "admin"}).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	EnsureSetupStatus(fresh)
	if !IsSetupCompleted(fresh) {
		t.Errorf("expected DB with existing user to be marked setup completed")
	}
	var flag models.Setting
	if err := fresh.Where("key = ?", "setup_completed").First(&flag).Error; err != nil || flag.Value != "true" {
		t.Errorf("expected setup_completed='true' persisted in settings")
	}
}

func TestEnsurePersistentJWTSecret(t *testing.T) {
	t.Setenv("JWT_SECRET", "")
	t.Setenv("SECRET_KEY", "")
	t.Setenv("APP_KEY", "")

	database, err := OpenSQLiteDB(filepath.Join(t.TempDir(), "jwt.db"))
	if err != nil {
		t.Fatalf("OpenSQLiteDB failed: %v", err)
	}

	origSecret := auth.GetJWTSecret()
	t.Cleanup(func() {
		auth.SetJWTSecret(origSecret)
	})

	if err := EnsurePersistentJWTSecret(database); err != nil {
		t.Fatalf("first EnsurePersistentJWTSecret failed: %v", err)
	}
	first := string(auth.GetJWTSecret())
	if len(first) < 32 {
		t.Fatalf("expected generated secret >= 32 chars, got len=%d", len(first))
	}

	// Clear in-memory secret and reload — must yield identical secret from DB
	auth.SetJWTSecret(nil)
	if err := EnsurePersistentJWTSecret(database); err != nil {
		t.Fatalf("second EnsurePersistentJWTSecret failed: %v", err)
	}
	second := string(auth.GetJWTSecret())
	if first != second {
		t.Errorf("expected persisted JWT secret to match across reloads: %q != %q", first, second)
	}

	// Env var must take precedence over DB secret
	t.Setenv("JWT_SECRET", "env-override-secret-key-at-least-32-bytes")
	if err := EnsurePersistentJWTSecret(database); err != nil {
		t.Fatalf("env override EnsurePersistentJWTSecret failed: %v", err)
	}
	if got := string(auth.GetJWTSecret()); got != "env-override-secret-key-at-least-32-bytes" {
		t.Errorf("expected env JWT_SECRET to take precedence, got %q", got)
	}
}

func assertContactPageUsesContactCardBlock(t *testing.T, label string, page models.Page) {
	t.Helper()
	if page.LayoutType != "blocks" {
		t.Fatalf("%s: expected contact page layout_type 'blocks', got %q", label, page.LayoutType)
	}
	var blocks []struct {
		ID    string                 `json:"id"`
		Type  string                 `json:"type"`
		Props map[string]interface{} `json:"props"`
	}
	if err := json.Unmarshal([]byte(page.LayoutData), &blocks); err != nil {
		t.Fatalf("%s: contact page layout_data is not valid JSON: %v (raw=%q)", label, err, page.LayoutData)
	}
	if len(blocks) == 0 {
		t.Fatalf("%s: expected contact page to have at least one block", label)
	}
	found := false
	for _, b := range blocks {
		if b.Type == "contact_card" {
			if b.ID == "" {
				t.Errorf("%s: contact_card block missing id", label)
			}
			if b.Props == nil {
				t.Errorf("%s: contact_card block missing props object", label)
			}
			found = true
		}
	}
	if !found {
		t.Fatalf("%s: expected contact page to contain a 'contact_card' block, got %+v", label, blocks)
	}
}

func TestDefaultContactPageSeededAsContactCardBlock(t *testing.T) {
	// 1. Fresh DB seed path (db.go)
	freshDB, err := OpenSQLiteDB(filepath.Join(t.TempDir(), "seed-initial.db"))
	if err != nil {
		t.Fatalf("OpenSQLiteDB failed: %v", err)
	}
	seedInitialData(freshDB)
	var initialContact models.Page
	if err := freshDB.Where("slug = ?", "contact").First(&initialContact).Error; err != nil {
		t.Fatalf("seedInitialData: missing contact page: %v", err)
	}
	assertContactPageUsesContactCardBlock(t, "seedInitialData", initialContact)

	// 2. Setup Wizard / new school seed path (setup.go)
	setupDB, err := OpenSQLiteDB(filepath.Join(t.TempDir(), "seed-setup.db"))
	if err != nil {
		t.Fatalf("OpenSQLiteDB failed: %v", err)
	}
	if err := SeedSampleContentForSchool(setupDB, "โรงเรียนทดสอบ"); err != nil {
		t.Fatalf("SeedSampleContentForSchool failed: %v", err)
	}
	var setupContact models.Page
	if err := setupDB.Where("slug = ?", "contact").First(&setupContact).Error; err != nil {
		t.Fatalf("SeedSampleContentForSchool: missing contact page: %v", err)
	}
	assertContactPageUsesContactCardBlock(t, "SeedSampleContentForSchool", setupContact)
}

func assertEServicePageUsesEServicesGridBlock(t *testing.T, label string, page models.Page) {
	t.Helper()
	if page.LayoutType != "blocks" {
		t.Fatalf("%s: expected eservice page layout_type 'blocks', got %q", label, page.LayoutType)
	}
	var blocks []struct {
		ID    string                 `json:"id"`
		Type  string                 `json:"type"`
		Props map[string]interface{} `json:"props"`
	}
	if err := json.Unmarshal([]byte(page.LayoutData), &blocks); err != nil {
		t.Fatalf("%s: eservice page layout_data is not valid JSON: %v (raw=%q)", label, err, page.LayoutData)
	}
	if len(blocks) == 0 {
		t.Fatalf("%s: expected eservice page to have at least one block", label)
	}
	found := false
	for _, b := range blocks {
		if b.Type == "e_services_grid" {
			if b.ID == "" {
				t.Errorf("%s: e_services_grid block missing id", label)
			}
			if b.Props == nil {
				t.Errorf("%s: e_services_grid block missing props object", label)
			}
			found = true
		}
	}
	if !found {
		t.Fatalf("%s: expected eservice page to contain an 'e_services_grid' block, got %+v", label, blocks)
	}
}

func TestDefaultEServicePageSeededAsEServicesGridBlock(t *testing.T) {
	// 1. Fresh DB seed path (db.go)
	freshDB, err := OpenSQLiteDB(filepath.Join(t.TempDir(), "seed-initial-eservice.db"))
	if err != nil {
		t.Fatalf("OpenSQLiteDB failed: %v", err)
	}
	seedInitialData(freshDB)
	var initialPage models.Page
	if err := freshDB.Where("slug = ?", "eservice").First(&initialPage).Error; err != nil {
		t.Fatalf("seedInitialData: missing eservice page: %v", err)
	}
	assertEServicePageUsesEServicesGridBlock(t, "seedInitialData", initialPage)

	// 2. Setup Wizard / new school seed path (setup.go)
	setupDB, err := OpenSQLiteDB(filepath.Join(t.TempDir(), "seed-setup-eservice.db"))
	if err != nil {
		t.Fatalf("OpenSQLiteDB failed: %v", err)
	}
	if err := SeedSampleContentForSchool(setupDB, "โรงเรียนทดสอบ"); err != nil {
		t.Fatalf("SeedSampleContentForSchool failed: %v", err)
	}
	var setupPage models.Page
	if err := setupDB.Where("slug = ?", "eservice").First(&setupPage).Error; err != nil {
		t.Fatalf("SeedSampleContentForSchool: missing eservice page: %v", err)
	}
	assertEServicePageUsesEServicesGridBlock(t, "SeedSampleContentForSchool", setupPage)
}
