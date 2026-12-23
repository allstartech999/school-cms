package tenant

import (
	"context"
	"testing"

	"gorm.io/gorm"
)

func TestFromContextAndUploadDirFallback(t *testing.T) {
	if got := FromContext(context.Background()); got != nil {
		t.Fatalf("expected nil tenant from empty context, got %+v", got)
	}
	if got := UploadDirFromContext(context.Background()); got != DefaultUploadDir {
		t.Fatalf("expected %q, got %q", DefaultUploadDir, got)
	}

	fakeDB := &gorm.DB{}
	tc := &Context{
		Slug:        "demo-school",
		Domain:      "demo.krufame.work",
		DB:          fakeDB,
		UploadDir:   "./data/tenants/demo-school/uploads",
		DiskQuotaMB: 512,
	}
	ctx := WithTenant(context.Background(), tc)

	got := FromContext(ctx)
	if got == nil || got.Slug != "demo-school" || got.DB != fakeDB {
		t.Fatalf("unexpected tenant from context: %+v", got)
	}
	if dir := UploadDirFromContext(ctx); dir != "./data/tenants/demo-school/uploads" {
		t.Fatalf("unexpected upload dir: %q", dir)
	}
}
