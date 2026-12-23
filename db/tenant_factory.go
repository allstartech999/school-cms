package db

import (
	"fmt"
	"os"
	"school-cms/models"
	"school-cms/tenant"
	"strconv"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

// NewTenantManagerFromEnv initializes the central registry SQLite database and
// an LRU pool of per-tenant SQLite databases using environment variables.
func NewTenantManagerFromEnv() (*tenant.Manager, error) {
	registryPath := strings.TrimSpace(os.Getenv("TENANT_REGISTRY_PATH"))
	if registryPath == "" {
		registryPath = "./data/registry.db"
	}
	dataRoot := strings.TrimSpace(os.Getenv("TENANT_DATA_ROOT"))
	if dataRoot == "" {
		dataRoot = "./data/tenants"
	}
	baseDomain := strings.TrimSpace(os.Getenv("BASE_DOMAIN"))

	maxOpen := 64
	if raw := strings.TrimSpace(os.Getenv("MAX_OPEN_TENANT_DBS")); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 {
			maxOpen = n
		}
	}

	idleTimeout := 15 * time.Minute
	if raw := strings.TrimSpace(os.Getenv("TENANT_IDLE_MINUTES")); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 {
			idleTimeout = time.Duration(n) * time.Minute
		}
	}

	defaultQuotaMB := 1024
	if raw := strings.TrimSpace(os.Getenv("TENANT_DEFAULT_QUOTA_MB")); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 {
			defaultQuotaMB = n
		}
	}

	defaultImage := strings.TrimSpace(os.Getenv("DEDICATED_DEFAULT_IMAGE"))
	dockerNetwork := strings.TrimSpace(os.Getenv("DOCKER_NETWORK"))

	defaultCPU := 0.5
	if raw := strings.TrimSpace(os.Getenv("DEDICATED_DEFAULT_CPU")); raw != "" {
		if f, err := strconv.ParseFloat(raw, 64); err == nil && f > 0 {
			defaultCPU = f
		}
	}

	defaultMemMB := 512
	if raw := strings.TrimSpace(os.Getenv("DEDICATED_DEFAULT_MEMORY_MB")); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 {
			defaultMemMB = n
		}
	}

	containerPort := 8080
	if raw := strings.TrimSpace(os.Getenv("DEDICATED_CONTAINER_PORT")); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 && n <= 65535 {
			containerPort = n
		}
	}

	regDB, err := OpenSQLiteDB(registryPath)
	if err != nil {
		return nil, fmt.Errorf("failed to open tenant registry db: %w", err)
	}
	registry, err := tenant.NewRegistry(regDB)
	if err != nil {
		return nil, err
	}

	return tenant.NewManager(registry, tenant.ManagerConfig{
		DataRoot:             dataRoot,
		BaseDomain:           baseDomain,
		MaxOpenDBs:           maxOpen,
		IdleTimeout:          idleTimeout,
		DefaultQuotaMB:       defaultQuotaMB,
		Docker:               tenant.NewDockerRuntimeFromEnv(),
		DefaultImage:         defaultImage,
		DefaultCPULimit:      defaultCPU,
		DefaultMemoryLimitMB: defaultMemMB,
		ContainerPort:        containerPort,
		DockerNetwork:        dockerNetwork,
		OpenDB: func(dbPath string) (*gorm.DB, error) {
			d, err := OpenSQLiteDB(dbPath)
			if err != nil {
				return nil, err
			}
			if err := AutoMigrateAll(d); err != nil {
				return nil, err
			}
			return d, nil
		},
		SeedTenant: seedNewTenantDB,
	})
}

func seedNewTenantDB(tenantDB *gorm.DB, opts tenant.ProvisionOptions) error {
	// Seed basic categories
	var catCount int64
	tenantDB.Model(&models.Category{}).Count(&catCount)
	if catCount == 0 {
		defaultCategories := []models.Category{
			{Name: "วิชาการ", Slug: "academic"},
			{Name: "กิจกรรม", Slug: "activities"},
			{Name: "ประชาสัมพันธ์", Slug: "announcements"},
			{Name: "ทั่วไป", Slug: "general"},
		}
		if err := tenantDB.Create(&defaultCategories).Error; err != nil {
			return err
		}
	}

	if opts.Name != "" {
		_ = tenantDB.Save(&models.Setting{Key: "school_name", Value: opts.Name}).Error
	}

	// Optional initial admin user
	adminUser := strings.TrimSpace(opts.AdminUser)
	adminPass := opts.AdminPass
	if adminUser != "" && adminPass != "" {
		hashed, err := bcrypt.GenerateFromPassword([]byte(adminPass), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		user := models.User{
			Username: adminUser,
			Password: string(hashed),
			Name:     "ผู้ดูแลระบบ (" + opts.Name + ")",
			Role:     "admin",
		}
		if err := tenantDB.Create(&user).Error; err != nil {
			return err
		}
		_ = tenantDB.Save(&models.Setting{Key: "setup_completed", Value: "true"}).Error
	}

	_ = tenantDB.Save(&models.Setting{Key: "initial_seed_completed", Value: "true"}).Error
	return nil
}
