package main

import (
	"net"
	"os"
	"path/filepath"
	"school-cms/handlers"
	"testing"
)

func TestIsDevBuildOrTempBinary(t *testing.T) {
	tests := []struct {
		name string
		path string
		want bool
	}{
		{"air linux", "/home/user/school-cms/tmp/main", true},
		{"air windows", `C:\proj\tmp\main.exe`, true},
		{"go run cache", "/tmp/go-build123456/b001/exe/main", true},
		{"go test binary", "/tmp/go-build123/school-cms.test", true},
		{"release linux", "/opt/school-cms/school-cms", false},
		{"release windows", `C:\Users\Admin\Desktop\school-cms\school-cms.exe`, false},
		{"release macos", "/Users/admin/Downloads/school-cms-darwin-arm64", false},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if got := isDevBuildOrTempBinary(tc.path); got != tc.want {
				t.Fatalf("isDevBuildOrTempBinary(%q) = %v, want %v", tc.path, got, tc.want)
			}
		})
	}
}

func TestResolveStandaloneDataDirWritable(t *testing.T) {
	dir := t.TempDir()
	fakeExe := filepath.Join(dir, "school-cms")
	if err := os.WriteFile(fakeExe, []byte("x"), 0o755); err != nil {
		t.Fatal(err)
	}
	got := resolveStandaloneDataDir(fakeExe)
	if filepath.Clean(got) != filepath.Clean(dir) {
		t.Fatalf("expected exe dir %q, got %q", dir, got)
	}
}

func TestBindServerListenerExplicitPort(t *testing.T) {
	ln, port, err := bindServerListener("0")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	defer ln.Close()
	if port != "0" {
		t.Fatalf("expected port '0', got %q", port)
	}
	if _, ok := ln.Addr().(*net.TCPAddr); !ok {
		t.Fatalf("expected TCP listener")
	}
}

func TestBindServerListenerFallback(t *testing.T) {
	// Occupy 8080 if possible; if already occupied, fallback should still pick another port.
	occupied, err := net.Listen("tcp", ":8080")
	if err == nil {
		defer occupied.Close()
	}

	ln, port, err := bindServerListener("")
	if err != nil {
		t.Fatalf("expected fallback listener to succeed: %v", err)
	}
	defer ln.Close()
	if port == "8080" {
		t.Fatalf("expected fallback away from occupied port 8080")
	}
}

func TestCanAutoOpenBrowser(t *testing.T) {
	if canAutoOpenBrowser("darwin", "binary", true, true, false) {
		t.Fatal("expected --no-open to disable browser launch")
	}
	if !canAutoOpenBrowser("linux", "binary", false, false, true) {
		t.Fatal("expected --open to force browser launch")
	}
	if canAutoOpenBrowser("darwin", "docker", true, false, false) {
		t.Fatal("expected docker mode to disable browser launch")
	}
	if canAutoOpenBrowser("windows", "binary", false, false, false) {
		t.Fatal("expected dev build to disable browser launch")
	}
	if !canAutoOpenBrowser("windows", "binary", true, false, false) {
		t.Fatal("expected windows release binary to auto-open browser")
	}
	if !canAutoOpenBrowser("darwin", "binary", true, false, false) {
		t.Fatal("expected darwin release binary to auto-open browser")
	}
}

func TestIsProductionModeDefaultsForRelease(t *testing.T) {
	origVer := handlers.GetBuildVersion()
	t.Cleanup(func() { handlers.SetBuildInfo(origVer, "", "") })

	t.Setenv("APP_ENV", "")
	t.Setenv("ENV", "")

	handlers.SetBuildInfo("dev", "", "")
	if handlers.IsProductionMode() {
		t.Fatal("expected dev build without APP_ENV to not be production")
	}

	handlers.SetBuildInfo("v1.2.3", "", "")
	if !handlers.IsProductionMode() {
		t.Fatal("expected release build without APP_ENV to default to production")
	}

	t.Setenv("APP_ENV", "development")
	if handlers.IsProductionMode() {
		t.Fatal("expected explicit APP_ENV=development to override release default")
	}
}
