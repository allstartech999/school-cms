package handlers

import (
	"archive/tar"
	"compress/gzip"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"school-cms/tenant"
	"strings"
	"sync"
	"time"

	"gorm.io/gorm"
)

type signupRateEntry struct {
	count   int
	resetAt time.Time
}

var (
	signupRateMu    sync.Mutex
	signupRateTable = make(map[string]signupRateEntry)
)

func allowSignupIP(ip string, now time.Time) bool {
	signupRateMu.Lock()
	defer signupRateMu.Unlock()
	if len(signupRateTable) > 5000 {
		for k, v := range signupRateTable {
			if now.After(v.resetAt) {
				delete(signupRateTable, k)
			}
		}
	}
	e, ok := signupRateTable[ip]
	if !ok || now.After(e.resetAt) {
		signupRateTable[ip] = signupRateEntry{count: 1, resetAt: now.Add(10 * time.Minute)}
		return true
	}
	if e.count >= 5 {
		return false
	}
	e.count++
	signupRateTable[ip] = e
	return true
}

func clientIPSimple(r *http.Request) string {
	if strings.EqualFold(strings.TrimSpace(os.Getenv("TRUST_PROXY_HEADERS")), "true") {
		if cfIP := strings.TrimSpace(r.Header.Get("CF-Connecting-IP")); cfIP != "" {
			return cfIP
		}
		if xff := strings.TrimSpace(r.Header.Get("X-Forwarded-For")); xff != "" {
			parts := strings.Split(xff, ",")
			if first := strings.TrimSpace(parts[0]); first != "" {
				return first
			}
		}
		if xri := strings.TrimSpace(r.Header.Get("X-Real-IP")); xri != "" {
			return xri
		}
	}
	host, _, err := net.SplitHostPort(strings.TrimSpace(r.RemoteAddr))
	if err == nil && host != "" {
		return host
	}
	return strings.TrimSpace(r.RemoteAddr)
}

func isInternalRequest(r *http.Request) bool {
	if expected := strings.TrimSpace(os.Getenv("CADDY_ASK_TOKEN")); expected != "" {
		provided := strings.TrimSpace(r.Header.Get("X-Caddy-Ask-Token"))
		if provided == "" {
			provided = strings.TrimSpace(r.URL.Query().Get("token"))
		}
		return checkConstantTimeToken(provided, expected)
	}
	host, _, err := net.SplitHostPort(strings.TrimSpace(r.RemoteAddr))
	if err != nil {
		host = strings.TrimSpace(r.RemoteAddr)
	}
	ip := net.ParseIP(host)
	return ip != nil && (ip.IsLoopback() || ip.IsPrivate())
}

func checkConstantTimeToken(provided, expected string) bool {
	if expected == "" || provided == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(provided), []byte(expected)) == 1
}

// NewPlatformHealthHandler returns platform health and open LRU DB count.
func NewPlatformHealthHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		WriteJSON(w, http.StatusOK, map[string]any{
			"status":          "ok",
			"mode":            "multi-tenant",
			"version":         buildVersion,
			"open_tenant_dbs": mgr.OpenCount(),
		})
	}
}

// NewCaddyAskHandler handles GET /api/v1/platform/caddy-ask?domain=...
// Caddy On-Demand TLS calls this before issuing certificates for custom domains.
// Restricted to loopback/private callers or requests presenting CADDY_ASK_TOKEN.
func NewCaddyAskHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !isInternalRequest(r) {
			w.WriteHeader(http.StatusForbidden)
			return
		}
		domain := strings.TrimSpace(r.URL.Query().Get("domain"))
		if domain == "" {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		rec, err := mgr.Registry().LookupByHost(domain)
		if err != nil || rec.Status != tenant.StatusActive {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		w.WriteHeader(http.StatusOK)
	}
}

// SignupRequest defines payload for POST /api/v1/platform/signup.
type SignupRequest struct {
	Slug        string `json:"slug"`
	Name        string `json:"name"`
	Domain      string `json:"domain"`
	AdminUser   string `json:"admin_user"`
	AdminPass   string `json:"admin_pass"`
	SignupToken string `json:"signup_token"`
}

// NewTenantSignupHandler handles POST /api/v1/platform/signup.
func NewTenantSignupHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !allowSignupIP(clientIPSimple(r), time.Now()) {
			WriteError(w, http.StatusTooManyRequests, "Too many signup attempts; please try again later")
			return
		}

		r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
		var req SignupRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
			return
		}

		if requiredToken := strings.TrimSpace(os.Getenv("SIGNUP_TOKEN")); requiredToken != "" {
			provided := strings.TrimSpace(r.Header.Get("X-Signup-Token"))
			if provided == "" {
				provided = strings.TrimSpace(req.SignupToken)
			}
			if !checkConstantTimeToken(provided, requiredToken) {
				WriteError(w, http.StatusUnauthorized, "Invalid or missing signup token")
				return
			}
		}

		slug := strings.ToLower(strings.TrimSpace(req.Slug))
		if err := tenant.IsValidSlug(slug); err != nil {
			WriteError(w, http.StatusBadRequest, err.Error())
			return
		}
		if _, err := mgr.Registry().GetBySlug(slug); err == nil {
			WriteError(w, http.StatusConflict, "School subdomain is already taken")
			return
		}

		if len(strings.TrimSpace(req.AdminUser)) < 3 {
			WriteError(w, http.StatusBadRequest, "admin_user must be at least 3 characters")
			return
		}
		if len(req.AdminPass) < 8 {
			WriteError(w, http.StatusBadRequest, "admin_pass must be at least 8 characters")
			return
		}

		rec, err := mgr.Provision(tenant.ProvisionOptions{
			Slug:      slug,
			Name:      strings.TrimSpace(req.Name),
			Domain:    "", // Always derive from slug + BASE_DOMAIN on public signup
			AdminUser: strings.TrimSpace(req.AdminUser),
			AdminPass: req.AdminPass,
		})
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to provision school site: "+err.Error())
			return
		}

		WriteJSON(w, http.StatusCreated, map[string]any{
			"message": "School website created successfully",
			"tenant":  rec,
			"url":     "https://" + rec.Domain,
		})
	}
}

func requirePlatformAdmin(w http.ResponseWriter, r *http.Request) bool {
	expected := strings.TrimSpace(os.Getenv("PLATFORM_ADMIN_TOKEN"))
	if expected == "" {
		WriteError(w, http.StatusForbidden, "PLATFORM_ADMIN_TOKEN is not configured")
		return false
	}
	provided := strings.TrimSpace(r.Header.Get("X-Platform-Token"))
	if !checkConstantTimeToken(provided, expected) {
		WriteError(w, http.StatusUnauthorized, "Invalid or missing platform admin token")
		return false
	}
	return true
}

// TenantSummary combines registry metadata with live on-disk storage consumption.
type TenantSummary struct {
	tenant.TenantRecord
	Usage           tenant.TenantUsage `json:"usage"`
	UsagePercent    float64            `json:"usage_percent"`
	ContainerStatus string             `json:"container_status,omitempty"`
}

func buildTenantSummary(mgr *tenant.Manager, rec tenant.TenantRecord) TenantSummary {
	usage := mgr.GetUsage(rec.Slug)
	var pct float64
	if rec.DiskQuotaMB > 0 {
		pct = (usage.UsedMB / float64(rec.DiskQuotaMB)) * 100
		if pct > 100 {
			pct = 100
		}
		pct = math.Round(pct*100) / 100
	}
	return TenantSummary{
		TenantRecord:    rec,
		Usage:           usage,
		UsagePercent:    pct,
		ContainerStatus: mgr.GetContainerStatus(rec),
	}
}

// NewTenantListHandler handles GET /api/v1/platform/tenants.
// Lists all registered tenants along with their current storage usage.
func NewTenantListHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !requirePlatformAdmin(w, r) {
			return
		}
		records, err := mgr.Registry().List()
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to list tenants: "+err.Error())
			return
		}
		items := make([]TenantSummary, 0, len(records))
		for _, rec := range records {
			items = append(items, buildTenantSummary(mgr, rec))
		}
		WriteJSON(w, http.StatusOK, map[string]any{
			"tenants": items,
			"total":   len(items),
		})
	}
}

// TenantCreateRequest defines payload for POST /api/v1/platform/tenants.
type TenantCreateRequest struct {
	Slug          string  `json:"slug"`
	Name          string  `json:"name"`
	Domain        string  `json:"domain"`
	CustomDomain  string  `json:"custom_domain"`
	HostingMode   string  `json:"hosting_mode"`
	ImageTag      string  `json:"image_tag"`
	CPULimit      float64 `json:"cpu_limit"`
	MemoryLimitMB int     `json:"memory_limit_mb"`
	DiskQuotaMB   int     `json:"disk_quota_mb"`
	AdminUser     string  `json:"admin_user"`
	AdminPass     string  `json:"admin_pass"`
}

// NewTenantCreateHandler handles POST /api/v1/platform/tenants.
// Allows platform admins to provision a tenant with optional custom quota and custom domain.
func NewTenantCreateHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !requirePlatformAdmin(w, r) {
			return
		}
		r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
		var req TenantCreateRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
			return
		}

		slug := strings.ToLower(strings.TrimSpace(req.Slug))
		if err := tenant.IsValidSlug(slug); err != nil {
			WriteError(w, http.StatusBadRequest, err.Error())
			return
		}
		if _, err := mgr.Registry().GetBySlug(slug); err == nil {
			WriteError(w, http.StatusConflict, "School subdomain is already taken")
			return
		}

		if req.DiskQuotaMB < 0 {
			WriteError(w, http.StatusBadRequest, "disk_quota_mb must be greater than 0")
			return
		}
		if req.CPULimit < 0 {
			WriteError(w, http.StatusBadRequest, "cpu_limit must be greater than 0")
			return
		}
		if req.MemoryLimitMB < 0 {
			WriteError(w, http.StatusBadRequest, "memory_limit_mb must be greater than 0")
			return
		}
		hostingMode := strings.ToLower(strings.TrimSpace(req.HostingMode))
		if hostingMode == "" {
			hostingMode = tenant.HostingModeShared
		}
		if hostingMode != tenant.HostingModeShared && hostingMode != tenant.HostingModeDedicated {
			WriteError(w, http.StatusBadRequest, "hosting_mode must be 'shared' or 'dedicated'")
			return
		}

		customDomain := tenant.NormalizeHost(req.CustomDomain)
		if customDomain != "" {
			if err := tenant.IsValidDomain(customDomain); err != nil {
				WriteError(w, http.StatusBadRequest, err.Error())
				return
			}
			taken, err := mgr.Registry().IsDomainTaken(customDomain, "")
			if err != nil {
				WriteError(w, http.StatusInternalServerError, "Failed to validate custom domain")
				return
			}
			if taken {
				WriteError(w, http.StatusConflict, "Custom domain is already in use by another tenant")
				return
			}
		}

		domain := tenant.NormalizeHost(req.Domain)
		if domain != "" {
			if err := tenant.IsValidDomain(domain); err != nil {
				WriteError(w, http.StatusBadRequest, err.Error())
				return
			}
			taken, err := mgr.Registry().IsDomainTaken(domain, "")
			if err != nil {
				WriteError(w, http.StatusInternalServerError, "Failed to validate domain")
				return
			}
			if taken {
				WriteError(w, http.StatusConflict, "Domain is already in use by another tenant")
				return
			}
		}

		adminUser := strings.TrimSpace(req.AdminUser)
		if adminUser != "" && len(adminUser) < 3 {
			WriteError(w, http.StatusBadRequest, "admin_user must be at least 3 characters")
			return
		}
		if req.AdminPass != "" && len(req.AdminPass) < 8 {
			WriteError(w, http.StatusBadRequest, "admin_pass must be at least 8 characters")
			return
		}

		rec, err := mgr.Provision(tenant.ProvisionOptions{
			Slug:          slug,
			Name:          strings.TrimSpace(req.Name),
			Domain:        domain,
			CustomDomain:  customDomain,
			HostingMode:   hostingMode,
			ImageTag:      strings.TrimSpace(req.ImageTag),
			CPULimit:      req.CPULimit,
			MemoryLimitMB: req.MemoryLimitMB,
			DiskQuotaMB:   req.DiskQuotaMB,
			AdminUser:     adminUser,
			AdminPass:     req.AdminPass,
		})
		if err != nil {
			if errors.Is(err, tenant.ErrDedicatedDisabled) {
				WriteError(w, http.StatusNotImplemented, err.Error())
				return
			}
			WriteError(w, http.StatusInternalServerError, "Failed to provision school site: "+err.Error())
			return
		}

		WriteJSON(w, http.StatusCreated, map[string]any{
			"message": "School website created successfully",
			"tenant":  buildTenantSummary(mgr, *rec),
			"url":     "https://" + rec.Domain,
		})
	}
}

// NewTenantGetHandler handles GET /api/v1/platform/tenants/{slug}.
func NewTenantGetHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !requirePlatformAdmin(w, r) {
			return
		}
		slug := strings.ToLower(strings.TrimSpace(r.PathValue("slug")))
		rec, err := mgr.Registry().GetBySlug(slug)
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				WriteError(w, http.StatusNotFound, "Tenant not found")
				return
			}
			WriteError(w, http.StatusInternalServerError, "Failed to load tenant: "+err.Error())
			return
		}
		WriteJSON(w, http.StatusOK, map[string]any{
			"tenant": buildTenantSummary(mgr, *rec),
		})
	}
}

// TenantUpdateRequest defines partial update payload for PATCH /api/v1/platform/tenants/{slug}.
type TenantUpdateRequest struct {
	Name         *string `json:"name"`
	Status       *string `json:"status"`
	DiskQuotaMB  *int    `json:"disk_quota_mb"`
	CustomDomain *string `json:"custom_domain"`
}

// NewTenantUpdateHandler handles PATCH /api/v1/platform/tenants/{slug}.
// Supports updating name, status (active/suspended), disk_quota_mb, and custom_domain.
func NewTenantUpdateHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !requirePlatformAdmin(w, r) {
			return
		}
		slug := strings.ToLower(strings.TrimSpace(r.PathValue("slug")))
		existing, err := mgr.Registry().GetBySlug(slug)
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				WriteError(w, http.StatusNotFound, "Tenant not found")
				return
			}
			WriteError(w, http.StatusInternalServerError, "Failed to load tenant: "+err.Error())
			return
		}

		r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
		var req TenantUpdateRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
			return
		}

		updates := make(map[string]any)
		shouldCloseDB := false

		if req.Name != nil {
			name := strings.TrimSpace(*req.Name)
			if name == "" {
				WriteError(w, http.StatusBadRequest, "name cannot be empty")
				return
			}
			updates["name"] = name
		}

		if req.Status != nil {
			status := strings.ToLower(strings.TrimSpace(*req.Status))
			if status != tenant.StatusActive && status != tenant.StatusSuspended {
				WriteError(w, http.StatusBadRequest, "status must be 'active' or 'suspended'")
				return
			}
			updates["status"] = status
			if status == tenant.StatusSuspended {
				shouldCloseDB = true
			}
		}

		if req.DiskQuotaMB != nil {
			if *req.DiskQuotaMB <= 0 {
				WriteError(w, http.StatusBadRequest, "disk_quota_mb must be greater than 0")
				return
			}
			updates["disk_quota_mb"] = *req.DiskQuotaMB
		}

		if req.CustomDomain != nil {
			cd := tenant.NormalizeHost(*req.CustomDomain)
			if cd != "" {
				if err := tenant.IsValidDomain(cd); err != nil {
					WriteError(w, http.StatusBadRequest, err.Error())
					return
				}
				taken, err := mgr.Registry().IsDomainTaken(cd, slug)
				if err != nil {
					WriteError(w, http.StatusInternalServerError, "Failed to validate custom domain")
					return
				}
				if taken {
					WriteError(w, http.StatusConflict, "Custom domain is already in use by another tenant")
					return
				}
			}
			updates["custom_domain"] = cd
			updates["pending_custom_domain"] = ""
			updates["custom_domain_token"] = ""
			if cd != "" {
				now := time.Now().UTC()
				updates["custom_domain_status"] = tenant.CustomDomainVerified
				updates["custom_domain_verified_at"] = &now
			} else {
				updates["custom_domain_status"] = tenant.CustomDomainNone
				updates["custom_domain_verified_at"] = nil
			}
		}

		if len(updates) == 0 {
			WriteError(w, http.StatusBadRequest, "No valid fields to update")
			return
		}

		if err := mgr.Registry().UpdateFields(slug, updates); err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to update tenant: "+err.Error())
			return
		}
		if shouldCloseDB {
			mgr.CloseDB(slug)
		}
		if req.Status != nil && existing.HostingMode == tenant.HostingModeDedicated && existing.ContainerName != "" && mgr.Docker() != nil {
			newStatus := updates["status"].(string)
			if newStatus == tenant.StatusSuspended && existing.Status != tenant.StatusSuspended {
				if err := mgr.Docker().Stop(existing.ContainerName); err != nil {
					WriteError(w, http.StatusInternalServerError, "Tenant updated but failed to stop container: "+err.Error())
					return
				}
			} else if newStatus == tenant.StatusActive && existing.Status != tenant.StatusActive {
				if err := mgr.Docker().Start(existing.ContainerName); err != nil {
					WriteError(w, http.StatusInternalServerError, "Tenant updated but failed to start container: "+err.Error())
					return
				}
			}
		}

		updated, err := mgr.Registry().GetBySlug(slug)
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to reload tenant: "+err.Error())
			return
		}
		WriteJSON(w, http.StatusOK, map[string]any{
			"message": "Tenant updated successfully",
			"tenant":  buildTenantSummary(mgr, *updated),
		})
	}
}

// NewTenantDeleteHandler handles DELETE /api/v1/platform/tenants/{slug}.
// Defaults to safe suspend (keeps data on disk). Pass ?purge=true to permanently remove DB & files.
func NewTenantDeleteHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !requirePlatformAdmin(w, r) {
			return
		}
		slug := strings.ToLower(strings.TrimSpace(r.PathValue("slug")))
		purge := strings.EqualFold(strings.TrimSpace(r.URL.Query().Get("purge")), "true") ||
			strings.TrimSpace(r.URL.Query().Get("purge")) == "1"

		if err := mgr.Delete(slug, purge); err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				WriteError(w, http.StatusNotFound, "Tenant not found")
				return
			}
			WriteError(w, http.StatusInternalServerError, "Failed to delete tenant: "+err.Error())
			return
		}

		msg := "Tenant suspended (data preserved on disk)"
		if purge {
			msg = "Tenant permanently deleted"
		}
		WriteJSON(w, http.StatusOK, map[string]any{
			"message": msg,
			"slug":    slug,
			"purged":  purge,
		})
	}
}

// TenantDedicatedSpecRequest defines payload for promote and upgrade endpoints.
type TenantDedicatedSpecRequest struct {
	ImageTag      string  `json:"image_tag"`
	CPULimit      float64 `json:"cpu_limit"`
	MemoryLimitMB int     `json:"memory_limit_mb"`
}

func parseDedicatedSpecRequest(w http.ResponseWriter, r *http.Request) (tenant.PromoteOptions, bool) {
	var req TenantDedicatedSpecRequest
	if r.Body != nil && r.ContentLength != 0 {
		r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil && !errors.Is(err, io.EOF) {
			WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
			return tenant.PromoteOptions{}, false
		}
	}
	if req.CPULimit < 0 {
		WriteError(w, http.StatusBadRequest, "cpu_limit must be greater than 0")
		return tenant.PromoteOptions{}, false
	}
	if req.MemoryLimitMB < 0 {
		WriteError(w, http.StatusBadRequest, "memory_limit_mb must be greater than 0")
		return tenant.PromoteOptions{}, false
	}
	return tenant.PromoteOptions{
		ImageTag:      strings.TrimSpace(req.ImageTag),
		CPULimit:      req.CPULimit,
		MemoryLimitMB: req.MemoryLimitMB,
	}, true
}

func writeDedicatedTransitionError(w http.ResponseWriter, err error, action string) {
	switch {
	case errors.Is(err, gorm.ErrRecordNotFound):
		WriteError(w, http.StatusNotFound, "Tenant not found")
	case errors.Is(err, tenant.ErrDedicatedDisabled):
		WriteError(w, http.StatusNotImplemented, err.Error())
	case errors.Is(err, tenant.ErrInvalidHostingModeTransition):
		WriteError(w, http.StatusConflict, err.Error())
	default:
		WriteError(w, http.StatusInternalServerError, fmt.Sprintf("Failed to %s tenant: %v", action, err))
	}
}

// NewTenantPromoteHandler handles POST /api/v1/platform/tenants/{slug}/promote.
// Migrates a shared-pool tenant to a dedicated Docker container using its existing DB and uploads.
func NewTenantPromoteHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !requirePlatformAdmin(w, r) {
			return
		}
		opts, ok := parseDedicatedSpecRequest(w, r)
		if !ok {
			return
		}
		slug := strings.ToLower(strings.TrimSpace(r.PathValue("slug")))
		rec, err := mgr.PromoteToDedicated(slug, opts)
		if err != nil {
			writeDedicatedTransitionError(w, err, "promote")
			return
		}
		WriteJSON(w, http.StatusOK, map[string]any{
			"message": "Tenant promoted to dedicated container",
			"tenant":  buildTenantSummary(mgr, *rec),
		})
	}
}

// NewTenantUpgradeHandler handles POST /api/v1/platform/tenants/{slug}/upgrade.
// Recreates a dedicated tenant container with an updated image_tag, cpu_limit, or memory_limit_mb.
func NewTenantUpgradeHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !requirePlatformAdmin(w, r) {
			return
		}
		opts, ok := parseDedicatedSpecRequest(w, r)
		if !ok {
			return
		}
		slug := strings.ToLower(strings.TrimSpace(r.PathValue("slug")))
		rec, err := mgr.UpgradeDedicated(slug, opts)
		if err != nil {
			writeDedicatedTransitionError(w, err, "upgrade")
			return
		}
		WriteJSON(w, http.StatusOK, map[string]any{
			"message": "Dedicated tenant container upgraded",
			"tenant":  buildTenantSummary(mgr, *rec),
		})
	}
}

// CaddyRoute describes reverse-proxy routing metadata for a tenant host.
type CaddyRoute struct {
	Slug         string `json:"slug"`
	Domain       string `json:"domain"`
	CustomDomain string `json:"custom_domain,omitempty"`
	HostingMode  string `json:"hosting_mode"`
	Status       string `json:"status"`
	UpstreamURL  string `json:"upstream_url"`
}

// NewCaddyRoutesHandler handles GET /api/v1/platform/caddy-routes.
// Returns active routing entries for both shared-pool and dedicated-container tenants.
// Restricted to internal callers (loopback/private/CADDY_ASK_TOKEN) or X-Platform-Token.
func NewCaddyRoutesHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		authorized := isInternalRequest(r)
		if !authorized {
			expected := strings.TrimSpace(os.Getenv("PLATFORM_ADMIN_TOKEN"))
			provided := strings.TrimSpace(r.Header.Get("X-Platform-Token"))
			authorized = checkConstantTimeToken(provided, expected)
		}
		if !authorized {
			WriteError(w, http.StatusForbidden, "Forbidden")
			return
		}

		defaultSharedUpstream := strings.TrimSpace(os.Getenv("SHARED_POOL_UPSTREAM"))
		if defaultSharedUpstream == "" {
			defaultSharedUpstream = "http://school-cms-shared:8080"
		}

		records, err := mgr.Registry().List()
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to list tenants: "+err.Error())
			return
		}
		routes := make([]CaddyRoute, 0, len(records))
		for _, rec := range records {
			upstream := defaultSharedUpstream
			if rec.HostingMode == tenant.HostingModeDedicated && rec.UpstreamURL != "" {
				upstream = rec.UpstreamURL
			}
			routes = append(routes, CaddyRoute{
				Slug:         rec.Slug,
				Domain:       rec.Domain,
				CustomDomain: rec.CustomDomain,
				HostingMode:  rec.HostingMode,
				Status:       rec.Status,
				UpstreamURL:  upstream,
			})
		}
		WriteJSON(w, http.StatusOK, map[string]any{
			"routes": routes,
			"total":  len(routes),
		})
	}
}

// NewTenantExportHandler handles GET /api/v1/platform/tenants/{slug}/export
// Protected by PLATFORM_ADMIN_TOKEN. Streams a .tar.gz bundle ready for docker-compose.sqlite.yml.
func NewTenantExportHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !requirePlatformAdmin(w, r) {
			return
		}

		slug := strings.ToLower(strings.TrimSpace(r.PathValue("slug")))
		rec, err := mgr.Registry().GetBySlug(slug)
		if err != nil {
			WriteError(w, http.StatusNotFound, "Tenant not found")
			return
		}

		tc, err := mgr.ResolveContext(rec.Domain)
		if err != nil {
			// Still allow exporting suspended tenants directly by opening DB path via backup file copy
			WriteError(w, http.StatusInternalServerError, "Failed to resolve tenant DB for export: "+err.Error())
			return
		}

		tmpDir, err := os.MkdirTemp("", "school-export-*")
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to allocate temp dir")
			return
		}
		defer os.RemoveAll(tmpDir)

		snapshotPath := filepath.Join(tmpDir, "school-cms.db")
		escaped := strings.ReplaceAll(snapshotPath, "'", "''")
		if err := tc.DB.Exec(fmt.Sprintf("VACUUM INTO '%s'", escaped)).Error; err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to create SQLite hot backup: "+err.Error())
			return
		}

		w.Header().Set("Content-Type", "application/gzip")
		w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s-selfhost-export.tar.gz"`, slug))
		w.WriteHeader(http.StatusOK)

		gzw := gzip.NewWriter(w)
		defer gzw.Close()
		tw := tar.NewWriter(gzw)
		defer tw.Close()

		// 1. Add data/school-cms.db
		if err := addFileToTar(tw, snapshotPath, "data/school-cms.db"); err != nil {
			return
		}

		// 2. Add uploads/* (excluding .cache)
		uploadRoot := mgr.TenantUploadDir(slug)
		_ = filepath.Walk(uploadRoot, func(path string, info os.FileInfo, walkErr error) error {
			if walkErr != nil || info.IsDir() {
				return nil
			}
			rel, err := filepath.Rel(uploadRoot, path)
			if err != nil {
				return nil
			}
			slashRel := filepath.ToSlash(rel)
			if strings.HasPrefix(slashRel, ".cache/") || slashRel == ".cache" {
				return nil
			}
			return addFileToTar(tw, path, "uploads/"+slashRel)
		})
	}
}

func addFileToTar(tw *tar.Writer, diskPath, archiveName string) error {
	f, err := os.Open(diskPath)
	if err != nil {
		return err
	}
	defer f.Close()

	info, err := f.Stat()
	if err != nil {
		return err
	}

	hdr := &tar.Header{
		Name:    archiveName,
		Mode:    0644,
		Size:    info.Size(),
		ModTime: info.ModTime(),
	}
	if err := tw.WriteHeader(hdr); err != nil {
		return err
	}
	_, err = io.Copy(tw, f)
	return err
}
