package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"school-cms/db"
	"school-cms/models"
	"strings"
)

const (
	DefaultSchoolName          = "โรงเรียนตัวอย่าง"
	DefaultSchoolNameEn        = "Sample School"
	DefaultSchoolShortName     = ""
	DefaultSchoolSubtitle      = "ระบบบริหารจัดการเว็บไซต์สถานศึกษา"
	DefaultLogoURL             = "/images/placeholder-logo.svg"
	DefaultFaviconURL          = "/images/placeholder-logo.svg"
	DefaultSiteTemplate        = "modern-glass"
	DefaultThemePreset         = "emerald"
	DefaultThemePrimaryColor   = "#059669"
	DefaultThemeSecondaryColor = "#0D9488"
	DefaultSchoolOfficeHours   = "จันทร์ – ศุกร์: 08:30 – 16:30 น."
	DefaultSeoTitle            = "School CMS – ระบบบริหารจัดการเว็บไซต์สถานศึกษา"
	DefaultSeoDescription      = "เว็บไซต์ประชาสัมพันธ์ข่าวสาร กิจกรรม และบริการสารสนเทศออนไลน์ของสถานศึกษา"
	DefaultSeoKeywords         = "โรงเรียน, สถานศึกษา, ข่าวสารการศึกษา, E-Service"
	DefaultOgDefaultImage      = "/images/placeholder-news.svg"
)

// ErrValidation signals a 400 Bad Request validation failure.
type ErrValidation struct {
	Message string
}

func (e ErrValidation) Error() string {
	return e.Message
}

var siteSettingKeys = []string{
	// Identity
	"school_name",
	"school_name_en",
	"school_short_name",
	"school_subtitle",
	"school_area", // legacy fallback for school_subtitle only when school_subtitle is absent
	"school_subtitle_short",
	"school_motto",
	"school_vision",
	"logo_url",
	"favicon_url",
	// Theme & Branding
	"site_template",
	"theme_preset",
	"theme_primary_color",
	"theme_secondary_color",
	// Contact & Location
	"school_address",
	"school_address_note",
	"school_phone",
	"school_email",
	"school_website",
	"school_office_hours",
	"school_map_query",
	"school_directions",
	"school_campus_label",
	"social_links_json",
	// Structured School Data
	"e_services_json",
	"personnel_json",
	"school_profile_json",
	// SEO
	"seo_title",
	"seo_description",
	"seo_keywords",
	"og_default_image",
	"google_site_verification",
}

// GetSiteSettingsInternal retrieves current site identity, theme, contact, and SEO settings with fallback to generic defaults.
// GetSiteSettingsInternal fetches site settings from DB with defaults.
func GetSiteSettingsInternal() models.SiteSettings {
	return GetSiteSettingsInternalWithContext(context.Background())
}

// GetSiteSettingsInternalWithContext is the tenant-aware variant of GetSiteSettingsInternal.
func GetSiteSettingsInternalWithContext(ctx context.Context) models.SiteSettings {
	cfg := models.SiteSettings{
		SchoolName:             DefaultSchoolName,
		SchoolNameEn:           DefaultSchoolNameEn,
		SchoolShortName:        DefaultSchoolShortName,
		SchoolSubtitle:         DefaultSchoolSubtitle,
		LogoURL:                DefaultLogoURL,
		FaviconURL:             DefaultFaviconURL,
		SiteTemplate:           DefaultSiteTemplate,
		ThemePreset:            DefaultThemePreset,
		ThemePrimaryColor:      DefaultThemePrimaryColor,
		ThemeSecondaryColor:    DefaultThemeSecondaryColor,
		SchoolOfficeHours:      DefaultSchoolOfficeHours,
		SeoTitle:               DefaultSeoTitle,
		SeoDescription:         DefaultSeoDescription,
		SeoKeywords:            DefaultSeoKeywords,
		OgDefaultImage:         DefaultOgDefaultImage,
		GoogleSiteVerification: "",
	}

	database := db.FromContext(ctx)
	if database == nil {
		return cfg
	}

	var settings []models.Setting
	if err := database.Where("key IN ?", siteSettingKeys).Find(&settings).Error; err != nil {
		return cfg
	}

	byKey := make(map[string]string, len(settings))
	hasKey := make(map[string]bool, len(settings))
	for _, s := range settings {
		byKey[s.Key] = strings.TrimSpace(s.Value)
		hasKey[s.Key] = true
	}

	// Core non-empty fallback fields
	if val := byKey["school_name"]; val != "" {
		cfg.SchoolName = val
	}
	if val := byKey["school_name_en"]; val != "" {
		cfg.SchoolNameEn = val
	}
	if hasKey["school_subtitle"] && byKey["school_subtitle"] != "" {
		cfg.SchoolSubtitle = byKey["school_subtitle"]
	} else if !hasKey["school_subtitle"] && byKey["school_area"] != "" {
		cfg.SchoolSubtitle = byKey["school_area"]
	}
	if val := byKey["logo_url"]; val != "" {
		cfg.LogoURL = val
	}
	if val := byKey["favicon_url"]; val != "" {
		cfg.FaviconURL = val
	}
	if val := byKey["site_template"]; val != "" && IsValidSiteTemplate(val) {
		cfg.SiteTemplate = strings.ToLower(val)
	}
	if val := byKey["theme_preset"]; val != "" && IsValidThemePreset(val) {
		cfg.ThemePreset = strings.ToLower(val)
	}
	if val := byKey["theme_primary_color"]; val != "" && IsValidHexColor(val) {
		cfg.ThemePrimaryColor = strings.ToUpper(val)
	}
	if val := byKey["theme_secondary_color"]; val != "" && IsValidHexColor(val) {
		cfg.ThemeSecondaryColor = strings.ToUpper(val)
	}
	if hasKey["school_office_hours"] {
		cfg.SchoolOfficeHours = byKey["school_office_hours"]
	}

	// Optional clearable fields (empty string is a valid saved value)
	if hasKey["school_short_name"] {
		cfg.SchoolShortName = byKey["school_short_name"]
	}
	if hasKey["school_subtitle_short"] {
		cfg.SchoolSubtitleShort = byKey["school_subtitle_short"]
	}
	if hasKey["school_motto"] {
		cfg.SchoolMotto = byKey["school_motto"]
	}
	if hasKey["school_vision"] {
		cfg.SchoolVision = byKey["school_vision"]
	}
	if hasKey["school_address"] {
		cfg.SchoolAddress = byKey["school_address"]
	}
	if hasKey["school_address_note"] {
		cfg.SchoolAddressNote = byKey["school_address_note"]
	}
	if hasKey["school_phone"] {
		cfg.SchoolPhone = byKey["school_phone"]
	}
	if hasKey["school_email"] {
		cfg.SchoolEmail = byKey["school_email"]
	}
	if hasKey["school_website"] {
		cfg.SchoolWebsite = byKey["school_website"]
	}
	if hasKey["school_map_query"] {
		cfg.SchoolMapQuery = byKey["school_map_query"]
	}
	if hasKey["school_directions"] {
		cfg.SchoolDirections = byKey["school_directions"]
	}
	if hasKey["school_campus_label"] {
		cfg.SchoolCampusLabel = byKey["school_campus_label"]
	}
	if hasKey["social_links_json"] {
		cfg.SocialLinksJSON = byKey["social_links_json"]
	}
	if hasKey["e_services_json"] {
		cfg.EServicesJSON = byKey["e_services_json"]
	}
	if hasKey["personnel_json"] {
		cfg.PersonnelJSON = byKey["personnel_json"]
	}
	if hasKey["school_profile_json"] {
		cfg.SchoolProfileJSON = byKey["school_profile_json"]
	}

	// SEO fields (keep non-empty fallback for title/desc/keywords/og image)
	if val := byKey["seo_title"]; val != "" {
		cfg.SeoTitle = val
	}
	if val := byKey["seo_description"]; val != "" {
		cfg.SeoDescription = val
	}
	if val := byKey["seo_keywords"]; val != "" {
		cfg.SeoKeywords = val
	}
	if val := byKey["og_default_image"]; val != "" {
		cfg.OgDefaultImage = val
	}
	if hasKey["google_site_verification"] {
		cfg.GoogleSiteVerification = byKey["google_site_verification"]
	}

	return cfg
}

func validateUpdateSiteSettingsRequest(req models.UpdateSiteSettingsRequest) error {
	if req.SiteTemplate != nil {
		trimmed := strings.ToLower(strings.TrimSpace(*req.SiteTemplate))
		if trimmed != "" && !IsValidSiteTemplate(trimmed) {
			return ErrValidation{Message: fmt.Sprintf("Invalid site_template '%s'", *req.SiteTemplate)}
		}
	}
	if req.ThemePreset != nil {
		trimmed := strings.ToLower(strings.TrimSpace(*req.ThemePreset))
		if trimmed != "" && !IsValidThemePreset(trimmed) {
			return ErrValidation{Message: fmt.Sprintf("Invalid theme_preset '%s'", *req.ThemePreset)}
		}
	}
	if req.ThemePrimaryColor != nil {
		trimmed := strings.TrimSpace(*req.ThemePrimaryColor)
		if trimmed != "" && !IsValidHexColor(trimmed) {
			return ErrValidation{Message: fmt.Sprintf("Invalid theme_primary_color '%s': must be #RRGGBB", *req.ThemePrimaryColor)}
		}
	}
	if req.ThemeSecondaryColor != nil {
		trimmed := strings.TrimSpace(*req.ThemeSecondaryColor)
		if trimmed != "" && !IsValidHexColor(trimmed) {
			return ErrValidation{Message: fmt.Sprintf("Invalid theme_secondary_color '%s': must be #RRGGBB", *req.ThemeSecondaryColor)}
		}
	}

	jsonFields := map[string]*string{
		"social_links_json":   req.SocialLinksJSON,
		"e_services_json":     req.EServicesJSON,
		"personnel_json":      req.PersonnelJSON,
		"school_profile_json": req.SchoolProfileJSON,
	}
	for name, ptr := range jsonFields {
		if ptr != nil {
			trimmed := strings.TrimSpace(*ptr)
			if trimmed != "" && !json.Valid([]byte(trimmed)) {
				return ErrValidation{Message: fmt.Sprintf("Invalid JSON in field '%s'", name)}
			}
		}
	}

	return nil
}

// SaveSiteSettingsInternal validates and saves site settings keys into the settings table.
// SaveSiteSettingsInternal validates and persists site settings.
func SaveSiteSettingsInternal(req models.UpdateSiteSettingsRequest) (models.SiteSettings, error) {
	return SaveSiteSettingsInternalWithContext(context.Background(), req)
}

// SaveSiteSettingsInternalWithContext is the tenant-aware variant of SaveSiteSettingsInternal.
func SaveSiteSettingsInternalWithContext(ctx context.Context, req models.UpdateSiteSettingsRequest) (models.SiteSettings, error) {
	if err := validateUpdateSiteSettingsRequest(req); err != nil {
		return GetSiteSettingsInternal(), err
	}

	pairs := map[string]*string{
		// Identity
		"school_name":           req.SchoolName,
		"school_name_en":        req.SchoolNameEn,
		"school_short_name":     req.SchoolShortName,
		"school_subtitle":       req.SchoolSubtitle,
		"school_subtitle_short": req.SchoolSubtitleShort,
		"school_motto":          req.SchoolMotto,
		"school_vision":         req.SchoolVision,
		"logo_url":              req.LogoURL,
		"favicon_url":           req.FaviconURL,
		// Theme & Branding
		"site_template":         req.SiteTemplate,
		"theme_preset":          req.ThemePreset,
		"theme_primary_color":   req.ThemePrimaryColor,
		"theme_secondary_color": req.ThemeSecondaryColor,
		// Contact & Location
		"school_address":      req.SchoolAddress,
		"school_address_note": req.SchoolAddressNote,
		"school_phone":        req.SchoolPhone,
		"school_email":        req.SchoolEmail,
		"school_website":      req.SchoolWebsite,
		"school_office_hours": req.SchoolOfficeHours,
		"school_map_query":    req.SchoolMapQuery,
		"school_directions":   req.SchoolDirections,
		"school_campus_label": req.SchoolCampusLabel,
		"social_links_json":   req.SocialLinksJSON,
		// Structured School Data
		"e_services_json":     req.EServicesJSON,
		"personnel_json":      req.PersonnelJSON,
		"school_profile_json": req.SchoolProfileJSON,
		// SEO
		"seo_title":                req.SeoTitle,
		"seo_description":          req.SeoDescription,
		"seo_keywords":             req.SeoKeywords,
		"og_default_image":         req.OgDefaultImage,
		"google_site_verification": req.GoogleSiteVerification,
	}

	for key, valPtr := range pairs {
		if valPtr != nil {
			trimmed := strings.TrimSpace(*valPtr)
			if (key == "theme_preset" || key == "site_template") && trimmed != "" {
				trimmed = strings.ToLower(trimmed)
			}
			if (key == "theme_primary_color" || key == "theme_secondary_color") && trimmed != "" {
				trimmed = strings.ToUpper(trimmed)
			}
			setting := models.Setting{
				Key:   key,
				Value: trimmed,
			}
			if err := db.FromContext(ctx).Save(&setting).Error; err != nil {
				return GetSiteSettingsInternalWithContext(ctx), err
			}
		}
	}

	return GetSiteSettingsInternalWithContext(ctx), nil
}

// GetSiteSettings handles GET /api/v1/settings
func GetSiteSettings(w http.ResponseWriter, r *http.Request) {
	settings := GetSiteSettingsInternalWithContext(r.Context())
	WriteJSON(w, http.StatusOK, settings)
}

// UpdateSiteSettings handles PUT /api/v1/settings (Admin or Agent)
func UpdateSiteSettings(w http.ResponseWriter, r *http.Request) {
	var req models.UpdateSiteSettingsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload: "+err.Error())
		return
	}

	updated, err := SaveSiteSettingsInternalWithContext(r.Context(), req)
	if err != nil {
		var valErr ErrValidation
		if errors.As(err, &valErr) {
			WriteError(w, http.StatusBadRequest, valErr.Message)
			return
		}
		WriteError(w, http.StatusInternalServerError, "Failed to save settings: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"message":  "Site settings updated successfully",
		"settings": updated,
	})
}
