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

func TestSiteSettingsGenericDefaults(t *testing.T) {
	if _, err := db.InitTestDB(); err != nil {
		t.Fatalf("InitTestDB failed: %v", err)
	}

	// Ensure clean settings snapshot for this test
	var orig []models.Setting
	db.DB.Find(&orig)
	t.Cleanup(func() {
		db.DB.Where("1 = 1").Delete(&models.Setting{})
		if len(orig) > 0 {
			db.DB.Create(&orig)
		}
	})

	db.DB.Where("1 = 1").Delete(&models.Setting{})

	cfg := GetSiteSettingsInternal()
	if strings.Contains(cfg.SchoolName, "โพนงาม") {
		t.Errorf("default SchoolName must be generic, got %q", cfg.SchoolName)
	}
	if strings.Contains(cfg.SeoTitle, "โพนงาม") || strings.Contains(cfg.SeoKeywords, "โพนงาม") {
		t.Errorf("default SEO fields must be generic, got title=%q keywords=%q", cfg.SeoTitle, cfg.SeoKeywords)
	}
	if cfg.LogoURL != DefaultLogoURL || cfg.FaviconURL != DefaultFaviconURL {
		t.Errorf("expected default placeholder logo/favicon, got logo=%q favicon=%q", cfg.LogoURL, cfg.FaviconURL)
	}
	if cfg.ThemePreset != "emerald" || cfg.ThemePrimaryColor != "#059669" {
		t.Errorf("expected default emerald theme, got preset=%q primary=%q", cfg.ThemePreset, cfg.ThemePrimaryColor)
	}
	if cfg.SchoolShortName != "" || cfg.SchoolCampusLabel != "" {
		t.Errorf("expected optional identity labels empty by default")
	}
}

func TestSiteSettingsUpdateAndValidation(t *testing.T) {
	if _, err := db.InitTestDB(); err != nil {
		t.Fatalf("InitTestDB failed: %v", err)
	}

	var orig []models.Setting
	db.DB.Find(&orig)
	t.Cleanup(func() {
		db.DB.Where("1 = 1").Delete(&models.Setting{})
		if len(orig) > 0 {
			db.DB.Create(&orig)
		}
	})

	// 1. Valid full update
	validPayload := `{
		"school_name": "โรงเรียนทดสอบวิทยา",
		"school_short_name": "ท.ว.",
		"school_subtitle_short": "สพม.ทดสอบ",
		"school_motto": "ความรู้คู่คุณธรรม",
		"school_vision": "มุ่งสู่ความเป็นเลิศ",
		"site_template": "science-minimal",
		"theme_preset": "custom",
		"theme_primary_color": "#1d4ed8",
		"theme_secondary_color": "#0284c7",
		"school_address": "123 ถ.การศึกษา",
		"school_phone": "02-123-4567",
		"school_email": "info@test.ac.th",
		"school_website": "https://test.ac.th",
		"school_map_query": "โรงเรียนทดสอบวิทยา",
		"social_links_json": "[{\"platform\":\"facebook\",\"url\":\"https://facebook.com/test\"}]",
		"e_services_json": "[{\"id\":\"s1\",\"title\":\"Test Service\",\"url\":\"https://example.com\"}]",
		"personnel_json": "{\"director\":{\"name\":\"ผอ.ทดสอบ\"},\"administrators\":[],\"teachers\":[]}",
		"school_profile_json": "{\"abbreviation\":\"ท.ว.\"}"
	}`
	req := httptest.NewRequest(http.MethodPut, "/api/v1/settings", bytes.NewBufferString(validPayload))
	w := httptest.NewRecorder()
	UpdateSiteSettings(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for valid settings update, got %d: %s", w.Code, w.Body.String())
	}

	got := GetSiteSettingsInternal()
	if got.SchoolName != "โรงเรียนทดสอบวิทยา" || got.SchoolShortName != "ท.ว." {
		t.Errorf("unexpected school identity: name=%q short=%q", got.SchoolName, got.SchoolShortName)
	}
	if got.SiteTemplate != "science-minimal" {
		t.Errorf("expected site_template='science-minimal', got %q", got.SiteTemplate)
	}
	if got.ThemePreset != "custom" || got.ThemePrimaryColor != "#1D4ED8" || got.ThemeSecondaryColor != "#0284C7" {
		t.Errorf("unexpected theme values: preset=%q primary=%q secondary=%q", got.ThemePreset, got.ThemePrimaryColor, got.ThemeSecondaryColor)
	}
	if got.SchoolEmail != "info@test.ac.th" || got.SchoolMapQuery != "โรงเรียนทดสอบวิทยา" {
		t.Errorf("unexpected contact values: email=%q map=%q", got.SchoolEmail, got.SchoolMapQuery)
	}

	// Clearing optional field must persist as empty string
	clearReq := httptest.NewRequest(http.MethodPut, "/api/v1/settings", bytes.NewBufferString(`{"school_short_name":""}`))
	wClear := httptest.NewRecorder()
	UpdateSiteSettings(wClear, clearReq)
	if wClear.Code != http.StatusOK {
		t.Fatalf("expected 200 OK clearing optional field, got %d", wClear.Code)
	}
	if gotAfterClear := GetSiteSettingsInternal(); gotAfterClear.SchoolShortName != "" {
		t.Errorf("expected empty school_short_name after clearing, got %q", gotAfterClear.SchoolShortName)
	}

	// 2. Reject invalid theme_preset and site_template
	badTplReq := httptest.NewRequest(http.MethodPut, "/api/v1/settings", bytes.NewBufferString(`{"site_template":"neon-retro"}`))
	wBadTpl := httptest.NewRecorder()
	UpdateSiteSettings(wBadTpl, badTplReq)
	if wBadTpl.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for invalid site_template, got %d", wBadTpl.Code)
	}

	badPresetReq := httptest.NewRequest(http.MethodPut, "/api/v1/settings", bytes.NewBufferString(`{"theme_preset":"neon-disco"}`))
	wBadPreset := httptest.NewRecorder()
	UpdateSiteSettings(wBadPreset, badPresetReq)
	if wBadPreset.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for invalid theme_preset, got %d", wBadPreset.Code)
	}

	// 3. Reject invalid hex color
	badHexReq := httptest.NewRequest(http.MethodPut, "/api/v1/settings", bytes.NewBufferString(`{"theme_primary_color":"blue"}`))
	wBadHex := httptest.NewRecorder()
	UpdateSiteSettings(wBadHex, badHexReq)
	if wBadHex.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for invalid hex color, got %d", wBadHex.Code)
	}

	// 4. Reject invalid JSON fields
	for _, field := range []string{"social_links_json", "e_services_json", "personnel_json", "school_profile_json"} {
		body, _ := json.Marshal(map[string]string{field: "{not-json"})
		badJSONReq := httptest.NewRequest(http.MethodPut, "/api/v1/settings", bytes.NewReader(body))
		wBadJSON := httptest.NewRecorder()
		UpdateSiteSettings(wBadJSON, badJSONReq)
		if wBadJSON.Code != http.StatusBadRequest {
			t.Errorf("expected 400 for invalid JSON in %s, got %d: %s", field, wBadJSON.Code, wBadJSON.Body.String())
		}
	}
}

func TestThemeStyleCSSGeneration(t *testing.T) {
	if css := BuildThemeStyleCSS("emerald", "#059669", "#0D9488"); css != "" {
		t.Errorf("expected empty CSS for default emerald preset, got %q", css)
	}

	blueCSS := BuildThemeStyleCSS("royal-blue", "", "")
	if !strings.Contains(blueCSS, "--color-emerald-600:#2563EB;") {
		t.Errorf("expected royal-blue primary override in CSS, got %q", blueCSS)
	}
	if !strings.Contains(blueCSS, "--color-teal-600:#0284C7;") {
		t.Errorf("expected royal-blue secondary override in CSS, got %q", blueCSS)
	}

	customCSS := BuildThemeStyleCSS("custom", "#7c3aed", "#ec4899")
	if !strings.Contains(customCSS, "--color-emerald-600:#7C3AED;") {
		t.Errorf("expected custom primary anchor in CSS, got %q", customCSS)
	}
	if !strings.Contains(customCSS, "--color-teal-600:#EC4899;") {
		t.Errorf("expected custom secondary anchor in CSS, got %q", customCSS)
	}
	if ResolveThemeColor("custom", "#7c3aed") != "#7C3AED" {
		t.Errorf("expected custom ResolveThemeColor to return #7C3AED")
	}
}
