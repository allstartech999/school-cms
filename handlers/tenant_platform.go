package handlers

import (
	"archive/tar"
	"compress/gzip"
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"school-cms/tenant"
	"strings"
	"sync"
	"time"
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

// NewTenantExportHandler handles GET /api/v1/platform/tenants/{slug}/export
// Protected by PLATFORM_ADMIN_TOKEN. Streams a .tar.gz bundle ready for docker-compose.sqlite.yml.
func NewTenantExportHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		expected := strings.TrimSpace(os.Getenv("PLATFORM_ADMIN_TOKEN"))
		if expected == "" {
			WriteError(w, http.StatusForbidden, "PLATFORM_ADMIN_TOKEN is not configured")
			return
		}
		provided := strings.TrimSpace(r.Header.Get("X-Platform-Token"))
		if !checkConstantTimeToken(provided, expected) {
			WriteError(w, http.StatusUnauthorized, "Invalid or missing platform admin token")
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
