package handlers

import (
	"net/http"
	"school-cms/db"
)

// GetHealth handles GET /api/v1/health for orchestrators, load balancers, and school-cms-manager.
func GetHealth(w http.ResponseWriter, r *http.Request) {
	database := db.FromContext(r.Context())
	dbStatus := "ok"
	httpStatus := http.StatusOK

	if database == nil {
		dbStatus = "uninitialized"
		httpStatus = http.StatusServiceUnavailable
	} else if sqlDB, err := database.DB(); err != nil {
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
		"setup_completed": database != nil && db.IsSetupCompleted(database),
	})
}
