package handlers

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"school-cms/db"
	"school-cms/models"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"
)

var bangkokLoc = time.FixedZone("ICT", 7*3600)

func extractClientIP(r *http.Request) string {
	if cfIP := strings.TrimSpace(r.Header.Get("CF-Connecting-IP")); cfIP != "" {
		return cfIP
	}
	if xff := strings.TrimSpace(r.Header.Get("X-Forwarded-For")); xff != "" {
		parts := strings.Split(xff, ",")
		if len(parts) > 0 && strings.TrimSpace(parts[0]) != "" {
			return strings.TrimSpace(parts[0])
		}
	}
	if xri := strings.TrimSpace(r.Header.Get("X-Real-IP")); xri != "" {
		return xri
	}
	host, _, err := net.SplitHostPort(strings.TrimSpace(r.RemoteAddr))
	if err == nil && host != "" {
		return host
	}
	return strings.TrimSpace(r.RemoteAddr)
}

func buildVisitorID(ip, ua, dateStr string) string {
	sum := sha256.Sum256([]byte(ip + "|" + ua + "|" + dateStr))
	return hex.EncodeToString(sum[:])[:32]
}

func getVisitorCounterConfig(ctx context.Context) (string, int64) {
	countMode := "unique_daily"
	var baseOffset int64

	var ext models.Extension
	if err := db.FromContext(ctx).Where("id = ?", "analytics-visitor-counter").First(&ext).Error; err != nil {
		return countMode, baseOffset
	}
	if strings.TrimSpace(ext.Config) == "" {
		return countMode, baseOffset
	}

	var cfg map[string]interface{}
	if err := json.Unmarshal([]byte(ext.Config), &cfg); err != nil {
		return countMode, baseOffset
	}

	if v, ok := cfg["count_mode"].(string); ok {
		v = strings.TrimSpace(v)
		if v == "unique_daily" || v == "pageviews" {
			countMode = v
		}
	}

	if rawOffset, ok := cfg["base_offset"]; ok && rawOffset != nil {
		switch v := rawOffset.(type) {
		case float64:
			baseOffset = int64(v)
		case string:
			if parsed, err := strconv.ParseInt(strings.TrimSpace(v), 10, 64); err == nil {
				baseOffset = parsed
			}
		}
		if baseOffset < 0 {
			baseOffset = 0
		}
	}

	return countMode, baseOffset
}

func queryVisitMetric(ctx context.Context, countMode, op, dateVal string) (int64, error) {
	q := db.FromContext(ctx).Model(&models.SiteVisit{})
	if op != "" && dateVal != "" {
		q = q.Where("visit_date "+op+" ?", dateVal)
	}

	if countMode == "pageviews" {
		var total int64
		err := q.Select("COALESCE(SUM(hits), 0)").Scan(&total).Error
		return total, err
	}

	var count int64
	err := q.Count(&count).Error
	return count, err
}

func computeVisitorStats(ctx context.Context, now time.Time) (models.VisitorStats, error) {
	nowICT := now.In(bangkokLoc)
	todayStr := nowICT.Format("2006-01-02")

	// Start of week (Monday)
	offset := (int(nowICT.Weekday()) + 6) % 7
	weekStartStr := nowICT.AddDate(0, 0, -offset).Format("2006-01-02")
	monthStartStr := nowICT.Format("2006-01") + "-01"
	yearStartStr := nowICT.Format("2006") + "-01-01"

	countMode, baseOffset := getVisitorCounterConfig(ctx)

	today, err := queryVisitMetric(ctx, countMode, "=", todayStr)
	if err != nil {
		return models.VisitorStats{}, err
	}
	thisWeek, err := queryVisitMetric(ctx, countMode, ">=", weekStartStr)
	if err != nil {
		return models.VisitorStats{}, err
	}
	thisMonth, err := queryVisitMetric(ctx, countMode, ">=", monthStartStr)
	if err != nil {
		return models.VisitorStats{}, err
	}
	thisYear, err := queryVisitMetric(ctx, countMode, ">=", yearStartStr)
	if err != nil {
		return models.VisitorStats{}, err
	}
	total, err := queryVisitMetric(ctx, countMode, "", "")
	if err != nil {
		return models.VisitorStats{}, err
	}

	return models.VisitorStats{
		Today:     today,
		ThisWeek:  thisWeek,
		ThisMonth: thisMonth,
		ThisYear:  thisYear,
		Total:     total + baseOffset,
	}, nil
}

// TrackVisit handles POST /api/v1/visitors/track
func TrackVisit(w http.ResponseWriter, r *http.Request) {
	now := time.Now().In(bangkokLoc)
	todayStr := now.Format("2006-01-02")
	ip := extractClientIP(r)
	ua := r.UserAgent()
	visitorID := buildVisitorID(ip, ua, todayStr)

	database := db.FromContext(r.Context())
	var existing models.SiteVisit
	err := database.Where("visit_date = ? AND visitor_id = ?", todayStr, visitorID).First(&existing).Error
	if err == nil {
		if updErr := database.Model(&existing).Update("hits", gorm.Expr("hits + 1")).Error; updErr != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to update visit count: "+updErr.Error())
			return
		}
	} else if errors.Is(err, gorm.ErrRecordNotFound) {
		visit := models.SiteVisit{
			VisitDate: todayStr,
			VisitorID: visitorID,
			Hits:      1,
		}
		if createErr := database.Create(&visit).Error; createErr != nil {
			// Handle concurrent unique constraint insert race gracefully
			_ = database.Model(&models.SiteVisit{}).
				Where("visit_date = ? AND visitor_id = ?", todayStr, visitorID).
				Update("hits", gorm.Expr("hits + 1")).Error
		}
	} else {
		WriteError(w, http.StatusInternalServerError, "Failed to lookup visit record: "+err.Error())
		return
	}

	stats, err := computeVisitorStats(r.Context(), now)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to compute visitor stats: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, stats)
}

// GetVisitorStats handles GET /api/v1/visitors/stats
func GetVisitorStats(w http.ResponseWriter, r *http.Request) {
	stats, err := computeVisitorStats(r.Context(), time.Now().In(bangkokLoc))
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to compute visitor stats: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, stats)
}
