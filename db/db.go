package db

import (
	"fmt"
	"log"
	"os"
	"school-cms/models"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

// InitDB initializes SQLite (default zero-config) or PostgreSQL based on DB_DRIVER / DB_HOST / DATABASE_URL.
func InitDB() (*gorm.DB, error) {
	if isTestEnvironment() && os.Getenv("ALLOW_LIVE_DB_TEST") != "true" {
		log.Println("[SAFETY GUARD] Running in test mode! Diverting InitDB() to isolated In-Memory SQLite to protect live database.")
		return InitTestDB()
	}

	driver := ResolveDBDriver()
	var database *gorm.DB
	var err error

	if driver == "sqlite" {
		dbPath := strings.TrimSpace(os.Getenv("SQLITE_PATH"))
		if dbPath == "" {
			dbPath = strings.TrimSpace(os.Getenv("DB_PATH"))
		}
		if dbPath == "" {
			dbPath = "./data/school-cms.db"
		}
		log.Printf("Connecting to SQLite database at %s...", dbPath)
		database, err = OpenSQLiteDB(dbPath)
		if err != nil {
			return nil, err
		}
		ActiveDriver = "sqlite"
	} else {
		dsn := os.Getenv("DATABASE_URL")
		if dsn == "" {
			host := os.Getenv("DB_HOST")
			if host == "" {
				host = "localhost"
			}
			port := os.Getenv("DB_PORT")
			if port == "" {
				port = "5432"
			}
			user := os.Getenv("DB_USER")
			if user == "" {
				user = "school_cms"
			}
			password := os.Getenv("DB_PASSWORD")
			dbname := os.Getenv("DB_NAME")
			if dbname == "" {
				dbname = "school_cms"
			}
			sslmode := os.Getenv("DB_SSLMODE")
			if sslmode == "" {
				sslmode = "disable"
			}
			dsn = fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=%s TimeZone=Asia/Bangkok",
				host, port, user, password, dbname, sslmode)
		}

		log.Printf("Connecting to PostgreSQL at %s (%s)...", os.Getenv("DB_HOST"), os.Getenv("DB_NAME"))

		database, err = gorm.Open(postgres.Open(dsn), &gorm.Config{
			Logger: logger.Default.LogMode(logger.Silent),
		})
		if err != nil {
			return nil, fmt.Errorf("failed to connect to PostgreSQL: %w", err)
		}

		sqlDB, dbErr := database.DB()
		if dbErr != nil {
			return nil, fmt.Errorf("failed to get generic database object: %w", dbErr)
		}

		sqlDB.SetMaxIdleConns(5)
		sqlDB.SetMaxOpenConns(20)
		sqlDB.SetConnMaxLifetime(time.Hour)

		if err := AutoMigrateAll(database); err != nil {
			return nil, fmt.Errorf("failed to migrate tables: %w", err)
		}
		ActiveDriver = "postgres"
	}

	DB = database

	// 1. Mark upgraded/existing databases (with users or initial_seed_completed) as setup completed
	EnsureSetupStatus(database)
	// 2. Ensure standard categories always exist
	SeedDefaultCategories(database)

	if IsSetupCompleted(database) {
		// Existing instance: clean up legacy credential settings if present
		cleanupLegacySecuritySettings(database)
	} else if strings.EqualFold(strings.TrimSpace(os.Getenv("AUTO_SEED_ADMIN")), "true") {
		// Headless automated deployment mode
		seedInitialData(database)
		seedAdditionalSchoolCategories(database)
		_ = database.Save(&models.Setting{Key: "setup_completed", Value: "true"}).Error
	} else {
		log.Println("Fresh database detected — waiting for First-Run Setup Wizard at /setup (no default admin123 created).")
	}

	// 3. Load or auto-generate & persist JWT signing secret so sessions survive restarts
	if err := EnsurePersistentJWTSecret(database); err != nil {
		log.Printf("Warning: failed to persist JWT secret: %v", err)
	}

	return database, nil
}

func cleanupLegacySecuritySettings(database *gorm.DB) {
	// Remove default agent key if it exists in settings
	database.Where("key = ? AND value = ?", "agent_key", "agent-school-secret-key-2026").Delete(&models.Setting{})

	// Migrate & clean up legacy plaintext passwords from settings table
	var legacyPassSetting models.Setting
	if err := database.Where("key = ?", "admin_password").First(&legacyPassSetting).Error; err == nil && legacyPassSetting.Value != "" {
		var adminUser models.User
		if uErr := database.Where("LOWER(username) = LOWER(?)", "admin").First(&adminUser).Error; uErr == nil {
			if bcrypt.CompareHashAndPassword([]byte(adminUser.Password), []byte(legacyPassSetting.Value)) != nil && adminUser.Password != legacyPassSetting.Value {
				if hashed, hErr := bcrypt.GenerateFromPassword([]byte(legacyPassSetting.Value), bcrypt.DefaultCost); hErr == nil {
					adminUser.Password = string(hashed)
					database.Save(&adminUser)
					log.Println("Migrated legacy admin_password from settings into users table.")
				}
			}
		}
	}
	database.Where("key IN ?", []string{"admin_password", "admin_password_changed"}).Delete(&models.Setting{})
}

const defaultContactLayoutData = `[{"id":"contact-card-default","type":"contact_card","props":{"title":"ติดต่อโรงเรียน","subtitle":"","address":"","phone":"","email":"","officeHours":"","mapEmbedUrl":"","externalMapUrl":""}}]`

const defaultEServiceLayoutData = `[{"id":"e-services-grid-default","type":"e_services_grid","props":{"badge":"ระบบสารสนเทศออนไลน์","title":"ระบบสารสนเทศและบริการอิเล็กทรอนิกส์ (E-Service)","subtitle":"ศูนย์รวมระบบสารสนเทศ การประเมินผลการเรียน และบริการออนไลน์สำหรับนักเรียน ครู ผู้ปกครอง และชุมชน","columns":3,"showFilter":true,"showSearch":true,"showImages":true}}]`

func seedInitialData(database *gorm.DB) {
	// If initial database seed was already executed once, do not re-seed deleted data
	var seedFlag models.Setting
	if err := database.Where("key = ?", "initial_seed_completed").First(&seedFlag).Error; err == nil && seedFlag.Value == "true" {
		return
	}

	var postCount int64
	database.Model(&models.Post{}).Count(&postCount)

	if postCount == 0 {
		initialPosts := []models.Post{
			{
				Title:          "ยินดีต้อนรับสู่เว็บไซต์สถานศึกษา (School CMS)",
				Slug:           "welcome-to-school-cms",
				Category:       "ประชาสัมพันธ์",
				Summary:        "เว็บไซต์อย่างเป็นทางการของสถานศึกษา พร้อมระบบจัดการข่าวสาร หน้าเว็บ และบริการออนไลน์ครบวงจร",
				Content:        "ยินดีต้อนรับสู่เว็บไซต์สถานศึกษา ท่านสามารถเข้าสู่ระบบผู้ดูแลระบบ (Admin) เพื่อแก้ไขข้อมูลโรงเรียน เปลี่ยนสีประจำโรงเรียน อัปโหลดโลโก้ และเผยแพร่ข่าวสารกิจกรรมต่างๆ ได้ทันที",
				ImageURL:       "/images/placeholder-news.svg",
				Author:         "งานประชาสัมพันธ์",
				CreatedByAgent: false,
				Status:         "published",
			},
			{
				Title:          "แนวทางการจัดการเรียนรู้เชิงรุก (Active Learning) เพื่อพัฒนาผู้เรียน",
				Slug:           "active-learning-overview",
				Category:       "วิชาการ",
				Summary:        "ส่งเสริมการจัดกิจกรรมการเรียนรู้ที่เน้นผู้เรียนเป็นสำคัญ ฝึกทักษะการคิดวิเคราะห์และการทำงานร่วมกัน",
				Content:        "คณะครูมุ่งเน้นการจัดกิจกรรมการเรียนรู้เชิงรุก (Active Learning) เพื่อให้นักเรียนได้ลงมือปฏิบัติจริง พัฒนาทักษะในศตวรรษที่ 21 และต่อยอดความรู้สู่การประยุกต์ใช้ในชีวิตประจำวัน",
				ImageURL:       "/images/placeholder-news.svg",
				Author:         "กลุ่มบริหารงานวิชาการ",
				CreatedByAgent: false,
				Status:         "published",
			},
			{
				Title:          "เชิญชวนนักเรียนและผู้ปกครองติดตามข่าวสารผ่านระบบออนไลน์",
				Slug:           "online-services-announcement",
				Category:       "กิจกรรม",
				Summary:        "ติดตามประกาศ คำสั่ง และเข้าถึงระบบบริการอิเล็กทรอนิกส์ (E-Service) ของสถานศึกษาได้สะดวกทุกที่ทุกเวลา",
				Content:        "นักเรียน ผู้ปกครอง และประชาชนทั่วไป สามารถติดตามข่าวสาร กิจกรรม รวมถึงเข้าใช้บริการระบบสารสนเทศออนไลน์ของสถานศึกษาได้ตลอด 24 ชั่วโมงผ่านเมนูระบบ E-Service บนเว็บไซต์",
				ImageURL:       "/images/placeholder-news.svg",
				Author:         "งานประชาสัมพันธ์",
				CreatedByAgent: false,
				Status:         "published",
			},
		}
		database.Create(&initialPosts)
	}

	var pageCount int64
	database.Model(&models.Page{}).Count(&pageCount)
	if pageCount == 0 {
		initialPages := []models.Page{
			{
				Title:   "เกี่ยวกับโรงเรียน",
				Slug:    "about",
				Content: "ข้อมูลประวัติความเป็นมา วิสัยทัศน์ พันธกิจ และโครงสร้างการบริหารงานของสถานศึกษา (สามารถแก้ไขได้จากระบบผู้ดูแลระบบ)",
				Status:  "published",
			},
			{
				Title:      "ระบบสารสนเทศ (E-Service)",
				Slug:       "eservice",
				LayoutType: "blocks",
				LayoutData: defaultEServiceLayoutData,
				Content:    "ศูนย์รวมบริการอิเล็กทรอนิกส์และระบบสารสนเทศของสถานศึกษา (สามารถตั้งค่ารายการลิงก์ได้จากหน้าตั้งค่าระบบ)",
				Status:     "published",
			},
			{
				Title:      "ติดต่อเรา",
				Slug:       "contact",
				LayoutType: "blocks",
				LayoutData: defaultContactLayoutData,
				Content:    "ที่อยู่ เบอร์โทรศัพท์ อีเมล และเวลาทำการของสถานศึกษา (สามารถแก้ไขได้จากหน้าตั้งค่าระบบ)",
				Status:     "published",
			},
		}
		database.Create(&initialPages)
	}

	// Seed generic default settings if not present
	defaultSettings := []models.Setting{
		{Key: "school_name", Value: "โรงเรียนตัวอย่าง"},
		{Key: "school_name_en", Value: "Sample School"},
		{Key: "school_subtitle", Value: "ระบบบริหารจัดการเว็บไซต์สถานศึกษา"},
		{Key: "logo_url", Value: "/images/placeholder-logo.svg"},
		{Key: "favicon_url", Value: "/images/placeholder-logo.svg"},
		{Key: "site_template", Value: "modern-glass"},
		{Key: "theme_preset", Value: "emerald"},
		{Key: "theme_primary_color", Value: "#059669"},
		{Key: "theme_secondary_color", Value: "#0D9488"},
		{Key: "school_office_hours", Value: "จันทร์ – ศุกร์: 08:30 – 16:30 น."},
	}

	for _, s := range defaultSettings {
		var existing models.Setting
		if err := database.Where("key = ?", s.Key).First(&existing).Error; err != nil {
			database.Create(&s)
		}
	}

	cleanupLegacySecuritySettings(database)

	// Seed default admin user if users table is empty
	var userCount int64
	database.Model(&models.User{}).Count(&userCount)
	if userCount == 0 {
		adminPass := os.Getenv("ADMIN_DEFAULT_PASSWORD")
		if adminPass == "" {
			adminPass = os.Getenv("ADMIN_PASSWORD")
		}
		if adminPass == "" {
			adminPass = "admin123"
		}

		hashedPass, err := bcrypt.GenerateFromPassword([]byte(adminPass), bcrypt.DefaultCost)
		if err == nil {
			adminUser := models.User{
				Username: "admin",
				Password: string(hashedPass),
				Name:     "ผู้ดูแลระบบ (Super Admin)",
				Role:     "admin",
			}
			database.Create(&adminUser)
			log.Println("Created initial default admin user in database.")
		}
	}

	// Seed initial categories if empty
	var catCount int64
	database.Model(&models.Category{}).Count(&catCount)
	if catCount == 0 {
		defaultCategories := []models.Category{
			{Name: "วิชาการ", Slug: "academic"},
			{Name: "กิจกรรม", Slug: "activities"},
			{Name: "ประชาสัมพันธ์", Slug: "announcements"},
			{Name: "ทั่วไป", Slug: "general"},
		}
		database.Create(&defaultCategories)
		log.Println("Created default categories in database.")
	}

	// Mark initial seed as completed so user deletions are respected permanently
	database.Create(&models.Setting{Key: "initial_seed_completed", Value: "true"})
}

func seedAdditionalSchoolCategories(database *gorm.DB) {
	const flagKey = "school_categories_v2_seeded"
	var flagSetting models.Setting
	if err := database.Where("key = ?", flagKey).First(&flagSetting).Error; err == nil && flagSetting.Value == "true" {
		return
	}

	extraCategories := []models.Category{
		{Name: "เอกสารและประกาศ", Slug: "documents"},
		{Name: "คำสั่ง/หนังสือราชการ", Slug: "official-orders"},
		{Name: "ผลงานและรางวัล", Slug: "awards"},
		{Name: "ภาพกิจกรรม", Slug: "gallery"},
	}

	for _, cat := range extraCategories {
		var existing models.Category
		if err := database.Where("slug = ? OR name = ?", cat.Slug, cat.Name).First(&existing).Error; err != nil {
			if err := database.Create(&cat).Error; err != nil {
				log.Printf("Failed to seed category %s: %v", cat.Slug, err)
			}
		}
	}

	_ = database.Save(&models.Setting{Key: flagKey, Value: "true"}).Error
}
