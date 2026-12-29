package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"school-cms/auth"
	"school-cms/db"
	"school-cms/models"
	"school-cms/tenant"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/bcrypt"
)

type loginRateEntry struct {
	attempts int
	resetAt  time.Time
}

var (
	loginRateMu    sync.Mutex
	loginRateTable = make(map[string]loginRateEntry)
)

func allowLoginAttempt(key string, now time.Time) bool {
	loginRateMu.Lock()
	defer loginRateMu.Unlock()
	if len(loginRateTable) > 5000 {
		for k, v := range loginRateTable {
			if now.After(v.resetAt) {
				delete(loginRateTable, k)
			}
		}
	}
	e, ok := loginRateTable[key]
	if !ok || now.After(e.resetAt) {
		return true
	}
	return e.attempts < 10
}

func recordFailedLogin(key string, now time.Time) {
	loginRateMu.Lock()
	defer loginRateMu.Unlock()
	e, ok := loginRateTable[key]
	if !ok || now.After(e.resetAt) {
		loginRateTable[key] = loginRateEntry{attempts: 1, resetAt: now.Add(5 * time.Minute)}
		return
	}
	e.attempts++
	loginRateTable[key] = e
}

func clearFailedLogin(key string) {
	loginRateMu.Lock()
	defer loginRateMu.Unlock()
	delete(loginRateTable, key)
}

// GetAdminDefaultPassword retrieves the default admin password from .env
func GetAdminDefaultPassword() string {
	pass := os.Getenv("ADMIN_DEFAULT_PASSWORD")
	if pass == "" {
		pass = os.Getenv("ADMIN_PASSWORD")
	}
	if pass == "" {
		pass = "admin123"
	}
	return pass
}

// GetAuthenticatedUser extracts the User from X-Admin-Token or Authorization header
func GetAuthenticatedUser(r *http.Request) *models.User {
	token := auth.ExtractUserToken(r)
	if token == "" {
		return nil
	}

	claims, err := auth.ValidateToken(token)
	if err != nil {
		return nil
	}

	if tc := tenant.FromContext(r.Context()); tc != nil {
		if claims.TenantSlug == "" || claims.TenantSlug != tc.Slug {
			return nil
		}
	}

	var user models.User
	if err := db.FromContext(r.Context()).Where("id = ? AND LOWER(username) = LOWER(?)", claims.UserID, claims.Username).First(&user).Error; err == nil {
		return &user
	}
	return nil
}

// IsPasswordChangeRequiredForUser checks if the user is still using the default system password
func IsPasswordChangeRequiredForUser(user *models.User) bool {
	if user == nil {
		return false
	}
	defaultPass := GetAdminDefaultPassword()
	if bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(defaultPass)) == nil || user.Password == defaultPass {
		return true
	}
	return false
}

// IsPasswordChangeRequired checks if the default admin user is still using the default system password
func IsPasswordChangeRequired() bool {
	return IsPasswordChangeRequiredWithContext(context.Background())
}

// IsPasswordChangeRequiredWithContext is the tenant-aware variant of IsPasswordChangeRequired.
func IsPasswordChangeRequiredWithContext(ctx context.Context) bool {
	var adminUser models.User
	if err := db.FromContext(ctx).Where("LOWER(username) = LOWER(?)", "admin").First(&adminUser).Error; err == nil {
		return IsPasswordChangeRequiredForUser(&adminUser)
	}
	return false
}

// AdminLogin handles POST /api/v1/admin/login
func AdminLogin(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	rateKey := clientIPSimple(r) + "|" + tenant.NormalizeHost(r.Host)
	now := time.Now()
	if !allowLoginAttempt(rateKey, now) {
		WriteError(w, http.StatusTooManyRequests, "พยายามเข้าสู่ระบบผิดพลาดหลายครั้ง กรุณารอสักครู่แล้วลองใหม่")
		return
	}

	var req models.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	username := strings.TrimSpace(req.Username)
	if username == "" {
		username = "admin"
	}

	password := strings.TrimSpace(req.Password)
	if password == "" {
		WriteError(w, http.StatusBadRequest, "กรุณากรอกรหัสผ่าน")
		return
	}

	// Find user in users table
	var user models.User
	err := db.FromContext(r.Context()).Where("LOWER(username) = LOWER(?)", username).First(&user).Error
	if err != nil {
		recordFailedLogin(rateKey, now)
		WriteError(w, http.StatusUnauthorized, "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง")
		return
	}

	// Verify password
	matchErr := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(password))
	if matchErr != nil {
		// Fallback check if stored password is plain text
		if user.Password == password {
			// Upgrade to bcrypt
			if hashed, hErr := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost); hErr == nil {
				user.Password = string(hashed)
				_ = db.FromContext(r.Context()).Save(&user)
				matchErr = nil
			}
		}

		if matchErr != nil {
			recordFailedLogin(rateKey, now)
			WriteError(w, http.StatusUnauthorized, "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง")
			return
		}
	}

	clearFailedLogin(rateKey)
	mustChange := IsPasswordChangeRequiredForUser(&user)
	var tenantSlug string
	if tc := tenant.FromContext(r.Context()); tc != nil {
		tenantSlug = tc.Slug
	}
	token, err := auth.GenerateTokenForTenant(user.ID, user.Username, user.Role, tenantSlug, 0)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "ไม่สามารถสร้าง Token ยืนยันตัวตนได้: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"token":                token,
		"message":              "เข้าสู่ระบบสำเร็จ",
		"must_change_password": mustChange,
		"user": map[string]any{
			"id":       user.ID,
			"username": user.Username,
			"name":     user.Name,
			"role":     user.Role,
		},
	})
}

// AdminVerify handles POST /api/v1/admin/verify (Protected by AdminAuth)
func AdminVerify(w http.ResponseWriter, r *http.Request) {
	user := GetAuthenticatedUser(r)
	mustChange := false
	if user != nil {
		mustChange = IsPasswordChangeRequiredForUser(user)
	} else {
		mustChange = IsPasswordChangeRequiredWithContext(r.Context())
	}

	resp := map[string]any{
		"valid":                true,
		"message":              "Token is valid",
		"must_change_password": mustChange,
	}
	if user != nil {
		resp["user"] = map[string]any{
			"id":       user.ID,
			"username": user.Username,
			"name":     user.Name,
			"role":     user.Role,
		}
	}

	WriteJSON(w, http.StatusOK, resp)
}

// ChangePasswordRequest represents the payload for changing user password
type ChangePasswordRequest struct {
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
}

// AdminChangePassword handles POST /api/v1/admin/change-password (Protected by AdminAuth)
func AdminChangePassword(w http.ResponseWriter, r *http.Request) {
	var req ChangePasswordRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	newPassword := strings.TrimSpace(req.NewPassword)
	if len(newPassword) < 8 {
		WriteError(w, http.StatusBadRequest, "รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร")
		return
	}

	user := GetAuthenticatedUser(r)
	if user == nil {
		WriteError(w, http.StatusUnauthorized, "ไม่พบข้อมูลผู้ใช้ในระบบหรือยังไม่ได้เข้าสู่ระบบ")
		return
	}

	// Check if old password matches
	if bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.OldPassword)) != nil && user.Password != req.OldPassword {
		WriteError(w, http.StatusUnauthorized, "รหัสผ่านเดิมไม่ถูกต้อง")
		return
	}

	defaultPassword := GetAdminDefaultPassword()
	if newPassword == defaultPassword {
		WriteError(w, http.StatusBadRequest, "รหัสผ่านใหม่ต้องไม่ตรงกับรหัสผ่านเริ่มต้นของระบบ")
		return
	}

	// Hash and save new password to users table
	hashed, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "ไม่สามารถบันทึกรหัสผ่านใหม่ได้: "+err.Error())
		return
	}

	user.Password = string(hashed)
	if err := db.FromContext(r.Context()).Save(user).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "ไม่สามารถบันทึกรหัสผ่านใหม่ได้: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"message":              "เปลี่ยนรหัสผ่านสำเร็จแล้ว",
		"must_change_password": false,
	})
}

// GetStats handles GET /api/v1/stats
func GetStats(w http.ResponseWriter, r *http.Request) {
	var totalPosts, totalPages, agentPosts, totalViews int64
	database := db.FromContext(r.Context())
	database.Model(&models.Post{}).Count(&totalPosts)
	database.Model(&models.Page{}).Count(&totalPages)
	database.Model(&models.Post{}).Where("created_by_agent = ?", true).Count(&agentPosts)
	database.Model(&models.Post{}).Select("COALESCE(SUM(views), 0)").Scan(&totalViews)

	settings := GetSiteSettingsInternalWithContext(r.Context())

	// Get count of active agent keys
	var activeKeyCount int64
	database.Model(&models.AgentKey{}).Where("is_active = ?", true).Count(&activeKeyCount)

	// Check if requester is authenticated admin user
	user := GetAuthenticatedUser(r)
	isAdmin := user != nil && user.Role == "admin"

	previewKey := ""
	fullKey := ""

	// Fetch active agent key ONLY if requester is an authenticated admin
	if isAdmin {
		var firstActiveKey models.AgentKey
		if err := database.Where("is_active = ?", true).Order("created_at desc").First(&firstActiveKey).Error; err == nil {
			fullKey = firstActiveKey.Key
			previewKey = firstActiveKey.Key
		}
	}

	mustChange := false
	if user != nil {
		mustChange = IsPasswordChangeRequiredForUser(user)
	} else {
		mustChange = IsPasswordChangeRequiredWithContext(r.Context())
	}

	stats := map[string]any{
		"total_posts":          totalPosts,
		"total_pages":          totalPages,
		"agent_posts":          agentPosts,
		"total_views":          totalViews,
		"school_name":           settings.SchoolName,
		"school_name_en":        settings.SchoolNameEn,
		"school_short_name":     settings.SchoolShortName,
		"school_subtitle":       settings.SchoolSubtitle,
		"school_subtitle_short": settings.SchoolSubtitleShort,
		"logo_url":              settings.LogoURL,
		"favicon_url":           settings.FaviconURL,
		"site_template":         settings.SiteTemplate,
		"theme_preset":          settings.ThemePreset,
		"theme_primary_color":   settings.ThemePrimaryColor,
		"theme_secondary_color": settings.ThemeSecondaryColor,
		"agent_keys_count":     activeKeyCount,
		"agent_key_preview":    previewKey,
		"agent_key":            fullKey,
		"must_change_password": mustChange,
	}

	WriteJSON(w, http.StatusOK, stats)
}
