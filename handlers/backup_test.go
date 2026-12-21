package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"school-cms/auth"
	"school-cms/db"
	"school-cms/models"
	"strings"
	"testing"
	"time"
)

func createTempBackupUsers(t *testing.T) (adminToken, editorToken string) {
	t.Helper()
	swapFreshSQLiteDB(t)

	admin := models.User{Username: "admin_bk", Password: "hashedpassword", Name: "Admin", Role: "admin"}
	editor := models.User{Username: "editor_bk", Password: "hashedpassword", Name: "Editor", Role: "editor"}
	if err := db.DB.Create(&admin).Error; err != nil {
		t.Fatalf("failed to create admin user: %v", err)
	}
	if err := db.DB.Create(&editor).Error; err != nil {
		t.Fatalf("failed to create editor user: %v", err)
	}

	var err error
	adminToken, err = auth.GenerateToken(admin.ID, admin.Username, admin.Role, time.Hour)
	if err != nil {
		t.Fatalf("failed to sign admin token: %v", err)
	}
	editorToken, err = auth.GenerateToken(editor.ID, editor.Username, editor.Role, time.Hour)
	if err != nil {
		t.Fatalf("failed to sign editor token: %v", err)
	}
	return adminToken, editorToken
}

func TestBackupExportAndImport_RoleProtection(t *testing.T) {
	_, editorToken := createTempBackupUsers(t)

	reqExp := httptest.NewRequest(http.MethodGet, "/api/v1/admin/backup/export", nil)
	reqExp.Header.Set("X-Admin-Token", editorToken)
	wExp := httptest.NewRecorder()
	ExportSchoolBackup(wExp, reqExp)
	if wExp.Code != http.StatusForbidden {
		t.Errorf("expected 403 for editor export, got %d", wExp.Code)
	}

	reqImp := httptest.NewRequest(http.MethodPost, "/api/v1/admin/backup/import", bytes.NewBufferString(`{"schema_version":"1.0"}`))
	reqImp.Header.Set("X-Admin-Token", editorToken)
	wImp := httptest.NewRecorder()
	ImportSchoolBackup(wImp, reqImp)
	if wImp.Code != http.StatusForbidden {
		t.Errorf("expected 403 for editor import, got %d", wImp.Code)
	}
}

func TestBackupExportExcludesSecrets(t *testing.T) {
	adminToken, _ := createTempBackupUsers(t)

	db.DB.Save(&models.Setting{Key: "school_name", Value: "โรงเรียนส่งออก"})
	db.DB.Save(&models.Setting{Key: "theme_preset", Value: "royal-blue"})
	db.DB.Save(&models.Setting{Key: "jwt_secret", Value: "super-secret-jwt-value-do-not-export"})
	db.DB.Save(&models.Setting{Key: "setup_completed", Value: "true"})
	db.DB.Save(&models.Setting{Key: "admin_password", Value: "legacy-secret"})
	db.DB.Save(&models.Setting{Key: "agent_key", Value: "legacy-agent-key"})
	db.DB.Create(&models.Category{Name: "วิชาการ", Slug: "academic"})
	db.DB.Create(&models.Page{Title: "หน้าแรก", Slug: "home-info", Content: "info", Status: "published"})
	db.DB.Create(&models.Post{Title: "ข่าวที่ 1", Slug: "news-1", Content: "body", Status: "published"})

	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/backup/export", nil)
	req.Header.Set("X-Admin-Token", adminToken)
	w := httptest.NewRecorder()
	ExportSchoolBackup(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 export, got %d: %s", w.Code, w.Body.String())
	}
	if !strings.Contains(w.Header().Get("Content-Disposition"), "attachment;") {
		t.Errorf("expected attachment Content-Disposition header")
	}

	var bundle models.SchoolBackupBundle
	if err := json.Unmarshal(w.Body.Bytes(), &bundle); err != nil {
		t.Fatalf("failed to decode exported backup: %v", err)
	}
	if bundle.SchemaVersion != BackupSchemaVersion {
		t.Errorf("expected schema_version %q, got %q", BackupSchemaVersion, bundle.SchemaVersion)
	}
	if bundle.Settings["school_name"] != "โรงเรียนส่งออก" || bundle.Settings["theme_preset"] != "royal-blue" {
		t.Errorf("unexpected exported settings: %+v", bundle.Settings)
	}
	for _, forbidden := range []string{"jwt_secret", "setup_completed", "admin_password", "agent_key"} {
		if _, exists := bundle.Settings[forbidden]; exists {
			t.Errorf("CRITICAL: forbidden secret key %q leaked in backup export", forbidden)
		}
	}
	if len(bundle.Categories) != 1 || len(bundle.Pages) != 1 || len(bundle.Posts) != 1 {
		t.Errorf("expected 1 cat/page/post, got %d/%d/%d", len(bundle.Categories), len(bundle.Pages), len(bundle.Posts))
	}
}

func TestBackupImport_ValidationAndSecretFiltering(t *testing.T) {
	adminToken, _ := createTempBackupUsers(t)
	db.DB.Save(&models.Setting{Key: "jwt_secret", Value: "original-jwt-secret"})
	db.DB.Save(&models.Setting{Key: "setup_completed", Value: "true"})

	// Bad schema version
	reqBadVer := httptest.NewRequest(http.MethodPost, "/api/v1/admin/backup/import", bytes.NewBufferString(`{"schema_version":"9.9"}`))
	reqBadVer.Header.Set("X-Admin-Token", adminToken)
	wBadVer := httptest.NewRecorder()
	ImportSchoolBackup(wBadVer, reqBadVer)
	if wBadVer.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for unsupported schema_version, got %d", wBadVer.Code)
	}

	// Bad mode
	reqBadMode := httptest.NewRequest(http.MethodPost, "/api/v1/admin/backup/import?mode=nuke", bytes.NewBufferString(`{"schema_version":"1.0"}`))
	reqBadMode.Header.Set("X-Admin-Token", adminToken)
	wBadMode := httptest.NewRecorder()
	ImportSchoolBackup(wBadMode, reqBadMode)
	if wBadMode.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for invalid mode, got %d", wBadMode.Code)
	}

	// Bad theme hex
	reqBadHex := httptest.NewRequest(http.MethodPost, "/api/v1/admin/backup/import", bytes.NewBufferString(`{"schema_version":"1.0","settings":{"theme_primary_color":"not-hex"}}`))
	reqBadHex.Header.Set("X-Admin-Token", adminToken)
	wBadHex := httptest.NewRecorder()
	ImportSchoolBackup(wBadHex, reqBadHex)
	if wBadHex.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for invalid theme hex, got %d", wBadHex.Code)
	}

	// Attempt to overwrite jwt_secret & setup_completed must be silently ignored
	payload := `{
		"schema_version": "1.0",
		"settings": {
			"school_name": "โรงเรียนปลอดภัย",
			"jwt_secret": "hacked-secret",
			"setup_completed": "false"
		}
	}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/admin/backup/import?mode=merge", bytes.NewBufferString(payload))
	req.Header.Set("X-Admin-Token", adminToken)
	w := httptest.NewRecorder()
	ImportSchoolBackup(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 import, got %d: %s", w.Code, w.Body.String())
	}

	var jwtSetting, setupSetting models.Setting
	db.DB.Where("key = ?", "jwt_secret").First(&jwtSetting)
	db.DB.Where("key = ?", "setup_completed").First(&setupSetting)
	if jwtSetting.Value != "original-jwt-secret" {
		t.Errorf("jwt_secret was overwritten by import: %q", jwtSetting.Value)
	}
	if setupSetting.Value != "true" {
		t.Errorf("setup_completed was overwritten by import: %q", setupSetting.Value)
	}
	if got := GetSiteSettingsInternal().SchoolName; got != "โรงเรียนปลอดภัย" {
		t.Errorf("expected valid school_name imported, got %q", got)
	}
}

func TestBackupImport_MergeAndReplaceModes(t *testing.T) {
	adminToken, _ := createTempBackupUsers(t)
	db.DB.Create(&models.Post{Title: "Existing Post", Slug: "existing-post", Content: "old", Status: "published"})
	db.DB.Create(&models.Post{Title: "Shared Post Old", Slug: "shared-post", Content: "old", Status: "published"})

	// 1. Merge mode: updates shared-post, adds new-post, keeps existing-post
	mergeJSON := `{
		"schema_version": "1.0",
		"posts": [
			{"title":"Shared Post Updated","slug":"shared-post","content":"new","status":"published"},
			{"title":"New Post","slug":"new-post","content":"brand new","status":"published"}
		]
	}`
	reqMerge := httptest.NewRequest(http.MethodPost, "/api/v1/admin/backup/import?mode=merge", bytes.NewBufferString(mergeJSON))
	reqMerge.Header.Set("X-Admin-Token", adminToken)
	wMerge := httptest.NewRecorder()
	ImportSchoolBackup(wMerge, reqMerge)
	if wMerge.Code != http.StatusOK {
		t.Fatalf("expected 200 merge import, got %d: %s", wMerge.Code, wMerge.Body.String())
	}

	var countAfterMerge int64
	db.DB.Model(&models.Post{}).Count(&countAfterMerge)
	if countAfterMerge != 3 {
		t.Errorf("expected 3 posts after merge, got %d", countAfterMerge)
	}
	var updatedPost models.Post
	db.DB.Where("slug = ?", "shared-post").First(&updatedPost)
	if updatedPost.Title != "Shared Post Updated" {
		t.Errorf("expected shared-post to be updated, got %q", updatedPost.Title)
	}

	// 2. Replace mode: keeps only backup posts, preserves users
	replaceJSON := `{
		"schema_version": "1.0",
		"posts": [
			{"title":"Only Post","slug":"only-post","content":"only","status":"published"}
		]
	}`
	reqReplace := httptest.NewRequest(http.MethodPost, "/api/v1/admin/backup/import?mode=replace", bytes.NewBufferString(replaceJSON))
	reqReplace.Header.Set("X-Admin-Token", adminToken)
	wReplace := httptest.NewRecorder()
	ImportSchoolBackup(wReplace, reqReplace)
	if wReplace.Code != http.StatusOK {
		t.Fatalf("expected 200 replace import, got %d: %s", wReplace.Code, wReplace.Body.String())
	}

	var countAfterReplace, userCount int64
	db.DB.Model(&models.Post{}).Count(&countAfterReplace)
	db.DB.Model(&models.User{}).Count(&userCount)
	if countAfterReplace != 1 {
		t.Errorf("expected 1 post after replace, got %d", countAfterReplace)
	}
	if userCount != 2 {
		t.Errorf("expected users preserved during replace import, got %d", userCount)
	}
}
