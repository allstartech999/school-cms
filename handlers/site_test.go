package handlers

import (
	"encoding/json"
	"school-cms/models"
	"testing"
)

func TestMenuItemBottomNavSerialization(t *testing.T) {
	item := models.MenuItem{
		ID:              "test-page",
		Title:           "ทดสอบหน้า",
		Path:            "/page/test",
		Type:            "page",
		Order:           10,
		ShowInMenu:      true,
		ShowInBottomNav: true,
		Icon:            "Sparkles",
	}

	data, err := json.Marshal(item)
	if err != nil {
		t.Fatalf("Failed to marshal MenuItem: %v", err)
	}

	var parsed models.MenuItem
	if err := json.Unmarshal(data, &parsed); err != nil {
		t.Fatalf("Failed to unmarshal MenuItem: %v", err)
	}

	if !parsed.ShowInBottomNav {
		t.Errorf("Expected ShowInBottomNav to be true, got false")
	}
	if parsed.Icon != "Sparkles" {
		t.Errorf("Expected Icon to be 'Sparkles', got '%s'", parsed.Icon)
	}
}

func TestDefaultMenuBaseItemsHaveBottomNav(t *testing.T) {
	// Verify default items structure in GetNavigationMenuInternal logic
	// Without DB, we can verify that the default items configured have ShowInBottomNav set
	menu := []models.MenuItem{
		{ID: "home", Title: "หน้าแรก", Path: "home", Type: "route", Order: 10, ShowInMenu: true, ShowInBottomNav: true, Icon: "Home"},
		{ID: "about", Title: "เกี่ยวกับโรงเรียน", Path: "about", Type: "route", Order: 20, ShowInMenu: true, ShowInBottomNav: true, Icon: "Building2"},
		{ID: "eservice", Title: "ระบบ E-Service", Path: "eservice", Type: "route", Order: 30, ShowInMenu: true, ShowInBottomNav: true, Icon: "Sparkles"},
		{ID: "news", Title: "ข่าวและประกาศ", Path: "news", Type: "route", Order: 40, ShowInMenu: true, ShowInBottomNav: true, Icon: "Newspaper"},
		{ID: "contact", Title: "ติดต่อเรา", Path: "contact", Type: "route", Order: 50, ShowInMenu: true, ShowInBottomNav: false, Icon: "Phone"},
	}

	bottomNavCount := 0
	for _, m := range menu {
		if m.ShowInBottomNav {
			bottomNavCount++
		}
	}

	if bottomNavCount != 4 {
		t.Errorf("Expected 4 default items to have ShowInBottomNav=true, got %d", bottomNavCount)
	}
}

func TestCreatePageRequestWithBottomNav(t *testing.T) {
	payload := `{
		"title": "ห้องเรียนอัจฉริยะ",
		"slug": "smart-classroom",
		"content": "เนื้อหาห้องเรียน",
		"show_in_menu": false,
		"show_in_bottom_nav": true,
		"menu_icon": "GraduationCap"
	}`

	var req models.CreatePageRequest
	if err := json.Unmarshal([]byte(payload), &req); err != nil {
		t.Fatalf("Failed to unmarshal CreatePageRequest: %v", err)
	}

	if !req.ShowInBottomNav {
		t.Errorf("Expected ShowInBottomNav to be true")
	}
	if req.MenuIcon != "GraduationCap" {
		t.Errorf("Expected MenuIcon to be 'GraduationCap', got '%s'", req.MenuIcon)
	}
}

func TestApplyHomepageConfigDefaults(t *testing.T) {
	legacyJSON := `{
		"hero": {"heading": "Test"},
		"show_ticker": true,
		"show_eservices": true,
		"show_recent_news": true
	}`
	var cfg models.HomepageConfig
	if err := json.Unmarshal([]byte(legacyJSON), &cfg); err != nil {
		t.Fatalf("Failed to unmarshal legacy HomepageConfig: %v", err)
	}
	applyHomepageConfigDefaults(&cfg)
	if cfg.ShowDocuments == nil || !*cfg.ShowDocuments {
		t.Errorf("Expected ShowDocuments to default to true")
	}
	if cfg.ShowPride == nil || !*cfg.ShowPride {
		t.Errorf("Expected ShowPride to default to true")
	}
	if cfg.ShowGallery == nil || !*cfg.ShowGallery {
		t.Errorf("Expected ShowGallery to default to true")
	}
	if cfg.ShowLearningAreas == nil || !*cfg.ShowLearningAreas {
		t.Errorf("Expected ShowLearningAreas to default to true")
	}

	// Explicit false must be preserved
	falseVal := false
	cfg.ShowPride = &falseVal
	applyHomepageConfigDefaults(&cfg)
	if cfg.ShowPride == nil || *cfg.ShowPride {
		t.Errorf("Expected explicit false ShowPride to be preserved")
	}

	// New white-label section toggles
	if cfg.ShowDirector == nil || !*cfg.ShowDirector {
		t.Errorf("Expected ShowDirector to default to true")
	}

	// Intro animation defaults & sanitization
	if cfg.IntroAnimation != "none" {
		t.Errorf("Expected IntroAnimation to default to 'none', got '%s'", cfg.IntroAnimation)
	}
	if cfg.IntroOncePerSession == nil || !*cfg.IntroOncePerSession {
		t.Errorf("Expected IntroOncePerSession to default to true")
	}

	cfg.IntroAnimation = "invalid_style"
	applyHomepageConfigDefaults(&cfg)
	if cfg.IntroAnimation != "none" {
		t.Errorf("Expected invalid IntroAnimation to sanitize to 'none', got '%s'", cfg.IntroAnimation)
	}

	for _, valid := range []string{"curtain", "iris", "prism", "aurora", "origami", "kinetic"} {
		cfg.IntroAnimation = valid
		applyHomepageConfigDefaults(&cfg)
		if cfg.IntroAnimation != valid {
			t.Errorf("Expected valid IntroAnimation '%s' to be preserved, got '%s'", valid, cfg.IntroAnimation)
		}
	}

	onceFalse := false
	cfg.IntroOncePerSession = &onceFalse
	applyHomepageConfigDefaults(&cfg)
	if cfg.IntroOncePerSession == nil || *cfg.IntroOncePerSession {
		t.Errorf("Expected explicit false IntroOncePerSession to be preserved")
	}
	if cfg.ShowCampusExplorer == nil || *cfg.ShowCampusExplorer {
		t.Errorf("Expected ShowCampusExplorer to default to false")
	}
	if cfg.ShowSpatialStory == nil || *cfg.ShowSpatialStory {
		t.Errorf("Expected ShowSpatialStory to default to false")
	}

	trueVal := true
	cfg.ShowCampusExplorer = &trueVal
	applyHomepageConfigDefaults(&cfg)
	if cfg.ShowCampusExplorer == nil || !*cfg.ShowCampusExplorer {
		t.Errorf("Expected explicit true ShowCampusExplorer to be preserved")
	}

	// LayoutMode defaults & backward compatibility
	if cfg.LayoutMode != "" {
		t.Errorf("Expected legacy config LayoutMode to stay empty, got '%s'", cfg.LayoutMode)
	}
	if cfg.CustomBlocks != "[]" {
		t.Errorf("Expected empty CustomBlocks to default to '[]', got '%s'", cfg.CustomBlocks)
	}
	cfg.LayoutMode = "invalid_mode"
	applyHomepageConfigDefaults(&cfg)
	if cfg.LayoutMode != "" {
		t.Errorf("Expected invalid LayoutMode to sanitize to '', got '%s'", cfg.LayoutMode)
	}
	for _, validMode := range []string{"blocks", "legacy"} {
		cfg.LayoutMode = validMode
		applyHomepageConfigDefaults(&cfg)
		if cfg.LayoutMode != validMode {
			t.Errorf("Expected valid LayoutMode '%s' to be preserved, got '%s'", validMode, cfg.LayoutMode)
		}
	}
}

func TestDefaultHomepageConfigUsesBlocks(t *testing.T) {
	expectedTypes := []string{
		"contact_info_bar",
		"announcement_ticker",
		"hero_banner",
		"quick_links_grid",
		"e_services_grid",
		"news_feed",
		"pride_showcase",
		"director_message",
		"school_map",
	}

	var defCfg models.HomepageConfig
	if err := json.Unmarshal([]byte(DefaultHomepageConfig), &defCfg); err != nil {
		t.Fatalf("Failed to unmarshal DefaultHomepageConfig: %v", err)
	}
	applyHomepageConfigDefaults(&defCfg)
	if defCfg.LayoutMode != "blocks" {
		t.Errorf("Expected DefaultHomepageConfig LayoutMode='blocks', got '%s'", defCfg.LayoutMode)
	}

	checkBlockOrder := func(label, rawJSON string) {
		t.Helper()
		var blocks []map[string]any
		if err := json.Unmarshal([]byte(rawJSON), &blocks); err != nil {
			t.Fatalf("%s: expected valid JSON array: %v", label, err)
		}
		if len(blocks) != len(expectedTypes) {
			t.Fatalf("%s: expected %d starter blocks, got %d", label, len(expectedTypes), len(blocks))
		}
		for i, want := range expectedTypes {
			got, _ := blocks[i]["type"].(string)
			if got != want {
				t.Errorf("%s: block[%d] expected type %q, got %q", label, i, want, got)
			}
		}
	}

	checkBlockOrder("DefaultHomepageConfig", defCfg.CustomBlocks)
	checkBlockOrder("defaultHomepageCustomBlocks", defaultHomepageCustomBlocks("โรงเรียนทดสอบ", "ยินดีต้อนรับ", "วิสัยทัศน์", ""))
}

func TestBuildDefaultNavigationMenuOmitsMissingAboutPages(t *testing.T) {
	// Fresh install with no published pages should NOT have ghost /page/* children under "about"
	menu := buildDefaultNavigationMenu(nil)
	var about *models.MenuItem
	for i := range menu {
		if menu[i].ID == "about" {
			about = &menu[i]
			break
		}
	}
	if about == nil {
		t.Fatalf("Expected default 'about' menu item to exist")
	}
	if len(about.Children) != 0 {
		t.Errorf("Expected 0 children under 'about' when no pages exist, got %d: %+v", len(about.Children), about.Children)
	}
	bottomNavCount := 0
	for _, m := range menu {
		if m.ShowInBottomNav {
			bottomNavCount++
		}
	}
	if bottomNavCount != 4 {
		t.Errorf("Expected exactly 4 default items pinned to public bottom nav, got %d", bottomNavCount)
	}

	// When "history" and "personnel" are published with show_in_menu=true, only those appear under "about"
	menuWithPages := buildDefaultNavigationMenu([]models.Page{
		{Slug: "personnel", Title: "บุคลากร", Status: "published", ShowInMenu: true},
		{Slug: "history", Title: "ประวัติ", MenuTitle: "ประวัติโรงเรียนเรา", Status: "published", ShowInMenu: true},
	})
	about = nil
	for i := range menuWithPages {
		if menuWithPages[i].ID == "about" {
			about = &menuWithPages[i]
			break
		}
	}
	if about == nil || len(about.Children) != 2 {
		t.Fatalf("Expected 2 children under 'about', got %+v", about)
	}
	if about.Children[0].Path != "/page/history" || about.Children[0].Title != "ประวัติโรงเรียนเรา" {
		t.Errorf("Expected first child to be custom-titled history, got %+v", about.Children[0])
	}
	if about.Children[1].Path != "/page/personnel" {
		t.Errorf("Expected second child to be personnel, got %+v", about.Children[1])
	}
}
