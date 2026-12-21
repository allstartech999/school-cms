//go:build windows

package handlers

import (
	"os"
	"time"
)

func triggerSelfRestart() {
	// Windows does not deliver SIGTERM; exit cleanly so a service manager (e.g. NSSM/Task Scheduler) restarts the new .exe.
	time.Sleep(1500 * time.Millisecond)
	os.Exit(0)
}
