package handlers

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"school-cms/db"
	"school-cms/models"
	"strings"
	"time"

	"gorm.io/gorm"
)

const BackupSchemaVersion = "1.0"

// allowedBackupSettingKeys defines the exact allowlist of non-sensitive setting keys permitted
// in backup export/import bundles. Secrets like jwt_secret, setup_completed, admin_password,
// and agent_key are strictly excluded.
func allowedBackupSettingKeys() map[string]bool {
	allowed := make(map[string]bool, len(siteSettingKeys)+2)
	for _, k := range siteSettingKeys {
		// Never export/import legacy school_area alongside school_subtitle? Keeping it harmlessly is fine,
		// but skip it if desired; keeping siteSettingKeys strictly matches SiteSettings fields.
		allowed[k] = true
	}
	allowed["homepage_config"] = true
	allowed["nav_menu"] = true
	return allowed
}

func validateBackupSettings(settings map[string]string) error {
	allowed := allowedBackupSettingKeys()
	jsonKeys := map[string]bool{
		"social_links_json":   true,
		"e_services_json":     true,
		"personnel_json":      true,
		"school_profile_json": true,
		"homepage_config":     true,
		"nav_menu":            true,
	}

	for key, rawVal := range settings {
		if !allowed[key] {
			continue
		}
		val := strings.TrimSpace(rawVal)
		if val == "" {
			continue
		}
		switch key {
		case "site_template":
			if !IsValidSiteTemplate(val) {
				return ErrValidation{Message: fmt.Sprintf("Invalid site_template '%s' in backup", rawVal)}
			}
		case "theme_preset":
			if !IsValidThemePreset(val) {
				return ErrValidation{Message: fmt.Sprintf("Invalid theme_preset '%s' in backup", rawVal)}
			}
		case "theme_primary_color", "theme_secondary_color":
			if !IsValidHexColor(val) {
				return ErrValidation{Message: fmt.Sprintf("Invalid hex color in '%s': '%s'", key, rawVal)}
			}
		default:
			if jsonKeys[key] && !json.Valid([]byte(val)) {
				return ErrValidation{Message: fmt.Sprintf("Invalid JSON in setting '%s'", key)}
			}
		}
	}
	return nil
}

// ExportSchoolBackup handles GET /api/v1/admin/backup/export (Admin role only).
func ExportSchoolBackup(w http.ResponseWriter, r *http.Request) {
	requester := GetAuthenticatedUser(r)
	if requester == nil || requester.Role != "admin" {
		WriteError(w, http.StatusForbidden, "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น")
		return
	}

	allowed := allowedBackupSettingKeys()
	keys := make([]string, 0, len(allowed))
	for k := range allowed {
		keys = append(keys, k)
	}

	var rows []models.Setting
	if err := db.FromContext(r.Context()).Where("key IN ?", keys).Find(&rows).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to export settings: "+err.Error())
		return
	}
	settingsMap := make(map[string]string, len(rows))
	for _, s := range rows {
		if allowed[s.Key] {
			settingsMap[s.Key] = s.Value
		}
	}

	var categories []models.Category
	if err := db.FromContext(r.Context()).Order("id ASC").Find(&categories).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to export categories: "+err.Error())
		return
	}

	var pages []models.Page
	if err := db.FromContext(r.Context()).Order("id ASC").Find(&pages).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to export pages: "+err.Error())
		return
	}

	var posts []models.Post
	if err := db.FromContext(r.Context()).Order("id ASC").Find(&posts).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to export posts: "+err.Error())
		return
	}

	bundle := models.SchoolBackupBundle{
		SchemaVersion: BackupSchemaVersion,
		ExportedAt:    time.Now().Format(time.RFC3339),
		SchoolName:    GetSiteSettingsInternalWithContext(r.Context()).SchoolName,
		Settings:      settingsMap,
		Categories:    categories,
		Pages:         pages,
		Posts:         posts,
	}

	filename := fmt.Sprintf("school-cms-backup-%s.json", time.Now().Format("20060102-150405"))
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, filename))
	w.WriteHeader(http.StatusOK)

	enc := json.NewEncoder(w)
	enc.SetIndent("", "  ")
	_ = enc.Encode(bundle)
}

// ImportSchoolBackup handles POST /api/v1/admin/backup/import?mode=merge|replace (Admin role only).
func ImportSchoolBackup(w http.ResponseWriter, r *http.Request) {
	requester := GetAuthenticatedUser(r)
	if requester == nil || requester.Role != "admin" {
		WriteError(w, http.StatusForbidden, "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น")
		return
	}

	mode := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("mode")))
	if mode == "" {
		mode = "merge"
	}
	if mode != "merge" && mode != "replace" {
		WriteError(w, http.StatusBadRequest, "พารามิเตอร์ mode ต้องเป็น 'merge' หรือ 'replace'")
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 20<<20) // 20MB limit
	var bundle models.SchoolBackupBundle
	if err := json.NewDecoder(r.Body).Decode(&bundle); err != nil {
		WriteError(w, http.StatusBadRequest, "ไฟล์สำรองไม่ถูกต้องหรือไม่สามารถอ่าน JSON ได้: "+err.Error())
		return
	}

	if strings.TrimSpace(bundle.SchemaVersion) != BackupSchemaVersion {
		WriteError(w, http.StatusBadRequest, fmt.Sprintf("ไม่รองรับเวอร์ชันไฟล์สำรอง '%s' (รองรับเวอร์ชัน %s)", bundle.SchemaVersion, BackupSchemaVersion))
		return
	}

	if err := validateBackupSettings(bundle.Settings); err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	allowed := allowedBackupSettingKeys()
	counts := models.BackupImportCounts{}

	err := db.FromContext(r.Context()).Transaction(func(tx *gorm.DB) error {
		// 1. Settings (strictly filtered through allowlist)
		for key, rawVal := range bundle.Settings {
			if !allowed[key] {
				continue
			}
			val := strings.TrimSpace(rawVal)
			if (key == "theme_preset" || key == "site_template") && val != "" {
				val = strings.ToLower(val)
			}
			if (key == "theme_primary_color" || key == "theme_secondary_color") && val != "" {
				val = strings.ToUpper(val)
			}
			if err := tx.Save(&models.Setting{Key: key, Value: val}).Error; err != nil {
				return err
			}
			counts.Settings++
		}

		// 2. Categories (upsert by slug or name)
		for _, cat := range bundle.Categories {
			slug := strings.TrimSpace(cat.Slug)
			name := strings.TrimSpace(cat.Name)
			if slug == "" || name == "" {
				continue
			}
			var existing models.Category
			err := tx.Where("slug = ? OR name = ?", slug, name).First(&existing).Error
			if err == nil {
				existing.Name = name
				existing.Slug = slug
				if err := tx.Save(&existing).Error; err != nil {
					return err
				}
			} else if errors.Is(err, gorm.ErrRecordNotFound) {
				newCat := models.Category{Name: name, Slug: slug}
				if err := tx.Create(&newCat).Error; err != nil {
					return err
				}
			} else {
				return err
			}
			counts.Categories++
		}

		// 3. Pages
		if mode == "replace" && bundle.Pages != nil {
			if err := tx.Where("1 = 1").Delete(&models.Page{}).Error; err != nil {
				return err
			}
		}
		for _, p := range bundle.Pages {
			slug := strings.TrimSpace(p.Slug)
			title := strings.TrimSpace(p.Title)
			if slug == "" || title == "" {
				continue
			}
			var existing models.Page
			err := tx.Where("slug = ?", slug).First(&existing).Error
			if err == nil {
				existing.Title = title
				existing.LayoutType = p.LayoutType
				existing.LayoutData = p.LayoutData
				existing.Content = p.Content
				existing.Status = p.Status
				existing.ShowInMenu = p.ShowInMenu
				existing.MenuTitle = p.MenuTitle
				existing.MenuOrder = p.MenuOrder
				existing.MenuParent = p.MenuParent
				existing.ShowInBottomNav = p.ShowInBottomNav
				existing.MenuIcon = p.MenuIcon
				if err := tx.Save(&existing).Error; err != nil {
					return err
				}
			} else if errors.Is(err, gorm.ErrRecordNotFound) {
				newPage := models.Page{
					Title:           title,
					Slug:            slug,
					LayoutType:      p.LayoutType,
					LayoutData:      p.LayoutData,
					Content:         p.Content,
					Status:          p.Status,
					ShowInMenu:      p.ShowInMenu,
					MenuTitle:       p.MenuTitle,
					MenuOrder:       p.MenuOrder,
					MenuParent:      p.MenuParent,
					ShowInBottomNav: p.ShowInBottomNav,
					MenuIcon:        p.MenuIcon,
					CreatedByAgent:  p.CreatedByAgent,
					AgentName:       p.AgentName,
				}
				if err := tx.Create(&newPage).Error; err != nil {
					return err
				}
			} else {
				return err
			}
			counts.Pages++
		}

		// 4. Posts
		if mode == "replace" && bundle.Posts != nil {
			if err := tx.Where("1 = 1").Delete(&models.Post{}).Error; err != nil {
				return err
			}
		}
		for _, post := range bundle.Posts {
			slug := strings.TrimSpace(post.Slug)
			title := strings.TrimSpace(post.Title)
			if slug == "" || title == "" {
				continue
			}
			var existing models.Post
			err := tx.Where("slug = ?", slug).First(&existing).Error
			if err == nil {
				existing.Title = title
				existing.Category = post.Category
				existing.Summary = post.Summary
				existing.Content = post.Content
				existing.ImageURL = post.ImageURL
				existing.Author = post.Author
				existing.Status = post.Status
				existing.SourceURL = post.SourceURL
				if err := tx.Save(&existing).Error; err != nil {
					return err
				}
			} else if errors.Is(err, gorm.ErrRecordNotFound) {
				newPost := models.Post{
					Title:          title,
					Slug:           slug,
					Category:       post.Category,
					Summary:        post.Summary,
					Content:        post.Content,
					ImageURL:       post.ImageURL,
					SourceURL:      post.SourceURL,
					IdempotencyKey: post.IdempotencyKey,
					Author:         post.Author,
					CreatedByAgent: post.CreatedByAgent,
					AgentName:      post.AgentName,
					Status:         post.Status,
					Views:          post.Views,
				}
				if err := tx.Create(&newPost).Error; err != nil {
					return err
				}
			} else {
				return err
			}
			counts.Posts++
		}

		return nil
	})

	if err != nil {
		WriteError(w, http.StatusInternalServerError, "นำเข้าข้อมูลสำรองไม่สำเร็จ: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"message":  "นำเข้าข้อมูลสำรองสำเร็จแล้ว",
		"mode":     mode,
		"imported": counts,
		"settings": GetSiteSettingsInternalWithContext(r.Context()),
	})
}
