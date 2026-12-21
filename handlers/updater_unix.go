//go:build !windows

package handlers

import (
	"os"
	"syscall"
	"time"
)

func triggerSelfRestart() {
	// Gracefully trigger shutdown via SIGTERM so systemd/supervisor restarts the new binary.
	time.Sleep(1500 * time.Millisecond)
	p, err := os.FindProcess(os.Getpid())
	if err == nil {
		_ = p.Signal(syscall.SIGTERM)
	}
}
