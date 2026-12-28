package db

import (
	"fmt"
	"log"
	"os"
	"path/filepath"
	"school-cms/auth"
	"school-cms/models"
	"strings"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// ActiveDriver tracks the database engine currently connected ("sqlite" or "postgres").
var ActiveDriver string

// ResolveDBDriver determines whether to connect to SQLite or PostgreSQL.
// Order: explicit DB_DRIVER env -> auto-detect postgres when DATABASE_URL or DB_HOST is set -> default sqlite.
func ResolveDBDriver() string {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("DB_DRIVER"))) {
	case "sqlite", "sqlite3":
		return "sqlite"
	case "postgres", "postgresql", "pg":
		return "postgres"
	}

	if strings.TrimSpace(os.Getenv("DATABASE_URL")) != "" || strings.TrimSpace(os.Getenv("DB_HOST")) != "" {
		return "postgres"
	}
	return "sqlite"
}

// AutoMigrateAll migrates all School CMS schema tables on the given database connection.
func AutoMigrateAll(database *gorm.DB) error {
	return database.AutoMigrate(
		&models.Post{},
		&models.Page{},
		&models.Setting{},
		&models.Media{},
		&models.User{},
		&models.AgentKey{},
		&models.Category{},
		&models.Extension{},
		&models.SiteVisit{},
	)
}

// OpenSQLiteDB opens a SQLite database (creating parent directories if needed),
// applies WAL/busy_timeout/foreign_keys pragmas, and runs AutoMigrateAll.
func OpenSQLiteDB(dbPath string) (*gorm.DB, error) {
	trimmed := strings.TrimSpace(dbPath)
	if trimmed == "" {
		trimmed = "./data/school-cms.db"
	}

	if trimmed != ":memory:" && !strings.HasPrefix(trimmed, "file:") {
		dir := filepath.Dir(trimmed)
		if dir != "" && dir != "." {
			if err := os.MkdirAll(dir, 0o755); err != nil {
				return nil, fmt.Errorf("failed to create sqlite directory %s: %w", dir, err)
			}
		}
	}

	database, err := gorm.Open(sqlite.Open(trimmed), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		return nil, fmt.Errorf("failed to open SQLite database at %s: %w", trimmed, err)
	}

	sqlDB, err := database.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get generic sqlite db object: %w", err)
	}
	// Single open connection avoids SQLITE_BUSY under concurrent Go handlers.
	sqlDB.SetMaxOpenConns(1)

	if err := database.Exec("PRAGMA journal_mode=WAL;").Error; err != nil {
		log.Printf("Warning: failed to enable SQLite WAL mode: %v", err)
	}
	if err := database.Exec("PRAGMA busy_timeout=5000;").Error; err != nil {
		log.Printf("Warning: failed to set SQLite busy_timeout: %v", err)
	}
	if err := database.Exec("PRAGMA foreign_keys=ON;").Error; err != nil {
		log.Printf("Warning: failed to enable SQLite foreign_keys: %v", err)
	}

	if err := AutoMigrateAll(database); err != nil {
		return nil, fmt.Errorf("failed to migrate SQLite tables: %w", err)
	}

	return database, nil
}

// IsSetupCompleted returns true when setup_completed == "true" or at least one user exists.
func IsSetupCompleted(database *gorm.DB) bool {
	if database == nil {
		return false
	}

	var flag models.Setting
	if err := database.Where("key = ?", "setup_completed").First(&flag).Error; err == nil && flag.Value == "true" {
		return true
	}

	var userCount int64
	if err := database.Model(&models.User{}).Count(&userCount).Error; err == nil && userCount > 0 {
		return true
	}
	return false
}

// EnsureSetupStatus marks upgraded/existing databases (with users or initial_seed_completed=true)
// as setup_completed=true so they never redirect to /setup.
func EnsureSetupStatus(database *gorm.DB) {
	if database == nil {
		return
	}

	var flag models.Setting
	if err := database.Where("key = ?", "setup_completed").First(&flag).Error; err == nil && flag.Value == "true" {
		return
	}

	var userCount int64
	database.Model(&models.User{}).Count(&userCount)
	if userCount > 0 {
		_ = database.Save(&models.Setting{Key: "setup_completed", Value: "true"}).Error
		return
	}

	var seedFlag models.Setting
	if err := database.Where("key = ?", "initial_seed_completed").First(&seedFlag).Error; err == nil && seedFlag.Value == "true" {
		_ = database.Save(&models.Setting{Key: "setup_completed", Value: "true"}).Error
	}
}

// EnsurePersistentJWTSecret configures auth's JWT secret from environment variables or persists
// an auto-generated random secret inside the settings table (key = "jwt_secret").
func EnsurePersistentJWTSecret(database *gorm.DB) error {
	if database == nil {
		return nil
	}
	return auth.EnsurePersistentJWTSecret(
		func() (string, error) {
			var s models.Setting
			if err := database.Where("key = ?", "jwt_secret").First(&s).Error; err != nil {
				return "", err
			}
			return s.Value, nil
		},
		func(secret string) error {
			return database.Save(&models.Setting{
				Key:   "jwt_secret",
				Value: secret,
			}).Error
		},
	)
}

// SeedDefaultCategories idempotently ensures all 8 standard Thai school categories exist.
func SeedDefaultCategories(database *gorm.DB) {
	if database == nil {
		return
	}

	allCategories := []models.Category{
		{Name: "วิชาการ", Slug: "academic"},
		{Name: "กิจกรรม", Slug: "activities"},
		{Name: "ประชาสัมพันธ์", Slug: "announcements"},
		{Name: "ทั่วไป", Slug: "general"},
		{Name: "เอกสารและประกาศ", Slug: "documents"},
		{Name: "คำสั่ง/หนังสือราชการ", Slug: "official-orders"},
		{Name: "ผลงานและรางวัล", Slug: "awards"},
		{Name: "ภาพกิจกรรม", Slug: "gallery"},
	}

	for _, cat := range allCategories {
		var existing models.Category
		if err := database.Where("slug = ? OR name = ?", cat.Slug, cat.Name).First(&existing).Error; err != nil {
			if err := database.Create(&cat).Error; err != nil {
				log.Printf("Failed to seed category %s: %v", cat.Slug, err)
			}
		}
	}
}

// SeedSampleContentForSchool seeds generic starter posts and pages using the school's name
// only when the corresponding tables are empty.
func SeedSampleContentForSchool(database *gorm.DB, schoolName string) error {
	if database == nil {
		return nil
	}
	name := strings.TrimSpace(schoolName)
	if name == "" {
		name = "สถานศึกษา"
	}

	var postCount int64
	if err := database.Model(&models.Post{}).Count(&postCount).Error; err != nil {
		return err
	}
	if postCount == 0 {
		initialPosts := []models.Post{
			{
				Title:          fmt.Sprintf("ยินดีต้อนรับสู่เว็บไซต์%s", name),
				Slug:           "welcome-to-school-website",
				Category:       "ประชาสัมพันธ์",
				Summary:        fmt.Sprintf("เว็บไซต์อย่างเป็นทางการของ%s พร้อมระบบจัดการข่าวสาร หน้าเว็บ และบริการออนไลน์ครบวงจร", name),
				Content:        fmt.Sprintf("ยินดีต้อนรับสู่เว็บไซต์%s ท่านสามารถเข้าสู่ระบบผู้ดูแลระบบ (Admin) เพื่อแก้ไขข้อมูลโรงเรียน เปลี่ยนสีประจำโรงเรียน อัปโหลดโลโก้ และเผยแพร่ข่าวสารกิจกรรมต่างๆ ได้ทันที", name),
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
				Summary:        fmt.Sprintf("ติดตามประกาศ คำสั่ง และเข้าถึงระบบบริการอิเล็กทรอนิกส์ (E-Service) ของ%sได้สะดวกทุกที่ทุกเวลา", name),
				Content:        fmt.Sprintf("นักเรียน ผู้ปกครอง และประชาชนทั่วไป สามารถติดตามข่าวสาร กิจกรรม รวมถึงเข้าใช้บริการระบบสารสนเทศออนไลน์ของ%sได้ตลอด 24 ชั่วโมงผ่านเมนูระบบ E-Service บนเว็บไซต์", name),
				ImageURL:       "/images/placeholder-news.svg",
				Author:         "งานประชาสัมพันธ์",
				CreatedByAgent: false,
				Status:         "published",
			},
		}
		if err := database.Create(&initialPosts).Error; err != nil {
			return err
		}
	}

	var pageCount int64
	if err := database.Model(&models.Page{}).Count(&pageCount).Error; err != nil {
		return err
	}
	if pageCount == 0 {
		initialPages := []models.Page{
			{
				Title:   "เกี่ยวกับโรงเรียน",
				Slug:    "about",
				Content: fmt.Sprintf("ข้อมูลประวัติความเป็นมา วิสัยทัศน์ พันธกิจ และโครงสร้างการบริหารงานของ%s (สามารถแก้ไขได้จากระบบผู้ดูแลระบบ)", name),
				Status:  "published",
			},
			{
				Title:      "ระบบสารสนเทศ (E-Service)",
				Slug:       "eservice",
				LayoutType: "blocks",
				LayoutData: defaultEServiceLayoutData,
				Content:    fmt.Sprintf("ศูนย์รวมบริการอิเล็กทรอนิกส์และระบบสารสนเทศของ%s (สามารถตั้งค่ารายการลิงก์ได้จากหน้าข้อมูลโรงเรียน)", name),
				Status:     "published",
			},
			{
				Title:      "ติดต่อเรา",
				Slug:       "contact",
				LayoutType: "blocks",
				LayoutData: defaultContactLayoutData,
				Content:    fmt.Sprintf("ที่อยู่ เบอร์โทรศัพท์ อีเมล และเวลาทำการของ%s (สามารถแก้ไขได้จากหน้าตั้งค่าระบบ)", name),
				Status:     "published",
			},
		}
		if err := database.Create(&initialPages).Error; err != nil {
			return err
		}
	}

	return nil
}
