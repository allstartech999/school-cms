package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"school-cms/db"
	"school-cms/models"
	"strings"
	"testing"
)

func TestExtensionLifecycle(t *testing.T) {
	_, err := db.InitTestDB()
	if err != nil {
		t.Fatalf("Failed to init test db: %v", err)
	}

	// 1. List extensions
	req, _ := http.NewRequest(http.MethodGet, "/api/v1/extensions", nil)
	rr := httptest.NewRecorder()
	ListExtensions(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("ListExtensions returned code %d: %s", rr.Code, rr.Body.String())
	}

	var listResp struct {
		Extensions          []models.ExtensionCatalogItem `json:"extensions"`
		ActiveStorageEngine string                        `json:"active_storage_engine"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &listResp); err != nil {
		t.Fatalf("Failed to decode list response: %v", err)
	}

	if len(listResp.Extensions) == 0 {
		t.Errorf("Expected catalog extensions, got 0")
	}

	if listResp.ActiveStorageEngine != "storage-local" {
		t.Errorf("Expected initial active storage engine to be storage-local, got %s", listResp.ActiveStorageEngine)
	}

	// 2. Install storage-r2
	installPayload := []byte(`{"id":"storage-r2"}`)
	req, _ = http.NewRequest(http.MethodPost, "/api/v1/extensions/install", bytes.NewReader(installPayload))
	rr = httptest.NewRecorder()
	InstallExtension(rr, req)

	if rr.Code != http.StatusOK && rr.Code != http.StatusCreated {
		t.Fatalf("InstallExtension returned code %d: %s", rr.Code, rr.Body.String())
	}

	// 3. Update Config with secrets
	configPayload := []byte(`{
		"config": {
			"account_id": "cf_account_12345",
			"bucket_name": "school-bucket",
			"access_key_id": "r2_key_xyz",
			"secret_access_key": "super_secret_r2_key_999",
			"public_url_prefix": "https://cdn.school.ac.th"
		}
	}`)
	req, _ = http.NewRequest(http.MethodPut, "/api/v1/extensions/storage-r2/config", bytes.NewReader(configPayload))
	req.SetPathValue("id", "storage-r2")
	rr = httptest.NewRecorder()
	UpdateExtensionConfig(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("UpdateExtensionConfig returned code %d: %s", rr.Code, rr.Body.String())
	}

	var updateResp struct {
		Config map[string]interface{} `json:"config"`
	}
	_ = json.Unmarshal(rr.Body.Bytes(), &updateResp)
	if updateResp.Config["secret_access_key"] != MaskedSecretPlaceholder {
		t.Errorf("Expected secret_access_key to be masked, got %v", updateResp.Config["secret_access_key"])
	}

	// 4. Toggle storage-r2 to active
	req, _ = http.NewRequest(http.MethodPut, "/api/v1/extensions/storage-r2/toggle", nil)
	req.SetPathValue("id", "storage-r2")
	rr = httptest.NewRecorder()
	ToggleExtension(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("ToggleExtension returned code %d: %s", rr.Code, rr.Body.String())
	}

	if GetActiveStorageExtensionID() != "storage-r2" {
		t.Errorf("Expected active storage to be storage-r2, got %s", GetActiveStorageExtensionID())
	}

	// 5. Custom extension install via manifest
	customManifest := `{
		"id": "custom-sftp",
		"name": "Custom SFTP Storage",
		"category": "storage",
		"version": "1.0.0",
		"description": "SFTP connection",
		"icon": "FolderArchive"
	}`
	installCustomReq := []byte(`{"manifest_json": ` + string(mustJSON(customManifest)) + `}`)
	req, _ = http.NewRequest(http.MethodPost, "/api/v1/extensions/install", bytes.NewReader(installCustomReq))
	rr = httptest.NewRecorder()
	InstallExtension(rr, req)

	if rr.Code != http.StatusOK && rr.Code != http.StatusCreated {
		t.Fatalf("Install Custom Extension returned code %d: %s", rr.Code, rr.Body.String())
	}

	// 6. Uninstall storage-r2 -> active storage should revert to storage-local
	req, _ = http.NewRequest(http.MethodPost, "/api/v1/extensions/storage-r2/uninstall", nil)
	req.SetPathValue("id", "storage-r2")
	rr = httptest.NewRecorder()
	UninstallExtension(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("UninstallExtension returned code %d: %s", rr.Code, rr.Body.String())
	}

	if GetActiveStorageExtensionID() != "storage-local" {
		t.Errorf("Expected active storage to revert to storage-local, got %s", GetActiveStorageExtensionID())
	}
}

func mustJSON(v interface{}) string {
	b, _ := json.Marshal(v)
	return string(b)
}

func TestListPublicExtensionsSecurityAndFiltering(t *testing.T) {
	database, err := db.InitTestDB()
	if err != nil {
		t.Fatalf("Failed to init test db: %v", err)
	}

	// Clean extensions & seed controlled fixtures
	_ = database.Where("1 = 1").Delete(&models.Extension{}).Error
	database.Create(&models.Extension{
		ID:        "storage-r2",
		Name:      "Cloudflare R2",
		Category:  "storage",
		Installed: true,
		Enabled:   true,
		Config:    `{"secret_access_key":"top_secret","bucket_name":"priv"}`,
	})
	database.Create(&models.Extension{
		ID:        "widget-popup-banner",
		Name:      "Popup Banner",
		Category:  "utility",
		Installed: true,
		Enabled:   true,
		Config:    `{"title":"Welcome","api_secret":"leak_me","token":"also_leak"}`,
	})
	database.Create(&models.Extension{
		ID:        "widget-ribbon",
		Name:      "Corner Ribbon",
		Category:  "utility",
		Installed: true,
		Enabled:   false,
		Config:    `{"style_preset":"black_bow"}`,
	})

	req, _ := http.NewRequest(http.MethodGet, "/api/v1/extensions/public", nil)
	rr := httptest.NewRecorder()
	ListPublicExtensions(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("ListPublicExtensions returned %d: %s", rr.Code, rr.Body.String())
	}

	var resp struct {
		Extensions []models.PublicExtensionItem `json:"extensions"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &resp); err != nil {
		t.Fatalf("Failed to decode public extensions response: %v", err)
	}

	if len(resp.Extensions) != 1 {
		t.Fatalf("Expected exactly 1 public enabled extension, got %d: %+v", len(resp.Extensions), resp.Extensions)
	}

	item := resp.Extensions[0]
	if item.ID != "widget-popup-banner" {
		t.Errorf("Expected widget-popup-banner, got %s", item.ID)
	}
	if _, exists := item.Config["api_secret"]; exists {
		t.Errorf("Expected api_secret to be stripped from public config")
	}
	if _, exists := item.Config["token"]; exists {
		t.Errorf("Expected token to be stripped from public config")
	}
	if item.Config["title"] != "Welcome" {
		t.Errorf("Expected overridden title Welcome, got %v", item.Config["title"])
	}
	if item.Config["frequency"] != "per_session" {
		t.Errorf("Expected merged catalog default frequency=per_session, got %v", item.Config["frequency"])
	}
}

func TestEnsureDefaultPluginsSeededIdempotent(t *testing.T) {
	database, err := db.InitTestDB()
	if err != nil {
		t.Fatalf("Failed to init test db: %v", err)
	}

	// Reset seed flag & remove plugin rows
	_ = database.Where("key = ?", "default_school_plugins_seeded_v1").Delete(&models.Setting{}).Error
	_ = database.Where("id IN ?", []string{"analytics-visitor-counter", "widget-partner-links"}).Delete(&models.Extension{}).Error

	EnsureDefaultPluginsSeeded()

	for _, id := range []string{"analytics-visitor-counter", "widget-partner-links"} {
		var ext models.Extension
		if err := database.Where("id = ?", id).First(&ext).Error; err != nil {
			t.Fatalf("Expected seeded plugin %s to exist: %v", id, err)
		}
		if !ext.Installed || !ext.Enabled {
			t.Errorf("Expected %s to be installed and enabled, got installed=%v enabled=%v", id, ext.Installed, ext.Enabled)
		}
	}

	// Uninstall one plugin and re-run seeder; it must NOT re-enable it
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/extensions/widget-partner-links/uninstall", nil)
	req.SetPathValue("id", "widget-partner-links")
	rr := httptest.NewRecorder()
	UninstallExtension(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("UninstallExtension returned %d: %s", rr.Code, rr.Body.String())
	}

	EnsureDefaultPluginsSeeded()

	var ext models.Extension
	if err := database.Where("id = ?", "widget-partner-links").First(&ext).Error; err != nil {
		t.Fatalf("Expected widget-partner-links row to remain: %v", err)
	}
	if ext.Installed || ext.Enabled {
		t.Errorf("Expected uninstalled plugin to remain disabled after re-running seeder, got installed=%v enabled=%v", ext.Installed, ext.Enabled)
	}
}

func TestForcedFiloStorageLocksExtensions(t *testing.T) {
	if _, err := db.InitTestDB(); err != nil {
		t.Fatalf("Failed to init test db: %v", err)
	}

	t.Setenv("FORCE_FILO_STORAGE", "true")
	t.Setenv("FILO_ENDPOINT", "http://filo.local:8081")
	t.Setenv("FILO_API_KEY", "secret-key")
	t.Setenv("FILO_PROJECT_KEY", "schools/demo")

	if got := GetActiveStorageExtensionID(); got != "storage-filo" {
		t.Fatalf("expected active storage storage-filo, got %s", got)
	}

	// Uninstall must be blocked
	reqUn, _ := http.NewRequest(http.MethodPost, "/api/v1/extensions/storage-filo/uninstall", nil)
	reqUn.SetPathValue("id", "storage-filo")
	rrUn := httptest.NewRecorder()
	UninstallExtension(rrUn, reqUn)
	if rrUn.Code != http.StatusForbidden {
		t.Fatalf("expected 403 uninstalling forced storage-filo, got %d: %s", rrUn.Code, rrUn.Body.String())
	}

	// Toggling storage extension must be blocked
	reqTog, _ := http.NewRequest(http.MethodPut, "/api/v1/extensions/storage-r2/toggle", nil)
	reqTog.SetPathValue("id", "storage-r2")
	rrTog := httptest.NewRecorder()
	ToggleExtension(rrTog, reqTog)
	if rrTog.Code != http.StatusForbidden {
		t.Fatalf("expected 403 toggling storage while forced, got %d: %s", rrTog.Code, rrTog.Body.String())
	}

	// ListExtensions must report storage_locked=true and mask api key
	reqList, _ := http.NewRequest(http.MethodGet, "/api/v1/extensions", nil)
	rrList := httptest.NewRecorder()
	ListExtensions(rrList, reqList)
	if rrList.Code != http.StatusOK {
		t.Fatalf("ListExtensions returned %d: %s", rrList.Code, rrList.Body.String())
	}
	if !strings.Contains(rrList.Body.String(), `"storage_locked":true`) {
		t.Fatalf("expected storage_locked:true in response, got %s", rrList.Body.String())
	}
	if strings.Contains(rrList.Body.String(), "secret-key") {
		t.Fatalf("expected FILO_API_KEY secret to be masked in ListExtensions response")
	}
}
