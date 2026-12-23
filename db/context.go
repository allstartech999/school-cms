package db

import (
	"context"
	"school-cms/tenant"

	"gorm.io/gorm"
)

// FromContext returns the tenant-scoped *gorm.DB when running in multi-tenant mode,
// or falls back to the global DB in single-tenant (self-hosted) mode.
func FromContext(ctx context.Context) *gorm.DB {
	if t := tenant.FromContext(ctx); t != nil && t.DB != nil {
		return t.DB
	}
	return DB
}
