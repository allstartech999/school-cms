package auth

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
)

var (
	jwtSecretMu  sync.RWMutex
	jwtSecretKey []byte
)

func readEnvSecret() string {
	for _, k := range []string{"JWT_SECRET", "SECRET_KEY", "APP_KEY"} {
		if v := strings.TrimSpace(os.Getenv(k)); v != "" {
			return v
		}
	}
	return ""
}

// HasConfiguredEnvSecret reports whether a JWT secret was supplied via environment variable.
func HasConfiguredEnvSecret() bool {
	return readEnvSecret() != ""
}

// SetJWTSecret replaces the active JWT signing secret in a thread-safe manner.
func SetJWTSecret(secret []byte) {
	jwtSecretMu.Lock()
	defer jwtSecretMu.Unlock()
	copied := make([]byte, len(secret))
	copy(copied, secret)
	jwtSecretKey = copied
}

// EnsurePersistentJWTSecret loads the signing secret from env, or from storage via load,
// or generates a cryptographically secure 32-byte hex secret and saves it via save.
func EnsurePersistentJWTSecret(load func() (string, error), save func(string) error) error {
	if envSecret := readEnvSecret(); envSecret != "" {
		SetJWTSecret([]byte(envSecret))
		return nil
	}

	if load != nil {
		if stored, err := load(); err == nil && len(strings.TrimSpace(stored)) >= 32 {
			SetJWTSecret([]byte(strings.TrimSpace(stored)))
			return nil
		}
	}

	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return fmt.Errorf("failed to generate random JWT secret: %w", err)
	}
	hexSecret := hex.EncodeToString(buf)

	if save != nil {
		if err := save(hexSecret); err != nil {
			SetJWTSecret([]byte(hexSecret))
			return fmt.Errorf("failed to persist generated JWT secret: %w", err)
		}
	}

	SetJWTSecret([]byte(hexSecret))
	return nil
}

// DefaultTokenDuration defines how long an admin token is valid (e.g. 7 days)
const DefaultTokenDuration = 7 * 24 * time.Hour

type header struct {
	Alg string `json:"alg"`
	Typ string `json:"typ"`
}

// Claims represents JWT payload data
type Claims struct {
	UserID     uint   `json:"uid"`
	Username   string `json:"usr"`
	Role       string `json:"rol"`
	TenantSlug string `json:"tid,omitempty"`
	ExpiresAt  int64  `json:"exp"`
	IssuedAt   int64  `json:"iat"`
}

// GetJWTSecret returns the active secret key for signing JWTs
func GetJWTSecret() []byte {
	jwtSecretMu.RLock()
	if len(jwtSecretKey) > 0 {
		out := make([]byte, len(jwtSecretKey))
		copy(out, jwtSecretKey)
		jwtSecretMu.RUnlock()
		return out
	}
	jwtSecretMu.RUnlock()

	jwtSecretMu.Lock()
	defer jwtSecretMu.Unlock()
	if len(jwtSecretKey) > 0 {
		out := make([]byte, len(jwtSecretKey))
		copy(out, jwtSecretKey)
		return out
	}

	if envSecret := readEnvSecret(); envSecret != "" {
		jwtSecretKey = []byte(envSecret)
		out := make([]byte, len(jwtSecretKey))
		copy(out, jwtSecretKey)
		return out
	}

	// Fallback: Generate a random key in memory for standalone callers/tests
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err == nil {
		jwtSecretKey = buf
	} else {
		jwtSecretKey = []byte("school-cms-secure-jwt-default-key-fallback-2026")
	}
	out := make([]byte, len(jwtSecretKey))
	copy(out, jwtSecretKey)
	return out
}

// GenerateToken creates a signed HS256 JWT token for a user (single-tenant mode)
func GenerateToken(userID uint, username, role string, duration time.Duration) (string, error) {
	return GenerateTokenForTenant(userID, username, role, "", duration)
}

// GenerateTokenForTenant creates a signed HS256 JWT token scoped to a specific tenant slug.
func GenerateTokenForTenant(userID uint, username, role, tenantSlug string, duration time.Duration) (string, error) {
	if duration == 0 {
		duration = DefaultTokenDuration
	}

	now := time.Now()
	claims := Claims{
		UserID:     userID,
		Username:   username,
		Role:       role,
		TenantSlug: strings.ToLower(strings.TrimSpace(tenantSlug)),
		IssuedAt:   now.Unix(),
		ExpiresAt:  now.Add(duration).Unix(),
	}

	h := header{
		Alg: "HS256",
		Typ: "JWT",
	}

	headerJSON, err := json.Marshal(h)
	if err != nil {
		return "", fmt.Errorf("failed to encode JWT header: %w", err)
	}

	payloadJSON, err := json.Marshal(claims)
	if err != nil {
		return "", fmt.Errorf("failed to encode JWT claims: %w", err)
	}

	headerB64 := base64.RawURLEncoding.EncodeToString(headerJSON)
	payloadB64 := base64.RawURLEncoding.EncodeToString(payloadJSON)
	signingInput := headerB64 + "." + payloadB64

	mac := hmac.New(sha256.New, GetJWTSecret())
	mac.Write([]byte(signingInput))
	signature := mac.Sum(nil)
	sigB64 := base64.RawURLEncoding.EncodeToString(signature)

	return signingInput + "." + sigB64, nil
}

// ValidateToken verifies the signature and expiration of a JWT token
func ValidateToken(tokenString string) (*Claims, error) {
	tokenString = strings.TrimSpace(tokenString)
	if tokenString == "" {
		return nil, errors.New("token is empty")
	}

	parts := strings.Split(tokenString, ".")
	if len(parts) != 3 {
		return nil, errors.New("invalid token format")
	}

	headerB64, payloadB64, sigB64 := parts[0], parts[1], parts[2]
	signingInput := headerB64 + "." + payloadB64

	expectedSig, err := base64.RawURLEncoding.DecodeString(sigB64)
	if err != nil {
		return nil, errors.New("invalid signature encoding")
	}

	mac := hmac.New(sha256.New, GetJWTSecret())
	mac.Write([]byte(signingInput))
	computedSig := mac.Sum(nil)

	if !hmac.Equal(expectedSig, computedSig) {
		return nil, errors.New("invalid token signature")
	}

	payloadJSON, err := base64.RawURLEncoding.DecodeString(payloadB64)
	if err != nil {
		return nil, errors.New("invalid payload encoding")
	}

	var claims Claims
	if err := json.Unmarshal(payloadJSON, &claims); err != nil {
		return nil, errors.New("failed to decode claims")
	}

	if claims.ExpiresAt < time.Now().Unix() {
		return nil, errors.New("token has expired")
	}

	return &claims, nil
}

// ExtractUserToken extracts JWT from X-Admin-Token or Authorization Bearer header
func ExtractUserToken(r *http.Request) string {
	if r == nil {
		return ""
	}
	token := r.Header.Get("X-Admin-Token")
	if token == "" {
		authHeader := r.Header.Get("Authorization")
		if strings.HasPrefix(authHeader, "Bearer ") {
			token = strings.TrimPrefix(authHeader, "Bearer ")
		} else {
			token = authHeader
		}
	}
	return strings.TrimSpace(token)
}
