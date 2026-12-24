package handlers

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"school-cms/db"
	"school-cms/tenant"
	"testing"
	"time"

	"gorm.io/gorm"
)

func newTestTenantManager(t *testing.T) *tenant.Manager {
	t.Helper()
	tmpDir := t.TempDir()
	regDB, err := db.OpenSQLiteDB(filepath.Join(tmpDir, "registry.db"))
	if err != nil {
		t.Fatal(err)
	}
	reg, err := tenant.NewRegistry(regDB)
	if err != nil {
		t.Fatal(err)
	}
	mgr, err := tenant.NewManager(reg, tenant.ManagerConfig{
		DataRoot:    filepath.Join(tmpDir, "tenants"),
		BaseDomain:  "krufame.work",
		MaxOpenDBs:  8,
		IdleTimeout: 5 * time.Minute,
		OpenDB: func(dbPath string) (*gorm.DB, error) {
			d, err := db.OpenSQLiteDB(dbPath)
			if err != nil {
				return nil, err
			}
			if err := db.AutoMigrateAll(d); err != nil {
				return nil, err
			}
			return d, nil
		},
	})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(mgr.Close)
	return mgr
}

func TestPlatformSignupAskAndExport(t *testing.T) {
	mgr := newTestTenantManager(t)
	t.Setenv("PLATFORM_ADMIN_TOKEN", "super-secret-platform-token")
	t.Setenv("SIGNUP_TOKEN", "")

	// Reset rate limiter for isolated test run
	signupRateMu.Lock()
	signupRateTable = make(map[string]signupRateEntry)
	signupRateMu.Unlock()

	signupH := NewTenantSignupHandler(mgr)
	askH := NewCaddyAskHandler(mgr)
	exportH := NewTenantExportHandler(mgr)

	// 1. Reserved slug rejected
	badBody := `{"slug":"admin","name":"Bad","admin_user":"admin","admin_pass":"password123"}`
	wBad := httptest.NewRecorder()
	signupH(wBad, httptest.NewRequest(http.MethodPost, "/api/v1/platform/signup", bytes.NewBufferString(badBody)))
	if wBad.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for reserved slug, got %d", wBad.Code)
	}

	// 2. Valid signup succeeds and ignores spoofed domain field
	goodBody := `{"slug":"myschool","name":"My School","domain":"evil.example.com","admin_user":"admin","admin_pass":"password123"}`
	wOK := httptest.NewRecorder()
	signupH(wOK, httptest.NewRequest(http.MethodPost, "/api/v1/platform/signup", bytes.NewBufferString(goodBody)))
	if wOK.Code != http.StatusCreated {
		t.Fatalf("expected 201 for valid signup, got %d: %s", wOK.Code, wOK.Body.String())
	}
	var resp map[string]any
	_ = json.Unmarshal(wOK.Body.Bytes(), &resp)
	if resp["url"] != "https://myschool.krufame.work" {
		t.Fatalf("expected domain derived from BASE_DOMAIN, got %v", resp["url"])
	}

	// 3. Duplicate slug rejected
	wDup := httptest.NewRecorder()
	signupH(wDup, httptest.NewRequest(http.MethodPost, "/api/v1/platform/signup", bytes.NewBufferString(goodBody)))
	if wDup.Code != http.StatusConflict {
		t.Fatalf("expected 409 for duplicate slug, got %d", wDup.Code)
	}

	// 4. Caddy ask endpoint (loopback allowed, external IP rejected)
	reqAskOK := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=myschool.krufame.work", nil)
	reqAskOK.RemoteAddr = "127.0.0.1:54321"
	wAskOK := httptest.NewRecorder()
	askH(wAskOK, reqAskOK)
	if wAskOK.Code != http.StatusOK {
		t.Fatalf("expected 200 for active domain from loopback, got %d", wAskOK.Code)
	}
	reqAskExt := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=myschool.krufame.work", nil)
	reqAskExt.RemoteAddr = "203.0.113.10:54321"
	wAskExt := httptest.NewRecorder()
	askH(wAskExt, reqAskExt)
	if wAskExt.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for caddy-ask from external IP, got %d", wAskExt.Code)
	}
	reqAsk404 := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-ask?domain=unknown.krufame.work", nil)
	reqAsk404.RemoteAddr = "127.0.0.1:54321"
	wAsk404 := httptest.NewRecorder()
	askH(wAsk404, reqAsk404)
	if wAsk404.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for unknown domain, got %d", wAsk404.Code)
	}

	// 5. Seed a file in uploads and a file in .cache to verify export skips .cache
	upDir := mgr.TenantUploadDir("myschool")
	_ = os.MkdirAll(filepath.Join(upDir, ".cache"), 0755)
	_ = os.WriteFile(filepath.Join(upDir, "logo.png"), []byte("pngdata"), 0644)
	_ = os.WriteFile(filepath.Join(upDir, ".cache", "thumb.webp"), []byte("cached"), 0644)

	// Export without token -> 401
	reqUnauth := httptest.NewRequest(http.MethodGet, "/api/v1/platform/tenants/myschool/export", nil)
	reqUnauth.SetPathValue("slug", "myschool")
	wUnauth := httptest.NewRecorder()
	exportH(wUnauth, reqUnauth)
	if wUnauth.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without platform token, got %d", wUnauth.Code)
	}

	// Export with token -> valid tar.gz with data/school-cms.db and uploads/logo.png, no .cache
	reqExp := httptest.NewRequest(http.MethodGet, "/api/v1/platform/tenants/myschool/export", nil)
	reqExp.SetPathValue("slug", "myschool")
	reqExp.Header.Set("X-Platform-Token", "super-secret-platform-token")
	wExp := httptest.NewRecorder()
	exportH(wExp, reqExp)
	if wExp.Code != http.StatusOK {
		t.Fatalf("expected 200 for export, got %d: %s", wExp.Code, wExp.Body.String())
	}

	gzr, err := gzip.NewReader(bytes.NewReader(wExp.Body.Bytes()))
	if err != nil {
		t.Fatalf("invalid gzip stream: %v", err)
	}
	defer gzr.Close()
	tr := tar.NewReader(gzr)
	files := make(map[string]bool)
	for {
		hdr, err := tr.Next()
		if err == io.EOF {
			break
		}
		if err != nil {
			t.Fatalf("invalid tar entry: %v", err)
		}
		files[hdr.Name] = true
	}
	if !files["data/school-cms.db"] {
		t.Fatalf("expected data/school-cms.db in export, got %v", files)
	}
	if !files["uploads/logo.png"] {
		t.Fatalf("expected uploads/logo.png in export, got %v", files)
	}
	if files["uploads/.cache/thumb.webp"] {
		t.Fatalf("export must exclude uploads/.cache/*, got %v", files)
	}
}

func TestPlatformTenantCRUD(t *testing.T) {
	mgr := newTestTenantManager(t)
	token := "phase1-admin-token"
	t.Setenv("PLATFORM_ADMIN_TOKEN", token)

	listH := NewTenantListHandler(mgr)
	createH := NewTenantCreateHandler(mgr)
	getH := NewTenantGetHandler(mgr)
	updateH := NewTenantUpdateHandler(mgr)
	deleteH := NewTenantDeleteHandler(mgr)

	authReq := func(method, target, body string) *http.Request {
		var r *http.Request
		if body != "" {
			r = httptest.NewRequest(method, target, bytes.NewBufferString(body))
		} else {
			r = httptest.NewRequest(method, target, nil)
		}
		r.Header.Set("X-Platform-Token", token)
		return r
	}

	// 1. Unauthorized without token
	wUnauth := httptest.NewRecorder()
	listH(wUnauth, httptest.NewRequest(http.MethodGet, "/api/v1/platform/tenants", nil))
	if wUnauth.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without token, got %d", wUnauth.Code)
	}

	// 2. Create two tenants with custom quota & custom domain
	wA := httptest.NewRecorder()
	createH(wA, authReq(http.MethodPost, "/api/v1/platform/tenants",
		`{"slug":"school-a","name":"School A","disk_quota_mb":512,"custom_domain":"www.school-a.ac.th"}`))
	if wA.Code != http.StatusCreated {
		t.Fatalf("expected 201 for school-a, got %d: %s", wA.Code, wA.Body.String())
	}

	wB := httptest.NewRecorder()
	createH(wB, authReq(http.MethodPost, "/api/v1/platform/tenants",
		`{"slug":"school-b","name":"School B","disk_quota_mb":256}`))
	if wB.Code != http.StatusCreated {
		t.Fatalf("expected 201 for school-b, got %d: %s", wB.Code, wB.Body.String())
	}

	// Duplicate custom domain on creation rejected
	wDupCD := httptest.NewRecorder()
	createH(wDupCD, authReq(http.MethodPost, "/api/v1/platform/tenants",
		`{"slug":"school-c","name":"School C","custom_domain":"www.school-a.ac.th"}`))
	if wDupCD.Code != http.StatusConflict {
		t.Fatalf("expected 409 for duplicate custom domain, got %d", wDupCD.Code)
	}

	// 3. Seed upload file for school-a and verify live usage in list + get
	payload := bytes.Repeat([]byte("a"), 2048)
	upDirA := mgr.TenantUploadDir("school-a")
	if err := os.MkdirAll(upDirA, 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(upDirA, "photo.bin"), payload, 0644); err != nil {
		t.Fatal(err)
	}

	wList := httptest.NewRecorder()
	listH(wList, authReq(http.MethodGet, "/api/v1/platform/tenants", ""))
	if wList.Code != http.StatusOK {
		t.Fatalf("expected 200 for list, got %d: %s", wList.Code, wList.Body.String())
	}
	var listResp struct {
		Tenants []TenantSummary `json:"tenants"`
		Total   int             `json:"total"`
	}
	if err := json.Unmarshal(wList.Body.Bytes(), &listResp); err != nil {
		t.Fatal(err)
	}
	if listResp.Total != 2 || len(listResp.Tenants) != 2 {
		t.Fatalf("expected 2 tenants, got %d", listResp.Total)
	}

	reqGetA := authReq(http.MethodGet, "/api/v1/platform/tenants/school-a", "")
	reqGetA.SetPathValue("slug", "school-a")
	wGetA := httptest.NewRecorder()
	getH(wGetA, reqGetA)
	if wGetA.Code != http.StatusOK {
		t.Fatalf("expected 200 for get school-a, got %d: %s", wGetA.Code, wGetA.Body.String())
	}
	var getResp struct {
		Tenant TenantSummary `json:"tenant"`
	}
	if err := json.Unmarshal(wGetA.Body.Bytes(), &getResp); err != nil {
		t.Fatal(err)
	}
	if getResp.Tenant.Usage.UploadsBytes != 2048 {
		t.Fatalf("expected 2048 uploads_bytes, got %d", getResp.Tenant.Usage.UploadsBytes)
	}
	if getResp.Tenant.Usage.DBBytes <= 0 {
		t.Fatalf("expected positive db_bytes, got %d", getResp.Tenant.Usage.DBBytes)
	}
	if getResp.Tenant.DiskQuotaMB != 512 {
		t.Fatalf("expected 512 MB quota, got %d", getResp.Tenant.DiskQuotaMB)
	}

	// 4. PATCH validation & updates
	reqBadQuota := authReq(http.MethodPatch, "/api/v1/platform/tenants/school-b", `{"disk_quota_mb":0}`)
	reqBadQuota.SetPathValue("slug", "school-b")
	wBadQuota := httptest.NewRecorder()
	updateH(wBadQuota, reqBadQuota)
	if wBadQuota.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for quota <= 0, got %d", wBadQuota.Code)
	}

	reqBadDomain := authReq(http.MethodPatch, "/api/v1/platform/tenants/school-b", `{"custom_domain":"not a domain"}`)
	reqBadDomain.SetPathValue("slug", "school-b")
	wBadDomain := httptest.NewRecorder()
	updateH(wBadDomain, reqBadDomain)
	if wBadDomain.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid domain, got %d", wBadDomain.Code)
	}

	reqTakenDomain := authReq(http.MethodPatch, "/api/v1/platform/tenants/school-b", `{"custom_domain":"www.school-a.ac.th"}`)
	reqTakenDomain.SetPathValue("slug", "school-b")
	wTakenDomain := httptest.NewRecorder()
	updateH(wTakenDomain, reqTakenDomain)
	if wTakenDomain.Code != http.StatusConflict {
		t.Fatalf("expected 409 for duplicate custom domain on PATCH, got %d", wTakenDomain.Code)
	}

	reqPatchB := authReq(http.MethodPatch, "/api/v1/platform/tenants/school-b",
		`{"name":"School B Updated","disk_quota_mb":2048,"custom_domain":"portal.school-b.ac.th"}`)
	reqPatchB.SetPathValue("slug", "school-b")
	wPatchB := httptest.NewRecorder()
	updateH(wPatchB, reqPatchB)
	if wPatchB.Code != http.StatusOK {
		t.Fatalf("expected 200 for valid PATCH, got %d: %s", wPatchB.Code, wPatchB.Body.String())
	}
	var patchResp struct {
		Tenant TenantSummary `json:"tenant"`
	}
	_ = json.Unmarshal(wPatchB.Body.Bytes(), &patchResp)
	if patchResp.Tenant.Name != "School B Updated" || patchResp.Tenant.DiskQuotaMB != 2048 || patchResp.Tenant.CustomDomain != "portal.school-b.ac.th" {
		t.Fatalf("unexpected PATCH result: %+v", patchResp.Tenant)
	}

	// Clear custom domain
	reqClearCD := authReq(http.MethodPatch, "/api/v1/platform/tenants/school-b", `{"custom_domain":""}`)
	reqClearCD.SetPathValue("slug", "school-b")
	wClearCD := httptest.NewRecorder()
	updateH(wClearCD, reqClearCD)
	if wClearCD.Code != http.StatusOK {
		t.Fatalf("expected 200 clearing custom_domain, got %d", wClearCD.Code)
	}
	recB, _ := mgr.Registry().GetBySlug("school-b")
	if recB.CustomDomain != "" {
		t.Fatalf("expected empty custom_domain, got %q", recB.CustomDomain)
	}

	// 5. DELETE default (safe suspend, keeps data on disk)
	reqDelSuspend := authReq(http.MethodDelete, "/api/v1/platform/tenants/school-a", "")
	reqDelSuspend.SetPathValue("slug", "school-a")
	wDelSuspend := httptest.NewRecorder()
	deleteH(wDelSuspend, reqDelSuspend)
	if wDelSuspend.Code != http.StatusOK {
		t.Fatalf("expected 200 for safe delete, got %d: %s", wDelSuspend.Code, wDelSuspend.Body.String())
	}
	recA, err := mgr.Registry().GetBySlug("school-a")
	if err != nil || recA.Status != tenant.StatusSuspended {
		t.Fatalf("expected school-a suspended, got rec=%+v err=%v", recA, err)
	}
	if _, err := os.Stat(mgr.TenantDir("school-a")); err != nil {
		t.Fatalf("expected school-a dir preserved on suspend, got %v", err)
	}

	// 6. DELETE ?purge=true (removes registry entry and disk directory)
	reqDelPurge := authReq(http.MethodDelete, "/api/v1/platform/tenants/school-a?purge=true", "")
	reqDelPurge.SetPathValue("slug", "school-a")
	wDelPurge := httptest.NewRecorder()
	deleteH(wDelPurge, reqDelPurge)
	if wDelPurge.Code != http.StatusOK {
		t.Fatalf("expected 200 for purge delete, got %d: %s", wDelPurge.Code, wDelPurge.Body.String())
	}
	if _, err := mgr.Registry().GetBySlug("school-a"); err == nil {
		t.Fatalf("expected school-a removed from registry after purge")
	}
	if _, err := os.Stat(mgr.TenantDir("school-a")); !os.IsNotExist(err) {
		t.Fatalf("expected school-a dir removed after purge, got %v", err)
	}
}

type fakeContainerRuntime struct {
	pulled  []string
	pullErr error
	created []tenant.ContainerSpec
	started []string
	stopped []string
	removed []string
	status  map[string]string
}

func (f *fakeContainerRuntime) Pull(image string) error {
	f.pulled = append(f.pulled, image)
	return f.pullErr
}

func (f *fakeContainerRuntime) CreateAndStart(spec tenant.ContainerSpec) (tenant.ContainerInfo, error) {
	f.created = append(f.created, spec)
	if f.status == nil {
		f.status = make(map[string]string)
	}
	f.status[spec.ContainerName] = "running"
	return tenant.ContainerInfo{
		ContainerName: spec.ContainerName,
		UpstreamURL:   "http://" + spec.ContainerName + ":8080",
	}, nil
}

func (f *fakeContainerRuntime) Start(name string) error {
	f.started = append(f.started, name)
	f.status[name] = "running"
	return nil
}

func (f *fakeContainerRuntime) Stop(name string) error {
	f.stopped = append(f.stopped, name)
	f.status[name] = "exited"
	return nil
}

func (f *fakeContainerRuntime) Remove(name string) error {
	f.removed = append(f.removed, name)
	delete(f.status, name)
	return nil
}

func (f *fakeContainerRuntime) Status(name string) (string, error) {
	if st, ok := f.status[name]; ok {
		return st, nil
	}
	return "not_found", nil
}

func newTestManagerWithDocker(t *testing.T, rt tenant.ContainerRuntime) *tenant.Manager {
	t.Helper()
	tmpDir := t.TempDir()
	regDB, err := db.OpenSQLiteDB(filepath.Join(tmpDir, "registry.db"))
	if err != nil {
		t.Fatal(err)
	}
	reg, err := tenant.NewRegistry(regDB)
	if err != nil {
		t.Fatal(err)
	}
	mgr, err := tenant.NewManager(reg, tenant.ManagerConfig{
		DataRoot:             filepath.Join(tmpDir, "tenants"),
		BaseDomain:           "krufame.work",
		MaxOpenDBs:           8,
		IdleTimeout:          5 * time.Minute,
		Docker:               rt,
		DefaultImage:         "ghcr.io/allstartech999/school-cms:latest",
		DefaultCPULimit:      0.5,
		DefaultMemoryLimitMB: 512,
		ContainerPort:        8080,
		DockerNetwork:        "school-cms-net",
		OpenDB: func(dbPath string) (*gorm.DB, error) {
			d, err := db.OpenSQLiteDB(dbPath)
			if err != nil {
				return nil, err
			}
			if err := db.AutoMigrateAll(d); err != nil {
				return nil, err
			}
			return d, nil
		},
	})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(mgr.Close)
	return mgr
}

func TestDedicatedContainerLifecycleAndCaddyRoutes(t *testing.T) {
	token := "phase2-admin-token"
	t.Setenv("PLATFORM_ADMIN_TOKEN", token)
	t.Setenv("SHARED_POOL_UPSTREAM", "http://shared-cms:8080")

	authReq := func(method, target, body string) *http.Request {
		var r *http.Request
		if body != "" {
			r = httptest.NewRequest(method, target, bytes.NewBufferString(body))
		} else {
			r = httptest.NewRequest(method, target, nil)
		}
		r.Header.Set("X-Platform-Token", token)
		return r
	}

	// 1. Dedicated creation returns 501 when Docker runtime is disabled
	mgrNoDocker := newTestManagerWithDocker(t, nil)
	createDisabledH := NewTenantCreateHandler(mgrNoDocker)
	wDis := httptest.NewRecorder()
	createDisabledH(wDis, authReq(http.MethodPost, "/api/v1/platform/tenants",
		`{"slug":"bigschool","name":"Big School","hosting_mode":"dedicated"}`))
	if wDis.Code != http.StatusNotImplemented {
		t.Fatalf("expected 501 when dedicated Docker runtime is disabled, got %d: %s", wDis.Code, wDis.Body.String())
	}

	// 2. With Docker runtime enabled: create shared + dedicated tenants
	fake := &fakeContainerRuntime{}
	mgr := newTestManagerWithDocker(t, fake)
	createH := NewTenantCreateHandler(mgr)
	getH := NewTenantGetHandler(mgr)
	updateH := NewTenantUpdateHandler(mgr)
	deleteH := NewTenantDeleteHandler(mgr)
	routesH := NewCaddyRoutesHandler(mgr)

	wShared := httptest.NewRecorder()
	createH(wShared, authReq(http.MethodPost, "/api/v1/platform/tenants",
		`{"slug":"smallschool","name":"Small School"}`))
	if wShared.Code != http.StatusCreated {
		t.Fatalf("expected 201 for shared tenant, got %d: %s", wShared.Code, wShared.Body.String())
	}

	wDed := httptest.NewRecorder()
	createH(wDed, authReq(http.MethodPost, "/api/v1/platform/tenants",
		`{"slug":"bigschool","name":"Big School","hosting_mode":"dedicated","image_tag":"ghcr.io/allstartech999/school-cms:v1.5.0","cpu_limit":1.5,"memory_limit_mb":1024,"disk_quota_mb":5120,"custom_domain":"www.bigschool.ac.th"}`))
	if wDed.Code != http.StatusCreated {
		t.Fatalf("expected 201 for dedicated tenant, got %d: %s", wDed.Code, wDed.Body.String())
	}
	if len(fake.created) != 1 {
		t.Fatalf("expected 1 created container, got %d", len(fake.created))
	}
	spec := fake.created[0]
	if spec.ContainerName != "school-cms-bigschool" || spec.CPULimit != 1.5 || spec.MemoryLimitMB != 1024 || spec.Image != "ghcr.io/allstartech999/school-cms:v1.5.0" {
		t.Fatalf("unexpected container spec: %+v", spec)
	}

	// ResolveContext on shared pool refuses dedicated tenant to prevent SQLite contention
	if _, err := mgr.ResolveContext("bigschool.krufame.work"); err != tenant.ErrTenantDedicated {
		t.Fatalf("expected ErrTenantDedicated from ResolveContext, got %v", err)
	}

	// GET returns container_status: running
	reqGet := authReq(http.MethodGet, "/api/v1/platform/tenants/bigschool", "")
	reqGet.SetPathValue("slug", "bigschool")
	wGet := httptest.NewRecorder()
	getH(wGet, reqGet)
	var getResp struct {
		Tenant TenantSummary `json:"tenant"`
	}
	_ = json.Unmarshal(wGet.Body.Bytes(), &getResp)
	if getResp.Tenant.ContainerStatus != "running" || getResp.Tenant.UpstreamURL != "http://school-cms-bigschool:8080" {
		t.Fatalf("unexpected dedicated summary: %+v", getResp.Tenant)
	}

	// 3. Caddy routes returns shared upstream for smallschool and container upstream for bigschool
	reqRoutes := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-routes", nil)
	reqRoutes.RemoteAddr = "127.0.0.1:44444"
	wRoutes := httptest.NewRecorder()
	routesH(wRoutes, reqRoutes)
	if wRoutes.Code != http.StatusOK {
		t.Fatalf("expected 200 for caddy-routes, got %d: %s", wRoutes.Code, wRoutes.Body.String())
	}
	var routesResp struct {
		Routes []CaddyRoute `json:"routes"`
		Total  int          `json:"total"`
	}
	_ = json.Unmarshal(wRoutes.Body.Bytes(), &routesResp)
	if routesResp.Total != 2 {
		t.Fatalf("expected 2 caddy routes, got %d", routesResp.Total)
	}
	routeBySlug := map[string]CaddyRoute{}
	for _, rt := range routesResp.Routes {
		routeBySlug[rt.Slug] = rt
	}
	if routeBySlug["smallschool"].UpstreamURL != "http://shared-cms:8080" {
		t.Fatalf("expected shared upstream for smallschool, got %q", routeBySlug["smallschool"].UpstreamURL)
	}
	if routeBySlug["bigschool"].UpstreamURL != "http://school-cms-bigschool:8080" {
		t.Fatalf("expected dedicated upstream for bigschool, got %q", routeBySlug["bigschool"].UpstreamURL)
	}

	// 4. PATCH status suspend -> Stop, reactivate -> Start
	reqSuspend := authReq(http.MethodPatch, "/api/v1/platform/tenants/bigschool", `{"status":"suspended"}`)
	reqSuspend.SetPathValue("slug", "bigschool")
	wSuspend := httptest.NewRecorder()
	updateH(wSuspend, reqSuspend)
	if wSuspend.Code != http.StatusOK || len(fake.stopped) != 1 {
		t.Fatalf("expected 200 and 1 stop call, code=%d stopped=%v", wSuspend.Code, fake.stopped)
	}
	reqActivate := authReq(http.MethodPatch, "/api/v1/platform/tenants/bigschool", `{"status":"active"}`)
	reqActivate.SetPathValue("slug", "bigschool")
	wActivate := httptest.NewRecorder()
	updateH(wActivate, reqActivate)
	if wActivate.Code != http.StatusOK || len(fake.started) != 1 {
		t.Fatalf("expected 200 and 1 start call, code=%d started=%v", wActivate.Code, fake.started)
	}

	// 5. DELETE default stops container, DELETE ?purge=true removes container & dir
	reqDelStop := authReq(http.MethodDelete, "/api/v1/platform/tenants/bigschool", "")
	reqDelStop.SetPathValue("slug", "bigschool")
	wDelStop := httptest.NewRecorder()
	deleteH(wDelStop, reqDelStop)
	if wDelStop.Code != http.StatusOK || len(fake.stopped) != 2 {
		t.Fatalf("expected safe delete to stop container, code=%d stopped=%v", wDelStop.Code, fake.stopped)
	}
	reqDelPurge := authReq(http.MethodDelete, "/api/v1/platform/tenants/bigschool?purge=true", "")
	reqDelPurge.SetPathValue("slug", "bigschool")
	wDelPurge := httptest.NewRecorder()
	deleteH(wDelPurge, reqDelPurge)
	if wDelPurge.Code != http.StatusOK || len(fake.removed) != 1 {
		t.Fatalf("expected purge delete to remove container, code=%d removed=%v", wDelPurge.Code, fake.removed)
	}
}

func TestPromoteAndUpgradeDedicatedTenant(t *testing.T) {
	token := "phase3-admin-token"
	t.Setenv("PLATFORM_ADMIN_TOKEN", token)
	t.Setenv("SHARED_POOL_UPSTREAM", "http://shared-cms:8080")

	fake := &fakeContainerRuntime{}
	mgr := newTestManagerWithDocker(t, fake)
	createH := NewTenantCreateHandler(mgr)
	promoteH := NewTenantPromoteHandler(mgr)
	upgradeH := NewTenantUpgradeHandler(mgr)
	routesH := NewCaddyRoutesHandler(mgr)

	authReq := func(method, target, body string) *http.Request {
		var r *http.Request
		if body != "" {
			r = httptest.NewRequest(method, target, bytes.NewBufferString(body))
		} else {
			r = httptest.NewRequest(method, target, nil)
		}
		r.Header.Set("X-Platform-Token", token)
		return r
	}

	// 1. Create a shared tenant and seed an upload file
	wCreate := httptest.NewRecorder()
	createH(wCreate, authReq(http.MethodPost, "/api/v1/platform/tenants", `{"slug":"growingschool","name":"Growing School"}`))
	if wCreate.Code != http.StatusCreated {
		t.Fatalf("expected 201 for shared tenant, got %d: %s", wCreate.Code, wCreate.Body.String())
	}
	seedFile := filepath.Join(mgr.TenantUploadDir("growingschool"), "banner.png")
	if err := os.WriteFile(seedFile, []byte("banner-bytes"), 0644); err != nil {
		t.Fatal(err)
	}

	// Upgrading a shared tenant before promote -> 409
	reqUpgEarly := authReq(http.MethodPost, "/api/v1/platform/tenants/growingschool/upgrade", `{"image_tag":"ghcr.io/allstartech999/school-cms:v1.5.0"}`)
	reqUpgEarly.SetPathValue("slug", "growingschool")
	wUpgEarly := httptest.NewRecorder()
	upgradeH(wUpgEarly, reqUpgEarly)
	if wUpgEarly.Code != http.StatusConflict {
		t.Fatalf("expected 409 upgrading shared tenant, got %d: %s", wUpgEarly.Code, wUpgEarly.Body.String())
	}

	// 2. Promote shared -> dedicated
	reqPromote := authReq(http.MethodPost, "/api/v1/platform/tenants/growingschool/promote",
		`{"image_tag":"ghcr.io/allstartech999/school-cms:v1.4.0","cpu_limit":1,"memory_limit_mb":768}`)
	reqPromote.SetPathValue("slug", "growingschool")
	wPromote := httptest.NewRecorder()
	promoteH(wPromote, reqPromote)
	if wPromote.Code != http.StatusOK {
		t.Fatalf("expected 200 on promote, got %d: %s", wPromote.Code, wPromote.Body.String())
	}
	var promoteResp struct {
		Tenant TenantSummary `json:"tenant"`
	}
	_ = json.Unmarshal(wPromote.Body.Bytes(), &promoteResp)
	if promoteResp.Tenant.HostingMode != tenant.HostingModeDedicated ||
		promoteResp.Tenant.ContainerStatus != "running" ||
		promoteResp.Tenant.ImageTag != "ghcr.io/allstartech999/school-cms:v1.4.0" ||
		promoteResp.Tenant.CPULimit != 1 ||
		promoteResp.Tenant.MemoryLimitMB != 768 {
		t.Fatalf("unexpected promote response: %+v", promoteResp.Tenant)
	}

	// Data preserved and shared pool no longer opens its SQLite DB
	if b, err := os.ReadFile(seedFile); err != nil || string(b) != "banner-bytes" {
		t.Fatalf("expected upload file preserved after promote, got err=%v data=%q", err, string(b))
	}
	if _, err := mgr.ResolveContext("growingschool.krufame.work"); err != tenant.ErrTenantDedicated {
		t.Fatalf("expected ErrTenantDedicated after promote, got %v", err)
	}

	// Promoting again -> 409
	reqPromoteAgain := authReq(http.MethodPost, "/api/v1/platform/tenants/growingschool/promote", `{}`)
	reqPromoteAgain.SetPathValue("slug", "growingschool")
	wPromoteAgain := httptest.NewRecorder()
	promoteH(wPromoteAgain, reqPromoteAgain)
	if wPromoteAgain.Code != http.StatusConflict {
		t.Fatalf("expected 409 promoting already-dedicated tenant, got %d", wPromoteAgain.Code)
	}

	// Caddy route switched to dedicated container upstream
	reqRoutes := httptest.NewRequest(http.MethodGet, "/api/v1/platform/caddy-routes", nil)
	reqRoutes.RemoteAddr = "127.0.0.1:44444"
	wRoutes := httptest.NewRecorder()
	routesH(wRoutes, reqRoutes)
	var routesResp struct {
		Routes []CaddyRoute `json:"routes"`
	}
	_ = json.Unmarshal(wRoutes.Body.Bytes(), &routesResp)
	if len(routesResp.Routes) != 1 || routesResp.Routes[0].UpstreamURL != "http://school-cms-growingschool:8080" {
		t.Fatalf("expected caddy route switched to dedicated container, got %+v", routesResp.Routes)
	}

	// 3. Upgrade dedicated container image & resources
	reqUpgrade := authReq(http.MethodPost, "/api/v1/platform/tenants/growingschool/upgrade",
		`{"image_tag":"ghcr.io/allstartech999/school-cms:v1.5.0","cpu_limit":2,"memory_limit_mb":1024}`)
	reqUpgrade.SetPathValue("slug", "growingschool")
	wUpgrade := httptest.NewRecorder()
	upgradeH(wUpgrade, reqUpgrade)
	if wUpgrade.Code != http.StatusOK {
		t.Fatalf("expected 200 on upgrade, got %d: %s", wUpgrade.Code, wUpgrade.Body.String())
	}
	var upgResp struct {
		Tenant TenantSummary `json:"tenant"`
	}
	_ = json.Unmarshal(wUpgrade.Body.Bytes(), &upgResp)
	if upgResp.Tenant.ImageTag != "ghcr.io/allstartech999/school-cms:v1.5.0" ||
		upgResp.Tenant.CPULimit != 2 ||
		upgResp.Tenant.MemoryLimitMB != 1024 ||
		upgResp.Tenant.ContainerStatus != "running" {
		t.Fatalf("unexpected upgrade response: %+v", upgResp.Tenant)
	}
	if len(fake.removed) != 1 || len(fake.created) != 2 {
		t.Fatalf("expected old container removed and new created, removed=%d created=%d", len(fake.removed), len(fake.created))
	}
	if len(fake.pulled) != 1 || fake.pulled[0] != "ghcr.io/allstartech999/school-cms:v1.5.0" {
		t.Fatalf("expected image pulled before recreating container, pulled=%v", fake.pulled)
	}

	// 4. Failed pull during upgrade must not remove the running container
	fake.pullErr = errors.New("registry unavailable")
	reqUpgradeFail := authReq(http.MethodPost, "/api/v1/platform/tenants/growingschool/upgrade",
		`{"image_tag":"ghcr.io/allstartech999/school-cms:v1.6.0"}`)
	reqUpgradeFail.SetPathValue("slug", "growingschool")
	wUpgradeFail := httptest.NewRecorder()
	upgradeH(wUpgradeFail, reqUpgradeFail)
	if wUpgradeFail.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 when pull fails, got %d: %s", wUpgradeFail.Code, wUpgradeFail.Body.String())
	}
	if len(fake.removed) != 1 || len(fake.created) != 2 {
		t.Fatalf("expected existing container untouched when pull fails, removed=%d created=%d", len(fake.removed), len(fake.created))
	}
}
