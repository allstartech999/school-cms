package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"school-cms/tenant"
	"strings"
	"time"
)

var (
	adminCustomDomainTenantMgr *tenant.Manager
	managerProxyHTTPClient     = &http.Client{Timeout: 15 * time.Second}
)

// SetCustomDomainTenantManager wires the multi-tenant Manager into school-admin self-service custom domain endpoints.
func SetCustomDomainTenantManager(mgr *tenant.Manager) {
	adminCustomDomainTenantMgr = mgr
}

func getManagerSelfServiceConfig() (managerURL, slug, token string, enabled bool) {
	managerURL = strings.TrimRight(strings.TrimSpace(os.Getenv("MANAGER_URL")), "/")
	slug = strings.ToLower(strings.TrimSpace(os.Getenv("SCHOOL_SLUG")))
	token = strings.TrimSpace(os.Getenv("SCHOOL_DOMAIN_TOKEN"))
	return managerURL, slug, token, managerURL != "" && slug != "" && token != ""
}

func requireSchoolAdmin(w http.ResponseWriter, r *http.Request) bool {
	requester := GetAuthenticatedUser(r)
	if requester == nil || requester.Role != "admin" {
		WriteError(w, http.StatusForbidden, "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น")
		return false
	}
	return true
}

func proxyManagerCustomDomain(w http.ResponseWriter, r *http.Request, method, suffix string, body []byte) {
	mgrURL, slug, tok, _ := getManagerSelfServiceConfig()
	targetURL := fmt.Sprintf("%s/api/v1/self-service/schools/%s/custom-domain%s", mgrURL, url.PathEscape(slug), suffix)

	var reader io.Reader
	if len(body) > 0 {
		reader = bytes.NewReader(body)
	}
	req, err := http.NewRequestWithContext(r.Context(), method, targetURL, reader)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "สร้างคำขอไปยังระบบจัดการกลางไม่สำเร็จ")
		return
	}
	req.Header.Set("X-School-Domain-Token", tok)
	if len(body) > 0 {
		req.Header.Set("Content-Type", "application/json")
	}

	resp, err := managerProxyHTTPClient.Do(req)
	if err != nil {
		WriteError(w, http.StatusBadGateway, "ไม่สามารถเชื่อมต่อระบบจัดการกลางได้ กรุณาลองใหม่อีกครั้ง")
		return
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	var parsed map[string]any
	if err := json.Unmarshal(respBody, &parsed); err != nil {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.WriteHeader(resp.StatusCode)
		_, _ = w.Write(respBody)
		return
	}
	parsed["available"] = true
	parsed["managed"] = true
	parsed["mode"] = "dedicated"
	WriteJSON(w, resp.StatusCode, parsed)
}

func sharedTenantCustomDomainStatus(mgr *tenant.Manager, slug string) (map[string]any, int) {
	rec, err := mgr.Registry().GetBySlug(slug)
	if err != nil {
		return map[string]any{"error": "Tenant not found"}, http.StatusNotFound
	}
	st := buildCustomDomainStatus(rec)
	raw, _ := json.Marshal(st)
	out := map[string]any{}
	_ = json.Unmarshal(raw, &out)
	out["available"] = true
	out["managed"] = true
	out["mode"] = "shared"
	return out, http.StatusOK
}

// AdminGetCustomDomain handles GET /api/v1/admin/custom-domain.
func AdminGetCustomDomain(w http.ResponseWriter, r *http.Request) {
	if !requireSchoolAdmin(w, r) {
		return
	}
	if tc := tenant.FromContext(r.Context()); tc != nil && adminCustomDomainTenantMgr != nil {
		out, code := sharedTenantCustomDomainStatus(adminCustomDomainTenantMgr, tc.Slug)
		WriteJSON(w, code, out)
		return
	}
	if _, _, _, ok := getManagerSelfServiceConfig(); ok {
		proxyManagerCustomDomain(w, r, http.MethodGet, "", nil)
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{
		"available": false,
		"managed":   false,
		"status":    "none",
		"message":   "การติดตั้งแบบ Self-Hosted ให้ตั้งค่าโดเมนผ่าน DNS / Caddyfile และตัวแปร SITE_URL",
	})
}

// AdminRequestCustomDomain handles POST /api/v1/admin/custom-domain/request.
func AdminRequestCustomDomain(w http.ResponseWriter, r *http.Request) {
	if !requireSchoolAdmin(w, r) {
		return
	}
	rawBody, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<20))
	if err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if tc := tenant.FromContext(r.Context()); tc != nil && adminCustomDomainTenantMgr != nil {
		var req CustomDomainRequestPayload
		if err := json.Unmarshal(rawBody, &req); err != nil {
			WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
			return
		}
		rec, err := adminCustomDomainTenantMgr.Registry().GetBySlug(tc.Slug)
		if err != nil {
			WriteError(w, http.StatusNotFound, "Tenant not found")
			return
		}
		cd := tenant.NormalizeHost(req.CustomDomain)
		if err := tenant.IsValidDomain(cd); err != nil {
			WriteError(w, http.StatusBadRequest, err.Error())
			return
		}
		if cd == tenant.NormalizeHost(rec.Domain) {
			WriteError(w, http.StatusBadRequest, "ไม่สามารถใช้โดเมนหลักเดิมของโรงเรียนซ้ำได้")
			return
		}
		if target := getCustomDomainCNAMETarget(); target != "" && cd == target {
			WriteError(w, http.StatusBadRequest, "ไม่สามารถใช้โดเมนเป้าหมาย CNAME ของระบบกลางได้")
			return
		}
		if base := tenant.NormalizeHost(os.Getenv("BASE_DOMAIN")); base != "" && cd == base {
			WriteError(w, http.StatusBadRequest, "ไม่สามารถใช้โดเมนหลักของแพลตฟอร์มได้")
			return
		}
		taken, err := adminCustomDomainTenantMgr.Registry().IsDomainTaken(cd, tc.Slug)
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to validate custom domain")
			return
		}
		if taken {
			WriteError(w, http.StatusConflict, "โดเมนนี้ถูกใช้งานโดยโรงเรียนอื่นแล้ว")
			return
		}
		tok, err := generateDomainVerificationToken()
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to generate verification token")
			return
		}
		if err := adminCustomDomainTenantMgr.Registry().UpdateFields(tc.Slug, map[string]any{
			"pending_custom_domain": cd,
			"custom_domain_token":   tok,
			"custom_domain_status":  tenant.CustomDomainPending,
		}); err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to save custom domain request")
			return
		}
		out, code := sharedTenantCustomDomainStatus(adminCustomDomainTenantMgr, tc.Slug)
		WriteJSON(w, code, out)
		return
	}

	if _, _, _, ok := getManagerSelfServiceConfig(); ok {
		proxyManagerCustomDomain(w, r, http.MethodPost, "/request", rawBody)
		return
	}
	WriteError(w, http.StatusBadRequest, "ระบบนี้ไม่ได้เปิดใช้งาน Self-Service Custom Domain")
}

// AdminVerifyCustomDomain handles POST /api/v1/admin/custom-domain/verify.
func AdminVerifyCustomDomain(w http.ResponseWriter, r *http.Request) {
	if !requireSchoolAdmin(w, r) {
		return
	}
	if tc := tenant.FromContext(r.Context()); tc != nil && adminCustomDomainTenantMgr != nil {
		rec, err := adminCustomDomainTenantMgr.Registry().GetBySlug(tc.Slug)
		if err != nil {
			WriteError(w, http.StatusNotFound, "Tenant not found")
			return
		}
		pending := tenant.NormalizeHost(rec.PendingCustomDomain)
		if pending == "" || rec.CustomDomainToken == "" {
			WriteError(w, http.StatusBadRequest, "ยังไม่มีคำขอเชื่อมต่อ Custom Domain ที่รอยืนยัน")
			return
		}
		taken, err := adminCustomDomainTenantMgr.Registry().IsDomainTaken(pending, tc.Slug)
		if err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to validate custom domain")
			return
		}
		if taken {
			WriteError(w, http.StatusConflict, "โดเมนนี้ถูกใช้งานโดยโรงเรียนอื่นแล้ว")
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
				"available":      true,
				"managed":        true,
				"mode":           "shared",
				"verified":       false,
				"txt_verified":   txtVerified,
				"txt_error":      txtErr,
				"cname_verified": cnameVerified,
				"cname_error":    cnameErr,
				"found_cname":    foundCNAME,
				"expected_cname": expectedCNAME,
				"message":        "ยังไม่พบค่า DNS ที่ถูกต้องครบทั้ง TXT และ CNAME กรุณารอ DNS กระจายแล้วกดตรวจสอบอีกครั้ง",
				"custom_domain":  buildCustomDomainStatus(rec),
			})
			return
		}
		now := time.Now().UTC()
		if err := adminCustomDomainTenantMgr.Registry().UpdateFields(tc.Slug, map[string]any{
			"custom_domain":             pending,
			"pending_custom_domain":     "",
			"custom_domain_token":       "",
			"custom_domain_status":      tenant.CustomDomainVerified,
			"custom_domain_verified_at": &now,
		}); err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to activate custom domain")
			return
		}
		updated, _ := adminCustomDomainTenantMgr.Registry().GetBySlug(tc.Slug)
		WriteJSON(w, http.StatusOK, map[string]any{
			"available":      true,
			"managed":        true,
			"mode":           "shared",
			"verified":       true,
			"txt_verified":   true,
			"cname_verified": true,
			"message":        fmt.Sprintf("ยืนยันและเปิดใช้งานโดเมน %s เรียบร้อยแล้ว", pending),
			"custom_domain":  buildCustomDomainStatus(updated),
		})
		return
	}

	if _, _, _, ok := getManagerSelfServiceConfig(); ok {
		proxyManagerCustomDomain(w, r, http.MethodPost, "/verify", nil)
		return
	}
	WriteError(w, http.StatusBadRequest, "ระบบนี้ไม่ได้เปิดใช้งาน Self-Service Custom Domain")
}

// AdminDeleteCustomDomain handles DELETE /api/v1/admin/custom-domain.
func AdminDeleteCustomDomain(w http.ResponseWriter, r *http.Request) {
	if !requireSchoolAdmin(w, r) {
		return
	}
	if tc := tenant.FromContext(r.Context()); tc != nil && adminCustomDomainTenantMgr != nil {
		if err := adminCustomDomainTenantMgr.Registry().UpdateFields(tc.Slug, map[string]any{
			"custom_domain":             "",
			"pending_custom_domain":     "",
			"custom_domain_token":       "",
			"custom_domain_status":      tenant.CustomDomainNone,
			"custom_domain_verified_at": nil,
		}); err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to remove custom domain")
			return
		}
		out, code := sharedTenantCustomDomainStatus(adminCustomDomainTenantMgr, tc.Slug)
		WriteJSON(w, code, map[string]any{
			"available":     true,
			"managed":       true,
			"mode":          "shared",
			"message":       "ลบ Custom Domain เรียบร้อยแล้ว",
			"custom_domain": out,
		})
		return
	}
	if _, _, _, ok := getManagerSelfServiceConfig(); ok {
		proxyManagerCustomDomain(w, r, http.MethodDelete, "", nil)
		return
	}
	WriteError(w, http.StatusBadRequest, "ระบบนี้ไม่ได้เปิดใช้งาน Self-Service Custom Domain")
}
