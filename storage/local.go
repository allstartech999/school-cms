package storage

import (
	"context"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"school-cms/tenant"
	"strings"
	"time"
)

// LocalStorageProvider stores files on the local filesystem
type LocalStorageProvider struct {
	baseDir string
}

// NewLocalStorage returns a new LocalStorageProvider instance
func NewLocalStorage() *LocalStorageProvider {
	return &LocalStorageProvider{baseDir: "./uploads"}
}

func (l *LocalStorageProvider) ID() string {
	return "storage-local"
}

func (l *LocalStorageProvider) Name() string {
	return "Local Disk Storage"
}

func (l *LocalStorageProvider) effectiveBaseDir(ctx context.Context) string {
	if t := tenant.FromContext(ctx); t != nil && t.UploadDir != "" {
		return t.UploadDir
	}
	if l.baseDir != "" {
		return l.baseDir
	}
	return tenant.DefaultUploadDir
}

func (l *LocalStorageProvider) ensureSubDir(baseDir string) (string, error) {
	now := time.Now()
	subDir := fmt.Sprintf("%d/%02d", now.Year(), now.Month())
	targetDir := filepath.Join(baseDir, subDir)
	if err := os.MkdirAll(targetDir, 0755); err != nil {
		return "", fmt.Errorf("failed to create upload directory %s: %w", targetDir, err)
	}
	return subDir, nil
}

func (l *LocalStorageProvider) Save(ctx context.Context, uniqueName string, r io.Reader, size int64, contentType string) (string, int64, error) {
	baseDir := l.effectiveBaseDir(ctx)
	subDir, err := l.ensureSubDir(baseDir)
	if err != nil {
		return "", 0, err
	}

	diskPath := filepath.Join(baseDir, subDir, uniqueName)
	dst, err := os.Create(diskPath)
	if err != nil {
		return "", 0, fmt.Errorf("failed to create local file: %w", err)
	}
	defer dst.Close()

	written, err := io.Copy(dst, r)
	if err != nil {
		_ = os.Remove(diskPath)
		return "", 0, fmt.Errorf("failed to write file content: %w", err)
	}

	publicURL := fmt.Sprintf("/uploads/%s/%s", filepath.ToSlash(subDir), uniqueName)
	return publicURL, written, nil
}

func (l *LocalStorageProvider) Delete(ctx context.Context, fileURL string) error {
	if !strings.HasPrefix(fileURL, "/uploads/") {
		return nil
	}
	baseDir := l.effectiveBaseDir(ctx)
	relPath := strings.TrimPrefix(fileURL, "/uploads/")
	diskPath := filepath.Join(baseDir, filepath.FromSlash(relPath))
	_ = os.Remove(diskPath)
	return nil
}

func (l *LocalStorageProvider) TestConnection(ctx context.Context) error {
	baseDir := l.effectiveBaseDir(ctx)
	if err := os.MkdirAll(baseDir, 0755); err != nil {
		return fmt.Errorf("local upload base directory %s is not accessible: %w", baseDir, err)
	}

	testFile := filepath.Join(baseDir, fmt.Sprintf(".test_write_%d", time.Now().UnixNano()))
	if err := os.WriteFile(testFile, []byte("ok"), 0644); err != nil {
		return fmt.Errorf("failed to write test file in %s: %w", baseDir, err)
	}
	_ = os.Remove(testFile)
	return nil
}
