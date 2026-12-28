package main

import (
	"context"
	"embed"
	"errors"
	"flag"
	"io/fs"
	"log"
	"net/http"
	"os"
	"os/signal"
	"runtime"
	"school-cms/auth"
	"school-cms/db"
	"school-cms/handlers"
	schoolmcp "school-cms/mcp"
	"school-cms/middleware"
	"school-cms/tenant"
	"strings"
	"syscall"
	"time"

	"github.com/joho/godotenv"
	mcpserver "github.com/mark3labs/mcp-go/server"
)

//go:embed all:dist
var embeddedFS embed.FS

// Build-time version metadata injected via -ldflags.
var (
	Version   = "dev"
	Commit    = ""
	BuildTime = ""
)

func main() {
	handlers.SetBuildInfo(Version, Commit, BuildTime)

	mcpStdio := flag.Bool("mcp-stdio", false, "Run in MCP Stdio mode for local AI Agent CLI / Claude Desktop")
	openBrowserFlag := flag.Bool("open", false, "Open the browser automatically after the server starts")
	noOpenBrowserFlag := flag.Bool("no-open", false, "Do not open the browser automatically on startup")
	flag.Parse()

	// Ensure standalone release binaries keep data/ and uploads/ in a writable folder
	ensureWorkingDir()

	// Auto-rollback if a previous self-update failed to start cleanly
	if rolledBack, msg, err := handlers.HandlePendingUpdateOnStartup(); err != nil {
		log.Printf("⚠️ Self-update startup check error: %v", err)
	} else if rolledBack {
		log.Printf("🔄 %s. Exiting so supervisor restarts the previous version.", msg)
		os.Exit(1)
	} else if msg != "" {
		log.Printf("ℹ️ %s", msg)
	}

	// Load .env file if it exists
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using system environment variables")
	}
	log.Println("Starting School CMS server with configured JWT...")

	// 1. Initialize database (single-tenant default, or multi-tenant registry + LRU SQLite pool)
	multiTenant := tenant.IsMultiTenantMode()
	var tenantMgr *tenant.Manager
	var singleSetupDone bool

	if multiTenant {
		if !auth.HasConfiguredEnvSecret() {
			log.Fatal("SECURITY: JWT_SECRET (or SECRET_KEY/APP_KEY) must be configured when MULTI_TENANT_MODE=true")
		}
		var err error
		tenantMgr, err = db.NewTenantManagerFromEnv()
		if err != nil {
			log.Fatalf("Failed to initialize multi-tenant manager: %v", err)
		}
		defer tenantMgr.Close()
		log.Println("Multi-tenant mode ENABLED (SQLite database-per-tenant with LRU pool).")
	} else {
		database, err := db.InitDB()
		if err != nil {
			log.Fatalf("Failed to initialize database: %v", err)
		}

		sqlDB, err := database.DB()
		if err == nil {
			defer sqlDB.Close()
		}

		if err := db.EnsureBootstrapAgentKey(database); err != nil {
			log.Printf("Warning: failed to ensure bootstrap agent key: %v", err)
		}

		// Seed default school plugins once (safe to disable/uninstall later)
		handlers.EnsureDefaultPluginsSeeded()
		singleSetupDone = db.IsSetupCompleted(database)
	}

	// If running in MCP Stdio mode, start and block here
	if *mcpStdio {
		log.Println("🤖 Starting School CMS MCP Server in Stdio mode...")
		mcpEngine := schoolmcp.NewSchoolMCPServer()
		if err := mcpserver.ServeStdio(mcpEngine); err != nil {
			log.Fatalf("MCP Stdio server error: %v", err)
		}
		return
	}

	// 2. Setup Go Native Router (net/http ServeMux)
	mux := http.NewServeMux()

	// --- Uploads Static Directory ---
	handlers.EnsureUploadDir()
	mux.HandleFunc("GET /uploads/", handlers.ServeOptimizedUpload)
	mux.HandleFunc("GET /api/v1/images", handlers.OptimizeImageEndpoint)

	// --- Health & Readiness API ---
	mux.HandleFunc("GET /api/v1/health", handlers.GetHealth)

	// --- First-Run Setup Wizard APIs (complete/upload-logo lock automatically after setup) ---
	mux.HandleFunc("GET /api/v1/setup/status", handlers.GetSetupStatus)
	mux.HandleFunc("POST /api/v1/setup/upload-logo", handlers.SetupUploadLogo)
	mux.HandleFunc("POST /api/v1/setup/complete", handlers.CompleteSetup)

	// --- Public APIs ---
	mux.HandleFunc("GET /api/v1/posts", handlers.ListPosts)
	mux.HandleFunc("GET /api/v1/posts/{id}", handlers.GetPost)
	mux.HandleFunc("GET /api/v1/categories", handlers.ListCategories)
	mux.HandleFunc("GET /api/v1/pages", handlers.ListPages)
	mux.HandleFunc("GET /api/v1/pages/{slug}", handlers.GetPage)
	mux.HandleFunc("GET /api/v1/stats", handlers.GetStats)
	mux.HandleFunc("GET /api/v1/settings", handlers.GetSiteSettings)
	mux.HandleFunc("GET /api/v1/media", handlers.ListMedia)
	mux.HandleFunc("GET /api/v1/homepage", handlers.GetHomepageConfig)
	mux.HandleFunc("GET /api/v1/menu", handlers.GetNavigationMenu)
	mux.HandleFunc("GET /api/v1/extensions/public", handlers.ListPublicExtensions)
	mux.HandleFunc("GET /api/v1/visitors/stats", handlers.GetVisitorStats)
	mux.HandleFunc("POST /api/v1/visitors/track", handlers.TrackVisit)

	// --- SEO & Crawlers Endpoints ---
	mux.HandleFunc("GET /sitemap.xml", handlers.GetSitemapXML)
	mux.HandleFunc("GET /robots.txt", handlers.GetRobotsTxt)

	// --- Site Customizer & Menu APIs (Protected by Admin or Agent) ---
	mux.HandleFunc("PUT /api/v1/settings", middleware.AgentOrAdminAuth(handlers.UpdateSiteSettings))
	mux.HandleFunc("PUT /api/v1/homepage", middleware.AgentOrAdminAuth(handlers.UpdateHomepageConfig))
	mux.HandleFunc("PUT /api/v1/menu", middleware.AgentOrAdminAuth(handlers.UpdateNavigationMenu))
	mux.HandleFunc("POST /api/v1/menu/reset", middleware.AgentOrAdminAuth(handlers.ResetNavigationMenu))

	// --- Admin APIs (Protected by AdminAuth) ---
	// Force password change on first login supported (air reload)
	mux.HandleFunc("POST /api/v1/admin/login", handlers.AdminLogin)
	mux.HandleFunc("POST /api/v1/admin/verify", middleware.AdminAuth(handlers.AdminVerify))
	mux.HandleFunc("POST /api/v1/admin/change-password", middleware.AdminAuth(handlers.AdminChangePassword))
	mux.HandleFunc("GET /api/v1/admin/backup/export", middleware.AdminAuth(handlers.ExportSchoolBackup))
	mux.HandleFunc("POST /api/v1/admin/backup/import", middleware.AdminAuth(handlers.ImportSchoolBackup))
	mux.HandleFunc("GET /api/v1/admin/update/check", middleware.AdminAuth(handlers.CheckSystemUpdate))
	mux.HandleFunc("GET /api/v1/admin/update/status", middleware.AdminAuth(handlers.GetSystemUpdateStatus))
	mux.HandleFunc("POST /api/v1/admin/update/apply", middleware.AdminAuth(handlers.ApplySystemUpdate))
	mux.HandleFunc("GET /api/v1/admin/custom-domain", middleware.AdminAuth(handlers.AdminGetCustomDomain))
	mux.HandleFunc("POST /api/v1/admin/custom-domain/request", middleware.AdminAuth(handlers.AdminRequestCustomDomain))
	mux.HandleFunc("POST /api/v1/admin/custom-domain/verify", middleware.AdminAuth(handlers.AdminVerifyCustomDomain))
	mux.HandleFunc("DELETE /api/v1/admin/custom-domain", middleware.AdminAuth(handlers.AdminDeleteCustomDomain))
	mux.HandleFunc("POST /api/v1/posts", middleware.AdminAuth(handlers.CreatePost))
	mux.HandleFunc("PUT /api/v1/posts/{id}", middleware.AdminAuth(handlers.UpdatePost))
	mux.HandleFunc("DELETE /api/v1/posts/{id}", middleware.AdminAuth(handlers.DeletePost))
	mux.HandleFunc("POST /api/v1/categories", middleware.AdminAuth(handlers.CreateCategory))
	mux.HandleFunc("PUT /api/v1/categories/{id}", middleware.AdminAuth(handlers.UpdateCategory))
	mux.HandleFunc("DELETE /api/v1/categories/{id}", middleware.AdminAuth(handlers.DeleteCategory))
	mux.HandleFunc("POST /api/v1/pages", middleware.AdminAuth(handlers.CreatePage))
	mux.HandleFunc("PUT /api/v1/pages/{id}", middleware.AdminAuth(handlers.UpdatePage))
	mux.HandleFunc("DELETE /api/v1/pages/{id}", middleware.AdminAuth(handlers.DeletePage))
	mux.HandleFunc("POST /api/v1/media/upload", middleware.AdminAuth(handlers.UploadMedia))
	mux.HandleFunc("DELETE /api/v1/media/{id}", middleware.AdminAuth(handlers.DeleteMedia))

	// --- User Management APIs (Protected by AdminAuth / RequireAdminRole) ---
	mux.HandleFunc("GET /api/v1/users", middleware.RequireAdminRole(handlers.ListUsers))
	mux.HandleFunc("POST /api/v1/users", middleware.RequireAdminRole(handlers.CreateUser))
	mux.HandleFunc("PUT /api/v1/users/{id}", middleware.AdminAuth(handlers.UpdateUser))
	mux.HandleFunc("DELETE /api/v1/users/{id}", middleware.RequireAdminRole(handlers.DeleteUser))

	// --- AI Agent API Key Management APIs (Protected by RequireAdminRole) ---
	mux.HandleFunc("GET /api/v1/agent-keys", middleware.RequireAdminRole(handlers.ListAgentKeys))
	mux.HandleFunc("POST /api/v1/agent-keys", middleware.RequireAdminRole(handlers.CreateAgentKey))
	mux.HandleFunc("PUT /api/v1/agent-keys/{id}", middleware.RequireAdminRole(handlers.UpdateAgentKey))
	mux.HandleFunc("DELETE /api/v1/agent-keys/{id}", middleware.RequireAdminRole(handlers.DeleteAgentKey))
	mux.HandleFunc("PUT /api/v1/agent-keys/{id}/toggle", middleware.RequireAdminRole(handlers.ToggleAgentKey))

	// --- Extension & Plugin Management APIs (Protected by RequireAdminRole) ---
	// Extensions support Filo Storage, Google Drive OAuth, R2/S3/MinIO, analytics, SEO plugins
	mux.HandleFunc("GET /api/v1/extensions", middleware.RequireAdminRole(handlers.ListExtensions))
	mux.HandleFunc("POST /api/v1/extensions/install", middleware.RequireAdminRole(handlers.InstallExtension))
	mux.HandleFunc("POST /api/v1/extensions/{id}/uninstall", middleware.RequireAdminRole(handlers.UninstallExtension))
	mux.HandleFunc("PUT /api/v1/extensions/{id}/toggle", middleware.RequireAdminRole(handlers.ToggleExtension))
	mux.HandleFunc("PUT /api/v1/extensions/{id}/config", middleware.RequireAdminRole(handlers.UpdateExtensionConfig))
	mux.HandleFunc("POST /api/v1/extensions/{id}/test", middleware.RequireAdminRole(handlers.TestExtension))

	// Google Drive OAuth 2.0 flow & status
	mux.HandleFunc("GET /api/v1/extensions/google-drive/status", middleware.RequireAdminRole(handlers.GetGoogleDriveStatus))
	mux.HandleFunc("GET /api/v1/extensions/google-drive/oauth/url", middleware.RequireAdminRole(handlers.GetGoogleDriveOAuthURL))
	mux.HandleFunc("GET /api/v1/extensions/google-drive/oauth/callback", handlers.HandleGoogleDriveOAuthCallback)
	mux.HandleFunc("POST /api/v1/extensions/google-drive/disconnect", middleware.RequireAdminRole(handlers.DisconnectGoogleDrive))

	// --- AI Agent APIs (Protected by AgentAuth: X-Agent-Key) ---
	mux.HandleFunc("GET /api/v1/agent/posts", middleware.AgentAuth(handlers.AgentListPosts))
	mux.HandleFunc("POST /api/v1/agent/posts", middleware.AgentAuth(handlers.AgentCreatePost))
	mux.HandleFunc("PUT /api/v1/agent/posts/{id}", middleware.AgentAuth(handlers.UpdatePost))
	mux.HandleFunc("DELETE /api/v1/agent/posts/{id}", middleware.AgentAuth(handlers.DeletePost))
	mux.HandleFunc("GET /api/v1/agent/pages", middleware.AgentAuth(handlers.AgentListPages))
	mux.HandleFunc("POST /api/v1/agent/pages", middleware.AgentAuth(handlers.AgentCreateOrUpdatePage))
	mux.HandleFunc("DELETE /api/v1/agent/pages/{id}", middleware.AgentAuth(handlers.DeletePage))
	mux.HandleFunc("POST /api/v1/agent/media/fetch", middleware.AgentAuth(handlers.AgentFetchMedia))
	mux.HandleFunc("POST /api/v1/agent/media/batch", middleware.AgentAuth(handlers.AgentBatchMedia))
	mux.HandleFunc("POST /api/v1/agent/media/upload", middleware.AgentAuth(handlers.AgentUploadMedia))

	// --- MCP Servers (Streamable HTTP at /mcp + legacy SSE at /mcp/sse & /mcp/messages) ---
	mcpEngine := schoolmcp.NewSchoolMCPServer()
	streamableServer := mcpserver.NewStreamableHTTPServer(
		mcpEngine,
		mcpserver.WithEndpointPath("/mcp"),
		mcpserver.WithHeartbeatInterval(10*time.Second),
	)
	sseServer := mcpserver.NewSSEServer(
		mcpEngine,
		mcpserver.WithSSEEndpoint("/mcp/sse"),
		mcpserver.WithMessageEndpoint("/mcp/messages"),
		mcpserver.WithKeepAlive(true),
		mcpserver.WithKeepAliveInterval(10*time.Second),
	)
	mux.HandleFunc("/mcp", middleware.AgentAuth(middleware.NoWriteDeadline(streamableServer.ServeHTTP)))
	mux.HandleFunc("/mcp/sse", middleware.AgentAuth(middleware.NoWriteDeadline(sseServer.SSEHandler().ServeHTTP)))
	mux.HandleFunc("/mcp/messages", middleware.MCPAgentAuth(middleware.NoWriteDeadline(sseServer.MessageHandler().ServeHTTP)))

	// 3. Static Web Handler (SPA Fallback + Static files with Cache-Control)
	var distFS fs.FS
	hasEmbedded := false
	if _, err := os.Stat("dist/index.html"); err == nil {
		distFS = os.DirFS("dist")
		hasEmbedded = true
	} else if sub, err := fs.Sub(embeddedFS, "dist"); err == nil {
		distFS = sub
		hasEmbedded = true
	}

	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		path := r.URL.Path

		// Never fallback for API paths
		if strings.HasPrefix(path, "/api/") || strings.HasPrefix(path, "/.well-known/") || path == "/mcp" || strings.HasPrefix(path, "/mcp/") || path == "/register" {
			handlers.WriteError(w, http.StatusNotFound, "API endpoint not found")
			return
		}

		if hasEmbedded {
			// Cache policy: In development mode, strictly disable browser caching
			isDev := !handlers.IsProductionMode()
			if !isDev && strings.HasPrefix(path, "/assets/") {
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			} else {
				w.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate")
			}

			// Check if static file (other than index.html) exists in dist
			trimmedPath := strings.TrimPrefix(path, "/")
			if trimmedPath != "" && trimmedPath != "index.html" {
				f, err := distFS.Open(trimmedPath)
				if err == nil {
					f.Close()
					http.FileServer(http.FS(distFS)).ServeHTTP(w, r)
					return
				}
			}

			// Serve HTML with dynamic SEO, Open Graph & JSON-LD tags injected
			handlers.ServeSEOPage(w, r, distFS)
			return
		}

		// Fallback if dist is not available: still render SEO shell
		handlers.ServeSEOPage(w, r, nil)
	})

	// Wrap router with optional multi-tenant resolver, SecurityHeaders, CORS and Logging middlewares
	var rootHandler http.Handler = mux
	if multiTenant {
		handlers.SetCustomDomainTenantManager(tenantMgr)
		rootMux := http.NewServeMux()
		rootMux.HandleFunc("GET /api/v1/platform/health", handlers.NewPlatformHealthHandler(tenantMgr))
		rootMux.HandleFunc("GET /api/v1/platform/caddy-ask", handlers.NewCaddyAskHandler(tenantMgr))
		rootMux.HandleFunc("GET /api/v1/platform/caddy-routes", handlers.NewCaddyRoutesHandler(tenantMgr))
		rootMux.HandleFunc("POST /api/v1/platform/signup", handlers.NewTenantSignupHandler(tenantMgr))
		rootMux.HandleFunc("GET /api/v1/platform/tenants", handlers.NewTenantListHandler(tenantMgr))
		rootMux.HandleFunc("POST /api/v1/platform/tenants", handlers.NewTenantCreateHandler(tenantMgr))
		rootMux.HandleFunc("GET /api/v1/platform/tenants/{slug}", handlers.NewTenantGetHandler(tenantMgr))
		rootMux.HandleFunc("PATCH /api/v1/platform/tenants/{slug}", handlers.NewTenantUpdateHandler(tenantMgr))
		rootMux.HandleFunc("DELETE /api/v1/platform/tenants/{slug}", handlers.NewTenantDeleteHandler(tenantMgr))
		rootMux.HandleFunc("POST /api/v1/platform/tenants/{slug}/promote", handlers.NewTenantPromoteHandler(tenantMgr))
		rootMux.HandleFunc("POST /api/v1/platform/tenants/{slug}/upgrade", handlers.NewTenantUpgradeHandler(tenantMgr))
		rootMux.HandleFunc("GET /api/v1/platform/tenants/{slug}/custom-domain", handlers.NewTenantCustomDomainGetHandler(tenantMgr))
		rootMux.HandleFunc("POST /api/v1/platform/tenants/{slug}/custom-domain/request", handlers.NewTenantCustomDomainRequestHandler(tenantMgr))
		rootMux.HandleFunc("POST /api/v1/platform/tenants/{slug}/custom-domain/verify", handlers.NewTenantCustomDomainVerifyHandler(tenantMgr))
		rootMux.HandleFunc("DELETE /api/v1/platform/tenants/{slug}/custom-domain", handlers.NewTenantCustomDomainDeleteHandler(tenantMgr))
		rootMux.HandleFunc("GET /api/v1/platform/tenants/{slug}/export", handlers.NewTenantExportHandler(tenantMgr))
		rootMux.Handle("/", middleware.TenantResolver(tenantMgr)(mux))
		rootHandler = rootMux
	}
	handler := middleware.SecurityHeaders(middleware.CORS(middleware.Logging(rootHandler)))

	ln, port, err := bindServerListener(os.Getenv("PORT"))
	if err != nil {
		log.Fatalf("Server failed: %v", err)
	}

	server := &http.Server{
		Handler:      handler,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Server run context for graceful shutdown
	serverCtx, serverStopCtx := context.WithCancel(context.Background())

	// Periodic idle SQLite eviction in multi-tenant mode
	if multiTenant && tenantMgr != nil {
		go func() {
			ticker := time.NewTicker(5 * time.Minute)
			defer ticker.Stop()
			for {
				select {
				case <-serverCtx.Done():
					return
				case now := <-ticker.C:
					if evicted := tenantMgr.EvictIdle(now); evicted > 0 {
						log.Printf("Evicted %d idle tenant SQLite connection(s)", evicted)
					}
				}
			}
		}()
	}

	// Listen for syscall signals for process to interrupt/quit
	sig := make(chan os.Signal, 1)
	signal.Notify(sig, syscall.SIGHUP, syscall.SIGINT, syscall.SIGTERM, syscall.SIGQUIT)
	go func() {
		<-sig

		// Shutdown signal with grace period of 10 seconds
		shutdownCtx, shutdownCancel := context.WithTimeout(serverCtx, 10*time.Second)
		defer shutdownCancel()

		go func() {
			<-shutdownCtx.Done()
			if errors.Is(shutdownCtx.Err(), context.DeadlineExceeded) {
				log.Println("Graceful shutdown timed out.. forcing exit.")
				os.Exit(1)
			}
		}()

		// Trigger graceful shutdown
		log.Println("Shutting down gracefully...")
		if err := server.Shutdown(shutdownCtx); err != nil {
			log.Printf("Server shutdown error: %v", err)
		}
		serverStopCtx()
	}()

	baseURL := "http://localhost:" + port
	launchURL := baseURL
	if !multiTenant && !singleSetupDone {
		launchURL = baseURL + "/setup"
	}

	log.Printf("🌿 School CMS พร้อมใช้งานแล้วที่ %s", baseURL)
	if !multiTenant && !singleSetupDone {
		log.Printf("👉 ยังไม่ได้ตั้งค่าโรงเรียน กรุณาเปิด %s เพื่อเริ่มใช้งานครั้งแรก", launchURL)
	}
	log.Println("กด Ctrl+C หรือปิดหน้าต่างนี้เพื่อหยุดการทำงาน")

	if !multiTenant && canAutoOpenBrowser(runtime.GOOS, handlers.DetectDeployMode(), handlers.IsReleaseBuild(), *noOpenBrowserFlag, *openBrowserFlag) {
		openBrowserAsync(launchURL)
	}

	handlers.VerifySelfUpdateAsync(port)

	if err := server.Serve(ln); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatalf("Server failed: %v", err)
	}

	// Wait for server context to be stopped
	<-serverCtx.Done()
	log.Println("Server exited cleanly.")
}
