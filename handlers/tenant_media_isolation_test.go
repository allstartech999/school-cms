package handlers

import (
	"bytes"
	"context"
	"image"
	"image/color"
	"image/jpeg"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"school-cms/storage"
	"school-cms/tenant"
	"testing"
)

func encodeSolidJPEG(t *testing.T, c color.RGBA) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, 200, 200))
	for y := 0; y < 200; y++ {
		for x := 0; x < 200; x++ {
			img.Set(x, y, c)
		}
	}
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: 90}); err != nil {
		t.Fatalf("failed to encode jpeg: %v", err)
	}
	return buf.Bytes()
}

func TestTenantMediaAndCacheIsolation(t *testing.T) {
	tmpRoot := t.TempDir()
	dirA := filepath.Join(tmpRoot, "school-a", "uploads")
	dirB := filepath.Join(tmpRoot, "school-b", "uploads")
	if err := os.MkdirAll(dirA, 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(dirB, 0755); err != nil {
		t.Fatal(err)
	}

	imgA := encodeSolidJPEG(t, color.RGBA{R: 255, G: 0, B: 0, A: 255})
	imgB := encodeSolidJPEG(t, color.RGBA{R: 0, G: 0, B: 255, A: 255})

	// Same filename in both tenants
	if err := os.WriteFile(filepath.Join(dirA, "logo.jpg"), imgA, 0644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dirB, "logo.jpg"), imgB, 0644); err != nil {
		t.Fatal(err)
	}

	ctxA := tenant.WithTenant(context.Background(), &tenant.Context{Slug: "school-a", UploadDir: dirA, DiskQuotaMB: 1})
	ctxB := tenant.WithTenant(context.Background(), &tenant.Context{Slug: "school-b", UploadDir: dirB, DiskQuotaMB: 1})

	// 1. Raw static serving returns different bytes per tenant
	reqA := httptest.NewRequest("GET", "/uploads/logo.jpg", nil).WithContext(ctxA)
	wA := httptest.NewRecorder()
	ServeOptimizedUpload(wA, reqA)

	reqB := httptest.NewRequest("GET", "/uploads/logo.jpg", nil).WithContext(ctxB)
	wB := httptest.NewRecorder()
	ServeOptimizedUpload(wB, reqB)

	if wA.Code != http.StatusOK || wB.Code != http.StatusOK {
		t.Fatalf("expected 200 for both tenants, got %d and %d", wA.Code, wB.Code)
	}
	if !bytes.Equal(wA.Body.Bytes(), imgA) {
		t.Fatalf("tenant A received wrong file bytes")
	}
	if !bytes.Equal(wB.Body.Bytes(), imgB) {
		t.Fatalf("tenant B received wrong file bytes")
	}

	// 2. Optimized WebP serving isolates .cache per tenant
	optReqA := httptest.NewRequest("GET", "/uploads/logo.jpg?w=64&q=80&format=webp", nil).WithContext(ctxA)
	optWA := httptest.NewRecorder()
	ServeOptimizedUpload(optWA, optReqA)

	optReqB := httptest.NewRequest("GET", "/uploads/logo.jpg?w=64&q=80&format=webp", nil).WithContext(ctxB)
	optWB := httptest.NewRecorder()
	ServeOptimizedUpload(optWB, optReqB)

	if optWA.Code != http.StatusOK || optWB.Code != http.StatusOK {
		t.Fatalf("expected 200 for optimized images, got %d and %d", optWA.Code, optWB.Code)
	}
	if optWA.Header().Get("ETag") == optWB.Header().Get("ETag") {
		t.Fatalf("expected distinct ETags for different tenants")
	}
	if _, err := os.Stat(filepath.Join(dirA, ".cache")); err != nil {
		t.Fatalf("expected tenant A .cache directory: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dirB, ".cache")); err != nil {
		t.Fatalf("expected tenant B .cache directory: %v", err)
	}

	// 3. Disk quota check rejects oversized writes for tenant A only
	if err := CheckTenantDiskQuota(ctxA, 2*1024*1024); err == nil {
		t.Fatalf("expected disk quota error for 2MB write against 1MB limit")
	}
	if err := CheckTenantDiskQuota(context.Background(), 50*1024*1024); err != nil {
		t.Fatalf("single-tenant mode should not enforce tenant quota: %v", err)
	}

	// 4. LocalStorageProvider writes into tenant UploadDir
	local := storage.NewLocalStorage()
	urlA, _, err := local.Save(ctxA, "tenant-test.txt", bytes.NewReader([]byte("alpha")), 5, "text/plain")
	if err != nil {
		t.Fatalf("local storage save failed: %v", err)
	}
	relA := filepath.FromSlash(urlA[len("/uploads/"):])
	if _, err := os.Stat(filepath.Join(dirA, relA)); err != nil {
		t.Fatalf("expected file inside tenant A dir: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dirB, relA)); err == nil {
		t.Fatalf("tenant A file must not appear inside tenant B dir")
	}

	// 5. Symlink escape from tenant A dir into tenant B dir must be rejected
	linkPath := filepath.Join(dirA, "escape.jpg")
	if err := os.Symlink(filepath.Join(dirB, "logo.jpg"), linkPath); err == nil {
		if _, err := resolveImagePath(dirA, "/uploads/escape.jpg"); err == nil {
			t.Fatalf("expected symlink escaping tenant A directory to be rejected")
		}
	}
}
