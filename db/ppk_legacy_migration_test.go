package db

import (
	"encoding/json"
	"school-cms/models"
	"strings"
	"testing"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func openIsolatedMigrationDB(t *testing.T, name string) *gorm.DB {
	t.Helper()
	database, err := gorm.Open(sqlite.Open("file:"+name+"?mode=memory&cache=shared"), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Fatalf("failed to open sqlite db: %v", err)
	}
	if err := database.AutoMigrate(&models.Setting{}); err != nil {
		t.Fatalf("failed to migrate Setting table: %v", err)
	}
	return database
}

func TestMigrateLegacyPPKData_SkipsGenericDB(t *testing.T) {
	database := openIsolatedMigrationDB(t, "mig_generic")
	database.Create(&models.Setting{Key: "school_name", Value: "โรงเรียนบ้านตัวอย่าง"})

	MigrateLegacyPPKData(database)

	var flag models.Setting
	if err := database.Where("key = ?", ppkLegacyMigrationFlag).First(&flag).Error; err == nil {
		t.Errorf("expected migration flag NOT to be set on generic DB")
	}
	var shortName models.Setting
	if err := database.Where("key = ?", "school_short_name").First(&shortName).Error; err == nil {
		t.Errorf("expected generic DB not to receive PPK short name, got %q", shortName.Value)
	}
}

func TestMigrateLegacyPPKData_BackfillsWithoutOverwriting(t *testing.T) {
	database := openIsolatedMigrationDB(t, "mig_ppk")
	// Simulate existing PPK DB with one customized phone number and an existing homepage_config
	database.Create(&models.Setting{Key: "school_name", Value: "โรงเรียนโพนงามพิทยานุกูล"})
	database.Create(&models.Setting{Key: "school_phone", Value: "043-999-999"})
	database.Create(&models.Setting{
		Key:   "homepage_config",
		Value: `{"hero":{"heading":"Custom Hero"},"show_ticker":false}`,
	})

	MigrateLegacyPPKData(database)

	getVal := func(key string) string {
		var s models.Setting
		if err := database.Where("key = ?", key).First(&s).Error; err != nil {
			return ""
		}
		return s.Value
	}

	// Custom user-edited value must be preserved
	if phone := getVal("school_phone"); phone != "043-999-999" {
		t.Errorf("expected custom school_phone preserved as '043-999-999', got %q", phone)
	}

	// Backfilled fields must exist and be valid JSON
	if short := getVal("school_short_name"); short != "พ.พ.ก." {
		t.Errorf("expected school_short_name 'พ.พ.ก.', got %q", short)
	}
	if !strings.Contains(getVal("school_map_query"), "โพนงาม") {
		t.Errorf("expected school_map_query to be backfilled")
	}
	for _, jsonKey := range []string{"e_services_json", "personnel_json", "school_profile_json"} {
		val := getVal(jsonKey)
		if val == "" || !json.Valid([]byte(val)) {
			t.Errorf("expected valid JSON backfilled for %s", jsonKey)
		}
	}

	// homepage_config must preserve existing values while adding show_campus_explorer: true
	var hpMap map[string]any
	if err := json.Unmarshal([]byte(getVal("homepage_config")), &hpMap); err != nil {
		t.Fatalf("failed to parse migrated homepage_config: %v", err)
	}
	if hpMap["show_campus_explorer"] != true {
		t.Errorf("expected show_campus_explorer=true for migrated PPK DB, got %v", hpMap["show_campus_explorer"])
	}
	if hpMap["show_ticker"] != false {
		t.Errorf("expected existing show_ticker=false to be preserved")
	}
	hero, _ := hpMap["hero"].(map[string]any)
	if hero["heading"] != "Custom Hero" {
		t.Errorf("expected existing hero.heading to be preserved, got %v", hero["heading"])
	}

	// Flag must be set and idempotent on second run
	if getVal(ppkLegacyMigrationFlag) != "true" {
		t.Errorf("expected %s to be 'true'", ppkLegacyMigrationFlag)
	}

	database.Save(&models.Setting{Key: "school_short_name", Value: "CUSTOM"})
	MigrateLegacyPPKData(database)
	if getVal("school_short_name") != "CUSTOM" {
		t.Errorf("second run should be skipped via idempotency flag")
	}
}
