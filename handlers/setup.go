package handlers

import (
	"crypto/subtle"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"school-cms/auth"
	"school-cms/db"
	"school-cms/models"
	"school-cms/tenant"
	"strings"
	"sync"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

var (
	setupMu       sync.Mutex
	usernameRegex = regexp.MustCompile(`^[a-zA-Z0-9._-]{3,32}$`)
)

const starterOBECEServicesJSON = `[
  {
    "id": "sgs",
    "title": "ระบบประเมินผลการเรียนออนไลน์ (SGS)",
    "category": "นักเรียน / ครู / ผู้ปกครอง",
    "desc": "Secondary Grading System ระบบประเมินผลการเรียนออนไลน์ ตรวจสอบผลการเรียนและบันทึกคะแนน สพฐ.",
    "url": "https://sgs.bopp-obec.info/",
    "manualUrl": "https://sgs.bopp-obec.info/Data/Manual.zip",
    "image": "",
    "badge": "สพฐ. OBEC"
  },
  {
    "id": "dmc",
    "title": "ระบบจัดเก็บข้อมูลนักเรียนรายบุคคล (DMC)",
    "category": "ครูและบุคลากร",
    "desc": "ระบบฐานข้อมูลสารสนเทศและสถิตินักเรียนรายบุคคล สพฐ.",
    "url": "https://portal.bopp-obec.info/",
    "manualUrl": null,
    "image": "",
    "badge": "ฐานข้อมูล สพฐ."
  },
  {
    "id": "ita",
    "title": "ระบบการประเมินคุณธรรมและความโปร่งใส (ITA)",
    "category": "บริการประชาชน & ITA",
    "desc": "ช่องทางการประเมินคุณธรรมและความโปร่งใสในการดำเนินงานของหน่วยงานภาครัฐ",
    "url": "https://itas.nacc.go.th/",
    "manualUrl": null,
    "image": "",
    "badge": "ITA โปร่งใส"
  }
]`

var allowedSetupLogoExtensions = map[string]string{
	".jpg":  "image/jpeg",
	".jpeg": "image/jpeg",
	".png":  "image/png",
	".webp": "image/webp",
	".gif":  "image/gif",
}

func requiredSetupToken() string {
	return strings.TrimSpace(os.Getenv("SETUP_TOKEN"))
}

func checkSetupToken(r *http.Request) bool {
	want := requiredSetupToken()
	if want == "" {
		return true
	}
	got := strings.TrimSpace(r.Header.Get("X-Setup-Token"))
	return got != "" && subtle.ConstantTimeCompare([]byte(got), []byte(want)) == 1
}

// GetSetupStatus handles GET /api/v1/setup/status
func GetSetupStatus(w http.ResponseWriter, r *http.Request) {
	completed := db.IsSetupCompleted(db.FromContext(r.Context()))
	var userCount int64
	if db.FromContext(r.Context()) != nil {
		db.FromContext(r.Context()).Model(&models.User{}).Count(&userCount)
	}
	driver := db.ActiveDriver
	if driver == "" {
		driver = db.ResolveDBDriver()
	}

	WriteJSON(w, http.StatusOK, models.SetupStatusResponse{
		SetupCompleted:     completed,
		NeedsSetup:         !completed,
		RequiresSetupToken: requiredSetupToken() != "",
		DBDriver:           driver,
		HasUsers:           userCount > 0,
	})
}

// SetupUploadLogo handles POST /api/v1/setup/upload-logo
// Strictly locked once setup_completed=true (returns 403 Forbidden).
func SetupUploadLogo(w http.ResponseWriter, r *http.Request) {
	if db.IsSetupCompleted(db.FromContext(r.Context())) {
		WriteError(w, http.StatusForbidden, "ระบบตั้งค่าเริ่มต้นเสร็จสมบูรณ์แล้ว")
		return
	}
	if !checkSetupToken(r) {
		WriteError(w, http.StatusForbidden, "ต้องใช้รหัสตั้งค่าเริ่มต้นจากผู้ดูแลระบบ กรุณาเปิดลิงก์ตั้งค่าที่ได้รับ")
		return
	}

	const maxLogoBytes = 10 * 1024 * 1024 // 10MB
	if err := r.ParseMultipartForm(maxLogoBytes); err != nil {
		WriteError(w, http.StatusBadRequest, "ไฟล์มีขนาดใหญ่เกินไปหรือไม่ถูกต้อง (สูงสุด 10MB)")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		WriteError(w, http.StatusBadRequest, "กรุณาเลือกไฟล์โลโก้ที่ต้องการอัปโหลด")
		return
	}
	defer file.Close()

	ext := strings.ToLower(filepath.Ext(header.Filename))
	expectedMime, allowed := allowedSetupLogoExtensions[ext]
	if !allowed {
		WriteError(w, http.StatusBadRequest, "รองรับเฉพาะไฟล์รูปภาพ JPG, PNG, WEBP และ GIF เท่านั้น")
		return
	}

	rawBytes, err := io.ReadAll(io.LimitReader(file, maxLogoBytes+1))
	if err != nil {
		WriteError(w, http.StatusBadRequest, "ไม่สามารถอ่านไฟล์รูปภาพได้")
		return
	}
	if int64(len(rawBytes)) > maxLogoBytes {
		WriteError(w, http.StatusBadRequest, "ขนาดไฟล์ต้องไม่เกิน 10MB")
		return
	}

	EnsureUploadDirForContext(r.Context())
	media, err := saveMediaBytes(r.Context(), rawBytes, header.Filename, ext, expectedMime, "โลโก้โรงเรียน", "", false)
	if err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	WriteJSON(w, http.StatusCreated, media)
}

// CompleteSetup handles POST /api/v1/setup/complete
// Atomically creates the initial Super Admin account, saves school settings/theme/contact,
// optionally seeds starter content, and returns a signed JWT for instant login.
func CompleteSetup(w http.ResponseWriter, r *http.Request) {
	setupMu.Lock()
	defer setupMu.Unlock()

	if db.IsSetupCompleted(db.FromContext(r.Context())) {
		WriteError(w, http.StatusForbidden, "ระบบตั้งค่าเริ่มต้นเสร็จสมบูรณ์แล้ว")
		return
	}
	if !checkSetupToken(r) {
		WriteError(w, http.StatusForbidden, "ต้องใช้รหัสตั้งค่าเริ่มต้นจากผู้ดูแลระบบ กรุณาเปิดลิงก์ตั้งค่าที่ได้รับ")
		return
	}

	var req models.SetupCompleteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload: "+err.Error())
		return
	}

	// Validate admin credentials
	username := strings.TrimSpace(req.AdminUsername)
	if username == "" {
		username = "admin"
	}
	if !usernameRegex.MatchString(username) {
		WriteError(w, http.StatusBadRequest, "ชื่อผู้ใช้ต้องมีความยาว 3–32 ตัวอักษร (a-z, A-Z, 0-9, ., _, -)")
		return
	}

	adminName := strings.TrimSpace(req.AdminName)
	if adminName == "" {
		adminName = "ผู้ดูแลระบบ"
	}

	password := strings.TrimSpace(req.AdminPassword)
	if len(password) < 6 {
		WriteError(w, http.StatusBadRequest, "รหัสผ่านผู้ดูแลระบบต้องมีความยาวอย่างน้อย 6 ตัวอักษร")
		return
	}
	if password == "admin123" || password == GetAdminDefaultPassword() {
		WriteError(w, http.StatusBadRequest, "กรุณาตั้งรหัสผ่านอื่นที่ไม่ใช่รหัสผ่านเริ่มต้นของระบบ")
		return
	}

	// Validate school identity & theme
	schoolName := strings.TrimSpace(req.SchoolName)
	if schoolName == "" {
		WriteError(w, http.StatusBadRequest, "กรุณาระบุชื่อสถานศึกษา")
		return
	}

	themePreset := strings.ToLower(strings.TrimSpace(req.ThemePreset))
	if themePreset == "" {
		themePreset = DefaultThemePreset
	}
	if !IsValidThemePreset(themePreset) {
		WriteError(w, http.StatusBadRequest, "รูปแบบชุดสีธีมไม่ถูกต้อง")
		return
	}

	primaryColor := strings.ToUpper(strings.TrimSpace(req.ThemePrimaryColor))
	if primaryColor != "" && !IsValidHexColor(primaryColor) {
		WriteError(w, http.StatusBadRequest, "รหัสสีหลักต้องอยู่ในรูปแบบ #RRGGBB")
		return
	}
	if primaryColor == "" {
		primaryColor = ResolveThemeColor(themePreset, DefaultThemePrimaryColor)
	}

	secondaryColor := strings.ToUpper(strings.TrimSpace(req.ThemeSecondaryColor))
	if secondaryColor != "" && !IsValidHexColor(secondaryColor) {
		WriteError(w, http.StatusBadRequest, "รหัสสีรองต้องอยู่ในรูปแบบ #RRGGBB")
		return
	}
	if secondaryColor == "" {
		secondaryColor = DefaultThemeSecondaryColor
	}

	hashedPass, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "ไม่สามารถเข้ารหัสรหัสผ่านได้")
		return
	}

	logoURL := strings.TrimSpace(req.LogoURL)
	if logoURL == "" {
		logoURL = DefaultLogoURL
	}
	faviconURL := strings.TrimSpace(req.FaviconURL)
	if faviconURL == "" {
		faviconURL = logoURL
	}
	subtitle := strings.TrimSpace(req.SchoolSubtitle)
	if subtitle == "" {
		subtitle = DefaultSchoolSubtitle
	}
	officeHours := strings.TrimSpace(req.SchoolOfficeHours)
	if officeHours == "" {
		officeHours = DefaultSchoolOfficeHours
	}
	seoTitle := schoolName + " – " + subtitle
	seoDesc := strings.TrimSpace(req.SchoolVision)
	if seoDesc == "" {
		seoDesc = strings.TrimSpace(req.SchoolMotto)
	}
	if seoDesc == "" {
		seoDesc = "เว็บไซต์อย่างเป็นทางการของ" + schoolName + " " + subtitle
	}

	var createdUser models.User
	txErr := db.FromContext(r.Context()).Transaction(func(tx *gorm.DB) error {
		if db.IsSetupCompleted(tx) {
			return ErrValidation{Message: "ALREADY_COMPLETED"}
		}

		createdUser = models.User{
			Username: username,
			Password: string(hashedPass),
			Name:     adminName,
			Role:     "admin",
		}
		if err := tx.Create(&createdUser).Error; err != nil {
			return err
		}

		eServicesJSON := "[]"
		if req.SeedSampleContent {
			eServicesJSON = starterOBECEServicesJSON
		}

		initialSettings := []models.Setting{
			{Key: "school_name", Value: schoolName},
			{Key: "school_name_en", Value: strings.TrimSpace(req.SchoolNameEn)},
			{Key: "school_short_name", Value: strings.TrimSpace(req.SchoolShortName)},
			{Key: "school_subtitle", Value: subtitle},
			{Key: "school_subtitle_short", Value: strings.TrimSpace(req.SchoolSubtitleShort)},
			{Key: "school_motto", Value: strings.TrimSpace(req.SchoolMotto)},
			{Key: "school_vision", Value: strings.TrimSpace(req.SchoolVision)},
			{Key: "logo_url", Value: logoURL},
			{Key: "favicon_url", Value: faviconURL},
			{Key: "theme_preset", Value: themePreset},
			{Key: "theme_primary_color", Value: primaryColor},
			{Key: "theme_secondary_color", Value: secondaryColor},
			{Key: "school_address", Value: strings.TrimSpace(req.SchoolAddress)},
			{Key: "school_phone", Value: strings.TrimSpace(req.SchoolPhone)},
			{Key: "school_email", Value: strings.TrimSpace(req.SchoolEmail)},
			{Key: "school_website", Value: strings.TrimSpace(req.SchoolWebsite)},
			{Key: "school_office_hours", Value: officeHours},
			{Key: "school_map_query", Value: strings.TrimSpace(req.SchoolMapQuery)},
			{Key: "seo_title", Value: seoTitle},
			{Key: "seo_description", Value: seoDesc},
			{Key: "seo_keywords", Value: schoolName + ", สถานศึกษา, ข่าวสารการศึกษา, E-Service"},
			{Key: "og_default_image", Value: DefaultOgDefaultImage},
			{Key: "e_services_json", Value: eServicesJSON},
		}

		for _, s := range initialSettings {
			if err := tx.Save(&s).Error; err != nil {
				return err
			}
		}

		db.SeedDefaultCategories(tx)

		heroSub := strings.TrimSpace(req.SchoolVision)
		if heroSub == "" {
			heroSub = strings.TrimSpace(req.SchoolMotto)
		}
		if heroSub == "" {
			heroSub = subtitle
		}
		hpCfg := models.HomepageConfig{
			Hero: models.HomepageHeroConfig{
				Badge:      subtitle,
				Heading:    schoolName,
				Subheading: heroSub,
				PrimaryCTA: "เข้าสู่ระบบ E-Service",
				PrimaryURL: "eservice",
				ImageURL:   DefaultOgDefaultImage,
			},
			Announcement:       "",
			ShowTicker:         true,
			ShowSlider:         true,
			ShowEServices:      true,
			ShowRecentNews:     true,
			ShowTrending:       true,
			ShowDocuments:      boolPtr(true),
			ShowPride:          boolPtr(true),
			ShowGallery:        boolPtr(true),
			ShowLearningAreas:  boolPtr(true),
			ShowDirector:       boolPtr(true),
			ShowCampusExplorer: boolPtr(false),
			ShowSpatialStory:   boolPtr(false),
			CustomBlocks:       "[]",
		}
		hpBytes, err := json.Marshal(hpCfg)
		if err != nil {
			return err
		}
		if err := tx.Save(&models.Setting{Key: "homepage_config", Value: string(hpBytes)}).Error; err != nil {
			return err
		}

		if req.SeedSampleContent {
			if err := db.SeedSampleContentForSchool(tx, schoolName); err != nil {
				return err
			}
		}

		if err := tx.Save(&models.Setting{Key: "initial_seed_completed", Value: "true"}).Error; err != nil {
			return err
		}
		if err := tx.Save(&models.Setting{Key: "setup_completed", Value: "true"}).Error; err != nil {
			return err
		}
		return nil
	})

	if txErr != nil {
		if txErr.Error() == "ALREADY_COMPLETED" {
			WriteError(w, http.StatusForbidden, "ระบบตั้งค่าเริ่มต้นเสร็จสมบูรณ์แล้ว")
			return
		}
		WriteError(w, http.StatusInternalServerError, "บันทึกการตั้งค่าเริ่มต้นไม่สำเร็จ: "+txErr.Error())
		return
	}

	var tenantSlug string
	if tc := tenant.FromContext(r.Context()); tc != nil {
		tenantSlug = tc.Slug
	}
	token, err := auth.GenerateTokenForTenant(createdUser.ID, createdUser.Username, createdUser.Role, tenantSlug, 0)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "ตั้งค่าสำเร็จแล้ว แต่ไม่สามารถสร้าง Token ได้: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusCreated, map[string]any{
		"message": "ตั้งค่าระบบเริ่มต้นสำเร็จแล้ว",
		"token":   token,
		"user": map[string]any{
			"id":       createdUser.ID,
			"username": createdUser.Username,
			"name":     createdUser.Name,
			"role":     createdUser.Role,
		},
		"settings": GetSiteSettingsInternalWithContext(r.Context()),
	})
}
