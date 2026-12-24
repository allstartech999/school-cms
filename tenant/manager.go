package tenant

import (
	"container/list"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"gorm.io/gorm"
)

var (
	// ErrTenantNotFound is returned when no tenant matches the requested host.
	ErrTenantNotFound = errors.New("tenant not found")
	// ErrTenantSuspended is returned when a matching tenant is suspended.
	ErrTenantSuspended = errors.New("tenant suspended")
	// ErrTenantDedicated is returned when a dedicated-container tenant is hit on the shared pool.
	ErrTenantDedicated = errors.New("tenant hosted in dedicated container")
	// ErrDedicatedDisabled is returned when dedicated container mode is requested without Docker enabled.
	ErrDedicatedDisabled = errors.New("dedicated container mode is not enabled")
	// ErrInvalidHostingModeTransition is returned when promote/upgrade is called on a tenant in the wrong hosting mode.
	ErrInvalidHostingModeTransition = errors.New("invalid hosting mode for this operation")
)

// OpenDBFunc opens and migrates a tenant SQLite database at the given file path.
type OpenDBFunc func(dbPath string) (*gorm.DB, error)

// SeedTenantFunc seeds default records into a newly provisioned tenant database.
type SeedTenantFunc func(tenantDB *gorm.DB, opts ProvisionOptions) error

// ManagerConfig configures the multi-tenant SQLite LRU pool and optional dedicated container runtime.
type ManagerConfig struct {
	DataRoot             string
	BaseDomain           string
	MaxOpenDBs           int
	IdleTimeout          time.Duration
	DefaultQuotaMB       int
	Docker               ContainerRuntime
	DefaultImage         string
	DefaultCPULimit      float64
	DefaultMemoryLimitMB int
	ContainerPort        int
	DockerNetwork        string
	OpenDB               OpenDBFunc
	SeedTenant           SeedTenantFunc
}

// ProvisionOptions defines inputs to provision a new school website tenant.
type ProvisionOptions struct {
	Slug          string
	Name          string
	Domain        string
	CustomDomain  string
	HostingMode   string
	ImageTag      string
	CPULimit      float64
	MemoryLimitMB int
	DiskQuotaMB   int
	AdminUser     string
	AdminPass     string
}

type poolEntry struct {
	slug     string
	db       *gorm.DB
	lastUsed time.Time
	elem     *list.Element
}

// Manager owns the tenant Registry and an LRU pool of open tenant SQLite connections.
type Manager struct {
	cfg      ManagerConfig
	registry *Registry

	mu      sync.Mutex
	entries map[string]*poolEntry
	lru     *list.List
}

// NewManager creates a new multi-tenant Manager with an LRU SQLite pool.
func NewManager(registry *Registry, cfg ManagerConfig) (*Manager, error) {
	if registry == nil {
		return nil, fmt.Errorf("registry is required")
	}
	if cfg.OpenDB == nil {
		return nil, fmt.Errorf("OpenDB function is required")
	}
	if cfg.DataRoot == "" {
		cfg.DataRoot = "./data/tenants"
	}
	if cfg.MaxOpenDBs <= 0 {
		cfg.MaxOpenDBs = 64
	}
	if cfg.IdleTimeout <= 0 {
		cfg.IdleTimeout = 15 * time.Minute
	}
	if cfg.DefaultQuotaMB <= 0 {
		cfg.DefaultQuotaMB = 1024
	}
	if strings.TrimSpace(cfg.DefaultImage) == "" {
		cfg.DefaultImage = "ghcr.io/allstartech999/school-cms:latest"
	}
	if cfg.DefaultCPULimit <= 0 {
		cfg.DefaultCPULimit = 0.5
	}
	if cfg.DefaultMemoryLimitMB <= 0 {
		cfg.DefaultMemoryLimitMB = 512
	}
	if cfg.ContainerPort <= 0 {
		cfg.ContainerPort = 8080
	}
	if err := os.MkdirAll(cfg.DataRoot, 0755); err != nil {
		return nil, fmt.Errorf("failed to create tenant data root %s: %w", cfg.DataRoot, err)
	}
	return &Manager{
		cfg:      cfg,
		registry: registry,
		entries:  make(map[string]*poolEntry),
		lru:      list.New(),
	}, nil
}

// Registry returns the underlying tenant Registry.
func (m *Manager) Registry() *Registry {
	return m.registry
}

// TenantDir returns the root directory for a tenant's SQLite DB and uploads.
func (m *Manager) TenantDir(slug string) string {
	return filepath.Join(m.cfg.DataRoot, slug)
}

// TenantDBPath returns the SQLite file path for a tenant.
func (m *Manager) TenantDBPath(slug string) string {
	return filepath.Join(m.TenantDir(slug), "school-cms.db")
}

// TenantUploadDir returns the uploads directory path for a tenant.
func (m *Manager) TenantUploadDir(slug string) string {
	return filepath.Join(m.TenantDir(slug), "uploads")
}

// ResolveContext resolves a request Host into a tenant Context with an active DB handle.
func (m *Manager) ResolveContext(rawHost string) (*Context, error) {
	rec, err := m.registry.LookupByHost(rawHost)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrTenantNotFound
		}
		return nil, err
	}
	if rec.Status != StatusActive {
		return nil, ErrTenantSuspended
	}
	if rec.HostingMode == HostingModeDedicated {
		return nil, ErrTenantDedicated
	}

	tenantDB, err := m.getOrOpenDB(rec.Slug)
	if err != nil {
		return nil, err
	}

	return &Context{
		Slug:         rec.Slug,
		Domain:       rec.Domain,
		CustomDomain: rec.CustomDomain,
		DB:           tenantDB,
		UploadDir:    m.TenantUploadDir(rec.Slug),
		DiskQuotaMB:  rec.DiskQuotaMB,
	}, nil
}

// Provision creates a new tenant DB, upload directory, optional seed data, and registry entry.
func (m *Manager) Provision(opts ProvisionOptions) (*TenantRecord, error) {
	slug := strings.ToLower(strings.TrimSpace(opts.Slug))
	if err := IsValidSlug(slug); err != nil {
		return nil, err
	}
	opts.Slug = slug

	domain := NormalizeHost(opts.Domain)
	if domain == "" && m.cfg.BaseDomain != "" {
		domain = fmt.Sprintf("%s.%s", slug, NormalizeHost(m.cfg.BaseDomain))
	}
	if domain == "" {
		return nil, fmt.Errorf("domain or BASE_DOMAIN is required")
	}

	name := strings.TrimSpace(opts.Name)
	if name == "" {
		name = slug
	}
	quotaMB := opts.DiskQuotaMB
	if quotaMB <= 0 {
		quotaMB = m.cfg.DefaultQuotaMB
	}

	hostingMode := strings.ToLower(strings.TrimSpace(opts.HostingMode))
	if hostingMode == "" {
		hostingMode = HostingModeShared
	}
	if hostingMode != HostingModeShared && hostingMode != HostingModeDedicated {
		return nil, fmt.Errorf("hosting_mode must be 'shared' or 'dedicated'")
	}
	if hostingMode == HostingModeDedicated && m.cfg.Docker == nil {
		return nil, ErrDedicatedDisabled
	}

	uploadDir := m.TenantUploadDir(slug)
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		return nil, fmt.Errorf("failed to create upload dir: %w", err)
	}

	dbPath := m.TenantDBPath(slug)
	tenantDB, err := m.cfg.OpenDB(dbPath)
	if err != nil {
		return nil, fmt.Errorf("failed to initialize tenant db: %w", err)
	}

	if m.cfg.SeedTenant != nil {
		if err := m.cfg.SeedTenant(tenantDB, opts); err != nil {
			closeGormDB(tenantDB)
			return nil, fmt.Errorf("failed to seed tenant db: %w", err)
		}
	}

	rec := &TenantRecord{
		Slug:         slug,
		Name:         name,
		Domain:       domain,
		CustomDomain: NormalizeHost(opts.CustomDomain),
		Status:       StatusActive,
		HostingMode:  hostingMode,
		DiskQuotaMB:  quotaMB,
	}

	if hostingMode == HostingModeDedicated {
		// Release the SQLite handle before starting the dedicated container so it owns the file exclusively.
		closeGormDB(tenantDB)
		tenantDB = nil

		image := strings.TrimSpace(opts.ImageTag)
		if image == "" {
			image = m.cfg.DefaultImage
		}
		cpu := opts.CPULimit
		if cpu <= 0 {
			cpu = m.cfg.DefaultCPULimit
		}
		memMB := opts.MemoryLimitMB
		if memMB <= 0 {
			memMB = m.cfg.DefaultMemoryLimitMB
		}
		containerName := "school-cms-" + slug
		info, err := m.cfg.Docker.CreateAndStart(ContainerSpec{
			Slug:          slug,
			ContainerName: containerName,
			Image:         image,
			Network:       m.cfg.DockerNetwork,
			DataDir:       m.TenantDir(slug),
			UploadDir:     uploadDir,
			DiskQuotaMB:   quotaMB,
			CPULimit:      cpu,
			MemoryLimitMB: memMB,
			Port:          m.cfg.ContainerPort,
		})
		if err != nil {
			return nil, fmt.Errorf("failed to launch dedicated container: %w", err)
		}
		rec.ContainerName = info.ContainerName
		rec.UpstreamURL = info.UpstreamURL
		rec.ImageTag = image
		rec.CPULimit = cpu
		rec.MemoryLimitMB = memMB
	}

	if err := m.registry.Create(rec); err != nil {
		if hostingMode == HostingModeDedicated && rec.ContainerName != "" && m.cfg.Docker != nil {
			_ = m.cfg.Docker.Remove(rec.ContainerName)
		}
		if tenantDB != nil {
			closeGormDB(tenantDB)
		}
		return nil, fmt.Errorf("failed to register tenant: %w", err)
	}

	if tenantDB != nil {
		m.putDB(slug, tenantDB)
	}
	return rec, nil
}

// OpenCount returns the number of currently open tenant SQLite connections.
func (m *Manager) OpenCount() int {
	m.mu.Lock()
	defer m.mu.Unlock()
	return len(m.entries)
}

// EvictIdle closes tenant DB handles that have been idle longer than IdleTimeout.
func (m *Manager) EvictIdle(now time.Time) int {
	m.mu.Lock()
	var toClose []*gorm.DB
	for el := m.lru.Back(); el != nil; {
		prev := el.Prev()
		e := el.Value.(*poolEntry)
		if now.Sub(e.lastUsed) >= m.cfg.IdleTimeout {
			m.lru.Remove(el)
			delete(m.entries, e.slug)
			toClose = append(toClose, e.db)
		}
		el = prev
	}
	m.mu.Unlock()

	for _, d := range toClose {
		closeGormDB(d)
	}
	return len(toClose)
}

// TenantUsage summarizes on-disk storage consumption for a tenant.
type TenantUsage struct {
	UploadsBytes int64   `json:"uploads_bytes"`
	DBBytes      int64   `json:"db_bytes"`
	TotalBytes   int64   `json:"total_bytes"`
	UsedMB       float64 `json:"used_mb"`
}

// GetUsage calculates disk usage for a tenant's uploads directory and SQLite database files.
func (m *Manager) GetUsage(slug string) TenantUsage {
	var u TenantUsage
	uploadDir := m.TenantUploadDir(slug)
	_ = filepath.Walk(uploadDir, func(_ string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() {
			u.UploadsBytes += info.Size()
		}
		return nil
	})
	dbPath := m.TenantDBPath(slug)
	for _, p := range []string{dbPath, dbPath + "-wal", dbPath + "-shm"} {
		if info, err := os.Stat(p); err == nil && !info.IsDir() {
			u.DBBytes += info.Size()
		}
	}
	u.TotalBytes = u.UploadsBytes + u.DBBytes
	u.UsedMB = float64(u.TotalBytes) / (1024 * 1024)
	return u
}

// CloseDB removes a single tenant's DB handle from the LRU pool and closes it.
func (m *Manager) CloseDB(slug string) {
	key := strings.ToLower(strings.TrimSpace(slug))
	m.mu.Lock()
	var toClose *gorm.DB
	if e, ok := m.entries[key]; ok {
		m.lru.Remove(e.elem)
		delete(m.entries, key)
		toClose = e.db
	}
	m.mu.Unlock()
	closeGormDB(toClose)
}

// Docker returns the configured ContainerRuntime (or nil if dedicated mode is disabled).
func (m *Manager) Docker() ContainerRuntime {
	return m.cfg.Docker
}

// GetContainerStatus returns the live container status for a dedicated tenant.
func (m *Manager) GetContainerStatus(rec TenantRecord) string {
	if rec.HostingMode != HostingModeDedicated || rec.ContainerName == "" {
		return ""
	}
	if m.cfg.Docker == nil {
		return "unavailable"
	}
	st, err := m.cfg.Docker.Status(rec.ContainerName)
	if err != nil || st == "" {
		return "unknown"
	}
	return st
}

// PromoteOptions defines container parameters for promoting or upgrading a dedicated tenant.
type PromoteOptions struct {
	ImageTag      string
	CPULimit      float64
	MemoryLimitMB int
}

// PromoteToDedicated migrates an existing shared-pool tenant to a dedicated Docker container.
// The shared SQLite handle is closed before the container starts so there is no lock contention.
func (m *Manager) PromoteToDedicated(slug string, opts PromoteOptions) (*TenantRecord, error) {
	if m.cfg.Docker == nil {
		return nil, ErrDedicatedDisabled
	}
	key := strings.ToLower(strings.TrimSpace(slug))
	rec, err := m.registry.GetBySlug(key)
	if err != nil {
		return nil, err
	}
	if rec.HostingMode == HostingModeDedicated {
		return nil, fmt.Errorf("%w: tenant %q is already dedicated", ErrInvalidHostingModeTransition, key)
	}

	m.CloseDB(key)

	image := strings.TrimSpace(opts.ImageTag)
	if image == "" {
		image = m.cfg.DefaultImage
	}
	cpu := opts.CPULimit
	if cpu <= 0 {
		cpu = m.cfg.DefaultCPULimit
	}
	memMB := opts.MemoryLimitMB
	if memMB <= 0 {
		memMB = m.cfg.DefaultMemoryLimitMB
	}
	containerName := "school-cms-" + key

	info, err := m.cfg.Docker.CreateAndStart(ContainerSpec{
		Slug:          key,
		ContainerName: containerName,
		Image:         image,
		Network:       m.cfg.DockerNetwork,
		DataDir:       m.TenantDir(key),
		UploadDir:     m.TenantUploadDir(key),
		DiskQuotaMB:   rec.DiskQuotaMB,
		CPULimit:      cpu,
		MemoryLimitMB: memMB,
		Port:          m.cfg.ContainerPort,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to launch dedicated container: %w", err)
	}

	if rec.Status == StatusSuspended {
		_ = m.cfg.Docker.Stop(info.ContainerName)
	}

	updates := map[string]any{
		"hosting_mode":    HostingModeDedicated,
		"container_name":  info.ContainerName,
		"upstream_url":    info.UpstreamURL,
		"image_tag":       image,
		"cpu_limit":       cpu,
		"memory_limit_mb": memMB,
	}
	if err := m.registry.UpdateFields(key, updates); err != nil {
		_ = m.cfg.Docker.Remove(info.ContainerName)
		return nil, fmt.Errorf("failed to update tenant registry after promote: %w", err)
	}

	return m.registry.GetBySlug(key)
}

// UpgradeDedicated recreates a dedicated tenant container with a new image tag and/or resource limits.
// Existing data and uploads directories are preserved via bind mounts.
func (m *Manager) UpgradeDedicated(slug string, opts PromoteOptions) (*TenantRecord, error) {
	if m.cfg.Docker == nil {
		return nil, ErrDedicatedDisabled
	}
	key := strings.ToLower(strings.TrimSpace(slug))
	rec, err := m.registry.GetBySlug(key)
	if err != nil {
		return nil, err
	}
	if rec.HostingMode != HostingModeDedicated {
		return nil, fmt.Errorf("%w: tenant %q is in shared mode; promote it first", ErrInvalidHostingModeTransition, key)
	}

	image := strings.TrimSpace(opts.ImageTag)
	if image == "" {
		image = rec.ImageTag
	}
	if image == "" {
		image = m.cfg.DefaultImage
	}
	cpu := opts.CPULimit
	if cpu <= 0 {
		cpu = rec.CPULimit
	}
	if cpu <= 0 {
		cpu = m.cfg.DefaultCPULimit
	}
	memMB := opts.MemoryLimitMB
	if memMB <= 0 {
		memMB = rec.MemoryLimitMB
	}
	if memMB <= 0 {
		memMB = m.cfg.DefaultMemoryLimitMB
	}

	// Pull before removing the running container so a failed pull never leaves the tenant down.
	if err := m.cfg.Docker.Pull(image); err != nil {
		return nil, fmt.Errorf("failed to pull image %q: %w", image, err)
	}

	containerName := rec.ContainerName
	if containerName == "" {
		containerName = "school-cms-" + key
	}
	if err := m.cfg.Docker.Remove(containerName); err != nil {
		return nil, fmt.Errorf("failed to remove previous container: %w", err)
	}

	info, err := m.cfg.Docker.CreateAndStart(ContainerSpec{
		Slug:          key,
		ContainerName: containerName,
		Image:         image,
		Network:       m.cfg.DockerNetwork,
		DataDir:       m.TenantDir(key),
		UploadDir:     m.TenantUploadDir(key),
		DiskQuotaMB:   rec.DiskQuotaMB,
		CPULimit:      cpu,
		MemoryLimitMB: memMB,
		Port:          m.cfg.ContainerPort,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to start upgraded container: %w", err)
	}

	if rec.Status == StatusSuspended {
		_ = m.cfg.Docker.Stop(info.ContainerName)
	}

	updates := map[string]any{
		"container_name":  info.ContainerName,
		"upstream_url":    info.UpstreamURL,
		"image_tag":       image,
		"cpu_limit":       cpu,
		"memory_limit_mb": memMB,
	}
	if err := m.registry.UpdateFields(key, updates); err != nil {
		return nil, fmt.Errorf("failed to update tenant registry after upgrade: %w", err)
	}

	return m.registry.GetBySlug(key)
}

// Delete suspends a tenant (preserving data on disk), or permanently deletes it when purge is true.
func (m *Manager) Delete(slug string, purge bool) error {
	key := strings.ToLower(strings.TrimSpace(slug))
	rec, err := m.registry.GetBySlug(key)
	if err != nil {
		return err
	}
	m.CloseDB(key)
	if !purge {
		if rec.HostingMode == HostingModeDedicated && m.cfg.Docker != nil && rec.ContainerName != "" {
			if err := m.cfg.Docker.Stop(rec.ContainerName); err != nil {
				return fmt.Errorf("failed to stop dedicated container: %w", err)
			}
		}
		return m.registry.UpdateStatus(key, StatusSuspended)
	}
	if rec.HostingMode == HostingModeDedicated && m.cfg.Docker != nil && rec.ContainerName != "" {
		if err := m.cfg.Docker.Remove(rec.ContainerName); err != nil {
			return fmt.Errorf("failed to remove dedicated container: %w", err)
		}
	}
	if err := m.registry.Delete(key); err != nil {
		return err
	}
	return os.RemoveAll(m.TenantDir(key))
}

// Close closes all open tenant SQLite connections.
func (m *Manager) Close() {
	m.mu.Lock()
	toClose := make([]*gorm.DB, 0, len(m.entries))
	for slug, e := range m.entries {
		toClose = append(toClose, e.db)
		delete(m.entries, slug)
	}
	m.lru.Init()
	m.mu.Unlock()

	for _, d := range toClose {
		closeGormDB(d)
	}
}

func (m *Manager) getOrOpenDB(slug string) (*gorm.DB, error) {
	m.mu.Lock()
	if e, ok := m.entries[slug]; ok {
		e.lastUsed = time.Now()
		m.lru.MoveToFront(e.elem)
		d := e.db
		m.mu.Unlock()
		return d, nil
	}
	m.mu.Unlock()

	dbPath := m.TenantDBPath(slug)
	newDB, err := m.cfg.OpenDB(dbPath)
	if err != nil {
		return nil, err
	}

	m.putDB(slug, newDB)
	return newDB, nil
}

func (m *Manager) putDB(slug string, d *gorm.DB) {
	m.mu.Lock()
	var evicted []*gorm.DB
	if existing, ok := m.entries[slug]; ok {
		existing.lastUsed = time.Now()
		m.lru.MoveToFront(existing.elem)
		if existing.db != d {
			evicted = append(evicted, existing.db)
			existing.db = d
		}
	} else {
		e := &poolEntry{
			slug:     slug,
			db:       d,
			lastUsed: time.Now(),
		}
		e.elem = m.lru.PushFront(e)
		m.entries[slug] = e

		for len(m.entries) > m.cfg.MaxOpenDBs {
			back := m.lru.Back()
			if back == nil {
				break
			}
			old := back.Value.(*poolEntry)
			m.lru.Remove(back)
			delete(m.entries, old.slug)
			evicted = append(evicted, old.db)
		}
	}
	m.mu.Unlock()

	for _, oldDB := range evicted {
		closeGormDB(oldDB)
	}
}

func closeGormDB(d *gorm.DB) {
	if d == nil {
		return
	}
	if sqlDB, err := d.DB(); err == nil {
		_ = sqlDB.Close()
	}
}
