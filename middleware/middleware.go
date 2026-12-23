package middleware

import (
	"context"
	"log"
	"net/http"
	"school-cms/auth"
	"school-cms/db"
	"school-cms/models"
	"school-cms/tenant"
	"strings"
	"time"

	"gorm.io/gorm"
)

// Logging middleware logs the incoming requests
func Logging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("[%s] %s (%v)", r.Method, r.URL.Path, time.Since(start))
	})
}

// SecurityHeaders middleware sets defensive HTTP response headers
func SecurityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "SAMEORIGIN")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		next.ServeHTTP(w, r)
	})
}

// CORS middleware handles Cross-Origin Resource Sharing
func CORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Admin-Token, X-Agent-Key, Mcp-Session-Id, Last-Event-ID")
		w.Header().Set("Access-Control-Expose-Headers", "Mcp-Session-Id")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

// NoWriteDeadline disables the HTTP server's WriteTimeout for long-lived SSE / streaming connections.
func NoWriteDeadline(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		_ = http.NewResponseController(w).SetWriteDeadline(time.Time{})
		next(w, r)
	}
}

func lookupAuthenticatedUser(r *http.Request) *models.User {
	token := auth.ExtractUserToken(r)
	if token == "" {
		return nil
	}

	claims, err := auth.ValidateToken(token)
	if err != nil {
		return nil
	}

	if tc := tenant.FromContext(r.Context()); tc != nil {
		if claims.TenantSlug == "" || claims.TenantSlug != tc.Slug {
			return nil
		}
	}

	var user models.User
	if err := db.FromContext(r.Context()).Where("id = ? AND LOWER(username) = LOWER(?)", claims.UserID, claims.Username).First(&user).Error; err == nil {
		return &user
	}
	return nil
}

func validateUserToken(r *http.Request) bool {
	return lookupAuthenticatedUser(r) != nil
}

// AdminAuth middleware verifies that the user is an authorized user in the database
func AdminAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if validateUserToken(r) {
			next(w, r)
			return
		}

		http.Error(w, `{"error": "Unauthorized: Admin access required"}`, http.StatusUnauthorized)
	}
}

// RequireAdminRole middleware verifies that the authenticated user has the "admin" role.
func RequireAdminRole(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := lookupAuthenticatedUser(r)
		if user == nil {
			http.Error(w, `{"error": "Unauthorized: Admin access required"}`, http.StatusUnauthorized)
			return
		}
		if user.Role != "admin" {
			http.Error(w, `{"error": "Forbidden: Admin role required"}`, http.StatusForbidden)
			return
		}
		next(w, r)
	}
}

// ExtractAgentKey extracts the agent key from headers or query parameters
func ExtractAgentKey(r *http.Request) string {
	key := r.Header.Get("X-Agent-Key")
	if key == "" {
		key = r.URL.Query().Get("key")
	}
	if key == "" {
		key = r.URL.Query().Get("agent_key")
	}
	if key == "" {
		authHeader := r.Header.Get("Authorization")
		if strings.HasPrefix(authHeader, "Bearer ") {
			key = strings.TrimPrefix(authHeader, "Bearer ")
		}
	}
	return key
}

// ValidateAgentKey checks if the provided key is valid and active in database.
// Default legacy key 'agent-school-secret-key-2026' is explicitly disallowed.
func ValidateAgentKey(key string) bool {
	_, ok := validateAndLookupAgentKey(context.Background(), key)
	return ok
}

func validateAndLookupAgentKey(ctx context.Context, key string) (*models.AgentKey, bool) {
	if key == "" || key == "agent-school-secret-key-2026" {
		return nil, false
	}

	database := db.FromContext(ctx)

	// 1. Check in AgentKey table
	var agentKey models.AgentKey
	if err := database.Where("key = ? AND is_active = ?", key, true).First(&agentKey).Error; err == nil {
		go func(d *gorm.DB, id uint) {
			now := time.Now()
			_ = d.Model(&models.AgentKey{}).Where("id = ?", id).Update("last_used_at", &now)
		}(database, agentKey.ID)
		return &agentKey, true
	}

	// 2. Check in legacy settings if custom and not the default
	var setting models.Setting
	if err := database.Where("key = ?", "agent_key").First(&setting).Error; err == nil && setting.Value != "" && setting.Value != "agent-school-secret-key-2026" {
		return nil, key == setting.Value
	}

	return nil, false
}

// MCPAgentAuth middleware verifies the X-Agent-Key or allows authenticated MCP session
func MCPAgentAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		key := ExtractAgentKey(r)
		if agentKey, ok := validateAndLookupAgentKey(r.Context(), key); ok {
			if agentKey != nil {
				r = r.WithContext(models.WithAgentKey(r.Context(), agentKey))
			}
			next(w, r)
			return
		}

		// For legacy single-tenant MCP message endpoint, allow active sessionId created via authenticated /mcp/sse.
		// In multi-tenant mode, always require an explicit valid Agent Key on every request.
		if tenant.FromContext(r.Context()) == nil && r.URL.Query().Get("sessionId") != "" {
			next(w, r)
			return
		}

		http.Error(w, `{"error": "Unauthorized: Missing Agent Key"}`, http.StatusUnauthorized)
	}
}

// AgentAuth middleware verifies the X-Agent-Key (from header, query param, or Bearer auth)
func AgentAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		key := ExtractAgentKey(r)
		if key == "" {
			http.Error(w, `{"error": "Unauthorized: Missing Agent Key (Header X-Agent-Key, Bearer token, or ?key= param)"}`, http.StatusUnauthorized)
			return
		}

		agentKey, ok := validateAndLookupAgentKey(r.Context(), key)
		if !ok {
			http.Error(w, `{"error": "Unauthorized: Invalid or revoked Agent Key"}`, http.StatusUnauthorized)
			return
		}

		if agentKey != nil {
			r = r.WithContext(models.WithAgentKey(r.Context(), agentKey))
		}
		next(w, r)
	}
}

// AgentOrAdminAuth allows either User token or Agent Key
func AgentOrAdminAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if validateUserToken(r) {
			next(w, r)
			return
		}

		// Check Agent Key
		key := ExtractAgentKey(r)
		if agentKey, ok := validateAndLookupAgentKey(r.Context(), key); ok {
			if agentKey != nil {
				r = r.WithContext(models.WithAgentKey(r.Context(), agentKey))
			}
			next(w, r)
			return
		}

		http.Error(w, `{"error": "Unauthorized: Admin or Agent authorization required"}`, http.StatusUnauthorized)
	}
}
