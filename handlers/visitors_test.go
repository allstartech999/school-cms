package handlers

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"school-cms/db"
	"school-cms/models"
	"testing"
)

func TestVisitorCounterTrackingAndStats(t *testing.T) {
	database, err := db.InitTestDB()
	if err != nil {
		t.Fatalf("Failed to init test db: %v", err)
	}

	// Reset visits and configure visitor counter as unique_daily with base_offset=0
	_ = database.Where("1 = 1").Delete(&models.SiteVisit{}).Error
	_ = database.Save(&models.Extension{
		ID:        "analytics-visitor-counter",
		Name:      "Visitor Counter",
		Category:  "analytics",
		Installed: true,
		Enabled:   true,
		Config:    `{"count_mode":"unique_daily","base_offset":0}`,
	}).Error

	track := func(ip, ua string) models.VisitorStats {
		req, _ := http.NewRequest(http.MethodPost, "/api/v1/visitors/track", nil)
		req.Header.Set("X-Real-IP", ip)
		req.Header.Set("User-Agent", ua)
		rr := httptest.NewRecorder()
		TrackVisit(rr, req)
		if rr.Code != http.StatusOK {
			t.Fatalf("TrackVisit returned %d: %s", rr.Code, rr.Body.String())
		}
		var stats models.VisitorStats
		if err := json.Unmarshal(rr.Body.Bytes(), &stats); err != nil {
			t.Fatalf("Failed to parse visitor stats: %v", err)
		}
		return stats
	}

	// Same visitor twice
	s1 := track("10.0.0.1", "TestBrowser/1.0")
	if s1.Today != 1 || s1.Total != 1 {
		t.Fatalf("Expected unique_daily today=1,total=1; got %+v", s1)
	}
	s2 := track("10.0.0.1", "TestBrowser/1.0")
	if s2.Today != 1 || s2.Total != 1 {
		t.Fatalf("Expected repeat same-day visitor to stay today=1,total=1; got %+v", s2)
	}

	// Distinct visitor
	s3 := track("10.0.0.2", "TestBrowser/2.0")
	if s3.Today != 2 || s3.Total != 2 {
		t.Fatalf("Expected 2nd distinct visitor to give today=2,total=2; got %+v", s3)
	}

	// Switch to pageviews mode with base_offset=100
	_ = database.Model(&models.Extension{}).
		Where("id = ?", "analytics-visitor-counter").
		Update("config", `{"count_mode":"pageviews","base_offset":100}`).Error

	req, _ := http.NewRequest(http.MethodGet, "/api/v1/visitors/stats", nil)
	rr := httptest.NewRecorder()
	GetVisitorStats(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("GetVisitorStats returned %d: %s", rr.Code, rr.Body.String())
	}

	var pvStats models.VisitorStats
	if err := json.Unmarshal(rr.Body.Bytes(), &pvStats); err != nil {
		t.Fatalf("Failed to parse pageviews stats: %v", err)
	}
	if pvStats.Today != 3 {
		t.Errorf("Expected pageviews today=3, got %d", pvStats.Today)
	}
	if pvStats.Total != 103 {
		t.Errorf("Expected pageviews total=103 (3 + base_offset 100), got %d", pvStats.Total)
	}
}
