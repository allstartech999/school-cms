package handlers

import (
	"bytes"
	"encoding/json"
	"image"
	"image/color"
	"image/png"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"school-cms/auth"
	"school-cms/db"
	"school-cms/models"
	"testing"
)

func swapFreshSQLiteDB(t *testing.T) {
	t.Helper()
	origDB := db.DB
	origDriver := db.ActiveDriver

	fresh, err := db.OpenSQLiteDB(filepath.Join(t.TempDir(), "setup_test.db"))
	if err != nil {
		t.Fatalf("failed to open fresh sqlite db: %v", err)
	}
	db.DB = fresh
	db.ActiveDriver = "sqlite"

	t.Cleanup(func() {
		sqlDB, _ := fresh.DB()
		_ = sqlDB.Close()
		db.DB = origDB
		db.ActiveDriver = origDriver
	})
}

func makeTinyPNGBytes(t *testing.T) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, 4, 4))
	img.Set(0, 0, color.RGBA{R: 5, G: 150, B: 105, A: 255})
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		t.Fatalf("failed to encode png: %v", err)
	}
	return buf.Bytes()
}

func TestSetupWizardFlow_WithSampleContent(t *testing.T) {
	swapFreshSQLiteDB(t)

	// 1. Initially needs_setup = true
	reqStatus := httptest.NewRequest(http.MethodGet, "/api/v1/setup/status", nil)
	wStatus := httptest.NewRecorder()
	GetSetupStatus(wStatus, reqStatus)
	if wStatus.Code != http.StatusOK {
		t.Fatalf("expected 200 status, got %d", wStatus.Code)
	}
	var st models.SetupStatusResponse
	_ = json.Unmarshal(wStatus.Body.Bytes(), &st)
	if !st.NeedsSetup || st.SetupCompleted || st.DBDriver != "sqlite" {
		t.Fatalf("unexpected initial setup status: %+v", st)
	}

	// 2. Upload logo before setup succeeds for PNG and rejects .html
	var badBody bytes.Buffer
	badW := multipart.NewWriter(&badBody)
	bp, _ := badW.CreateFormFile("file", "evil.html")
	_, _ = bp.Write([]byte("<script>alert(1)</script>"))
	_ = badW.Close()
	reqBadLogo := httptest.NewRequest(http.MethodPost, "/api/v1/setup/upload-logo", &badBody)
	reqBadLogo.Header.Set("Content-Type", badW.FormDataContentType())
	wBadLogo := httptest.NewRecorder()
	SetupUploadLogo(wBadLogo, reqBadLogo)
	if wBadLogo.Code != http.StatusBadRequest {
		t.Errorf("expected 400 rejecting .html logo upload, got %d", wBadLogo.Code)
	}

	var goodBody bytes.Buffer
	goodW := multipart.NewWriter(&goodBody)
	gp, _ := goodW.CreateFormFile("file", "logo.png")
	_, _ = gp.Write(makeTinyPNGBytes(t))
	_ = goodW.Close()
	reqGoodLogo := httptest.NewRequest(http.MethodPost, "/api/v1/setup/upload-logo", &goodBody)
	reqGoodLogo.Header.Set("Content-Type", goodW.FormDataContentType())
	wGoodLogo := httptest.NewRecorder()
	SetupUploadLogo(wGoodLogo, reqGoodLogo)
	if wGoodLogo.Code != http.StatusCreated {
		t.Fatalf("expected 201 for valid PNG logo upload, got %d: %s", wGoodLogo.Code, wGoodLogo.Body.String())
	}
	var uploaded models.Media
	_ = json.Unmarshal(wGoodLogo.Body.Bytes(), &uploaded)
	if uploaded.URL == "" {
		t.Fatalf("expected non-empty uploaded logo URL")
	}

	// 3. Validation failures return 400
	invalidPayloads := []string{
		`{"admin_username":"admin","admin_password":"admin123","school_name":"Test"}`,
		`{"admin_username":"admin","admin_password":"123","school_name":"Test"}`,
		`{"admin_username":"admin","admin_password":"StrongPassword!","school_name":""}`,
		`{"admin_username":"a!","admin_password":"StrongPassword!","school_name":"Test"}`,
		`{"admin_username":"admin","admin_password":"StrongPassword!","school_name":"Test","theme_preset":"custom","theme_primary_color":"red"}`,
	}
	for _, p := range invalidPayloads {
		req := httptest.NewRequest(http.MethodPost, "/api/v1/setup/complete", bytes.NewBufferString(p))
		w := httptest.NewRecorder()
		CompleteSetup(w, req)
		if w.Code != http.StatusBadRequest {
			t.Errorf("expected 400 for payload %s, got %d: %s", p, w.Code, w.Body.String())
		}
	}

	// 4. Complete setup with sample content
	completePayload := `{
		"admin_username": "superadmin",
		"admin_name": "ผู้อำนวยการทดสอบ",
		"admin_password": "VeryStrongPassword99",
		"school_name": "โรงเรียนก้าวหน้าวิทยา",
		"school_short_name": "ก.ว.",
		"school_subtitle": "สพม.ตัวอย่าง",
		"logo_url": "` + uploaded.URL + `",
		"theme_preset": "royal-blue",
		"theme_primary_color": "#2563EB",
		"theme_secondary_color": "#0284C7",
		"school_email": "info@kaona.ac.th",
		"seed_sample_content": true
	}`
	reqComplete := httptest.NewRequest(http.MethodPost, "/api/v1/setup/complete", bytes.NewBufferString(completePayload))
	wComplete := httptest.NewRecorder()
	CompleteSetup(wComplete, reqComplete)
	if wComplete.Code != http.StatusCreated {
		t.Fatalf("expected 201 completing setup, got %d: %s", wComplete.Code, wComplete.Body.String())
	}

	var resp map[string]any
	_ = json.Unmarshal(wComplete.Body.Bytes(), &resp)
	tok, _ := resp["token"].(string)
	if _, err := auth.ValidateToken(tok); err != nil {
		t.Fatalf("expected valid JWT returned by CompleteSetup, got err: %v", err)
	}

	// Check seeded posts, pages, settings
	var postCount, pageCount int64
	db.DB.Model(&models.Post{}).Count(&postCount)
	db.DB.Model(&models.Page{}).Count(&pageCount)
	if postCount != 3 || pageCount != 3 {
		t.Errorf("expected 3 sample posts and 3 pages, got posts=%d pages=%d", postCount, pageCount)
	}
	settings := GetSiteSettingsInternal()
	if settings.SchoolName != "โรงเรียนก้าวหน้าวิทยา" || settings.ThemePreset != "royal-blue" {
		t.Errorf("unexpected settings after setup: name=%q theme=%q", settings.SchoolName, settings.ThemePreset)
	}
	if settings.EServicesJSON == "" || settings.EServicesJSON == "[]" {
		t.Errorf("expected starter OBEC e-services when seed_sample_content=true")
	}

	// 5. Repeat setup/complete and setup/upload-logo must return 403 Forbidden
	reqRepeat := httptest.NewRequest(http.MethodPost, "/api/v1/setup/complete", bytes.NewBufferString(completePayload))
	wRepeat := httptest.NewRecorder()
	CompleteSetup(wRepeat, reqRepeat)
	if wRepeat.Code != http.StatusForbidden {
		t.Errorf("expected 403 on repeat CompleteSetup, got %d", wRepeat.Code)
	}

	reqLogoAfter := httptest.NewRequest(http.MethodPost, "/api/v1/setup/upload-logo", nil)
	wLogoAfter := httptest.NewRecorder()
	SetupUploadLogo(wLogoAfter, reqLogoAfter)
	if wLogoAfter.Code != http.StatusForbidden {
		t.Errorf("expected 403 on SetupUploadLogo after completion, got %d", wLogoAfter.Code)
	}
}

func TestSetupWizardFlow_BlankSite(t *testing.T) {
	swapFreshSQLiteDB(t)

	payload := `{
		"admin_username": "admin",
		"admin_name": "Admin",
		"admin_password": "AnotherStrongPassword1",
		"school_name": "โรงเรียนเริ่มต้นใหม่",
		"seed_sample_content": false
	}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/setup/complete", bytes.NewBufferString(payload))
	w := httptest.NewRecorder()
	CompleteSetup(w, req)
	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 completing blank setup, got %d: %s", w.Code, w.Body.String())
	}

	var postCount int64
	db.DB.Model(&models.Post{}).Count(&postCount)
	if postCount != 0 {
		t.Errorf("expected 0 posts for blank setup, got %d", postCount)
	}
	if got := GetSiteSettingsInternal().EServicesJSON; got != "[]" {
		t.Errorf("expected empty e_services_json '[]' for blank setup, got %q", got)
	}
}

func TestSetupWizard_RequiresSetupToken(t *testing.T) {
	swapFreshSQLiteDB(t)
	t.Setenv("SETUP_TOKEN", "secret-setup-token-123456")

	// Status reports requires_setup_token=true
	reqStatus := httptest.NewRequest(http.MethodGet, "/api/v1/setup/status", nil)
	wStatus := httptest.NewRecorder()
	GetSetupStatus(wStatus, reqStatus)
	if wStatus.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", wStatus.Code)
	}
	var st models.SetupStatusResponse
	if err := json.Unmarshal(wStatus.Body.Bytes(), &st); err != nil {
		t.Fatalf("decode status: %v", err)
	}
	if !st.RequiresSetupToken {
		t.Fatalf("expected requires_setup_token=true, got %+v", st)
	}

	payload := `{
		"admin_username": "admin",
		"admin_name": "Admin",
		"admin_password": "AnotherStrongPassword1",
		"school_name": "โรงเรียนทดสอบโทเคน",
		"seed_sample_content": false
	}`

	// Missing token -> 403
	reqNoTok := httptest.NewRequest(http.MethodPost, "/api/v1/setup/complete", bytes.NewBufferString(payload))
	wNoTok := httptest.NewRecorder()
	CompleteSetup(wNoTok, reqNoTok)
	if wNoTok.Code != http.StatusForbidden {
		t.Fatalf("expected 403 without X-Setup-Token, got %d: %s", wNoTok.Code, wNoTok.Body.String())
	}

	// Wrong token -> 403
	reqBadTok := httptest.NewRequest(http.MethodPost, "/api/v1/setup/complete", bytes.NewBufferString(payload))
	reqBadTok.Header.Set("X-Setup-Token", "wrong-token")
	wBadTok := httptest.NewRecorder()
	CompleteSetup(wBadTok, reqBadTok)
	if wBadTok.Code != http.StatusForbidden {
		t.Fatalf("expected 403 with wrong X-Setup-Token, got %d: %s", wBadTok.Code, wBadTok.Body.String())
	}

	// Correct token -> 201 (not 403)
	reqOK := httptest.NewRequest(http.MethodPost, "/api/v1/setup/complete", bytes.NewBufferString(payload))
	reqOK.Header.Set("X-Setup-Token", "secret-setup-token-123456")
	wOK := httptest.NewRecorder()
	CompleteSetup(wOK, reqOK)
	if wOK.Code != http.StatusCreated {
		t.Fatalf("expected 201 with valid X-Setup-Token, got %d: %s", wOK.Code, wOK.Body.String())
	}
}
