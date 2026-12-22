package db

import (
	"errors"
	"log"
	"os"
	"school-cms/models"
	"strings"

	"gorm.io/gorm"
)

// EnsureBootstrapAgentKey creates an AgentKey from BOOTSTRAP_AGENT_KEY once so
// an external control plane (e.g. school-cms-manager) can connect automatically.
// If the key already exists (even if revoked/inactive), it is left untouched.
func EnsureBootstrapAgentKey(gdb *gorm.DB) error {
	if gdb == nil {
		return nil
	}
	raw := strings.TrimSpace(os.Getenv("BOOTSTRAP_AGENT_KEY"))
	if raw == "" {
		return nil
	}
	if len(raw) < 24 {
		log.Println("Warning: BOOTSTRAP_AGENT_KEY is shorter than 24 characters; skipping auto-creation.")
		return nil
	}

	var existing models.AgentKey
	err := gdb.Where("key = ?", raw).First(&existing).Error
	if err == nil {
		return nil
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return err
	}

	ak := models.AgentKey{
		Name:        "ระบบจัดการกลาง",
		Key:         raw,
		Description: "สร้างอัตโนมัติจากระบบจัดการกลาง",
		AuthorName:  "ระบบจัดการกลาง",
		IsActive:    true,
	}
	return gdb.Create(&ak).Error
}
