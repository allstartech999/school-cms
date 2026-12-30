package models

import (
	"context"
	"time"
)

type agentKeyContextKey struct{}

// WithAgentKey attaches the authenticated AgentKey to the context.
func WithAgentKey(ctx context.Context, key *AgentKey) context.Context {
	return context.WithValue(ctx, agentKeyContextKey{}, key)
}

// AgentKeyFromContext retrieves the authenticated AgentKey from context, if any.
func AgentKeyFromContext(ctx context.Context) *AgentKey {
	if ctx == nil {
		return nil
	}
	if key, ok := ctx.Value(agentKeyContextKey{}).(*AgentKey); ok {
		return key
	}
	return nil
}

type Post struct {
	ID             uint      `gorm:"primaryKey" json:"id"`
	Title          string    `gorm:"not null" json:"title"`
	Slug           string    `gorm:"uniqueIndex;not null" json:"slug"`
	Category       string    `gorm:"default:'ทั่วไป'" json:"category"`
	Summary        string    `json:"summary"`
	LayoutType     string    `gorm:"default:'standard'" json:"layout_type"` // 'standard', 'blocks'
	LayoutData     string    `gorm:"type:text" json:"layout_data"`          // JSON Array of blocks
	Content        string    `gorm:"not null" json:"content"`
	ImageURL       string    `json:"image_url"`
	SourceURL      string    `gorm:"index" json:"source_url,omitempty"`
	IdempotencyKey string    `gorm:"index" json:"idempotency_key,omitempty"`
	Author         string    `gorm:"default:'โรงเรียน'" json:"author"`
	CreatedByAgent bool      `gorm:"default:false" json:"created_by_agent"`
	AgentName      string    `json:"agent_name,omitempty"`
	Status         string    `gorm:"default:'published'" json:"status"` // 'published', 'draft'
	Views          int64     `gorm:"default:0" json:"views"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type Category struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"uniqueIndex;not null" json:"name"`
	Slug      string    `gorm:"uniqueIndex;not null" json:"slug"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type CategoryResponse struct {
	ID         uint      `json:"id"`
	Name       string    `json:"name"`
	Slug       string    `json:"slug"`
	PostsCount int64     `json:"posts_count"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type Page struct {
	ID             uint      `gorm:"primaryKey" json:"id"`
	Title          string    `gorm:"not null" json:"title"`
	Slug           string    `gorm:"uniqueIndex;not null" json:"slug"`
	LayoutType     string    `gorm:"default:'blocks'" json:"layout_type"` // 'standard', 'blocks'
	LayoutData     string    `gorm:"type:text" json:"layout_data"`       // JSON Array of blocks
	Content        string    `gorm:"not null" json:"content"`            // fallback/searchable text
	Status         string    `gorm:"default:'published'" json:"status"`
	ShowInMenu      bool      `gorm:"default:false" json:"show_in_menu"`
	MenuTitle       string    `json:"menu_title"`                         // Label shown on navbar
	MenuOrder       int       `gorm:"default:0" json:"menu_order"`        // Sorting order
	MenuParent      string    `json:"menu_parent"`                        // Parent dropdown grouping (optional)
	ShowInBottomNav bool      `gorm:"default:false" json:"show_in_bottom_nav"`
	MenuIcon        string    `json:"menu_icon"`
	CreatedByAgent  bool      `gorm:"default:false" json:"created_by_agent"`
	AgentName       string    `json:"agent_name,omitempty"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type Media struct {
	ID             uint      `gorm:"primaryKey" json:"id"`
	Filename       string    `gorm:"not null" json:"filename"`
	OriginalName   string    `json:"original_name"`
	URL            string    `gorm:"not null" json:"url"`
	MimeType       string    `json:"mime_type"`
	SizeBytes      int64     `json:"size_bytes"`
	AltText        string    `json:"alt_text"`
	CreatedByAgent bool      `gorm:"default:false" json:"created_by_agent"`
	AgentName      string    `json:"agent_name,omitempty"`
	CreatedAt      time.Time `json:"created_at"`
}

type Setting struct {
	Key   string `gorm:"primaryKey" json:"key"`
	Value string `gorm:"not null" json:"value"`
}

type Extension struct {
	ID           string    `gorm:"primaryKey" json:"id"` // e.g. "storage-local", "storage-r2", "storage-s3"
	Name         string    `gorm:"not null" json:"name"`
	Category     string    `gorm:"not null;default:'storage'" json:"category"` // "storage", "analytics", "seo", "utility"
	Description  string    `json:"description"`
	Version      string    `json:"version"`
	Author       string    `json:"author"`
	Icon         string    `json:"icon"` // icon name e.g. "HardDrive", "Cloud", "Server"
	Installed    bool      `gorm:"default:false" json:"installed"`
	Enabled      bool      `gorm:"default:false" json:"enabled"`
	Config       string    `gorm:"type:text" json:"config"`        // JSON string of config key-values
	ConfigSchema string    `gorm:"type:text" json:"config_schema"` // JSON string of field definitions
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type ExtensionCatalogItem struct {
	ID              string                 `json:"id"`
	Name            string                 `json:"name"`
	Category        string                 `json:"category"`
	Description     string                 `json:"description"`
	Version         string                 `json:"version"`
	Author          string                 `json:"author"`
	Icon            string                 `json:"icon"`
	Installed       bool                   `json:"installed"`
	Enabled         bool                   `json:"enabled"`
	IsActiveStorage bool                   `json:"is_active_storage"`
	Config          map[string]interface{} `json:"config"`
	ConfigSchema    []ExtensionFieldSchema `json:"config_schema"`
	CreatedAt       *time.Time             `json:"created_at,omitempty"`
	UpdatedAt       *time.Time             `json:"updated_at,omitempty"`
}

type ExtensionFieldSchema struct {
	Key         string   `json:"key"`
	Label       string   `json:"label"`
	Type        string   `json:"type"` // "text", "password", "number", "select", "textarea", "boolean"
	Placeholder string   `json:"placeholder,omitempty"`
	Description string   `json:"description,omitempty"`
	Required    bool     `json:"required"`
	Default     string   `json:"default,omitempty"`
	Options     []string `json:"options,omitempty"`
}

type ExtensionInstallRequest struct {
	ID           string                 `json:"id"`
	Name         string                 `json:"name,omitempty"`
	Category     string                 `json:"category,omitempty"`
	Description  string                 `json:"description,omitempty"`
	Version      string                 `json:"version,omitempty"`
	Author       string                 `json:"author,omitempty"`
	Icon         string                 `json:"icon,omitempty"`
	Config       map[string]interface{} `json:"config,omitempty"`
	ConfigSchema []ExtensionFieldSchema `json:"config_schema,omitempty"`
	ManifestJSON string                 `json:"manifest_json,omitempty"`
}

type ExtensionConfigUpdateRequest struct {
	Config  map[string]interface{} `json:"config"`
	Enabled *bool                  `json:"enabled,omitempty"`
}

type ExtensionTestRequest struct {
	Config map[string]interface{} `json:"config"`
}

type ExtensionTestResponse struct {
	Success bool   `json:"success"`
	Message string `json:"message"`
	Details string `json:"details,omitempty"`
}

type User struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Username  string    `gorm:"uniqueIndex;not null" json:"username"`
	Password  string    `gorm:"not null" json:"-"`
	Name      string    `gorm:"not null" json:"name"`
	Role      string    `gorm:"default:'admin'" json:"role"` // 'admin', 'editor', 'teacher'
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type CreateUserRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
	Name     string `json:"name"`
	Role     string `json:"role"`
}

type UpdateUserRequest struct {
	Name     string `json:"name"`
	Role     string `json:"role"`
	Password string `json:"password,omitempty"`
}

type AgentKey struct {
	ID          uint       `gorm:"primaryKey" json:"id"`
	Name        string     `gorm:"not null" json:"name"`
	Key         string     `gorm:"uniqueIndex;not null" json:"key"`
	Description string     `json:"description"`
	AuthorName  string     `json:"author_name"`
	IsActive    bool       `gorm:"default:true" json:"is_active"`
	LastUsedAt  *time.Time `json:"last_used_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

type CreateAgentKeyRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	AuthorName  string `json:"author_name"`
}

type UpdateAgentKeyRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	AuthorName  string `json:"author_name"`
}

type CreatePostRequest struct {
	Title      string `json:"title"`
	Slug       string `json:"slug"`
	Category   string `json:"category"`
	Summary    string `json:"summary"`
	LayoutType string `json:"layout_type"`
	LayoutData string `json:"layout_data"`
	Content    string `json:"content"`
	ImageURL   string `json:"image_url"`
	Author     string `json:"author"`
	Status     string `json:"status"`
}

type UpdatePostRequest struct {
	Title    string `json:"title"`
	Slug     string `json:"slug"`
	Category string `json:"category"`
	Summary  string `json:"summary"`
	Content  string `json:"content"`
	ImageURL string `json:"image_url"`
	Author   string `json:"author"`
	Status   string `json:"status"`
}

type CreateCategoryRequest struct {
	Name string `json:"name"`
	Slug string `json:"slug"`
}

type UpdateCategoryRequest struct {
	Name string `json:"name"`
	Slug string `json:"slug"`
}

type AgentCreatePostRequest struct {
	Title          string `json:"title"`
	Category       string `json:"category"`
	Summary        string `json:"summary"`
	LayoutType     string `json:"layout_type"`
	LayoutData     string `json:"layout_data"`
	Content        string `json:"content"`
	ImageURL       string `json:"image_url"`
	SourceURL      string `json:"source_url"`
	IdempotencyKey string `json:"idempotency_key"`
	Author         string `json:"author"`
	AgentName      string `json:"agent_name"`
	Publish        bool   `json:"publish"` // If false, will create as draft
}

type BatchMediaItem struct {
	SourceURL string `json:"source_url"`
	AltText   string `json:"alt_text"`
}

type AgentBatchMediaRequest struct {
	Items     []BatchMediaItem `json:"items"`
	AgentName string           `json:"agent_name"`
}

type BatchMediaResult struct {
	Index     int    `json:"index"`
	SourceURL string `json:"source_url"`
	Success   bool   `json:"success"`
	Media     *Media `json:"media,omitempty"`
	URL       string `json:"url,omitempty"`
	ID        uint   `json:"id,omitempty"`
	Error     string `json:"error,omitempty"`
}

type AgentBase64MediaRequest struct {
	Filename      string `json:"filename"`
	ContentBase64 string `json:"content_base64"`
	MimeType      string `json:"mime_type"`
	AltText       string `json:"alt_text"`
	AgentName     string `json:"agent_name"`
}

type CreatePageRequest struct {
	Title           string `json:"title"`
	Slug            string `json:"slug"`
	LayoutType      string `json:"layout_type"`
	LayoutData      string `json:"layout_data"`
	Content         string `json:"content"`
	Status          string `json:"status"`
	ShowInMenu      bool   `json:"show_in_menu"`
	MenuTitle       string `json:"menu_title"`
	MenuOrder       int    `json:"menu_order"`
	MenuParent      string `json:"menu_parent"`
	ShowInBottomNav bool   `json:"show_in_bottom_nav"`
	MenuIcon        string `json:"menu_icon"`
}

type AgentCreatePageRequest struct {
	Title           string `json:"title"`
	Slug            string `json:"slug"`
	LayoutType      string `json:"layout_type"`
	LayoutData      any    `json:"layout_data"` // Accepts string or JSON structure
	Content         string `json:"content"`
	AgentName       string `json:"agent_name"`
	Publish         bool   `json:"publish"`
	ShowInMenu      bool   `json:"show_in_menu"`
	MenuTitle       string `json:"menu_title"`
	MenuOrder       int    `json:"menu_order"`
	MenuParent      string `json:"menu_parent"`
	ShowInBottomNav bool   `json:"show_in_bottom_nav"`
	MenuIcon        string `json:"menu_icon"`
}

type AgentFetchMediaRequest struct {
	SourceURL string `json:"source_url"`
	AltText   string `json:"alt_text"`
	AgentName string `json:"agent_name"`
}

type LoginRequest struct {
	Username string `json:"username,omitempty"`
	Password string `json:"password"`
}

type SystemStats struct {
	TotalPosts      int64  `json:"total_posts"`
	TotalPages      int64  `json:"total_pages"`
	AgentPosts      int64  `json:"agent_posts"`
	SchoolName      string `json:"school_name"`
	SchoolNameEn    string `json:"school_name_en"`
	SchoolSubtitle  string `json:"school_subtitle"`
	LogoURL         string `json:"logo_url"`
	FaviconURL      string `json:"favicon_url"`
	AgentKeyPreview string `json:"agent_key_preview"`
}

type SiteSettings struct {
	// Identity
	SchoolName          string `json:"school_name"`
	SchoolNameEn        string `json:"school_name_en"`
	SchoolShortName     string `json:"school_short_name"`
	SchoolSubtitle      string `json:"school_subtitle"`
	SchoolSubtitleShort string `json:"school_subtitle_short"`
	SchoolMotto         string `json:"school_motto"`
	SchoolVision        string `json:"school_vision"`
	LogoURL             string `json:"logo_url"`
	FaviconURL          string `json:"favicon_url"`

	// Theme & Branding
	SiteTemplate        string `json:"site_template"`
	ThemePreset         string `json:"theme_preset"`
	ThemePrimaryColor   string `json:"theme_primary_color"`
	ThemeSecondaryColor string `json:"theme_secondary_color"`

	// Contact & Location
	SchoolAddress     string `json:"school_address"`
	SchoolAddressNote string `json:"school_address_note"`
	SchoolPhone       string `json:"school_phone"`
	SchoolEmail       string `json:"school_email"`
	SchoolWebsite     string `json:"school_website"`
	SchoolOfficeHours string `json:"school_office_hours"`
	SchoolMapQuery    string `json:"school_map_query"`
	SchoolDirections  string `json:"school_directions"`
	SchoolCampusLabel string `json:"school_campus_label"`
	SocialLinksJSON   string `json:"social_links_json"`

	// Structured School Data
	EServicesJSON     string `json:"e_services_json"`
	PersonnelJSON     string `json:"personnel_json"`
	SchoolProfileJSON string `json:"school_profile_json"`

	// SEO
	SeoTitle               string `json:"seo_title"`
	SeoDescription         string `json:"seo_description"`
	SeoKeywords            string `json:"seo_keywords"`
	OgDefaultImage         string `json:"og_default_image"`
	GoogleSiteVerification string `json:"google_site_verification"`
}

type UpdateSiteSettingsRequest struct {
	// Identity
	SchoolName          *string `json:"school_name,omitempty"`
	SchoolNameEn        *string `json:"school_name_en,omitempty"`
	SchoolShortName     *string `json:"school_short_name,omitempty"`
	SchoolSubtitle      *string `json:"school_subtitle,omitempty"`
	SchoolSubtitleShort *string `json:"school_subtitle_short,omitempty"`
	SchoolMotto         *string `json:"school_motto,omitempty"`
	SchoolVision        *string `json:"school_vision,omitempty"`
	LogoURL             *string `json:"logo_url,omitempty"`
	FaviconURL          *string `json:"favicon_url,omitempty"`

	// Theme & Branding
	SiteTemplate        *string `json:"site_template,omitempty"`
	ThemePreset         *string `json:"theme_preset,omitempty"`
	ThemePrimaryColor   *string `json:"theme_primary_color,omitempty"`
	ThemeSecondaryColor *string `json:"theme_secondary_color,omitempty"`

	// Contact & Location
	SchoolAddress     *string `json:"school_address,omitempty"`
	SchoolAddressNote *string `json:"school_address_note,omitempty"`
	SchoolPhone       *string `json:"school_phone,omitempty"`
	SchoolEmail       *string `json:"school_email,omitempty"`
	SchoolWebsite     *string `json:"school_website,omitempty"`
	SchoolOfficeHours *string `json:"school_office_hours,omitempty"`
	SchoolMapQuery    *string `json:"school_map_query,omitempty"`
	SchoolDirections  *string `json:"school_directions,omitempty"`
	SchoolCampusLabel *string `json:"school_campus_label,omitempty"`
	SocialLinksJSON   *string `json:"social_links_json,omitempty"`

	// Structured School Data
	EServicesJSON     *string `json:"e_services_json,omitempty"`
	PersonnelJSON     *string `json:"personnel_json,omitempty"`
	SchoolProfileJSON *string `json:"school_profile_json,omitempty"`

	// SEO
	SeoTitle               *string `json:"seo_title,omitempty"`
	SeoDescription         *string `json:"seo_description,omitempty"`
	SeoKeywords            *string `json:"seo_keywords,omitempty"`
	OgDefaultImage         *string `json:"og_default_image,omitempty"`
	GoogleSiteVerification *string `json:"google_site_verification,omitempty"`
}

// Navigation Menu item definition
type MenuItem struct {
	ID              string     `json:"id"`
	Title           string     `json:"title"`
	Path            string     `json:"path"`        // e.g. "home", "about", or "/page/ai-robotics"
	Type            string     `json:"type"`        // "route", "page", "link"
	IsExternal      bool       `json:"is_external"` // if true, opens in new tab
	Order           int        `json:"order"`
	ShowInMenu      bool       `json:"show_in_menu"`
	ShowInBottomNav bool       `json:"show_in_bottom_nav"`
	Icon            string     `json:"icon,omitempty"`
	Children        []MenuItem `json:"children,omitempty"`
}

// HeroChipConfig represents a floating glass badge/chip in the homepage Hero section.
type HeroChipConfig struct {
	Emoji string `json:"emoji,omitempty"`
	Label string `json:"label"`
	Color string `json:"color,omitempty"` // emerald | amber | violet | rose | sky
}

// HeroSlideConfig represents a single slide item for carousel/bento homepage hero layouts.
type HeroSlideConfig struct {
	ImageURL   string `json:"image_url,omitempty"`
	Badge      string `json:"badge,omitempty"`
	Heading    string `json:"heading,omitempty"`
	Subheading string `json:"subheading,omitempty"`
	CTAText    string `json:"cta_text,omitempty"`
	CTAURL     string `json:"cta_url,omitempty"`
}

// Homepage Configuration for AI Site Editor
type HomepageHeroConfig struct {
	Layout         string            `json:"layout,omitempty"` // glass | split | slider | bento | minimal
	Badge          string            `json:"badge"`
	Heading        string            `json:"heading"`
	Subheading     string            `json:"subheading"`
	PrimaryCTA     string            `json:"primary_cta"`
	PrimaryURL     string            `json:"primary_url"`
	SecondaryCTA   string            `json:"secondary_cta,omitempty"`
	SecondaryURL   string            `json:"secondary_url,omitempty"`
	ImageURL       string            `json:"image_url"`
	OverlayOpacity *int              `json:"overlay_opacity,omitempty"` // 0-100 percentage for background color overlay
	ShowChips      *bool             `json:"show_chips,omitempty"`
	ShowEduEffects *bool             `json:"show_edu_effects,omitempty"`
	Chips          []HeroChipConfig  `json:"chips,omitempty"`
	Slides         []HeroSlideConfig `json:"slides,omitempty"`
	AutoPlayMs     int               `json:"autoplay_ms,omitempty"`
	ShowBadge      *bool             `json:"show_badge,omitempty"`
}

type HomepageConfig struct {
	Hero              HomepageHeroConfig `json:"hero"`
	Announcement      string             `json:"announcement"`
	ShowTicker        bool               `json:"show_ticker"`
	ShowSlider        bool               `json:"show_slider"`
	ShowEServices     bool               `json:"show_eservices"`
	ShowRecentNews    bool               `json:"show_recent_news"`
	ShowTrending      bool               `json:"show_trending"`
	ShowDocuments      *bool              `json:"show_documents,omitempty"`
	ShowPride          *bool              `json:"show_pride,omitempty"`
	ShowGallery        *bool              `json:"show_gallery,omitempty"`
	ShowLearningAreas  *bool              `json:"show_learning_areas,omitempty"`
	ShowDirector       *bool              `json:"show_director,omitempty"`
	ShowCampusExplorer *bool              `json:"show_campus_explorer,omitempty"`
	ShowSpatialStory   *bool              `json:"show_spatial_story,omitempty"`
	IntroAnimation     string             `json:"intro_animation,omitempty"` // none | curtain | iris | prism | aurora | origami | kinetic
	IntroOncePerSession *bool             `json:"intro_once_per_session,omitempty"`
	LayoutMode         string             `json:"layout_mode,omitempty"` // blocks | legacy | ""
	CustomBlocks       string             `json:"custom_blocks"`         // JSON array of blocks to render on home
}

// SiteVisit tracks daily anonymized visits for the visitor counter plugin.
type SiteVisit struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	VisitDate string    `gorm:"uniqueIndex:idx_visit_date_visitor;not null" json:"visit_date"` // YYYY-MM-DD in Asia/Bangkok
	VisitorID string    `gorm:"uniqueIndex:idx_visit_date_visitor;not null" json:"visitor_id"` // 32-char SHA-256 hex digest
	Hits      int64     `gorm:"default:1" json:"hits"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// VisitorStats summarizes visitor metrics over standard timeframes.
type VisitorStats struct {
	Today     int64 `json:"today"`
	ThisWeek  int64 `json:"this_week"`
	ThisMonth int64 `json:"this_month"`
	ThisYear  int64 `json:"this_year"`
	Total     int64 `json:"total"`
}

// PublicExtensionItem is the safe public payload returned by GET /api/v1/extensions/public.
type PublicExtensionItem struct {
	ID       string                 `json:"id"`
	Name     string                 `json:"name"`
	Category string                 `json:"category"`
	Config   map[string]interface{} `json:"config"`
}

// SetupStatusResponse reports whether the instance requires the first-run setup wizard.
type SetupStatusResponse struct {
	SetupCompleted bool   `json:"setup_completed"`
	NeedsSetup     bool   `json:"needs_setup"`
	DBDriver       string `json:"db_driver"`
	HasUsers       bool   `json:"has_users"`
}

// SetupCompleteRequest holds the initial configuration submitted by the /setup wizard.
type SetupCompleteRequest struct {
	// Admin Account
	AdminUsername string `json:"admin_username"`
	AdminName     string `json:"admin_name"`
	AdminPassword string `json:"admin_password"`

	// Identity
	SchoolName          string `json:"school_name"`
	SchoolNameEn        string `json:"school_name_en"`
	SchoolShortName     string `json:"school_short_name"`
	SchoolSubtitle      string `json:"school_subtitle"`
	SchoolSubtitleShort string `json:"school_subtitle_short"`
	SchoolMotto         string `json:"school_motto"`
	SchoolVision        string `json:"school_vision"`
	LogoURL             string `json:"logo_url"`
	FaviconURL          string `json:"favicon_url"`

	// Theme
	ThemePreset         string `json:"theme_preset"`
	ThemePrimaryColor   string `json:"theme_primary_color"`
	ThemeSecondaryColor string `json:"theme_secondary_color"`

	// Contact & Starter Content
	SchoolAddress     string `json:"school_address"`
	SchoolPhone       string `json:"school_phone"`
	SchoolEmail       string `json:"school_email"`
	SchoolWebsite     string `json:"school_website"`
	SchoolOfficeHours string `json:"school_office_hours"`
	SchoolMapQuery    string `json:"school_map_query"`
	SeedSampleContent bool   `json:"seed_sample_content"`
}

// SchoolBackupBundle represents a portable JSON backup of safe school content (no secrets or user hashes).
type SchoolBackupBundle struct {
	SchemaVersion string            `json:"schema_version"`
	ExportedAt    string            `json:"exported_at"`
	SchoolName    string            `json:"school_name"`
	Settings      map[string]string `json:"settings"`
	Categories    []Category        `json:"categories"`
	Pages         []Page            `json:"pages"`
	Posts         []Post            `json:"posts"`
}

// BackupImportCounts summarizes how many records were imported/updated from a backup bundle.
type BackupImportCounts struct {
	Settings   int `json:"settings"`
	Categories int `json:"categories"`
	Pages      int `json:"pages"`
	Posts      int `json:"posts"`
}
