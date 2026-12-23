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
)

// OpenDBFunc opens and migrates a tenant SQLite database at the given file path.
type OpenDBFunc func(dbPath string) (*gorm.DB, error)

// SeedTenantFunc seeds default records into a newly provisioned tenant database.
type SeedTenantFunc func(tenantDB *gorm.DB, opts ProvisionOptions) error

// ManagerConfig configures the multi-tenant SQLite LRU pool.
type ManagerConfig struct {
	DataRoot       string
	BaseDomain     string
	MaxOpenDBs     int
	IdleTimeout    time.Duration
	DefaultQuotaMB int
	OpenDB         OpenDBFunc
	SeedTenant     SeedTenantFunc
}

// ProvisionOptions defines inputs to provision a new school website tenant.
type ProvisionOptions struct {
	Slug         string
	Name         string
	Domain       string
	CustomDomain string
	DiskQuotaMB  int
	AdminUser    string
	AdminPass    string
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
		DiskQuotaMB:  quotaMB,
	}
	if err := m.registry.Create(rec); err != nil {
		closeGormDB(tenantDB)
		return nil, fmt.Errorf("failed to register tenant: %w", err)
	}

	m.putDB(slug, tenantDB)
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
