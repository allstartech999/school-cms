package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"school-cms/db"
	"school-cms/models"
	"sort"
	"strings"
)

const (
	DefaultHomepageConfig = `{
  "hero": {
    "layout": "glass",
    "badge": "ยินดีต้อนรับสู่เว็บไซต์สถานศึกษา",
    "heading": "",
    "subheading": "",
    "primary_cta": "ระบบบริการออนไลน์ (E-Service)",
    "primary_url": "eservice",
    "image_url": "/images/placeholder-news.svg",
    "autoplay_ms": 5500
  },
  "announcement": "",
  "show_ticker": true,
  "show_slider": true,
  "show_eservices": true,
  "show_recent_news": true,
  "show_trending": true,
  "show_documents": true,
  "show_pride": true,
  "show_gallery": true,
  "show_learning_areas": true,
  "show_director": true,
  "show_campus_explorer": false,
  "show_spatial_story": false,
  "intro_animation": "none",
  "intro_once_per_session": true,
  "layout_mode": "blocks",
  "custom_blocks": "[{\"type\":\"contact_info_bar\",\"props\":{\"phone\":\"\",\"email\":\"\",\"officeHours\":\"\",\"showPhone\":true,\"showEmail\":true,\"showOfficeHours\":true,\"tone\":\"emerald\",\"syncFromSettings\":true}},{\"type\":\"announcement_ticker\",\"props\":{\"badge\":\"ประกาศด่วน\",\"text\":\"\",\"linkText\":\"ดูประกาศทั้งหมด\",\"linkUrl\":\"/news\",\"tone\":\"emerald\"}},{\"type\":\"hero_banner\",\"props\":{\"variant\":\"fullscreen\",\"badge\":\"ยินดีต้อนรับสู่เว็บไซต์สถานศึกษา\",\"heading\":\"\",\"subheading\":\"\",\"ctaText\":\"ระบบบริการออนไลน์ (E-Service)\",\"ctaUrl\":\"/eservice\",\"secondaryCtaText\":\"ข่าวสารและกิจกรรม\",\"secondaryCtaUrl\":\"/news\",\"imageUrl\":\"/images/placeholder-news.svg\",\"overlayOpacity\":70}},{\"type\":\"quick_links_grid\",\"props\":{\"title\":\"\",\"subtitle\":\"\",\"columns\":4,\"items\":[{\"icon\":\"Sparkles\",\"color\":\"emerald\",\"title\":\"ข่าวสารและกิจกรรม\",\"description\":\"ติดตามข่าวประชาสัมพันธ์ล่าสุด\",\"url\":\"/news\"},{\"icon\":\"FileText\",\"color\":\"blue\",\"title\":\"เอกสารและประกาศ\",\"description\":\"คำสั่งและระเบียบการสำคัญ\",\"url\":\"/news\"},{\"icon\":\"Globe\",\"color\":\"amber\",\"title\":\"E-Service\",\"description\":\"ระบบบริการออนไลน์โรงเรียน\",\"url\":\"/eservice\"},{\"icon\":\"Phone\",\"color\":\"rose\",\"title\":\"ติดต่อเรา\",\"description\":\"ที่อยู่ เบอร์โทร และแผนที่\",\"url\":\"/contact\"}]}},{\"type\":\"e_services_grid\",\"props\":{\"badge\":\"ระบบสารสนเทศออนไลน์\",\"title\":\"บริการ E-Service\",\"subtitle\":\"ศูนย์รวมระบบสารสนเทศและบริการออนไลน์สำหรับนักเรียน ครู และผู้ปกครอง\",\"columns\":3,\"showFilter\":false,\"showSearch\":false,\"showImages\":false}},{\"type\":\"news_feed\",\"props\":{\"title\":\"ข่าวสารและกิจกรรมล่าสุด\",\"subtitle\":\"ติดตามความเคลื่อนไหวและกิจกรรมของสถานศึกษา\",\"category\":\"\",\"limit\":6,\"layout\":\"grid\",\"viewAllText\":\"ดูข่าวทั้งหมด\",\"viewAllUrl\":\"/news\"}},{\"type\":\"pride_showcase\",\"props\":{\"badge\":\"Pride & Awards\",\"title\":\"ผลงานและความภาคภูมิใจ\",\"category\":\"\",\"limit\":4,\"viewAllText\":\"ทั้งหมด\",\"viewAllUrl\":\"/news\"}},{\"type\":\"director_message\",\"props\":{\"badge\":\"สารจากผู้บริหาร\",\"quote\":\"\",\"name\":\"\",\"role\":\"\",\"photo\":\"\",\"ctaText\":\"ทำเนียบบุคลากร\",\"ctaUrl\":\"/pages/personnel\",\"syncFromSettings\":true}},{\"type\":\"school_map\",\"props\":{}}]"
}`
)

func defaultHomepageCustomBlocks(schoolName, badge, subheading, imageURL string) string {
	if strings.TrimSpace(imageURL) == "" {
		imageURL = "/images/placeholder-news.svg"
	}
	blocks := []map[string]any{
		{
			"type": "contact_info_bar",
			"props": map[string]any{
				"phone":            "",
				"email":            "",
				"officeHours":      "",
				"showPhone":        true,
				"showEmail":        true,
				"showOfficeHours":  true,
				"tone":             "emerald",
				"syncFromSettings": true,
			},
		},
		{
			"type": "announcement_ticker",
			"props": map[string]any{
				"badge":    "ประกาศด่วน",
				"text":     "",
				"linkText": "ดูประกาศทั้งหมด",
				"linkUrl":  "/news",
				"tone":     "emerald",
			},
		},
		{
			"type": "hero_banner",
			"props": map[string]any{
				"variant":          "fullscreen",
				"badge":            badge,
				"heading":          schoolName,
				"subheading":       subheading,
				"ctaText":          "เข้าสู่ระบบ E-Service",
				"ctaUrl":           "/eservice",
				"secondaryCtaText": "ข่าวสารและกิจกรรม",
				"secondaryCtaUrl":  "/news",
				"imageUrl":         imageURL,
				"overlayOpacity":   70,
			},
		},
		{
			"type": "quick_links_grid",
			"props": map[string]any{
				"title":    "",
				"subtitle": "",
				"columns":  4,
				"items": []map[string]any{
					{"icon": "Sparkles", "color": "emerald", "title": "ข่าวสารและกิจกรรม", "description": "ติดตามข่าวประชาสัมพันธ์ล่าสุด", "url": "/news"},
					{"icon": "FileText", "color": "blue", "title": "เอกสารและประกาศ", "description": "คำสั่งและระเบียบการสำคัญ", "url": "/news"},
					{"icon": "Globe", "color": "amber", "title": "E-Service", "description": "ระบบบริการออนไลน์โรงเรียน", "url": "/eservice"},
					{"icon": "Phone", "color": "rose", "title": "ติดต่อเรา", "description": "ที่อยู่ เบอร์โทร และแผนที่", "url": "/contact"},
				},
			},
		},
		{
			"type": "e_services_grid",
			"props": map[string]any{
				"badge":      "ระบบสารสนเทศออนไลน์",
				"title":      "บริการ E-Service",
				"subtitle":   "ศูนย์รวมระบบสารสนเทศและบริการออนไลน์สำหรับนักเรียน ครู และผู้ปกครอง",
				"columns":    3,
				"showFilter": false,
				"showSearch": false,
				"showImages": false,
			},
		},
		{
			"type": "news_feed",
			"props": map[string]any{
				"title":       "ข่าวสารและกิจกรรมล่าสุด",
				"subtitle":    "ติดตามความเคลื่อนไหวและกิจกรรมของสถานศึกษา",
				"category":    "",
				"limit":       6,
				"layout":      "grid",
				"viewAllText": "ดูข่าวทั้งหมด",
				"viewAllUrl":  "/news",
			},
		},
		{
			"type": "pride_showcase",
			"props": map[string]any{
				"badge":       "Pride & Awards",
				"title":       "ผลงานและความภาคภูมิใจ",
				"category":    "",
				"limit":       4,
				"viewAllText": "ทั้งหมด",
				"viewAllUrl":  "/news",
			},
		},
		{
			"type": "director_message",
			"props": map[string]any{
				"badge":            "สารจากผู้บริหาร",
				"quote":            "",
				"name":             "",
				"role":             "",
				"photo":            "",
				"ctaText":          "ทำเนียบบุคลากร",
				"ctaUrl":           "/pages/personnel",
				"syncFromSettings": true,
			},
		},
		{
			"type":  "school_map",
			"props": map[string]any{},
		},
	}
	b, err := json.Marshal(blocks)
	if err != nil {
		return "[]"
	}
	return string(b)
}

func sanitizeHomepageLayoutMode(mode string) string {
	switch strings.TrimSpace(mode) {
	case "blocks", "legacy":
		return strings.TrimSpace(mode)
	default:
		return ""
	}
}

func boolPtr(v bool) *bool {
	return &v
}

func applyHomepageConfigDefaults(cfg *models.HomepageConfig) {
	if cfg == nil {
		return
	}
	if cfg.ShowDocuments == nil {
		cfg.ShowDocuments = boolPtr(true)
	}
	if cfg.ShowPride == nil {
		cfg.ShowPride = boolPtr(true)
	}
	if cfg.ShowGallery == nil {
		cfg.ShowGallery = boolPtr(true)
	}
	if cfg.ShowLearningAreas == nil {
		cfg.ShowLearningAreas = boolPtr(true)
	}
	if cfg.ShowDirector == nil {
		cfg.ShowDirector = boolPtr(true)
	}
	if cfg.ShowCampusExplorer == nil {
		cfg.ShowCampusExplorer = boolPtr(false)
	}
	if cfg.ShowSpatialStory == nil {
		cfg.ShowSpatialStory = boolPtr(false)
	}
	if cfg.IntroOncePerSession == nil {
		cfg.IntroOncePerSession = boolPtr(true)
	}
	switch strings.TrimSpace(cfg.IntroAnimation) {
	case "curtain", "iris", "prism", "aurora", "origami", "kinetic":
		cfg.IntroAnimation = strings.TrimSpace(cfg.IntroAnimation)
	default:
		cfg.IntroAnimation = "none"
	}
	cfg.LayoutMode = sanitizeHomepageLayoutMode(cfg.LayoutMode)
	if strings.TrimSpace(cfg.CustomBlocks) == "" {
		cfg.CustomBlocks = "[]"
	}
	if cfg.Hero.ShowChips == nil {
		cfg.Hero.ShowChips = boolPtr(true)
	}
	if cfg.Hero.ShowEduEffects == nil {
		cfg.Hero.ShowEduEffects = boolPtr(true)
	}
	if strings.TrimSpace(cfg.Hero.Layout) == "" {
		cfg.Hero.Layout = "glass"
	}
	if cfg.Hero.AutoPlayMs <= 0 {
		cfg.Hero.AutoPlayMs = 5500
	}
	if cfg.Hero.OverlayOpacity == nil {
		defaultOpacity := 70
		cfg.Hero.OverlayOpacity = &defaultOpacity
	} else if *cfg.Hero.OverlayOpacity < 0 {
		zero := 0
		cfg.Hero.OverlayOpacity = &zero
	} else if *cfg.Hero.OverlayOpacity > 100 {
		full := 100
		cfg.Hero.OverlayOpacity = &full
	}
}

// GetHomepageConfig handles GET /api/v1/homepage
func GetHomepageConfig(w http.ResponseWriter, r *http.Request) {
	var setting models.Setting
	err := db.FromContext(r.Context()).Where("key = ?", "homepage_config").First(&setting).Error
	if err != nil || strings.TrimSpace(setting.Value) == "" {
		// Return default
		var defCfg models.HomepageConfig
		_ = json.Unmarshal([]byte(DefaultHomepageConfig), &defCfg)
		applyHomepageConfigDefaults(&defCfg)
		WriteJSON(w, http.StatusOK, defCfg)
		return
	}

	var cfg models.HomepageConfig
	if err := json.Unmarshal([]byte(setting.Value), &cfg); err != nil {
		var defCfg models.HomepageConfig
		_ = json.Unmarshal([]byte(DefaultHomepageConfig), &defCfg)
		applyHomepageConfigDefaults(&defCfg)
		WriteJSON(w, http.StatusOK, defCfg)
		return
	}

	applyHomepageConfigDefaults(&cfg)
	WriteJSON(w, http.StatusOK, cfg)
}

// UpdateHomepageConfig handles PUT /api/v1/homepage (Admin or Agent)
func UpdateHomepageConfig(w http.ResponseWriter, r *http.Request) {
	var req models.HomepageConfig
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload: "+err.Error())
		return
	}
	if req.Hero.OverlayOpacity != nil {
		if *req.Hero.OverlayOpacity < 0 {
			zero := 0
			req.Hero.OverlayOpacity = &zero
		} else if *req.Hero.OverlayOpacity > 100 {
			full := 100
			req.Hero.OverlayOpacity = &full
		}
	}
	switch strings.TrimSpace(req.IntroAnimation) {
	case "curtain", "iris", "prism", "aurora", "origami", "kinetic":
		req.IntroAnimation = strings.TrimSpace(req.IntroAnimation)
	default:
		req.IntroAnimation = "none"
	}
	req.LayoutMode = sanitizeHomepageLayoutMode(req.LayoutMode)
	if strings.TrimSpace(req.CustomBlocks) == "" {
		req.CustomBlocks = "[]"
	} else {
		var parsedBlocks []any
		if err := json.Unmarshal([]byte(req.CustomBlocks), &parsedBlocks); err != nil {
			WriteError(w, http.StatusBadRequest, "Invalid custom_blocks JSON array: "+err.Error())
			return
		}
	}

	dataBytes, err := json.Marshal(req)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to encode homepage config: "+err.Error())
		return
	}

	setting := models.Setting{
		Key:   "homepage_config",
		Value: string(dataBytes),
	}

	if err := db.FromContext(r.Context()).Save(&setting).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to save homepage config: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"message": "Homepage configuration updated successfully",
		"config":  req,
	})
}

// GetNavigationMenuInternal returns the current active navigation menu items
func GetNavigationMenuInternal() []models.MenuItem {
	return GetNavigationMenuInternalWithContext(context.Background())
}

// GetNavigationMenuInternalWithContext is the tenant-aware variant of GetNavigationMenuInternal.
func GetNavigationMenuInternalWithContext(ctx context.Context) []models.MenuItem {
	// 1. Check if there is an explicit nav_menu override
	var customMenuSetting models.Setting
	if err := db.FromContext(ctx).Where("key = ?", "nav_menu").First(&customMenuSetting).Error; err == nil && strings.TrimSpace(customMenuSetting.Value) != "" {
		var customItems []models.MenuItem
		if err := json.Unmarshal([]byte(customMenuSetting.Value), &customItems); err == nil && len(customItems) > 0 {
			// Auto-heal legacy or invalid data where ShowInMenu is missing/false for all items
			hasAnyVisible := false
			for i := range customItems {
				if customItems[i].ShowInMenu {
					hasAnyVisible = true
					break
				}
			}
			if !hasAnyVisible {
				for i := range customItems {
					customItems[i].ShowInMenu = true
					if i < 4 {
						customItems[i].ShowInBottomNav = true
					}
					for j := range customItems[i].Children {
						customItems[i].Children[j].ShowInMenu = true
					}
				}
			}
			return customItems
		}
	}

	// 2. Query published dynamic pages marked with show_in_menu = true OR show_in_bottom_nav = true
	var dynamicPages []models.Page
	_ = db.FromContext(ctx).Where("(show_in_menu = ? OR show_in_bottom_nav = ?) AND status = ?", true, true, "published").
		Order("menu_order ASC, id ASC").
		Find(&dynamicPages).Error

	return buildDefaultNavigationMenu(dynamicPages)
}

func buildDefaultNavigationMenu(dynamicPages []models.Page) []models.MenuItem {
	menu := []models.MenuItem{
		{
			ID:              "home",
			Title:           "หน้าแรก",
			Path:            "home",
			Type:            "route",
			Order:           10,
			ShowInMenu:      true,
			ShowInBottomNav: true,
			Icon:            "Home",
		},
		{
			ID:              "about",
			Title:           "เกี่ยวกับโรงเรียน",
			Path:            "about",
			Type:            "route",
			Order:           20,
			ShowInMenu:      true,
			ShowInBottomNav: true,
			Icon:            "Building2",
		},
		{
			ID:              "eservice",
			Title:           "ระบบ E-Service",
			Path:            "eservice",
			Type:            "route",
			Order:           30,
			ShowInMenu:      true,
			ShowInBottomNav: true,
			Icon:            "Sparkles",
		},
		{
			ID:              "news",
			Title:           "ข่าวและประกาศ",
			Path:            "news",
			Type:            "route",
			Order:           40,
			ShowInMenu:      true,
			ShowInBottomNav: true,
			Icon:            "Newspaper",
		},
		{
			ID:              "contact",
			Title:           "ติดต่อเรา",
			Path:            "contact",
			Type:            "route",
			Order:           50,
			ShowInMenu:      true,
			ShowInBottomNav: false,
			Icon:            "Phone",
		},
	}

	// Default metadata for built-in about sub-pages (only included if the page actually exists & is published in DB)
	defaultAboutChildMeta := map[string]struct {
		ID    string
		Title string
		Order int
	}{
		"history":    {ID: "about-history", Title: "ประวัติความเป็นมาและวิสัยทัศน์", Order: 1},
		"basic-info": {ID: "about-basic-info", Title: "ข้อมูลพื้นฐานโรงเรียน", Order: 2},
		"personnel":  {ID: "about-personnel", Title: "โครงสร้างและบุคลากร", Order: 3},
	}

	for _, p := range dynamicPages {
		title := p.MenuTitle
		if strings.TrimSpace(title) == "" {
			title = p.Title
		}

		item := models.MenuItem{
			ID:              "page-" + p.Slug,
			Title:           title,
			Path:            "/page/" + p.Slug,
			Type:            "page",
			Order:           p.MenuOrder,
			ShowInMenu:      p.ShowInMenu,
			ShowInBottomNav: p.ShowInBottomNav,
			Icon:            p.MenuIcon,
		}

		targetParent := p.MenuParent
		if meta, ok := defaultAboutChildMeta[p.Slug]; ok {
			if targetParent == "" {
				targetParent = "about"
			}
			if strings.TrimSpace(p.MenuTitle) == "" {
				item.Title = meta.Title
			}
			if item.Order == 0 {
				item.Order = meta.Order
			}
			item.ID = meta.ID
		}

		// Check if it belongs to a parent (e.g. "about" or "eservice")
		parentMatched := false
		if targetParent != "" {
			for i := range menu {
				if menu[i].ID == targetParent {
					exists := false
					for j := range menu[i].Children {
						if menu[i].Children[j].Path == item.Path {
							if strings.TrimSpace(p.MenuTitle) != "" {
								menu[i].Children[j].Title = p.MenuTitle
							}
							if p.MenuOrder > 0 {
								menu[i].Children[j].Order = p.MenuOrder
							}
							if p.MenuIcon != "" {
								menu[i].Children[j].Icon = p.MenuIcon
							}
							menu[i].Children[j].ShowInMenu = p.ShowInMenu
							menu[i].Children[j].ShowInBottomNav = p.ShowInBottomNav
							exists = true
							break
						}
					}
					if !exists {
						menu[i].Children = append(menu[i].Children, item)
					}
					parentMatched = true
					break
				}
			}
		}

		// If no parent matched, append as top-level menu item before contact
		if !parentMatched {
			// Insert before contact (order around 45)
			if item.Order == 0 {
				item.Order = 35
			}
			menu = append(menu, item)
		}
	}

	for i := range menu {
		if len(menu[i].Children) > 1 {
			sort.SliceStable(menu[i].Children, func(a, b int) bool {
				return menu[i].Children[a].Order < menu[i].Children[b].Order
			})
		}
	}

	return menu
}

// SaveNavigationMenuInternal saves custom menu items to the database
func SaveNavigationMenuInternal(items []models.MenuItem) error {
	return SaveNavigationMenuInternalWithContext(context.Background(), items)
}

// SaveNavigationMenuInternalWithContext is the tenant-aware variant of SaveNavigationMenuInternal.
func SaveNavigationMenuInternalWithContext(ctx context.Context, items []models.MenuItem) error {
	b, err := json.Marshal(items)
	if err != nil {
		return err
	}

	setting := models.Setting{
		Key:   "nav_menu",
		Value: string(b),
	}

	return db.FromContext(ctx).Save(&setting).Error
}

// GetNavigationMenu handles GET /api/v1/menu
// Combines base site pages with dynamic pages marked show_in_menu=true
func GetNavigationMenu(w http.ResponseWriter, r *http.Request) {
	menu := GetNavigationMenuInternalWithContext(r.Context())
	WriteJSON(w, http.StatusOK, menu)
}

// UpdateNavigationMenu handles PUT /api/v1/menu (Admin or Agent)
func UpdateNavigationMenu(w http.ResponseWriter, r *http.Request) {
	var items []models.MenuItem
	if err := json.NewDecoder(r.Body).Decode(&items); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload: "+err.Error())
		return
	}

	if err := SaveNavigationMenuInternalWithContext(r.Context(), items); err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to save navigation menu: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"message": "Navigation menu updated successfully",
		"menu":    items,
	})
}

// ResetNavigationMenu handles POST /api/v1/menu/reset (Clears custom menu override)
func ResetNavigationMenu(w http.ResponseWriter, r *http.Request) {
	_ = db.FromContext(r.Context()).Where("key = ?", "nav_menu").Delete(&models.Setting{})
	WriteJSON(w, http.StatusOK, map[string]any{
		"message": "Navigation menu reset to dynamic default",
	})
}

// Helper function to fetch or update homepage config directly
func SaveHomepageConfigInternal(cfg models.HomepageConfig) error {
	return SaveHomepageConfigInternalWithContext(context.Background(), cfg)
}

func SaveHomepageConfigInternalWithContext(ctx context.Context, cfg models.HomepageConfig) error {
	b, err := json.Marshal(cfg)
	if err != nil {
		return err
	}
	return db.FromContext(ctx).Save(&models.Setting{
		Key:   "homepage_config",
		Value: string(b),
	}).Error
}

func GetHomepageConfigInternal() models.HomepageConfig {
	return GetHomepageConfigInternalWithContext(context.Background())
}

func GetHomepageConfigInternalWithContext(ctx context.Context) models.HomepageConfig {
	var s models.Setting
	if err := db.FromContext(ctx).Where("key = ?", "homepage_config").First(&s).Error; err == nil && strings.TrimSpace(s.Value) != "" {
		var cfg models.HomepageConfig
		if err := json.Unmarshal([]byte(s.Value), &cfg); err == nil {
			applyHomepageConfigDefaults(&cfg)
			return cfg
		}
	}
	var defCfg models.HomepageConfig
	_ = json.Unmarshal([]byte(DefaultHomepageConfig), &defCfg)
	applyHomepageConfigDefaults(&defCfg)
	return defCfg
}
