package main

import (
	"fmt"
	"log"
	"net"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"runtime"
	"school-cms/handlers"
	"strconv"
	"strings"
)

const (
	defaultPort         = 8080
	maxPortFallbackScan = 20
)

// isDevBuildOrTempBinary detects binaries launched via `go run`, `go test`, or `air`
// so we do not redirect working directory away from the developer's project root.
func isDevBuildOrTempBinary(exePath string) bool {
	if exePath == "" {
		return true
	}
	clean := path.Clean(strings.ReplaceAll(exePath, "\\", "/"))
	base := path.Base(clean)
	parent := path.Base(path.Dir(clean))

	if strings.Contains(clean, "/go-build") || strings.HasSuffix(base, ".test") || strings.HasSuffix(base, ".test.exe") {
		return true
	}
	if parent == "tmp" && (base == "main" || base == "main.exe") {
		return true
	}
	return false
}

// isDirWritable checks whether dir exists (or can be created) and accepts file writes.
func isDirWritable(dir string) bool {
	if dir == "" {
		return false
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return false
	}
	tmp, err := os.CreateTemp(dir, ".school-cms-write-test-*")
	if err != nil {
		return false
	}
	name := tmp.Name()
	_ = tmp.Close()
	_ = os.Remove(name)
	return true
}

// resolveStandaloneDataDir chooses a writable working directory for standalone binaries:
// prefers the directory containing the executable (portable mode) and falls back to
// the OS user data directory if the executable directory is read-only (e.g. Program Files / /Applications).
func resolveStandaloneDataDir(exePath string) string {
	exeDir := filepath.Dir(exePath)
	if isDirWritable(exeDir) {
		return exeDir
	}
	if cfgDir, err := os.UserConfigDir(); err == nil && strings.TrimSpace(cfgDir) != "" {
		fallback := filepath.Join(cfgDir, "SchoolCMS")
		if isDirWritable(fallback) {
			return fallback
		}
	}
	return ""
}

// ensureWorkingDir switches CWD to a writable directory when launched as a standalone
// desktop/release binary from an arbitrary directory (e.g. double-click or shortcut).
func ensureWorkingDir() {
	if handlers.DetectDeployMode() == "docker" {
		return
	}
	exePath, err := os.Executable()
	if err != nil {
		return
	}
	if resolved, err := filepath.EvalSymlinks(exePath); err == nil {
		exePath = resolved
	}
	if isDevBuildOrTempBinary(exePath) {
		return
	}

	target := resolveStandaloneDataDir(exePath)
	if target == "" {
		return
	}
	cwd, _ := os.Getwd()
	if filepath.Clean(cwd) == filepath.Clean(target) {
		return
	}
	if err := os.Chdir(target); err != nil {
		log.Printf("Warning: could not switch working directory to %s: %v", target, err)
		return
	}
	log.Printf("Using data directory: %s", target)
}

// bindServerListener binds to the requested PORT if explicitly set, or binds to 8080
// with automatic fallback up to 8099 when PORT is not configured and 8080 is busy.
func bindServerListener(envPort string) (net.Listener, string, error) {
	trimmed := strings.TrimSpace(envPort)
	if trimmed != "" {
		ln, err := net.Listen("tcp", ":"+trimmed)
		if err != nil {
			return nil, "", fmt.Errorf("cannot listen on PORT=%s: %w", trimmed, err)
		}
		return ln, trimmed, nil
	}

	var lastErr error
	for offset := 0; offset < maxPortFallbackScan; offset++ {
		portStr := strconv.Itoa(defaultPort + offset)
		ln, err := net.Listen("tcp", ":"+portStr)
		if err == nil {
			if offset > 0 {
				log.Printf("Port %d is already in use; switched to http://localhost:%s", defaultPort, portStr)
			}
			return ln, portStr, nil
		}
		lastErr = err
	}
	return nil, "", fmt.Errorf("no available port found in %d-%d: %w", defaultPort, defaultPort+maxPortFallbackScan-1, lastErr)
}

// canAutoOpenBrowser returns true when auto-opening a browser makes sense on the current host.
func canAutoOpenBrowser(goos string, deployMode string, isReleaseBuild bool, noOpenFlag bool, forceOpenFlag bool) bool {
	if noOpenFlag {
		return false
	}
	if forceOpenFlag {
		return true
	}
	if deployMode == "docker" || !isReleaseBuild {
		return false
	}
	switch goos {
	case "darwin", "windows":
		return true
	case "linux":
		// Avoid failing on headless Linux VPS / SSH sessions.
		return strings.TrimSpace(os.Getenv("DISPLAY")) != "" || strings.TrimSpace(os.Getenv("WAYLAND_DISPLAY")) != ""
	default:
		return false
	}
}

func openBrowserAsync(url string) {
	go func() {
		var cmd *exec.Cmd
		switch runtime.GOOS {
		case "darwin":
			cmd = exec.Command("open", url)
		case "windows":
			cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
		default:
			cmd = exec.Command("xdg-open", url)
		}
		if err := cmd.Start(); err != nil {
			log.Printf("Could not open browser automatically (%v). Please open %s manually.", err, url)
		}
	}()
}
