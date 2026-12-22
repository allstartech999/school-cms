package handlers

import (
	"net/http"
	"school-cms/db"
)

// GetHealth handles GET /api/v1/health for orchestrators, load balancers, and school-cms-manager.
func GetHealth(w http.ResponseWriter, r *http.Request) {
	dbStatus := "ok"
	httpStatus := http.StatusOK

	if db.DB == nil {
		dbStatus = "uninitialized"
		httpStatus = http.StatusServiceUnavailable
	} else if sqlDB, err := db.DB.DB(); err != nil {
		dbStatus = "error"
		httpStatus = http.StatusServiceUnavailable
	} else if err := sqlDB.PingContext(r.Context()); err != nil {
		dbStatus = "unreachable"
		httpStatus = http.StatusServiceUnavailable
	}

	overall := "ok"
	if httpStatus != http.StatusOK {
		overall = "degraded"
	}

	WriteJSON(w, httpStatus, map[string]any{
		"status":          overall,
		"service":         "school-cms",
		"version":         buildVersion,
		"db":              dbStatus,
		"setup_completed": db.DB != nil && db.IsSetupCompleted(db.DB),
	})
}
