package handlers

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
	"school-cms/db"
	"school-cms/models"
	"school-cms/tenant"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Build metadata injected at startup from main package ldflags.
var (
	buildVersion = "dev"
	buildCommit  = ""
	buildTime    = ""
)

// SetBuildInfo sets the compiled application version metadata.
func SetBuildInfo(version, commit, builtAt string) {
	if strings.TrimSpace(version) != "" {
		buildVersion = strings.TrimSpace(version)
	}
	buildCommit = strings.TrimSpace(commit)
	buildTime = strings.TrimSpace(builtAt)
}

// GetBuildVersion returns the current build version string.
func GetBuildVersion() string {
	return buildVersion
}

// IsReleaseBuild reports whether the running binary was compiled with a release version (non-dev).
func IsReleaseBuild() bool {
	return !isDevVersion(buildVersion)
}

// IsProductionMode reports whether the server should use production behavior (caching, optimization).
// Explicit APP_ENV or ENV takes precedence; otherwise release binaries default to production.
func IsProductionMode() bool {
	env := strings.ToLower(strings.TrimSpace(os.Getenv("APP_ENV")))
	if env == "" {
		env = strings.ToLower(strings.TrimSpace(os.Getenv("ENV")))
	}
	if env != "" {
		return env == "production"
	}
	return IsReleaseBuild()
}

// Override points for unit tests.
var (
	githubAPIBaseURL  = "https://api.github.com"
	updateHTTPClient  = &http.Client{Timeout: 30 * time.Second}
	updateCacheTTL    = 6 * time.Hour
	updateDownloadTTL = 5 * time.Minute
	selfSignalFunc    = triggerSelfRestart
)

type githubRelease struct {
	TagName     string        `json:"tag_name"`
	Name        string        `json:"name"`
	Body        string        `json:"body"`
	HTMLURL     string        `json:"html_url"`
	PublishedAt string        `json:"published_at"`
	Draft       bool          `json:"draft"`
	Prerelease  bool          `json:"prerelease"`
	Assets      []githubAsset `json:"assets"`
}

type githubAsset struct {
	Name               string `json:"name"`
	BrowserDownloadURL string `json:"browser_download_url"`
	Size               int64  `json:"size"`
}

// UpdateCheckResponse is returned by GET /api/v1/admin/update/check.
type UpdateCheckResponse struct {
	CurrentVersion   string `json:"current_version"`
	Commit           string `json:"commit,omitempty"`
	BuildTime        string `json:"build_time,omitempty"`
	LatestVersion    string `json:"latest_version"`
	HasUpdate        bool   `json:"has_update"`
	IsDev            bool   `json:"is_dev"`
	ReleaseName      string `json:"release_name"`
	ReleaseNotes     string `json:"release_notes"`
	ReleaseURL       string `json:"release_url"`
	PublishedAt      string `json:"published_at"`
	DeployMode       string `json:"deploy_mode"`
	UpdateStrategy   string `json:"update_strategy"` // binary | watchtower | manual_docker | dev | managed
	Managed          bool   `json:"managed"`
	DockerAutoUpdate bool   `json:"docker_auto_update"`
	OS               string `json:"os"`
	Arch             string `json:"arch"`
	CanSelfUpdate    bool   `json:"can_self_update"`
	CannotUpdateNote string `json:"cannot_update_note,omitempty"`
	AssetName        string `json:"asset_name,omitempty"`
	AssetURL         string `json:"asset_url,omitempty"`
	AssetSize        int64  `json:"asset_size,omitempty"`
	ChecksumURL      string `json:"checksum_url,omitempty"`
	DockerImage      string `json:"docker_image"`
	DockerUpdateCmd  string `json:"docker_update_cmd"`
	Repo             string `json:"repo"`
	CheckedAt        string `json:"checked_at"`
	Cached           bool   `json:"cached"`
	Error            string `json:"error,omitempty"`
}

// UpdateStatus tracks live progress of an in-flight self-update.
type UpdateStatus struct {
	State           string `json:"state"` // idle | backing_up | downloading | verifying | replacing | restarting | error
	Message         string `json:"message"`
	TargetVersion   string `json:"target_version,omitempty"`
	PreviousVersion string `json:"previous_version,omitempty"`
	BackupPath      string `json:"backup_path,omitempty"`
	UpdatedAt       string `json:"updated_at"`
}

var (
	updateCacheMu   sync.RWMutex
	cachedRelease   *githubRelease
	cachedReleaseAt time.Time
	cachedRepo      string

	updateRunMu  sync.Mutex
	updateStatus = UpdateStatus{
		State:   "idle",
		Message: "พร้อมตรวจสอบอัปเดต",
	}
)

func setUpdateStatus(state, msg, target, backup string) {
	updateRunMu.Lock()
	defer updateRunMu.Unlock()
	updateStatus = UpdateStatus{
		State:           state,
		Message:         msg,
		TargetVersion:   target,
		PreviousVersion: buildVersion,
		BackupPath:      backup,
		UpdatedAt:       time.Now().Format(time.RFC3339),
	}
}

func getUpdateStatus() UpdateStatus {
	updateRunMu.Lock()
	defer updateRunMu.Unlock()
	return updateStatus
}

// UpdateRepo returns the configured GitHub repository slug (owner/repo).
func UpdateRepo() string {
	repo := strings.TrimSpace(os.Getenv("UPDATE_REPO"))
	if repo == "" {
		repo = "allstartech999/school-cms"
	}
	return strings.Trim(repo, "/")
}

// DetectDeployMode determines whether School CMS is running inside Docker or as a standalone binary.
func DetectDeployMode() string {
	explicit := strings.ToLower(strings.TrimSpace(os.Getenv("DEPLOY_MODE")))
	if explicit == "docker" || explicit == "container" {
		return "docker"
	}
	if explicit == "binary" || explicit == "bare" {
		return "binary"
	}
	if _, err := os.Stat("/.dockerenv"); err == nil {
		return "docker"
	}
	if _, err := os.Stat("/run/.containerenv"); err == nil {
		return "docker"
	}
	return "binary"
}

func isDevVersion(v string) bool {
	s := strings.ToLower(strings.TrimSpace(v))
	return s == "" || s == "dev" || s == "nightly" || s == "snapshot"
}

// parseSemver extracts [major, minor, patch] from a version string like "v1.2.3" or "1.2.3-beta.1".
func parseSemver(v string) ([3]int, bool) {
	var out [3]int
	s := strings.TrimSpace(v)
	s = strings.TrimPrefix(strings.TrimPrefix(s, "v"), "V")
	if s == "" {
		return out, false
	}
	// Strip prerelease/build metadata for numeric core comparison
	if idx := strings.IndexAny(s, "-+"); idx != -1 {
		s = s[:idx]
	}
	parts := strings.Split(s, ".")
	if len(parts) < 2 || len(parts) > 3 {
		return out, false
	}
	for i, p := range parts {
		n, err := strconv.Atoi(p)
		if err != nil || n < 0 {
			return out, false
		}
		out[i] = n
	}
	return out, true
}

// compareVersions returns -1 if a < b, 0 if a == b, 1 if a > b.
func compareVersions(a, b string) (int, bool) {
	va, okA := parseSemver(a)
	vb, okB := parseSemver(b)
	if !okA || !okB {
		return 0, false
	}
	for i := 0; i < 3; i++ {
		if va[i] < vb[i] {
			return -1, true
		}
		if va[i] > vb[i] {
			return 1, true
		}
	}
	return 0, true
}

func expectedBinaryAssetName(goos, goarch string) string {
	name := fmt.Sprintf("school-cms-%s-%s", goos, goarch)
	if goos == "windows" {
		name += ".exe"
	}
	return name
}

func findReleaseAssets(rel *githubRelease, goos, goarch string) (bin *githubAsset, checksum *githubAsset) {
	if rel == nil {
		return nil, nil
	}
	wantBin := expectedBinaryAssetName(goos, goarch)
	for i := range rel.Assets {
		a := &rel.Assets[i]
		lower := strings.ToLower(a.Name)
		if strings.EqualFold(a.Name, wantBin) {
			bin = a
		}
		if lower == "checksums.txt" || lower == "sha256sums.txt" {
			checksum = a
		}
	}
	return bin, checksum
}

func isExecutableDirWritable() (string, bool) {
	exePath, err := os.Executable()
	if err != nil {
		return "", false
	}
	if resolved, err := filepath.EvalSymlinks(exePath); err == nil {
		exePath = resolved
	}
	dir := filepath.Dir(exePath)
	tmp, err := os.CreateTemp(dir, ".school-cms-writecheck-*")
	if err != nil {
		return exePath, false
	}
	tmpName := tmp.Name()
	_ = tmp.Close()
	_ = os.Remove(tmpName)
	return exePath, true
}

func fetchLatestRelease(repo string, force bool) (*githubRelease, bool, error) {
	updateCacheMu.RLock()
	if !force && cachedRelease != nil && cachedRepo == repo && time.Since(cachedReleaseAt) < updateCacheTTL {
		rel := cachedRelease
		updateCacheMu.RUnlock()
		return rel, true, nil
	}
	updateCacheMu.RUnlock()

	endpoint := fmt.Sprintf("%s/repos/%s/releases/latest", strings.TrimRight(githubAPIBaseURL, "/"), repo)
	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, false, err
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "school-cms/"+buildVersion)
	if tok := strings.TrimSpace(os.Getenv("GITHUB_TOKEN")); tok != "" {
		req.Header.Set("Authorization", "Bearer "+tok)
	}

	resp, err := updateHTTPClient.Do(req)
	if err != nil {
		return nil, false, err
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		return nil, false, errors.New("ยังไม่มี Release อย่างเป็นทางการบน GitHub Repository นี้")
	}
	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
		return nil, false, fmt.Errorf("GitHub API ตอบกลับสถานะ %d: %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	var rel githubRelease
	if err := json.NewDecoder(resp.Body).Decode(&rel); err != nil {
		return nil, false, fmt.Errorf("อ่านข้อมูล Release ไม่สำเร็จ: %w", err)
	}

	updateCacheMu.Lock()
	cachedRelease = &rel
	cachedReleaseAt = time.Now()
	cachedRepo = repo
	updateCacheMu.Unlock()

	return &rel, false, nil
}

// getWatchtowerConfig reads optional Watchtower HTTP API sidecar configuration.
func getWatchtowerConfig() (updateURL, token string, enabled bool) {
	updateURL = strings.TrimSpace(os.Getenv("WATCHTOWER_UPDATE_URL"))
	token = strings.TrimSpace(os.Getenv("WATCHTOWER_UPDATE_TOKEN"))
	return updateURL, token, updateURL != "" && token != ""
}

func dialWatchtowerReachable(rawURL string) error {
	parsed, err := url.Parse(rawURL)
	if err != nil {
		return fmt.Errorf("WATCHTOWER_UPDATE_URL ไม่ถูกต้อง: %w", err)
	}
	if parsed.Scheme != "http" && parsed.Scheme != "https" {
		return errors.New("WATCHTOWER_UPDATE_URL ต้องขึ้นต้นด้วย http:// หรือ https://")
	}
	host := parsed.Host
	if !strings.Contains(host, ":") {
		if parsed.Scheme == "https" {
			host += ":443"
		} else {
			host += ":80"
		}
	}
	conn, err := net.DialTimeout("tcp", host, 2*time.Second)
	if err != nil {
		return fmt.Errorf("ไม่สามารถเชื่อมต่อ Watchtower (%s) ได้ กรุณาตรวจสอบว่าเปิด --profile autoupdate แล้ว", host)
	}
	_ = conn.Close()
	return nil
}

// triggerWatchtowerUpdateFunc is overridable in unit tests.
var triggerWatchtowerUpdateFunc = func(updateURL, token string) {
	time.Sleep(800 * time.Millisecond)
	req, err := http.NewRequest(http.MethodPost, updateURL, nil)
	if err != nil {
		log.Printf("⚠️ watchtower request error: %v", err)
		return
	}
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("User-Agent", "school-cms/"+buildVersion)
	client := &http.Client{Timeout: 5 * time.Minute}
	resp, err := client.Do(req)
	if err != nil {
		// Expected if Watchtower stops this container mid-request
		log.Printf("ℹ️ watchtower update request closed: %v", err)
		return
	}
	defer resp.Body.Close()
	log.Printf("✅ watchtower update triggered (HTTP %d)", resp.StatusCode)
}

func selfUpdateDisabled() bool {
	if tenant.IsMultiTenantMode() {
		return true
	}
	switch strings.ToLower(strings.TrimSpace(os.Getenv("DISABLE_SELF_UPDATE"))) {
	case "1", "true", "yes":
		return true
	default:
		return false
	}
}

func buildUpdateCheckResponse(rel *githubRelease, cached bool, repo string) UpdateCheckResponse {
	mode := DetectDeployMode()
	isDev := isDevVersion(buildVersion)
	_, _, watchtowerEnabled := getWatchtowerConfig()
	dockerImage := "ghcr.io/" + strings.ToLower(repo) + ":latest"
	dockerCmd := "docker compose -f docker-compose.sqlite.yml pull && docker compose -f docker-compose.sqlite.yml up -d"
	if db.ActiveDriver == "postgres" {
		dockerCmd = "docker compose -f docker-compose.postgres.yml pull && docker compose -f docker-compose.postgres.yml up -d"
	}

	strategy := "binary"
	if isDev {
		strategy = "dev"
	} else if mode == "docker" {
		if watchtowerEnabled {
			strategy = "watchtower"
		} else {
			strategy = "manual_docker"
		}
	}

	res := UpdateCheckResponse{
		CurrentVersion:   buildVersion,
		Commit:           buildCommit,
		BuildTime:        buildTime,
		IsDev:            isDev,
		DeployMode:       mode,
		UpdateStrategy:   strategy,
		DockerAutoUpdate: mode == "docker" && watchtowerEnabled,
		OS:               runtime.GOOS,
		Arch:             runtime.GOARCH,
		DockerImage:      dockerImage,
		DockerUpdateCmd:  dockerCmd,
		Repo:             repo,
		CheckedAt:        time.Now().Format(time.RFC3339),
		Cached:           cached,
	}

	if rel != nil {
		res.LatestVersion = rel.TagName
		res.ReleaseName = rel.Name
		if res.ReleaseName == "" {
			res.ReleaseName = rel.TagName
		}
		res.ReleaseNotes = rel.Body
		res.ReleaseURL = rel.HTMLURL
		res.PublishedAt = rel.PublishedAt

		if !isDev {
			if cmp, ok := compareVersions(buildVersion, rel.TagName); ok && cmp < 0 {
				res.HasUpdate = true
			}
		}

		binAsset, checksumAsset := findReleaseAssets(rel, runtime.GOOS, runtime.GOARCH)
		if binAsset != nil {
			res.AssetName = binAsset.Name
			res.AssetURL = binAsset.BrowserDownloadURL
			res.AssetSize = binAsset.Size
		}
		if checksumAsset != nil {
			res.ChecksumURL = checksumAsset.BrowserDownloadURL
		}

		if mode == "docker" {
			if watchtowerEnabled && !isDev {
				if res.HasUpdate {
					res.CanSelfUpdate = true
				}
				res.CannotUpdateNote = ""
			} else if isDev {
				res.CanSelfUpdate = false
				res.CannotUpdateNote = "กำลังรันโหมดพัฒนา (dev) ระบบจะไม่อัปเดตอัตโนมัติ"
			} else {
				res.CanSelfUpdate = false
				res.CannotUpdateNote = "ระบบทำงานอยู่ในโหมด Docker กรุณาอัปเดตด้วยคำสั่ง Docker Compose ด้านล่าง หรือเปิด Watchtower Sidecar (--profile autoupdate) เพื่อกดอัปเดตจากหน้าเว็บได้"
			}
		} else if isDev {
			res.CanSelfUpdate = false
			res.CannotUpdateNote = "กำลังรันโหมดพัฒนา (dev) ระบบจะไม่อัปเดตทับไฟล์ binary อัตโนมัติ"
		} else if binAsset == nil {
			res.CanSelfUpdate = false
			res.CannotUpdateNote = fmt.Sprintf("Release %s ยังไม่มีไฟล์ binary สำหรับ %s/%s (%s)", rel.TagName, runtime.GOOS, runtime.GOARCH, expectedBinaryAssetName(runtime.GOOS, runtime.GOARCH))
		} else if checksumAsset == nil {
			res.CanSelfUpdate = false
			res.CannotUpdateNote = "Release นี้ไม่มีไฟล์ checksums.txt สำหรับตรวจสอบความถูกต้องของไฟล์"
		} else if _, writable := isExecutableDirWritable(); !writable {
			res.CanSelfUpdate = false
			res.CannotUpdateNote = "ไม่มีสิทธิ์เขียนไฟล์ในโฟลเดอร์ที่ติดตั้งโปรแกรม กรุณาตรวจสอบสิทธิ์ไฟล์"
		} else if res.HasUpdate {
			res.CanSelfUpdate = true
		}
	}

	if selfUpdateDisabled() {
		res.Managed = true
		res.CanSelfUpdate = false
		res.UpdateStrategy = "managed"
		res.CannotUpdateNote = ""
	}

	return res
}

// CheckSystemUpdate handles GET /api/v1/admin/update/check (Admin role only).
func CheckSystemUpdate(w http.ResponseWriter, r *http.Request) {
	requester := GetAuthenticatedUser(r)
	if requester == nil || requester.Role != "admin" {
		WriteError(w, http.StatusForbidden, "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น")
		return
	}

	if selfUpdateDisabled() || tenant.FromContext(r.Context()) != nil {
		WriteError(w, http.StatusForbidden, "ระบบนี้ได้รับการอัปเดตโดยผู้ดูแลแพลตฟอร์มโดยอัตโนมัติ")
		return
	}

	force := r.URL.Query().Get("force") == "1" || strings.EqualFold(r.URL.Query().Get("force"), "true")
	repo := UpdateRepo()

	rel, cached, err := fetchLatestRelease(repo, force)
	if err != nil {
		res := buildUpdateCheckResponse(nil, false, repo)
		res.Error = err.Error()
		WriteJSON(w, http.StatusOK, res)
		return
	}

	WriteJSON(w, http.StatusOK, buildUpdateCheckResponse(rel, cached, repo))
}

// GetSystemUpdateStatus handles GET /api/v1/admin/update/status (Admin role only).
func GetSystemUpdateStatus(w http.ResponseWriter, r *http.Request) {
	requester := GetAuthenticatedUser(r)
	if requester == nil || requester.Role != "admin" {
		WriteError(w, http.StatusForbidden, "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น")
		return
	}

	if selfUpdateDisabled() || tenant.FromContext(r.Context()) != nil {
		WriteError(w, http.StatusForbidden, "ระบบนี้ได้รับการอัปเดตโดยผู้ดูแลแพลตฟอร์มโดยอัตโนมัติ")
		return
	}
	WriteJSON(w, http.StatusOK, getUpdateStatus())
}

// parseChecksumFile finds the SHA256 hex digest matching targetName in a standard checksums.txt file.
func parseChecksumFile(content, targetName string) (string, error) {
	for _, rawLine := range strings.Split(content, "\n") {
		line := strings.TrimSpace(rawLine)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		fields := strings.Fields(line)
		if len(fields) < 2 {
			continue
		}
		hash := strings.ToLower(strings.TrimSpace(fields[0]))
		name := strings.TrimPrefix(strings.TrimSpace(fields[len(fields)-1]), "*")
		name = filepath.Base(name)
		if strings.EqualFold(name, targetName) {
			if len(hash) != 64 {
				return "", fmt.Errorf("ค่า SHA256 สำหรับ %s ไม่ถูกต้อง", targetName)
			}
			if _, err := hex.DecodeString(hash); err != nil {
				return "", fmt.Errorf("ค่า SHA256 สำหรับ %s ไม่ใช่ hex", targetName)
			}
			return hash, nil
		}
	}
	return "", fmt.Errorf("ไม่พบค่า SHA256 สำหรับไฟล์ %s ใน checksums.txt", targetName)
}

func validateDownloadURL(rawURL string) error {
	parsed, err := url.Parse(rawURL)
	if err != nil {
		return fmt.Errorf("URL ดาวน์โหลดไม่ถูกต้อง: %w", err)
	}
	// Allow http only when githubAPIBaseURL has been overridden to http (e.g. unit tests)
	if parsed.Scheme != "https" && !strings.HasPrefix(githubAPIBaseURL, "http://") {
		return errors.New("ไม่อนุญาตให้ดาวน์โหลดอัปเดตผ่านการเชื่อมต่อที่ไม่ใช่ HTTPS")
	}
	if strings.HasPrefix(githubAPIBaseURL, "https://api.github.com") {
		host := strings.ToLower(parsed.Hostname())
		allowedHosts := map[string]bool{
			"github.com":                             true,
			"api.github.com":                         true,
			"objects.githubusercontent.com":          true,
			"release-assets.githubusercontent.com":   true,
			"github-releases.githubusercontent.com":  true,
		}
		if !allowedHosts[host] {
			return fmt.Errorf("โดเมนดาวน์โหลดไม่อยู่ในรายการที่อนุญาต: %s", host)
		}
	}
	return nil
}

// createPreUpdateBackup writes a non-sensitive JSON snapshot (and copies SQLite DB when applicable).
func createPreUpdateBackup(targetVersion string) (string, error) {
	backupDir := filepath.Join("data", "backups")
	if err := os.MkdirAll(backupDir, 0o755); err != nil {
		return "", fmt.Errorf("สร้างโฟลเดอร์สำรองข้อมูลไม่สำเร็จ: %w", err)
	}

	safeVer := strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '.' || r == '-' || r == '_' {
			return r
		}
		return '-'
	}, targetVersion)
	stamp := time.Now().Format("20060102-150405")

	// 1. Always save a JSON backup bundle (non-sensitive)
	allowed := allowedBackupSettingKeys()
	keys := make([]string, 0, len(allowed))
	for k := range allowed {
		keys = append(keys, k)
	}
	var rows []models.Setting
	_ = db.DB.Where("key IN ?", keys).Find(&rows).Error
	settingsMap := make(map[string]string, len(rows))
	for _, s := range rows {
		if allowed[s.Key] {
			settingsMap[s.Key] = s.Value
		}
	}
	var categories []models.Category
	_ = db.DB.Order("id ASC").Find(&categories).Error
	var pages []models.Page
	_ = db.DB.Order("id ASC").Find(&pages).Error
	var posts []models.Post
	_ = db.DB.Order("id ASC").Find(&posts).Error

	bundle := models.SchoolBackupBundle{
		SchemaVersion: BackupSchemaVersion,
		ExportedAt:    time.Now().Format(time.RFC3339),
		SchoolName:    GetSiteSettingsInternal().SchoolName,
		Settings:      settingsMap,
		Categories:    categories,
		Pages:         pages,
		Posts:         posts,
	}

	jsonPath := filepath.Join(backupDir, fmt.Sprintf("preupdate-to-%s-%s.json", safeVer, stamp))
	f, err := os.Create(jsonPath)
	if err != nil {
		return "", fmt.Errorf("สร้างไฟล์สำรอง JSON ไม่สำเร็จ: %w", err)
	}
	enc := json.NewEncoder(f)
	enc.SetIndent("", "  ")
	if err := enc.Encode(bundle); err != nil {
		_ = f.Close()
		return "", fmt.Errorf("บันทึกไฟล์สำรอง JSON ไม่สำเร็จ: %w", err)
	}
	_ = f.Close()

	// 2. If SQLite file exists on disk, also copy the raw database file
	if db.ActiveDriver == "sqlite" {
		sqlitePath := strings.TrimSpace(os.Getenv("SQLITE_PATH"))
		if sqlitePath == "" {
			sqlitePath = filepath.Join("data", "school-cms.db")
		}
		if info, err := os.Stat(sqlitePath); err == nil && !info.IsDir() {
			dstPath := filepath.Join(backupDir, fmt.Sprintf("preupdate-to-%s-%s.db.bak", safeVer, stamp))
			if err := copyFile(sqlitePath, dstPath); err != nil {
				log.Printf("⚠️ pre-update sqlite copy warning: %v", err)
			}
		}
	}

	return jsonPath, nil
}

func copyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()

	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	if _, err := io.Copy(out, in); err != nil {
		_ = out.Close()
		return err
	}
	return out.Close()
}

func downloadFileWithSHA256(downloadURL, dstPath string) (string, error) {
	if err := validateDownloadURL(downloadURL); err != nil {
		return "", err
	}

	client := &http.Client{Timeout: updateDownloadTTL}
	req, err := http.NewRequest(http.MethodGet, downloadURL, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("User-Agent", "school-cms/"+buildVersion)

	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("ดาวน์โหลดไม่สำเร็จ (HTTP %d)", resp.StatusCode)
	}

	f, err := os.OpenFile(dstPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o755)
	if err != nil {
		return "", err
	}

	h := sha256.New()
	if _, err := io.Copy(io.MultiWriter(f, h), resp.Body); err != nil {
		_ = f.Close()
		_ = os.Remove(dstPath)
		return "", err
	}
	if err := f.Close(); err != nil {
		_ = os.Remove(dstPath)
		return "", err
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}

func fetchTextURL(rawURL string) (string, error) {
	if err := validateDownloadURL(rawURL); err != nil {
		return "", err
	}
	req, err := http.NewRequest(http.MethodGet, rawURL, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("User-Agent", "school-cms/"+buildVersion)

	resp, err := updateHTTPClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("ดาวน์โหลด checksums.txt ไม่สำเร็จ (HTTP %d)", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return "", err
	}
	return string(data), nil
}

// ApplySystemUpdate handles POST /api/v1/admin/update/apply (Admin role only).
// Supports Single Binary atomic self-update and Docker Watchtower HTTP API sidecar update.
func ApplySystemUpdate(w http.ResponseWriter, r *http.Request) {
	requester := GetAuthenticatedUser(r)
	if requester == nil || requester.Role != "admin" {
		WriteError(w, http.StatusForbidden, "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น")
		return
	}

	if selfUpdateDisabled() || tenant.FromContext(r.Context()) != nil {
		WriteError(w, http.StatusForbidden, "ระบบนี้ได้รับการอัปเดตโดยผู้ดูแลแพลตฟอร์มโดยอัตโนมัติ")
		return
	}

	if isDevVersion(buildVersion) {
		WriteError(w, http.StatusBadRequest, "กำลังรันโหมดพัฒนา (dev) ไม่สามารถอัปเดตอัตโนมัติได้")
		return
	}

	mode := DetectDeployMode()
	wtURL, wtToken, wtEnabled := getWatchtowerConfig()
	if mode == "docker" && !wtEnabled {
		WriteError(w, http.StatusBadRequest, "โหมด Docker นี้ยังไม่ได้เปิด Watchtower Sidecar (--profile autoupdate) กรุณาอัปเดตด้วยคำสั่ง Docker Compose")
		return
	}

	cur := getUpdateStatus()
	if cur.State == "backing_up" || cur.State == "downloading" || cur.State == "verifying" || cur.State == "replacing" || cur.State == "restarting" {
		WriteError(w, http.StatusConflict, "กำลังดำเนินการอัปเดตอยู่ กรุณารอสักครู่")
		return
	}

	repo := UpdateRepo()
	rel, _, err := fetchLatestRelease(repo, true)
	if err != nil {
		WriteError(w, http.StatusBadGateway, "ตรวจสอบเวอร์ชันล่าสุดไม่สำเร็จ: "+err.Error())
		return
	}

	if cmp, ok := compareVersions(buildVersion, rel.TagName); !ok || cmp >= 0 {
		WriteError(w, http.StatusBadRequest, fmt.Sprintf("ระบบเป็นเวอร์ชันล่าสุดแล้ว (%s)", buildVersion))
		return
	}

	// Docker mode via Watchtower HTTP API sidecar
	if mode == "docker" && wtEnabled {
		if err := dialWatchtowerReachable(wtURL); err != nil {
			WriteError(w, http.StatusBadGateway, err.Error())
			return
		}
		setUpdateStatus("backing_up", "กำลังสำรองฐานข้อมูลและตั้งค่าก่อนสั่ง Watchtower อัปเดต...", rel.TagName, "")
		backupPath, err := createPreUpdateBackup(rel.TagName)
		if err != nil {
			setUpdateStatus("error", "สำรองข้อมูลก่อนอัปเดตไม่สำเร็จ: "+err.Error(), rel.TagName, "")
			WriteError(w, http.StatusInternalServerError, "สำรองข้อมูลก่อนอัปเดตไม่สำเร็จ: "+err.Error())
			return
		}

		setUpdateStatus("restarting", fmt.Sprintf("กำลังสั่ง Watchtower ดึง Docker Image %s และรีสร้างคอนเทนเนอร์...", rel.TagName), rel.TagName, backupPath)
		log.Printf("✅ Triggering Watchtower Docker update: %s -> %s (backup: %s)", buildVersion, rel.TagName, backupPath)

		go triggerWatchtowerUpdateFunc(wtURL, wtToken)

		WriteJSON(w, http.StatusOK, map[string]any{
			"message":          fmt.Sprintf("สั่ง Watchtower ดึง Docker Image %s แล้ว ระบบจะรีสตาร์ตอัตโนมัติ (อาจใช้เวลา 30-90 วินาที)", rel.TagName),
			"strategy":         "watchtower",
			"previous_version": buildVersion,
			"updated_to":       rel.TagName,
			"backup_path":      backupPath,
			"restarting":       true,
		})
		return
	}

	binAsset, checksumAsset := findReleaseAssets(rel, runtime.GOOS, runtime.GOARCH)
	if binAsset == nil {
		WriteError(w, http.StatusBadRequest, fmt.Sprintf("Release %s ไม่มีไฟล์ binary สำหรับ %s/%s", rel.TagName, runtime.GOOS, runtime.GOARCH))
		return
	}
	if checksumAsset == nil {
		WriteError(w, http.StatusBadRequest, "Release นี้ไม่มีไฟล์ checksums.txt จึงยกเลิกการอัปเดตเพื่อความปลอดภัย")
		return
	}

	exePath, writable := isExecutableDirWritable()
	if !writable {
		WriteError(w, http.StatusInternalServerError, "ไม่มีสิทธิ์เขียนไฟล์ในโฟลเดอร์ที่ติดตั้งโปรแกรม")
		return
	}

	// Step 1: Pre-update backup
	setUpdateStatus("backing_up", "กำลังสำรองฐานข้อมูลและตั้งค่าก่อนอัปเดต...", rel.TagName, "")
	backupPath, err := createPreUpdateBackup(rel.TagName)
	if err != nil {
		setUpdateStatus("error", "สำรองข้อมูลก่อนอัปเดตไม่สำเร็จ: "+err.Error(), rel.TagName, "")
		WriteError(w, http.StatusInternalServerError, "สำรองข้อมูลก่อนอัปเดตไม่สำเร็จ: "+err.Error())
		return
	}

	// Step 2: Fetch checksums.txt
	setUpdateStatus("downloading", "กำลังดาวน์โหลดค่า SHA256 และไฟล์โปรแกรม...", rel.TagName, backupPath)
	checksumText, err := fetchTextURL(checksumAsset.BrowserDownloadURL)
	if err != nil {
		setUpdateStatus("error", err.Error(), rel.TagName, backupPath)
		WriteError(w, http.StatusBadGateway, err.Error())
		return
	}
	expectedHash, err := parseChecksumFile(checksumText, binAsset.Name)
	if err != nil {
		setUpdateStatus("error", err.Error(), rel.TagName, backupPath)
		WriteError(w, http.StatusBadGateway, err.Error())
		return
	}

	// Step 3: Download new binary to temp file in the SAME directory as executable
	exeDir := filepath.Dir(exePath)
	tmpFile, err := os.CreateTemp(exeDir, ".school-cms-update-*")
	if err != nil {
		setUpdateStatus("error", "สร้างไฟล์ชั่วคราวไม่สำเร็จ: "+err.Error(), rel.TagName, backupPath)
		WriteError(w, http.StatusInternalServerError, "สร้างไฟล์ชั่วคราวไม่สำเร็จ: "+err.Error())
		return
	}
	tmpPath := tmpFile.Name()
	_ = tmpFile.Close()

	actualHash, err := downloadFileWithSHA256(binAsset.BrowserDownloadURL, tmpPath)
	if err != nil {
		_ = os.Remove(tmpPath)
		setUpdateStatus("error", err.Error(), rel.TagName, backupPath)
		WriteError(w, http.StatusBadGateway, err.Error())
		return
	}

	// Step 4: Verify SHA256 checksum
	setUpdateStatus("verifying", "กำลังตรวจสอบความถูกต้องของไฟล์ (SHA256)...", rel.TagName, backupPath)
	if !strings.EqualFold(actualHash, expectedHash) {
		_ = os.Remove(tmpPath)
		msg := "ค่า SHA256 ไม่ตรงกับไฟล์ต้นฉบับ ยกเลิกการอัปเดตเพื่อความปลอดภัย"
		setUpdateStatus("error", msg, rel.TagName, backupPath)
		WriteError(w, http.StatusBadGateway, msg)
		return
	}
	if err := os.Chmod(tmpPath, 0o755); err != nil {
		_ = os.Remove(tmpPath)
		setUpdateStatus("error", "กำหนดสิทธิ์ไฟล์ไม่สำเร็จ: "+err.Error(), rel.TagName, backupPath)
		WriteError(w, http.StatusInternalServerError, "กำหนดสิทธิ์ไฟล์ไม่สำเร็จ: "+err.Error())
		return
	}

	// Step 5: Atomic swap with rollback if final rename fails
	setUpdateStatus("replacing", "กำลังสลับไฟล์โปรแกรมเวอร์ชันใหม่...", rel.TagName, backupPath)
	prevBackupExe := exePath + ".bak"
	_ = os.Remove(prevBackupExe)
	if err := os.Rename(exePath, prevBackupExe); err != nil {
		_ = os.Remove(tmpPath)
		msg := "ย้ายไฟล์โปรแกรมเดิมไม่สำเร็จ: " + err.Error()
		setUpdateStatus("error", msg, rel.TagName, backupPath)
		WriteError(w, http.StatusInternalServerError, msg)
		return
	}
	if err := writePendingUpdateMarker(exePath, pendingUpdateMarker{
		PreviousVersion: buildVersion,
		TargetVersion:   rel.TagName,
		BackupExePath:   prevBackupExe,
		StartedAt:       time.Now().Format(time.RFC3339),
		Attempts:        0,
	}); err != nil {
		log.Printf("⚠️ failed to write pending update marker: %v", err)
	}
	if err := os.Rename(tmpPath, exePath); err != nil {
		// Rollback immediately
		_ = os.Rename(prevBackupExe, exePath)
		_ = removePendingUpdateMarker(exePath)
		_ = os.Remove(tmpPath)
		msg := "แทนที่ไฟล์โปรแกรมใหม่ไม่สำเร็จ (กู้คืนไฟล์เดิมแล้ว): " + err.Error()
		setUpdateStatus("error", msg, rel.TagName, backupPath)
		WriteError(w, http.StatusInternalServerError, msg)
		return
	}

	setUpdateStatus("restarting", fmt.Sprintf("อัปเดตเป็น %s สำเร็จ กำลังรีสตาร์ตระบบ...", rel.TagName), rel.TagName, backupPath)
	log.Printf("✅ Self-update completed: %s -> %s (backup: %s). Triggering graceful restart...", buildVersion, rel.TagName, backupPath)

	go selfSignalFunc()

	WriteJSON(w, http.StatusOK, map[string]any{
		"message":          fmt.Sprintf("อัปเดตเป็น %s สำเร็จแล้ว กำลังรีสตาร์ตระบบ...", rel.TagName),
		"previous_version": buildVersion,
		"updated_to":       rel.TagName,
		"backup_path":      backupPath,
		"binary_backup":    prevBackupExe,
		"restarting":       true,
	})
}

const maxPendingUpdateAttempts = 2

type pendingUpdateMarker struct {
	PreviousVersion string `json:"previous_version"`
	TargetVersion   string `json:"target_version"`
	BackupExePath   string `json:"backup_exe_path"`
	StartedAt       string `json:"started_at"`
	Attempts        int    `json:"attempts"`
}

func pendingUpdateMarkerPath(exePath string) string {
	return exePath + ".update-pending.json"
}

func resolveExecutablePath() (string, error) {
	exePath, err := os.Executable()
	if err != nil {
		return "", err
	}
	if resolved, err := filepath.EvalSymlinks(exePath); err == nil {
		exePath = resolved
	}
	return exePath, nil
}

func writePendingUpdateMarker(exePath string, m pendingUpdateMarker) error {
	data, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(pendingUpdateMarkerPath(exePath), data, 0o644)
}

func readPendingUpdateMarker(exePath string) (*pendingUpdateMarker, error) {
	data, err := os.ReadFile(pendingUpdateMarkerPath(exePath))
	if err != nil {
		return nil, err
	}
	var m pendingUpdateMarker
	if err := json.Unmarshal(data, &m); err != nil {
		return nil, err
	}
	return &m, nil
}

func removePendingUpdateMarker(exePath string) error {
	err := os.Remove(pendingUpdateMarkerPath(exePath))
	if os.IsNotExist(err) {
		return nil
	}
	return err
}

func handlePendingUpdateOnStartupForExe(exePath string) (rolledBack bool, msg string, err error) {
	m, readErr := readPendingUpdateMarker(exePath)
	if readErr != nil {
		if os.IsNotExist(readErr) {
			return false, "", nil
		}
		_ = removePendingUpdateMarker(exePath)
		return false, "", fmt.Errorf("read pending update marker: %w", readErr)
	}

	m.Attempts++
	if m.Attempts < maxPendingUpdateAttempts {
		if err := writePendingUpdateMarker(exePath, *m); err != nil {
			return false, "", err
		}
		return false, fmt.Sprintf("verifying newly updated version %s (attempt %d/%d)", m.TargetVersion, m.Attempts, maxPendingUpdateAttempts), nil
	}

	// New binary failed to reach healthy state on previous attempt(s); restore backup binary.
	backupPath := m.BackupExePath
	if backupPath == "" {
		backupPath = exePath + ".bak"
	}
	if _, statErr := os.Stat(backupPath); statErr != nil {
		_ = removePendingUpdateMarker(exePath)
		return false, "", fmt.Errorf("auto-rollback failed: backup binary %s not found: %w", backupPath, statErr)
	}

	failedPath := exePath + ".failed"
	_ = os.Remove(failedPath)
	if err := os.Rename(exePath, failedPath); err != nil {
		return false, "", fmt.Errorf("auto-rollback failed moving broken binary: %w", err)
	}
	if err := os.Rename(backupPath, exePath); err != nil {
		// Restore broken binary so we don't leave exePath missing
		_ = os.Rename(failedPath, exePath)
		return false, "", fmt.Errorf("auto-rollback failed restoring backup binary: %w", err)
	}
	_ = os.Remove(failedPath)
	_ = removePendingUpdateMarker(exePath)

	return true, fmt.Sprintf("auto-rolled back from %s to %s after failed startup", m.TargetVersion, m.PreviousVersion), nil
}

// HandlePendingUpdateOnStartup checks whether a previous self-update failed to start cleanly.
// If the new binary failed to confirm health on its first boot, it automatically restores the .bak binary.
func HandlePendingUpdateOnStartup() (rolledBack bool, msg string, err error) {
	exePath, err := resolveExecutablePath()
	if err != nil {
		return false, "", err
	}
	return handlePendingUpdateOnStartupForExe(exePath)
}

// ConfirmPendingUpdateHealthy marks a pending self-update as healthy by removing its marker file.
func ConfirmPendingUpdateHealthy() error {
	exePath, err := resolveExecutablePath()
	if err != nil {
		return err
	}
	m, err := readPendingUpdateMarker(exePath)
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	if err := removePendingUpdateMarker(exePath); err != nil {
		return err
	}
	log.Printf("✅ Self-update verified healthy: %s -> %s", m.PreviousVersion, m.TargetVersion)
	return nil
}

// VerifySelfUpdateAsync probes the local health endpoint after startup and clears the pending update marker once healthy.
func VerifySelfUpdateAsync(port string) {
	exePath, err := resolveExecutablePath()
	if err != nil {
		return
	}
	if _, err := os.Stat(pendingUpdateMarkerPath(exePath)); err != nil {
		return
	}
	go func() {
		client := &http.Client{Timeout: 2 * time.Second}
		healthURL := fmt.Sprintf("http://127.0.0.1:%s/api/v1/health", port)
		for i := 0; i < 10; i++ {
			time.Sleep(500 * time.Millisecond)
			resp, err := client.Get(healthURL)
			if err != nil {
				continue
			}
			_ = resp.Body.Close()
			if resp.StatusCode == http.StatusOK {
				_ = ConfirmPendingUpdateHealthy()
				return
			}
		}
		log.Printf("⚠️ Self-update health check did not pass within timeout; keeping pending marker for auto-rollback on next restart")
	}()
}
