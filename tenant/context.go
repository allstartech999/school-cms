package tenant

import (
	"context"

	"gorm.io/gorm"
)

// DefaultUploadDir is used in single-tenant (self-hosted) mode when no tenant is attached.
const DefaultUploadDir = "./uploads"

type contextKey struct{}

// Context holds per-request tenant metadata and isolated resources in multi-tenant mode.
type Context struct {
	Slug         string
	Domain       string
	CustomDomain string
	DB           *gorm.DB
	UploadDir    string
	DiskQuotaMB  int
}

// WithTenant attaches a tenant Context to ctx.
func WithTenant(ctx context.Context, t *Context) context.Context {
	if ctx == nil {
		ctx = context.Background()
	}
	return context.WithValue(ctx, contextKey{}, t)
}

// FromContext returns the tenant Context attached to ctx, or nil in single-tenant mode.
func FromContext(ctx context.Context) *Context {
	if ctx == nil {
		return nil
	}
	if t, ok := ctx.Value(contextKey{}).(*Context); ok {
		return t
	}
	return nil
}

// UploadDirFromContext returns the active upload base directory for the request.
// Falls back to DefaultUploadDir ("./uploads") in single-tenant (self-hosted) mode.
func UploadDirFromContext(ctx context.Context) string {
	if t := FromContext(ctx); t != nil && t.UploadDir != "" {
		return t.UploadDir
	}
	return DefaultUploadDir
}
