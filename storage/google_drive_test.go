package storage

import (
	"context"
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"encoding/json"
	"encoding/pem"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestGoogleDriveProvider(t *testing.T) {
	// Mock Google APIs
	mockServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case strings.Contains(r.URL.Path, "/oauth2/v2/userinfo"):
			_ = json.NewEncoder(w).Encode(map[string]interface{}{
				"email": "teacher@school.ac.th",
				"name":  "Kru Fame",
			})
		case strings.Contains(r.URL.Path, "/drive/v3/about"):
			_ = json.NewEncoder(w).Encode(map[string]interface{}{
				"user": map[string]interface{}{
					"emailAddress": "teacher@school.ac.th",
				},
			})
		case r.Method == http.MethodGet && strings.Contains(r.URL.Path, "/drive/v3/files"):
			// Search folder
			_ = json.NewEncoder(w).Encode(map[string]interface{}{
				"files": []map[string]interface{}{
					{"id": "folder_12345", "name": "School-CMS-Uploads"},
				},
			})
		case r.Method == http.MethodPost && strings.Contains(r.URL.Path, "/upload/drive/v3/files"):
			// Multipart upload
			_ = json.NewEncoder(w).Encode(map[string]interface{}{
				"id":   "mock_drive_file_abc999",
				"name": "photo.jpg",
			})
		case strings.Contains(r.URL.Path, "/permissions"):
			_ = json.NewEncoder(w).Encode(map[string]interface{}{
				"id":   "anyoneWithLink",
				"role": "reader",
			})
		case r.Method == http.MethodDelete:
			w.WriteHeader(http.StatusNoContent)
		default:
			w.WriteHeader(http.StatusOK)
		}
	}))
	defer mockServer.Close()

	cfg := map[string]interface{}{
		"client_id":       "mock-client-id",
		"client_secret":   "mock-client-secret",
		"refresh_token":   "mock-refresh-token",
		"access_token":    "mock-valid-access-token",
		"token_expiry":    float64(time.Now().Add(2 * time.Hour).Unix()),
		"folder_id":       "folder_12345",
		"folder_name":     "School-CMS-Uploads",
		"connected_email": "teacher@school.ac.th",
	}

	p, err := NewGoogleDriveProvider(cfg)
	if err != nil {
		t.Fatalf("Failed to initialize Google Drive provider: %v", err)
	}

	if p.ID() != "storage-google-drive" {
		t.Errorf("Expected ID storage-google-drive, got %s", p.ID())
	}

	// Override HTTP client to use mock server
	p.client = mockServer.Client()

	// Test EnsureValidAccessToken with unexpired token
	token, err := p.EnsureValidAccessToken(context.Background())
	if err != nil {
		t.Fatalf("EnsureValidAccessToken failed: %v", err)
	}
	if token != "mock-valid-access-token" {
		t.Errorf("Expected mock-valid-access-token, got %s", token)
	}
}

func TestGoogleDriveServiceAccount(t *testing.T) {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatalf("Failed to generate RSA key: %v", err)
	}
	pkcs8, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		t.Fatalf("Failed to marshal PKCS8 key: %v", err)
	}
	pemBytes := pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: pkcs8})

	tokenSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = r.ParseForm()
		if r.FormValue("grant_type") != "urn:ietf:params:oauth:grant-type:jwt-bearer" {
			t.Errorf("unexpected grant_type: %s", r.FormValue("grant_type"))
		}
		if r.FormValue("assertion") == "" {
			t.Errorf("missing jwt assertion")
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"access_token": "sa-mock-access-token",
			"expires_in":   3600,
		})
	}))
	defer tokenSrv.Close()

	saJSON, _ := json.Marshal(map[string]string{
		"type":         "service_account",
		"client_email": "cms-bot@school-project.iam.gserviceaccount.com",
		"private_key":  string(pemBytes),
		"token_uri":    tokenSrv.URL,
	})

	p, err := NewGoogleDriveProvider(map[string]interface{}{
		"service_account_json": string(saJSON),
		"folder_id":            "shared_drive_folder_1",
	})
	if err != nil {
		t.Fatalf("NewGoogleDriveProvider failed: %v", err)
	}
	p.client = tokenSrv.Client()

	tok, err := p.EnsureValidAccessToken(context.Background())
	if err != nil {
		t.Fatalf("EnsureValidAccessToken failed: %v", err)
	}
	if tok != "sa-mock-access-token" {
		t.Fatalf("expected sa-mock-access-token, got %s", tok)
	}
}
