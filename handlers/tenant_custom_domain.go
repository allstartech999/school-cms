package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"school-cms/tenant"
	"strings"
	"time"

	"gorm.io/gorm"
)

// DNS lookup overrides for unit testing.
var (
	lookupTXTFunc   = net.LookupTXT
	lookupCNAMEFunc = net.LookupCNAME
)

const customDomainTXTRecordPrefix = "_school-cms."
const customDomainTXTValuePrefix = "school-cms-verify="

// DNSRecordInstruction describes a DNS record a school must configure.
type DNSRecordInstruction struct {
	Type   string `json:"type"`
	Name   string `json:"name"`
	Target string `json:"target,omitempty"`
	Value  string `json:"value,omitempty"`
}

// CustomDomainStatusResponse describes the current custom domain state and DNS setup instructions.
type CustomDomainStatusResponse struct {
	Slug                string                `json:"slug"`
	PrimaryDomain       string                `json:"primary_domain"`
	CustomDomain        string                `json:"custom_domain,omitempty"`
	PendingCustomDomain string                `json:"pending_custom_domain,omitempty"`
	Status              string                `json:"status"`
	CNAMETarget         string                `json:"cname_target,omitempty"`
	VerifiedAt          *time.Time            `json:"verified_at,omitempty"`
	CNAMERecord         *DNSRecordInstruction `json:"cname_record,omitempty"`
	TXTRecord           *DNSRecordInstruction `json:"txt_record,omitempty"`
}

// getCustomDomainCNAMETarget returns the configured CNAME target for custom domains
// (dynamic-IP friendly: schools point a CNAME here instead of a static A record).
func getCustomDomainCNAMETarget() string {
	target := tenant.NormalizeHost(os.Getenv("CUSTOM_DOMAIN_CNAME_TARGET"))
	if target == "" {
		target = tenant.NormalizeHost(os.Getenv("BASE_DOMAIN"))
	}
	return target
}

func generateDomainVerificationToken() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

func buildCustomDomainStatus(rec *tenant.TenantRecord) CustomDomainStatusResponse {
	status := rec.CustomDomainStatus
	if status == "" {
		if rec.CustomDomain != "" {
			status = tenant.CustomDomainVerified
		} else {
			status = tenant.CustomDomainNone
		}
	}
	target := getCustomDomainCNAMETarget()
	resp := CustomDomainStatusResponse{
		Slug:                rec.Slug,
		PrimaryDomain:       rec.Domain,
		CustomDomain:        rec.CustomDomain,
		PendingCustomDomain: rec.PendingCustomDomain,
		Status:              status,
		CNAMETarget:         target,
		VerifiedAt:          rec.CustomDomainVerifiedAt,
	}

	activeOrPending := rec.PendingCustomDomain
	if activeOrPending == "" {
		activeOrPending = rec.CustomDomain
	}
	if activeOrPending != "" && target != "" {
		resp.CNAMERecord = &DNSRecordInstruction{
			Type:   "CNAME",
			Name:   activeOrPending,
			Target: target,
		}
	}
	if rec.PendingCustomDomain != "" && rec.CustomDomainToken != "" {
		resp.TXTRecord = &DNSRecordInstruction{
			Type:  "TXT",
			Name:  customDomainTXTRecordPrefix + rec.PendingCustomDomain,
			Value: customDomainTXTValuePrefix + rec.CustomDomainToken,
		}
	}
	return resp
}

func loadTenantForCustomDomain(w http.ResponseWriter, r *http.Request, mgr *tenant.Manager) (*tenant.TenantRecord, bool) {
	if !requirePlatformAdmin(w, r) {
		return nil, false
	}
	slug := strings.ToLower(strings.TrimSpace(r.PathValue("slug")))
	rec, err := mgr.Registry().GetBySlug(slug)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			WriteError(w, http.StatusNotFound, "Tenant not found")
			return nil, false
		}
		WriteError(w, http.StatusInternalServerError, "Failed to load tenant: "+err.Error())
		return nil, false
	}
	return rec, true
}

// NewTenantCustomDomainGetHandler handles GET /api/v1/platform/tenants/{slug}/custom-domain.
func NewTenantCustomDomainGetHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rec, ok := loadTenantForCustomDomain(w, r, mgr)
		if !ok {
			return
		}
		WriteJSON(w, http.StatusOK, buildCustomDomainStatus(rec))
	}
}

// CustomDomainRequestPayload defines body for POST /api/v1/platform/tenants/{slug}/custom-domain/request.
type CustomDomainRequestPayload struct {
	CustomDomain string `json:"custom_domain"`
}

// NewTenantCustomDomainRequestHandler handles POST /api/v1/platform/tenants/{slug}/custom-domain/request.
// Stores a pending_custom_domain + verification token without activating routing or TLS until DNS is verified.
func NewTenantCustomDomainRequestHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rec, ok := loadTenantForCustomDomain(w, r, mgr)
		if !ok {
			return
		}

		r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
		var req CustomDomainRequestPayload
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
			return
		}

		cd := tenant.NormalizeHost(req.CustomDomain)
		if err := tenant.IsValidDomain(cd); err != nil {
			WriteError(w, http.StatusBadRequest, err.Error())
			return
		}
		if cd == tenant.NormalizeHost(rec.Domain) {
			WriteError(w, http.StatusBadRequest, "custom_domain cannot be the same as the tenant primary domain")
			return
		}
		if cnameTarget := getCustomDomainCNAMETarget(); cnameTarget != "" && cd == cnameTarget {
			WriteError(w, http.StatusBadRequest, "custom_domain cannot be the platform CNAME target")
			return
		}
		if baseDomain := tenant.NormalizeHost(os.Getenv("BASE_DOMAIN")); baseDomain != "" && cd == baseDomain {
			WriteError(w, http.StatusBadRequest, "custom_domain cannot be the platform base domain")
			return
		}

		taken, err := mgr.Registry().IsDomainTaken(cd, rec.Slug)
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to validate custom domain")
			return
		}
		if taken {
			WriteError(w, http.StatusConflict, "Custom domain is already in use by another tenant")
			return
		}

		token, err := generateDomainVerificationToken()
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to generate verification token")
			return
		}

		updates := map[string]any{
			"pending_custom_domain": cd,
			"custom_domain_token":   token,
			"custom_domain_status":  tenant.CustomDomainPending,
		}
		if err := mgr.Registry().UpdateFields(rec.Slug, updates); err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to save custom domain request: "+err.Error())
			return
		}

		updated, err := mgr.Registry().GetBySlug(rec.Slug)
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to reload tenant: "+err.Error())
			return
		}
		WriteJSON(w, http.StatusOK, buildCustomDomainStatus(updated))
	}
}

// NewTenantCustomDomainVerifyHandler handles POST /api/v1/platform/tenants/{slug}/custom-domain/verify.
// Verifies ownership via TXT (_school-cms.<domain>) and routing via CNAME (<domain> -> CUSTOM_DOMAIN_CNAME_TARGET).
// No static A record / public IP is required.
func NewTenantCustomDomainVerifyHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rec, ok := loadTenantForCustomDomain(w, r, mgr)
		if !ok {
			return
		}

		pending := tenant.NormalizeHost(rec.PendingCustomDomain)
		if pending == "" || rec.CustomDomainToken == "" {
			WriteError(w, http.StatusBadRequest, "No pending custom domain verification request for this tenant")
			return
		}

		taken, err := mgr.Registry().IsDomainTaken(pending, rec.Slug)
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to validate custom domain")
			return
		}
		if taken {
			WriteError(w, http.StatusConflict, "Custom domain is already in use by another tenant")
			return
		}

		expectedTXTName := customDomainTXTRecordPrefix + pending
		expectedTXTValue := customDomainTXTValuePrefix + rec.CustomDomainToken
		txtVerified := false
		var txtErr string
		txtRecords, err := lookupTXTFunc(expectedTXTName)
		if err != nil {
			txtErr = err.Error()
		} else {
			for _, v := range txtRecords {
				if strings.TrimSpace(v) == expectedTXTValue {
					txtVerified = true
					break
				}
			}
		}

		expectedCNAME := getCustomDomainCNAMETarget()
		cnameVerified := expectedCNAME == ""
		var foundCNAME, cnameErr string
		if expectedCNAME != "" {
			resolved, err := lookupCNAMEFunc(pending)
			if err != nil {
				cnameErr = err.Error()
			} else {
				foundCNAME = tenant.NormalizeHost(resolved)
				cnameVerified = foundCNAME == expectedCNAME
			}
		}

		if !txtVerified || !cnameVerified {
			WriteJSON(w, http.StatusUnprocessableEntity, map[string]any{
				"verified":       false,
				"message":        "DNS records not verified yet; please wait for DNS propagation and try again",
				"txt_verified":   txtVerified,
				"txt_error":      txtErr,
				"cname_verified": cnameVerified,
				"cname_error":    cnameErr,
				"found_cname":    foundCNAME,
				"expected_cname": expectedCNAME,
				"custom_domain":  buildCustomDomainStatus(rec),
			})
			return
		}

		now := time.Now().UTC()
		updates := map[string]any{
			"custom_domain":             pending,
			"pending_custom_domain":     "",
			"custom_domain_token":       "",
			"custom_domain_status":      tenant.CustomDomainVerified,
			"custom_domain_verified_at": &now,
		}
		if err := mgr.Registry().UpdateFields(rec.Slug, updates); err != nil {
			WriteError(w, http.StatusInternalServerError, fmt.Sprintf("Failed to activate verified custom domain: %v", err))
			return
		}

		updated, err := mgr.Registry().GetBySlug(rec.Slug)
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to reload tenant: "+err.Error())
			return
		}

		WriteJSON(w, http.StatusOK, map[string]any{
			"verified":       true,
			"txt_verified":   true,
			"cname_verified": true,
			"message":        "Custom domain verified and activated",
			"custom_domain":  buildCustomDomainStatus(updated),
			"tenant":         buildTenantSummary(mgr, *updated),
		})
	}
}

// NewTenantCustomDomainDeleteHandler handles DELETE /api/v1/platform/tenants/{slug}/custom-domain.
// Removes both active and pending custom domain configuration for a tenant.
func NewTenantCustomDomainDeleteHandler(mgr *tenant.Manager) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rec, ok := loadTenantForCustomDomain(w, r, mgr)
		if !ok {
			return
		}

		updates := map[string]any{
			"custom_domain":             "",
			"pending_custom_domain":     "",
			"custom_domain_token":       "",
			"custom_domain_status":      tenant.CustomDomainNone,
			"custom_domain_verified_at": nil,
		}
		if err := mgr.Registry().UpdateFields(rec.Slug, updates); err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to clear custom domain: "+err.Error())
			return
		}

		updated, err := mgr.Registry().GetBySlug(rec.Slug)
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to reload tenant: "+err.Error())
			return
		}
		WriteJSON(w, http.StatusOK, map[string]any{
			"message":       "Custom domain removed",
			"custom_domain": buildCustomDomainStatus(updated),
		})
	}
}
