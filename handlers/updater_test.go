package handlers

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync/atomic"
	"testing"
)

func resetUpdateCacheForTest() {
	updateCacheMu.Lock()
	cachedRelease = nil
	cachedRepo = ""
	updateCacheMu.Unlock()
	setUpdateStatus("idle", "ready", "", "")
}

func TestCompareVersions(t *testing.T) {
	cases := []struct {
		a, b string
		want int
		ok   bool
	}{
		{"v1.0.0", "v1.0.1", -1, true},
		{"v1.2.0", "v1.10.0", -1, true},
		{"1.2.3", "v1.2.3", 0, true},
		{"v2.0.0", "v1.9.9", 1, true},
		{"v1.0", "v1.0.1", -1, true},
		{"v1.2.0-beta.1", "v1.2.0", 0, true},
		{"dev", "v1.0.0", 0, false},
		{"invalid", "v1.0.0", 0, false},
	}

	for _, tc := range cases {
		got, ok := compareVersions(tc.a, tc.b)
		if ok != tc.ok || got != tc.want {
			t.Errorf("compareVersions(%q, %q) = (%d, %v), want (%d, %v)", tc.a, tc.b, got, ok, tc.want, tc.ok)
		}
	}
}

func TestParseChecksumFile(t *testing.T) {
	validHash := strings.Repeat("a", 64)
	otherHash := strings.Repeat("b", 64)
	content := fmt.Sprintf("# comment line\n%s  school-cms-linux-amd64\n%s *release-assets/school-cms-linux-arm64\n", validHash, otherHash)

	got, err := parseChecksumFile(content, "school-cms-linux-amd64")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got != validHash {
		t.Fatalf("got %q, want %q", got, validHash)
	}

	gotArm, err := parseChecksumFile(content, "school-cms-linux-arm64")
	if err != nil {
		t.Fatalf("unexpected error for arm64: %v", err)
	}
	if gotArm != otherHash {
		t.Fatalf("got %q, want %q", gotArm, otherHash)
	}

	if _, err := parseChecksumFile(content, "missing-file"); err == nil {
		t.Fatalf("expected error for missing checksum entry")
	}

	badContent := "not-a-hash  school-cms-linux-amd64\n"
	if _, err := parseChecksumFile(badContent, "school-cms-linux-amd64"); err == nil {
		t.Fatalf("expected error for malformed hash")
	}
}

func TestCheckSystemUpdate_RoleProtection(t *testing.T) {
	_, editorToken := createTempBackupUsers(t)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/update/check", nil)
	req.Header.Set("X-Admin-Token", editorToken)
	w := httptest.NewRecorder()
	CheckSystemUpdate(w, req)
	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403 for editor update check, got %d", w.Code)
	}

	reqApply := httptest.NewRequest(http.MethodPost, "/api/v1/admin/update/apply", nil)
	reqApply.Header.Set("X-Admin-Token", editorToken)
	wApply := httptest.NewRecorder()
	ApplySystemUpdate(wApply, reqApply)
	if wApply.Code != http.StatusForbidden {
		t.Errorf("expected 403 for editor update apply, got %d", wApply.Code)
	}
}

func TestCheckSystemUpdate_WithMockReleaseAndCache(t *testing.T) {
	adminToken, _ := createTempBackupUsers(t)
	resetUpdateCacheForTest()

	oldBase := githubAPIBaseURL
	oldVer := buildVersion
	defer func() {
		githubAPIBaseURL = oldBase
		buildVersion = oldVer
		resetUpdateCacheForTest()
	}()

	assetName := expectedBinaryAssetName(runtime.GOOS, runtime.GOARCH)
	var hits atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hits.Add(1)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(githubRelease{
			TagName:     "v1.5.0",
			Name:        "School CMS v1.5.0",
			Body:        "Added one-click updater",
			HTMLURL:     "https://github.com/allstartech999/school-cms/releases/tag/v1.5.0",
			PublishedAt: "2026-12-20T08:00:00Z",
			Assets: []githubAsset{
				{Name: assetName, BrowserDownloadURL: "https://github.com/allstartech999/school-cms/releases/download/v1.5.0/" + assetName, Size: 123456},
				{Name: "checksums.txt", BrowserDownloadURL: "https://github.com/allstartech999/school-cms/releases/download/v1.5.0/checksums.txt", Size: 200},
			},
		})
	}))
	defer srv.Close()

	githubAPIBaseURL = srv.URL
	buildVersion = "v1.4.0"
	t.Setenv("DEPLOY_MODE", "binary")

	// First request fetches live
	req1 := httptest.NewRequest(http.MethodGet, "/api/v1/admin/update/check", nil)
	req1.Header.Set("X-Admin-Token", adminToken)
	w1 := httptest.NewRecorder()
	CheckSystemUpdate(w1, req1)
	if w1.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w1.Code, w1.Body.String())
	}
	var res1 UpdateCheckResponse
	if err := json.Unmarshal(w1.Body.Bytes(), &res1); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if !res1.HasUpdate || res1.LatestVersion != "v1.5.0" || res1.Cached {
		t.Fatalf("unexpected response 1: %+v", res1)
	}

	// Second request hits cache
	req2 := httptest.NewRequest(http.MethodGet, "/api/v1/admin/update/check", nil)
	req2.Header.Set("X-Admin-Token", adminToken)
	w2 := httptest.NewRecorder()
	CheckSystemUpdate(w2, req2)
	var res2 UpdateCheckResponse
	_ = json.Unmarshal(w2.Body.Bytes(), &res2)
	if !res2.Cached {
		t.Errorf("expected second check to hit cache")
	}
	if hits.Load() != 1 {
		t.Errorf("expected 1 upstream call, got %d", hits.Load())
	}

	// Force refresh bypasses cache
	req3 := httptest.NewRequest(http.MethodGet, "/api/v1/admin/update/check?force=1", nil)
	req3.Header.Set("X-Admin-Token", adminToken)
	w3 := httptest.NewRecorder()
	CheckSystemUpdate(w3, req3)
	if hits.Load() != 2 {
		t.Errorf("expected 2 upstream calls after force=1, got %d", hits.Load())
	}
}

func TestApplySystemUpdate_RejectsDockerAndDev(t *testing.T) {
	adminToken, _ := createTempBackupUsers(t)
	oldVer := buildVersion
	defer func() { buildVersion = oldVer }()

	t.Setenv("DEPLOY_MODE", "docker")
	buildVersion = "v1.0.0"
	req := httptest.NewRequest(http.MethodPost, "/api/v1/admin/update/apply", nil)
	req.Header.Set("X-Admin-Token", adminToken)
	w := httptest.NewRecorder()
	ApplySystemUpdate(w, req)
	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400 in docker mode, got %d: %s", w.Code, w.Body.String())
	}

	t.Setenv("DEPLOY_MODE", "binary")
	buildVersion = "dev"
	reqDev := httptest.NewRequest(http.MethodPost, "/api/v1/admin/update/apply", nil)
	reqDev.Header.Set("X-Admin-Token", adminToken)
	wDev := httptest.NewRecorder()
	ApplySystemUpdate(wDev, reqDev)
	if wDev.Code != http.StatusBadRequest {
		t.Errorf("expected 400 in dev mode, got %d: %s", wDev.Code, wDev.Body.String())
	}
}

func TestDownloadFileWithSHA256(t *testing.T) {
	payload := []byte("fake-school-cms-binary-content")
	sum := sha256.Sum256(payload)
	want := hex.EncodeToString(sum[:])

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write(payload)
	}))
	defer srv.Close()

	oldBase := githubAPIBaseURL
	githubAPIBaseURL = srv.URL
	defer func() { githubAPIBaseURL = oldBase }()

	tmp := filepath.Join(t.TempDir(), "school-cms-bin")
	got, err := downloadFileWithSHA256(srv.URL+"/bin", tmp)
	if err != nil {
		t.Fatalf("download failed: %v", err)
	}
	if got != want {
		t.Fatalf("sha256 mismatch: got %s, want %s", got, want)
	}
	if _, err := os.Stat(tmp); err != nil {
		t.Fatalf("expected downloaded file to exist: %v", err)
	}
}

func TestDockerWatchtowerUpdateFlow(t *testing.T) {
	adminToken, _ := createTempBackupUsers(t)
	resetUpdateCacheForTest()

	oldBase := githubAPIBaseURL
	oldVer := buildVersion
	oldTrigger := triggerWatchtowerUpdateFunc
	defer func() {
		githubAPIBaseURL = oldBase
		buildVersion = oldVer
		triggerWatchtowerUpdateFunc = oldTrigger
		resetUpdateCacheForTest()
	}()

	// Mock GitHub Releases API
	ghSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(githubRelease{
			TagName: "v2.0.0",
			Name:    "School CMS v2.0.0",
			Body:    "New Docker image with updated libs",
		})
	}))
	defer ghSrv.Close()

	// Mock Watchtower HTTP API server (for TCP reachability check)
	wtSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))
	defer wtSrv.Close()

	called := make(chan string, 1)
	triggerWatchtowerUpdateFunc = func(updateURL, token string) {
		called <- updateURL + "|" + token
	}

	githubAPIBaseURL = ghSrv.URL
	buildVersion = "v1.0.0"
	t.Setenv("DEPLOY_MODE", "docker")
	t.Setenv("WATCHTOWER_UPDATE_URL", wtSrv.URL+"/v1/update")
	t.Setenv("WATCHTOWER_UPDATE_TOKEN", "secret-token-123")

	// Check endpoint should report watchtower strategy & can_self_update=true
	reqCheck := httptest.NewRequest(http.MethodGet, "/api/v1/admin/update/check?force=1", nil)
	reqCheck.Header.Set("X-Admin-Token", adminToken)
	wCheck := httptest.NewRecorder()
	CheckSystemUpdate(wCheck, reqCheck)
	if wCheck.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", wCheck.Code, wCheck.Body.String())
	}
	var checkRes UpdateCheckResponse
	if err := json.Unmarshal(wCheck.Body.Bytes(), &checkRes); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if !checkRes.CanSelfUpdate || !checkRes.DockerAutoUpdate || checkRes.UpdateStrategy != "watchtower" {
		t.Fatalf("expected watchtower self-update enabled, got %+v", checkRes)
	}

	// Apply endpoint should backup and trigger watchtower
	reqApply := httptest.NewRequest(http.MethodPost, "/api/v1/admin/update/apply", nil)
	reqApply.Header.Set("X-Admin-Token", adminToken)
	wApply := httptest.NewRecorder()
	ApplySystemUpdate(wApply, reqApply)
	if wApply.Code != http.StatusOK {
		t.Fatalf("expected 200 apply, got %d: %s", wApply.Code, wApply.Body.String())
	}

	var applyRes map[string]any
	if err := json.Unmarshal(wApply.Body.Bytes(), &applyRes); err != nil {
		t.Fatalf("decode apply response failed: %v", err)
	}
	if applyRes["strategy"] != "watchtower" || applyRes["restarting"] != true {
		t.Fatalf("unexpected apply response: %+v", applyRes)
	}

	// Cleanup backup file created in temp test run
	if bp, ok := applyRes["backup_path"].(string); ok && bp != "" {
		_ = os.Remove(bp)
	}

	got := <-called
	want := wtSrv.URL + "/v1/update|secret-token-123"
	if got != want {
		t.Fatalf("watchtower trigger mismatch: got %q, want %q", got, want)
	}
}

func TestManagedModeDisablesSelfUpdate(t *testing.T) {
	adminToken, _ := createTempBackupUsers(t)
	oldVer := buildVersion
	defer func() { buildVersion = oldVer }()

	buildVersion = "v1.0.0"
	t.Setenv("DISABLE_SELF_UPDATE", "true")
	t.Setenv("DEPLOY_MODE", "docker")

	// nil release path
	resNil := buildUpdateCheckResponse(nil, false, "allstartech999/school-cms")
	if !resNil.Managed || resNil.CanSelfUpdate || resNil.UpdateStrategy != "managed" {
		t.Fatalf("expected managed mode with nil release, got %+v", resNil)
	}

	// non-nil release path
	resRel := buildUpdateCheckResponse(&githubRelease{TagName: "v2.0.0"}, false, "allstartech999/school-cms")
	if !resRel.Managed || resRel.CanSelfUpdate || resRel.UpdateStrategy != "managed" {
		t.Fatalf("expected managed mode with release, got %+v", resRel)
	}

	// ApplySystemUpdate returns 403 in managed mode
	req := httptest.NewRequest(http.MethodPost, "/api/v1/admin/update/apply", nil)
	req.Header.Set("X-Admin-Token", adminToken)
	w := httptest.NewRecorder()
	ApplySystemUpdate(w, req)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 when DISABLE_SELF_UPDATE=true, got %d: %s", w.Code, w.Body.String())
	}
}

func TestHandlePendingUpdateOnStartup_AutoRollback(t *testing.T) {
	dir := t.TempDir()
	exePath := filepath.Join(dir, "school-cms")
	bakPath := exePath + ".bak"

	if err := os.WriteFile(exePath, []byte("broken-v2-binary"), 0o755); err != nil {
		t.Fatalf("write exe: %v", err)
	}
	if err := os.WriteFile(bakPath, []byte("good-v1-binary"), 0o755); err != nil {
		t.Fatalf("write bak: %v", err)
	}
	if err := writePendingUpdateMarker(exePath, pendingUpdateMarker{
		PreviousVersion: "v1.0.0",
		TargetVersion:   "v2.0.0",
		BackupExePath:   bakPath,
		StartedAt:       "2026-12-28T00:00:00Z",
		Attempts:        0,
	}); err != nil {
		t.Fatalf("write marker: %v", err)
	}

	// First startup: increments attempts to 1, does not roll back yet.
	rolledBack, msg, err := handlePendingUpdateOnStartupForExe(exePath)
	if err != nil {
		t.Fatalf("first startup err: %v", err)
	}
	if rolledBack || !strings.Contains(msg, "attempt 1/2") {
		t.Fatalf("expected attempt 1/2 without rollback, got rolledBack=%v msg=%q", rolledBack, msg)
	}

	// Second startup (simulating crash before health check cleared the marker): triggers auto-rollback.
	rolledBack, msg, err = handlePendingUpdateOnStartupForExe(exePath)
	if err != nil {
		t.Fatalf("second startup err: %v", err)
	}
	if !rolledBack || !strings.Contains(msg, "v1.0.0") {
		t.Fatalf("expected auto-rollback to v1.0.0, got rolledBack=%v msg=%q", rolledBack, msg)
	}

	got, err := os.ReadFile(exePath)
	if err != nil {
		t.Fatalf("read restored exe: %v", err)
	}
	if string(got) != "good-v1-binary" {
		t.Fatalf("expected restored binary content, got %q", string(got))
	}
	if _, err := os.Stat(pendingUpdateMarkerPath(exePath)); !os.IsNotExist(err) {
		t.Fatalf("expected pending marker to be removed after rollback")
	}
}

func TestHandlePendingUpdateOnStartup_NoMarker(t *testing.T) {
	dir := t.TempDir()
	exePath := filepath.Join(dir, "school-cms")
	rolledBack, msg, err := handlePendingUpdateOnStartupForExe(exePath)
	if err != nil || rolledBack || msg != "" {
		t.Fatalf("expected no-op without marker, got rolledBack=%v msg=%q err=%v", rolledBack, msg, err)
	}
}
