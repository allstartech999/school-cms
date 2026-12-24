package handlers

import (
	"bytes"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"school-cms/tenant"
	"testing"
)

func TestCustomDomainRequestVerifyAndDelete_CNAMEOnly(t *testing.T) {
	token := "custom-domain-admin-token"
	t.Setenv("PLATFORM_ADMIN_TOKEN", token)
	t.Setenv("BASE_DOMAIN", "schools.krufame.work")
	t.Setenv("CUSTOM_DOMAIN_CNAME_TARGET", "cname.krufame.work")

	origTXT := lookupTXTFunc
	origCNAME := lookupCNAMEFunc
	defer func() {
		lookupTXTFunc = origTXT
		lookupCNAMEFunc = origCNAME
	}()

	mgr := newTestTenantManager(t)
	createH := NewTenantCreateHandler(mgr)
	getH := NewTenantCustomDomainGetHandler(mgr)
	reqH := NewTenantCustomDomainRequestHandler(mgr)
	verifyH := NewTenantCustomDomainVerifyHandler(mgr)
	delH := NewTenantCustomDomainDeleteHandler(mgr)
	askH := NewCaddyAskHandler(mgr)

	authReq := func(method, target, slug, body string) *http.Request {
		var r *http.Request
		if body != "" {
			r = httptest.NewRequest(method, target, bytes.NewBufferString(body))
		} else {
			r = httptest.NewRequest(method, target, nil)
		}
		r.Header.Set("X-Platform-Token", token)
		if slug != "" {
			r.SetPathValue("slug", slug)
		}
		return r
	}

	// Create two tenants
	for _, payload := range []string{
		`{"slug":"school-one","name":"School One"}`,
		`{"slug":"school-two","name":"School Two"}`,
	} {
		w := httptest.NewRecorder()
		createH(w, authReq(http.MethodPost, "/api/v1/platform/tenants", "", payload))
		if w.Code != http.StatusCreated {
			t.Fatalf("expected 201 creating tenant, got %d: %s", w.Code, w.Body.String())
		}
	}

	// Reject platform CNAME target & primary domain
	for _, bad := range []string{"cname.krufame.work", "schools.krufame.work", "school-one.krufame.work"} {
		w := httptest.NewRecorder()
		reqH(w, authReq(http.MethodPost, "/api/v1/platform/tenants/school-one/custom-domain/request", "school-one", `{"custom_domain":"`+bad+`"}`))
		if w.Code != http.StatusBadRequest {
			t.Fatalf("expected 400 for disallowed domain %q, got %d: %s", bad, w.Code, w.Body.String())
		}
	}

	// 1. Request custom domain for school-one
	wReq := httptest.NewRecorder()
	reqH(wReq, authReq(http.MethodPost, "/api/v1/platform/tenants/school-one/custom-domain/request", "school-one", `{"custom_domain":"www.school-one.ac.th"}`))
	if wReq.Code != http.StatusOK {
		t.Fatalf("expected 200 requesting custom domain, got %d: %s", wReq.Code, wReq.Body.String())
	}
	var st CustomDomainStatusResponse
	if err := json.Unmarshal(wReq.Body.Bytes(), &st); err != nil {
		t.Fatal(err)
	}
	if st.Status != tenant.CustomDomainPending || st.PendingCustomDomain != "www.school-one.ac.th" || st.CustomDomain != "" {
		t.Fatalf("unexpected pending status: %+v", st)
	}
	if st.CNAMERecord == nil || st.CNAMERecord.Target != "cname.krufame.work" {
		t.Fatalf("expected CNAME instruction targeting cname.krufame.work, got %+v", st.CNAMERecord)
	}
	if st.TXTRecord == nil || st.TXTRecord.Name != "_school-cms.www.school-one.ac.th" || st.TXTRecord.Value == "" {
		t.Fatalf("expected TXT instruction, got %+v", st.TXTRecord)
	}

	// Pending domain must NOT pass caddy-ask or route yet
	askPending := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=www.school-one.ac.th", nil)
	askPending.RemoteAddr = "127.0.0.1:50000"
	wAskPending := httptest.NewRecorder()
	askH(wAskPending, askPending)
	if wAskPending.Code != http.StatusNotFound {
		t.Fatalf("expected caddy-ask 404 for unverified pending domain, got %d", wAskPending.Code)
	}

	// 2. Verify fails when TXT matches but CNAME is wrong
	lookupTXTFunc = func(name string) ([]string, error) {
		if name == st.TXTRecord.Name {
			return []string{st.TXTRecord.Value}, nil
		}
		return nil, errors.New("no txt")
	}
	lookupCNAMEFunc = func(host string) (string, error) {
		return "wrong.example.com.", nil
	}
	wBadCNAME := httptest.NewRecorder()
	verifyH(wBadCNAME, authReq(http.MethodPost, "/api/v1/platform/tenants/school-one/custom-domain/verify", "school-one", ""))
	if wBadCNAME.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 when CNAME mismatches, got %d: %s", wBadCNAME.Code, wBadCNAME.Body.String())
	}

	// 3. Verify fails when CNAME matches but TXT is missing
	lookupTXTFunc = func(name string) ([]string, error) {
		return nil, errors.New("nxdomain")
	}
	lookupCNAMEFunc = func(host string) (string, error) {
		return "cname.krufame.work.", nil
	}
	wBadTXT := httptest.NewRecorder()
	verifyH(wBadTXT, authReq(http.MethodPost, "/api/v1/platform/tenants/school-one/custom-domain/verify", "school-one", ""))
	if wBadTXT.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 when TXT missing, got %d: %s", wBadTXT.Code, wBadTXT.Body.String())
	}

	// 4. Verify succeeds when both TXT and CNAME match
	lookupTXTFunc = func(name string) ([]string, error) {
		return []string{st.TXTRecord.Value}, nil
	}
	lookupCNAMEFunc = func(host string) (string, error) {
		return "CNAME.krufame.work.", nil
	}
	wOK := httptest.NewRecorder()
	verifyH(wOK, authReq(http.MethodPost, "/api/v1/platform/tenants/school-one/custom-domain/verify", "school-one", ""))
	if wOK.Code != http.StatusOK {
		t.Fatalf("expected 200 on valid DNS verification, got %d: %s", wOK.Code, wOK.Body.String())
	}

	// Now caddy-ask allows the verified custom domain
	askOK := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=www.school-one.ac.th", nil)
	askOK.RemoteAddr = "127.0.0.1:50000"
	wAskOK := httptest.NewRecorder()
	askH(wAskOK, askOK)
	if wAskOK.Code != http.StatusOK {
		t.Fatalf("expected caddy-ask 200 for verified domain, got %d", wAskOK.Code)
	}

	// GET reflects verified state with token cleared
	wGet := httptest.NewRecorder()
	getH(wGet, authReq(http.MethodGet, "/api/v1/platform/tenants/school-one/custom-domain", "school-one", ""))
	var got CustomDomainStatusResponse
	_ = json.Unmarshal(wGet.Body.Bytes(), &got)
	if got.Status != tenant.CustomDomainVerified || got.CustomDomain != "www.school-one.ac.th" || got.TXTRecord != nil {
		t.Fatalf("unexpected verified GET response: %+v", got)
	}

	// Another tenant cannot hijack the verified custom domain
	wConflict := httptest.NewRecorder()
	reqH(wConflict, authReq(http.MethodPost, "/api/v1/platform/tenants/school-two/custom-domain/request", "school-two", `{"custom_domain":"www.school-one.ac.th"}`))
	if wConflict.Code != http.StatusConflict {
		t.Fatalf("expected 409 when another tenant claims verified domain, got %d: %s", wConflict.Code, wConflict.Body.String())
	}

	// 5. Delete clears domain and caddy-ask returns 404 again
	wDel := httptest.NewRecorder()
	delH(wDel, authReq(http.MethodDelete, "/api/v1/platform/tenants/school-one/custom-domain", "school-one", ""))
	if wDel.Code != http.StatusOK {
		t.Fatalf("expected 200 deleting custom domain, got %d: %s", wDel.Code, wDel.Body.String())
	}
	askAfter := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=www.school-one.ac.th", nil)
	askAfter.RemoteAddr = "127.0.0.1:50000"
	wAskAfter := httptest.NewRecorder()
	askH(wAskAfter, askAfter)
	if wAskAfter.Code != http.StatusNotFound {
		t.Fatalf("expected caddy-ask 404 after delete, got %d", wAskAfter.Code)
	}
}
