package tenant

import (
	"fmt"
	"net"
	"os"
	"regexp"
	"strings"
	"time"

	"gorm.io/gorm"
)

const (
	StatusActive    = "active"
	StatusSuspended = "suspended"

	HostingModeShared    = "shared"
	HostingModeDedicated = "dedicated"

	CustomDomainNone     = "none"
	CustomDomainPending  = "pending"
	CustomDomainVerified = "verified"
)

var validSlugRe = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$`)
var validDomainRe = regexp.MustCompile(`^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$`)

// ReservedSubdomains cannot be claimed by public school signups.
var ReservedSubdomains = map[string]bool{
	"www": true, "api": true, "admin": true, "auth": true, "sso": true,
	"mail": true, "smtp": true, "imap": true, "ftp": true, "cdn": true,
	"static": true, "assets": true, "media": true, "files": true,
	"app": true, "apps": true, "portal": true, "dashboard": true,
	"manager": true, "control": true, "status": true, "health": true,
	"metrics": true, "monitor": true, "docs": true, "help": true,
	"support": true, "blog": true, "billing": true, "signup": true,
	"register": true, "login": true, "logout": true, "ws": true,
	"wss": true, "ntfy": true, "nc": true, "server": true, "vps": true,
	"root": true, "system": true, "test": true, "staging": true, "dev": true,
}

// TenantRecord is stored in the central registry SQLite database (./data/registry.db).
type TenantRecord struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Slug         string    `gorm:"size:64;uniqueIndex;not null" json:"slug"`
	Name         string    `gorm:"size:255;not null" json:"name"`
	Domain                 string     `gorm:"size:255;uniqueIndex;not null" json:"domain"`
	CustomDomain           string     `gorm:"size:255;index" json:"custom_domain"`
	PendingCustomDomain    string     `gorm:"size:255;index" json:"pending_custom_domain,omitempty"`
	CustomDomainToken      string     `gorm:"size:64" json:"-"`
	CustomDomainStatus     string     `gorm:"size:32;default:'none';not null" json:"custom_domain_status"`
	CustomDomainVerifiedAt *time.Time `json:"custom_domain_verified_at,omitempty"`
	Status                 string     `gorm:"size:32;default:'active';index;not null" json:"status"`
	HostingMode   string    `gorm:"size:32;default:'shared';index;not null" json:"hosting_mode"`
	ContainerName string    `gorm:"size:128" json:"container_name,omitempty"`
	UpstreamURL   string    `gorm:"size:255" json:"upstream_url,omitempty"`
	ImageTag      string    `gorm:"size:128" json:"image_tag,omitempty"`
	CPULimit      float64   `gorm:"default:0" json:"cpu_limit,omitempty"`
	MemoryLimitMB int       `gorm:"default:0" json:"memory_limit_mb,omitempty"`
	DiskQuotaMB   int       `gorm:"default:1024;not null" json:"disk_quota_mb"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// TableName sets the registry table name explicitly.
func (TenantRecord) TableName() string {
	return "tenants"
}

// IsMultiTenantMode returns true when MULTI_TENANT_MODE is explicitly enabled.
// Defaults to false so existing self-hosted deployments keep single-tenant behavior.
func IsMultiTenantMode() bool {
	v := strings.ToLower(strings.TrimSpace(os.Getenv("MULTI_TENANT_MODE")))
	return v == "true" || v == "1" || v == "yes"
}

// NormalizeHost strips port, whitespace, and trailing dots, returning lowercase host.
func NormalizeHost(raw string) string {
	h := strings.TrimSpace(raw)
	if h == "" {
		return ""
	}
	if host, _, err := net.SplitHostPort(h); err == nil {
		h = host
	}
	h = strings.TrimSuffix(h, ".")
	return strings.ToLower(h)
}

// IsValidSlug validates a tenant subdomain slug and rejects reserved names.
func IsValidSlug(slug string) error {
	s := strings.ToLower(strings.TrimSpace(slug))
	if !validSlugRe.MatchString(s) {
		return fmt.Errorf("slug must be 3-50 chars using lowercase letters, digits, or hyphens")
	}
	if ReservedSubdomains[s] {
		return fmt.Errorf("slug %q is reserved", s)
	}
	return nil
}

// IsValidDomain validates a normalized hostname format for custom domains.
func IsValidDomain(raw string) error {
	h := NormalizeHost(raw)
	if h == "" {
		return fmt.Errorf("domain is empty")
	}
	if len(h) > 253 || !validDomainRe.MatchString(h) {
		return fmt.Errorf("invalid domain name %q", raw)
	}
	return nil
}

// Registry manages tenant metadata in the central registry database.
type Registry struct {
	db *gorm.DB
}

// NewRegistry auto-migrates the tenants table on the provided DB handle.
func NewRegistry(registryDB *gorm.DB) (*Registry, error) {
	if registryDB == nil {
		return nil, fmt.Errorf("registry database is nil")
	}
	if err := registryDB.AutoMigrate(&TenantRecord{}); err != nil {
		return nil, fmt.Errorf("failed to migrate tenant registry: %w", err)
	}
	return &Registry{db: registryDB}, nil
}

// DB returns the underlying registry *gorm.DB.
func (r *Registry) DB() *gorm.DB {
	return r.db
}

// LookupByHost finds a tenant matching either primary domain or custom domain.
func (r *Registry) LookupByHost(rawHost string) (*TenantRecord, error) {
	host := NormalizeHost(rawHost)
	if host == "" {
		return nil, gorm.ErrRecordNotFound
	}
	var rec TenantRecord
	err := r.db.Where("LOWER(domain) = ? OR (custom_domain != '' AND LOWER(custom_domain) = ?)", host, host).First(&rec).Error
	if err != nil {
		return nil, err
	}
	return &rec, nil
}

// GetBySlug retrieves a tenant record by slug.
func (r *Registry) GetBySlug(slug string) (*TenantRecord, error) {
	var rec TenantRecord
	if err := r.db.Where("slug = ?", strings.ToLower(strings.TrimSpace(slug))).First(&rec).Error; err != nil {
		return nil, err
	}
	return &rec, nil
}

// Create inserts a new tenant record into the registry.
func (r *Registry) Create(rec *TenantRecord) error {
	rec.Slug = strings.ToLower(strings.TrimSpace(rec.Slug))
	rec.Domain = NormalizeHost(rec.Domain)
	rec.CustomDomain = NormalizeHost(rec.CustomDomain)
	if rec.Status == "" {
		rec.Status = StatusActive
	}
	if rec.HostingMode == "" {
		rec.HostingMode = HostingModeShared
	}
	if rec.CustomDomainStatus == "" {
		if rec.CustomDomain != "" {
			rec.CustomDomainStatus = CustomDomainVerified
			now := time.Now()
			rec.CustomDomainVerifiedAt = &now
		} else {
			rec.CustomDomainStatus = CustomDomainNone
		}
	}
	if rec.DiskQuotaMB <= 0 {
		rec.DiskQuotaMB = 1024
	}
	return r.db.Create(rec).Error
}

// UpdateStatus updates a tenant's status (active / suspended).
func (r *Registry) UpdateStatus(slug, status string) error {
	return r.db.Model(&TenantRecord{}).Where("slug = ?", strings.ToLower(strings.TrimSpace(slug))).Update("status", status).Error
}

// UpdateFields updates selected columns on a tenant record.
func (r *Registry) UpdateFields(slug string, updates map[string]any) error {
	if len(updates) == 0 {
		return nil
	}
	return r.db.Model(&TenantRecord{}).Where("slug = ?", strings.ToLower(strings.TrimSpace(slug))).Updates(updates).Error
}

// Delete removes a tenant record from the registry.
func (r *Registry) Delete(slug string) error {
	return r.db.Where("slug = ?", strings.ToLower(strings.TrimSpace(slug))).Delete(&TenantRecord{}).Error
}

// IsDomainTaken reports whether host is already assigned as domain or custom_domain on another tenant.
func (r *Registry) IsDomainTaken(rawHost, excludeSlug string) (bool, error) {
	host := NormalizeHost(rawHost)
	if host == "" {
		return false, nil
	}
	var count int64
	err := r.db.Model(&TenantRecord{}).
		Where("slug != ? AND (LOWER(domain) = ? OR (custom_domain != '' AND LOWER(custom_domain) = ?))",
			strings.ToLower(strings.TrimSpace(excludeSlug)), host, host).
		Count(&count).Error
	return count > 0, err
}

// List returns all tenant records ordered by creation time.
func (r *Registry) List() ([]TenantRecord, error) {
	var out []TenantRecord
	if err := r.db.Order("id ASC").Find(&out).Error; err != nil {
		return nil, err
	}
	return out, nil
}
