package handlers

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"school-cms/db"
	"school-cms/models"
	"school-cms/storage"
	"school-cms/tenant"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/disintegration/imaging"
	"github.com/kolesa-team/go-webp/v2/encoder"
	"github.com/kolesa-team/go-webp/v2/webp"
)

const (
	UploadBaseDir       = "./uploads"
	MaxFileSize         = 25 << 20 // 25 MB
	MaxUploadImageWidth = 1920
	DefaultWebPQuality  = 82
)

// Allowed upload file extensions and their canonical MIME types
var allowedUploadExtensions = map[string]string{
	".jpg":  "image/jpeg",
	".jpeg": "image/jpeg",
	".png":  "image/png",
	".webp": "image/webp",
	".gif":  "image/gif",
	".pdf":  "application/pdf",
}

// EnsureUploadDir creates the directory if not exists
func EnsureUploadDir() string {
	return EnsureUploadDirForContext(context.Background())
}

// EnsureUploadDirForContext creates the tenant-scoped upload directory if it does not exist.
func EnsureUploadDirForContext(ctx context.Context) string {
	now := time.Now()
	subDir := fmt.Sprintf("%d/%02d", now.Year(), now.Month())
	targetDir := filepath.Join(tenant.UploadDirFromContext(ctx), subDir)
	_ = os.MkdirAll(targetDir, 0755)
	return subDir
}

// CheckTenantDiskQuota verifies that adding incomingBytes does not exceed the tenant's DiskQuotaMB.
// Returns nil in single-tenant mode or when DiskQuotaMB <= 0.
func CheckTenantDiskQuota(ctx context.Context, incomingBytes int64) error {
	t := tenant.FromContext(ctx)
	if t == nil || t.DiskQuotaMB <= 0 {
		return nil
	}
	uploadDir := tenant.UploadDirFromContext(ctx)
	var used int64
	_ = filepath.Walk(uploadDir, func(_ string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() {
			used += info.Size()
		}
		return nil
	})
	limit := int64(t.DiskQuotaMB) * 1024 * 1024
	if used+incomingBytes > limit {
		return fmt.Errorf("disk quota exceeded (%d MB limit)", t.DiskQuotaMB)
	}
	return nil
}

func isBlockedIP(ip net.IP) bool {
	return ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsUnspecified()
}

// isSafeURL validates a URL to prevent SSRF attacks targeting localhost, private LAN, or cloud metadata services
func isSafeURL(rawURL string) (*url.URL, error) {
	parsed, err := url.Parse(strings.TrimSpace(rawURL))
	if err != nil {
		return nil, fmt.Errorf("invalid URL: %w", err)
	}

	scheme := strings.ToLower(parsed.Scheme)
	if scheme != "http" && scheme != "https" {
		return nil, fmt.Errorf("unsupported protocol: %s (only http and https allowed)", scheme)
	}

	hostname := parsed.Hostname()
	if hostname == "" {
		return nil, fmt.Errorf("missing host in URL")
	}

	// Block loopback aliases and internal domain suffixes
	lowerHost := strings.ToLower(hostname)
	if lowerHost == "localhost" || strings.HasSuffix(lowerHost, ".localhost") || strings.HasSuffix(lowerHost, ".local") || strings.HasSuffix(lowerHost, ".internal") {
		return nil, fmt.Errorf("requests to internal host (%s) are blocked", hostname)
	}

	// Resolve host IPs to detect loopback/private/metadata destinations
	ips, err := net.LookupIP(hostname)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve host %s: %w", hostname, err)
	}

	for _, ip := range ips {
		if isBlockedIP(ip) {
			return nil, fmt.Errorf("access to internal/private IP address (%s) is prohibited", ip.String())
		}
	}

	return parsed, nil
}

// safeDialContext resolves the destination host, rejects any private/loopback/link-local IP,
// and dials the validated IP literal directly to prevent DNS rebinding (TOCTOU SSRF).
func safeDialContext(ctx context.Context, network, addr string) (net.Conn, error) {
	host, port, err := net.SplitHostPort(addr)
	if err != nil {
		return nil, fmt.Errorf("invalid dial address: %w", err)
	}

	lowerHost := strings.ToLower(host)
	if lowerHost == "localhost" || strings.HasSuffix(lowerHost, ".localhost") || strings.HasSuffix(lowerHost, ".local") || strings.HasSuffix(lowerHost, ".internal") {
		return nil, fmt.Errorf("requests to internal host (%s) are blocked", host)
	}

	ips, err := net.DefaultResolver.LookupIPAddr(ctx, host)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve host %s: %w", host, err)
	}
	if len(ips) == 0 {
		return nil, fmt.Errorf("no IP addresses resolved for host %s", host)
	}

	for _, ipAddr := range ips {
		if isBlockedIP(ipAddr.IP) {
			return nil, fmt.Errorf("access to internal/private IP address (%s) is prohibited", ipAddr.IP.String())
		}
	}

	dialer := &net.Dialer{Timeout: 10 * time.Second, KeepAlive: 15 * time.Second}
	return dialer.DialContext(ctx, network, net.JoinHostPort(ips[0].IP.String(), port))
}

// optimizeImageToWebP resizes oversized raster images (width > MaxUploadImageWidth)
// and converts them to WebP to reduce bandwidth and storage usage.
// Non-raster formats (e.g. .gif, .pdf) or decode errors fall back to original bytes.
func optimizeImageToWebP(data []byte, ext, contentType string) ([]byte, string, string) {
	switch strings.ToLower(ext) {
	case ".jpg", ".jpeg", ".png", ".webp":
	default:
		return data, ext, contentType
	}

	img, err := imaging.Decode(bytes.NewReader(data), imaging.AutoOrientation(true))
	if err != nil {
		return data, ext, contentType
	}

	if img.Bounds().Dx() > MaxUploadImageWidth {
		img = imaging.Resize(img, MaxUploadImageWidth, 0, imaging.Lanczos)
	}

	opts, err := encoder.NewLossyEncoderOptions(encoder.PresetDefault, DefaultWebPQuality)
	if err != nil {
		return data, ext, contentType
	}
	var buf bytes.Buffer
	if err := webp.Encode(&buf, img, opts); err != nil || buf.Len() == 0 {
		return data, ext, contentType
	}

	return buf.Bytes(), ".webp", "image/webp"
}

func isUnsafeDetectedMime(detectedMime string) bool {
	return strings.HasPrefix(detectedMime, "text/html") ||
		strings.HasPrefix(detectedMime, "text/xml") ||
		strings.HasPrefix(detectedMime, "application/javascript") ||
		strings.HasPrefix(detectedMime, "application/x-executable")
}

func saveMediaBytes(ctx context.Context, rawBytes []byte, originalName, ext, contentType, altText, agentName string, createdByAgent bool) (*models.Media, error) {
	if len(rawBytes) == 0 {
		return nil, fmt.Errorf("empty file payload")
	}
	if len(rawBytes) > MaxFileSize {
		return nil, fmt.Errorf("file exceeds maximum allowed size (25MB)")
	}

	sniffLen := len(rawBytes)
	if sniffLen > 512 {
		sniffLen = 512
	}
	if isUnsafeDetectedMime(http.DetectContentType(rawBytes[:sniffLen])) {
		return nil, fmt.Errorf("ไฟล์ที่อัปโหลดไม่ปลอดภัยหรือมีเนื้อหาไม่ตรงกับนามสกุลไฟล์")
	}

	finalBytes, finalExt, finalMime := optimizeImageToWebP(rawBytes, ext, contentType)

	tag := "upload"
	if createdByAgent {
		tag = "ai"
	}
	uniqueName := fmt.Sprintf("%d-%s%s", time.Now().UnixNano(), tag, finalExt)

	if err := CheckTenantDiskQuota(ctx, int64(len(finalBytes))); err != nil {
		return nil, err
	}

	provider := storage.GetActiveProviderForContext(ctx)
	publicURL, size, err := provider.Save(ctx, uniqueName, bytes.NewReader(finalBytes), int64(len(finalBytes)), finalMime)
	if err != nil {
		return nil, fmt.Errorf("failed to save media content: %w", err)
	}

	if altText == "" && createdByAgent {
		altText = "ภาพประกอบจาก AI Agent"
	}

	media := models.Media{
		Filename:       uniqueName,
		OriginalName:   originalName,
		URL:            publicURL,
		MimeType:       finalMime,
		SizeBytes:      size,
		AltText:        altText,
		CreatedByAgent: createdByAgent,
		AgentName:      agentName,
	}

	if err := db.FromContext(ctx).Create(&media).Error; err != nil {
		return nil, fmt.Errorf("failed to record media in database: %w", err)
	}

	return &media, nil
}

// SaveMediaFromURL downloads a file from external URL and stores it permanently with SSRF protection.
func SaveMediaFromURL(sourceURL, altText, agentName string) (*models.Media, error) {
	return SaveMediaFromURLWithContext(context.Background(), sourceURL, altText, agentName)
}

// SaveMediaFromURLWithContext is the tenant-aware variant of SaveMediaFromURL.
// It uses a DNS-pinning DialContext to mitigate DNS rebinding SSRF and stores media in the caller's tenant context.
func SaveMediaFromURLWithContext(ctx context.Context, sourceURL, altText, agentName string) (*models.Media, error) {
	if strings.TrimSpace(sourceURL) == "" {
		return nil, fmt.Errorf("source_url is required")
	}

	// Validate target against SSRF (reject private IPs, metadata IP, localhost)
	if _, err := isSafeURL(sourceURL); err != nil {
		return nil, fmt.Errorf("security policy rejected URL: %w", err)
	}

	transport := &http.Transport{
		DialContext:           safeDialContext,
		DisableKeepAlives:     true,
		TLSHandshakeTimeout:   10 * time.Second,
		ResponseHeaderTimeout: 15 * time.Second,
	}
	client := &http.Client{
		Timeout:   20 * time.Second,
		Transport: transport,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 5 {
				return fmt.Errorf("too many redirects")
			}
			if _, err := isSafeURL(req.URL.String()); err != nil {
				return fmt.Errorf("security policy rejected redirect URL: %w", err)
			}
			return nil
		},
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, sourceURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to build fetch request: %w", err)
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch image from URL: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("remote server returned status: %d", resp.StatusCode)
	}

	contentType := resp.Header.Get("Content-Type")
	// Clean contentType (e.g. "image/jpeg; charset=utf-8")
	if semi := strings.Index(contentType, ";"); semi != -1 {
		contentType = strings.TrimSpace(contentType[:semi])
	}

	var ext string
	switch strings.ToLower(contentType) {
	case "image/jpeg":
		ext = ".jpg"
	case "image/png":
		ext = ".png"
	case "image/webp":
		ext = ".webp"
	case "image/gif":
		ext = ".gif"
	case "application/pdf":
		ext = ".pdf"
	default:
		// Attempt fallback by source URL extension if allowed
		sourceExt := strings.ToLower(filepath.Ext(sourceURL))
		if safeMime, ok := allowedUploadExtensions[sourceExt]; ok {
			ext = sourceExt
			contentType = safeMime
		} else {
			return nil, fmt.Errorf("unsupported remote media type: %s", contentType)
		}
	}

	rawBytes, err := io.ReadAll(io.LimitReader(resp.Body, MaxFileSize+1))
	if err != nil {
		return nil, fmt.Errorf("failed to read remote media: %w", err)
	}

	return saveMediaBytes(ctx, rawBytes, filepath.Base(sourceURL), ext, contentType, altText, agentName, true)
}

// SaveMediaFromBase64 decodes a base64-encoded file (or data URI) and stores it permanently.
func SaveMediaFromBase64(ctx context.Context, filename, contentBase64, mimeType, altText, agentName string) (*models.Media, error) {
	rawB64 := strings.TrimSpace(contentBase64)
	if rawB64 == "" {
		return nil, fmt.Errorf("content_base64 is required")
	}

	// Support data URI format: data:image/png;base64,iVBOR...
	if strings.HasPrefix(rawB64, "data:") {
		if comma := strings.Index(rawB64, ","); comma != -1 {
			meta := rawB64[5:comma]
			if semi := strings.Index(meta, ";"); semi != -1 && mimeType == "" {
				mimeType = strings.TrimSpace(meta[:semi])
			}
			rawB64 = rawB64[comma+1:]
		}
	}

	if base64.StdEncoding.DecodedLen(len(rawB64)) > MaxFileSize+3 {
		return nil, fmt.Errorf("file exceeds maximum allowed size (25MB)")
	}

	rawBytes, err := base64.StdEncoding.DecodeString(rawB64)
	if err != nil {
		rawBytes, err = base64.RawStdEncoding.DecodeString(rawB64)
		if err != nil {
			return nil, fmt.Errorf("invalid base64 content: %w", err)
		}
	}

	ext := strings.ToLower(filepath.Ext(strings.TrimSpace(filename)))
	expectedMime, allowed := allowedUploadExtensions[ext]
	if !allowed {
		switch strings.ToLower(strings.TrimSpace(mimeType)) {
		case "image/jpeg":
			ext, expectedMime = ".jpg", "image/jpeg"
		case "image/png":
			ext, expectedMime = ".png", "image/png"
		case "image/webp":
			ext, expectedMime = ".webp", "image/webp"
		case "image/gif":
			ext, expectedMime = ".gif", "image/gif"
		case "application/pdf":
			ext, expectedMime = ".pdf", "application/pdf"
		default:
			return nil, fmt.Errorf("ประเภทไฟล์ไม่ได้รับอนุญาต (รองรับเฉพาะ JPG, PNG, WEBP, GIF, PDF)")
		}
	}

	if filename == "" {
		filename = "agent-upload" + ext
	}
	if agentName == "" {
		agentName = "AI Media Assistant"
	}

	return saveMediaBytes(ctx, rawBytes, filename, ext, expectedMime, altText, agentName, true)
}

// SaveMediaBatch downloads and stores multiple media items concurrently using a worker pool.
func SaveMediaBatch(ctx context.Context, items []models.BatchMediaItem, agentName string, concurrency int) []models.BatchMediaResult {
	results := make([]models.BatchMediaResult, len(items))
	if len(items) == 0 {
		return results
	}
	if concurrency <= 0 {
		concurrency = 6
	}
	if concurrency > len(items) {
		concurrency = len(items)
	}
	if agentName == "" {
		agentName = "AI Media Assistant"
	}

	jobs := make(chan int, len(items))
	for i := range items {
		jobs <- i
	}
	close(jobs)

	var wg sync.WaitGroup
	for w := 0; w < concurrency; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for idx := range jobs {
				item := items[idx]
				res := models.BatchMediaResult{
					Index:     idx,
					SourceURL: item.SourceURL,
				}
				if ctx.Err() != nil {
					res.Error = ctx.Err().Error()
					results[idx] = res
					continue
				}
				media, err := SaveMediaFromURLWithContext(ctx, item.SourceURL, item.AltText, agentName)
				if err != nil {
					res.Error = err.Error()
				} else {
					res.Success = true
					res.Media = media
					res.URL = media.URL
					res.ID = media.ID
				}
				results[idx] = res
			}
		}()
	}
	wg.Wait()
	return results
}

// UploadMedia handles POST /api/v1/media/upload (Multipart form)
func UploadMedia(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(MaxFileSize); err != nil {
		WriteError(w, http.StatusBadRequest, "File too large or invalid multipart form (max 25MB)")
		return
	}

	file, handler, err := r.FormFile("file")
	if err != nil {
		WriteError(w, http.StatusBadRequest, "Missing 'file' field in form")
		return
	}
	defer file.Close()

	// 1. Validate file extension against strict whitelist
	ext := strings.ToLower(filepath.Ext(handler.Filename))
	expectedMime, allowed := allowedUploadExtensions[ext]
	if !allowed {
		WriteError(w, http.StatusBadRequest, "ประเภทไฟล์ไม่ได้รับอนุญาต (รองรับเฉพาะ JPG, PNG, WEBP, GIF, PDF)")
		return
	}

	// 2. MIME Sniffing: verify magic bytes to prevent HTML/SVG/executable disguise
	sniffBuf := make([]byte, 512)
	n, readErr := file.Read(sniffBuf)
	if readErr != nil && readErr != io.EOF {
		WriteError(w, http.StatusBadRequest, "ไม่สามารถอ่านเนื้อหาไฟล์ได้")
		return
	}
	detectedMime := http.DetectContentType(sniffBuf[:n])

	// Disallow scripts / HTML disguised as images
	if strings.HasPrefix(detectedMime, "text/html") ||
		strings.HasPrefix(detectedMime, "text/xml") ||
		strings.HasPrefix(detectedMime, "application/javascript") ||
		strings.HasPrefix(detectedMime, "application/x-executable") {
		WriteError(w, http.StatusBadRequest, "ไฟล์ที่อัปโหลดไม่ปลอดภัยหรือมีเนื้อหาไม่ตรงกับนามสกุลไฟล์")
		return
	}

	// Reset read pointer after sniffing
	if seeker, ok := file.(io.Seeker); ok {
		if _, err := seeker.Seek(0, io.SeekStart); err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to rewind file buffer")
			return
		}
	}

	altText := r.FormValue("alt_text")
	agentName := r.FormValue("agent_name")
	createdByAgent := agentName != ""

	uniqueName := fmt.Sprintf("%d-%s%s", time.Now().UnixNano(), "upload", ext)
	mimeType := expectedMime

	if err := CheckTenantDiskQuota(r.Context(), handler.Size); err != nil {
		WriteError(w, http.StatusInsufficientStorage, err.Error())
		return
	}

	provider := storage.GetActiveProviderForContext(r.Context())
	publicURL, size, err := provider.Save(r.Context(), uniqueName, file, handler.Size, mimeType)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to save media: "+err.Error())
		return
	}

	media := models.Media{
		Filename:       uniqueName,
		OriginalName:   handler.Filename,
		URL:            publicURL,
		MimeType:       mimeType,
		SizeBytes:      size,
		AltText:        altText,
		CreatedByAgent: createdByAgent,
		AgentName:      agentName,
	}

	if err := db.FromContext(r.Context()).Create(&media).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to save media metadata: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusCreated, media)
}

// AgentBatchMedia handles POST /api/v1/agent/media/batch
func AgentBatchMedia(w http.ResponseWriter, r *http.Request) {
	var req models.AgentBatchMediaRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}
	if len(req.Items) == 0 {
		WriteError(w, http.StatusBadRequest, "items array is required")
		return
	}

	results := SaveMediaBatch(r.Context(), req.Items, req.AgentName, 6)
	succeeded := 0
	for _, res := range results {
		if res.Success {
			succeeded++
		}
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"total":     len(results),
		"succeeded": succeeded,
		"failed":    len(results) - succeeded,
		"results":   results,
	})
}

// AgentUploadMedia handles POST /api/v1/agent/media/upload
// Supports both multipart/form-data ("file") and application/json (Base64).
func AgentUploadMedia(w http.ResponseWriter, r *http.Request) {
	ct := strings.ToLower(r.Header.Get("Content-Type"))
	if strings.HasPrefix(ct, "multipart/form-data") {
		UploadMedia(w, r)
		return
	}

	// Limit JSON base64 request body to ~35MB (covers 25MB binary + base64 expansion + JSON fields)
	r.Body = http.MaxBytesReader(w, r.Body, 35<<20)

	var req models.AgentBase64MediaRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	media, err := SaveMediaFromBase64(r.Context(), req.Filename, req.ContentBase64, req.MimeType, req.AltText, req.AgentName)
	if err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	WriteJSON(w, http.StatusCreated, media)
}

// AgentFetchMedia handles POST /api/v1/agent/media/fetch
func AgentFetchMedia(w http.ResponseWriter, r *http.Request) {
	var req models.AgentFetchMediaRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	if req.AgentName == "" {
		req.AgentName = "AI Media Assistant"
	}

	media, err := SaveMediaFromURLWithContext(r.Context(), req.SourceURL, req.AltText, req.AgentName)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, err.Error())
		return
	}

	WriteJSON(w, http.StatusCreated, media)
}

// ListMedia handles GET /api/v1/media
func ListMedia(w http.ResponseWriter, r *http.Request) {
	limit := 50
	if lStr := r.URL.Query().Get("limit"); lStr != "" {
		if l, err := strconv.Atoi(lStr); err == nil && l > 0 && l <= 200 {
			limit = l
		}
	}

	offset := 0
	if oStr := r.URL.Query().Get("offset"); oStr != "" {
		if o, err := strconv.Atoi(oStr); err == nil && o >= 0 {
			offset = o
		}
	}

	query := db.FromContext(r.Context()).Model(&models.Media{})
	if q := strings.TrimSpace(r.URL.Query().Get("q")); q != "" {
		like := "%" + q + "%"
		query = query.Where("original_name LIKE ? OR alt_text LIKE ?", like, like)
	}

	var media []models.Media
	if err := query.Order("created_at DESC").Offset(offset).Limit(limit).Find(&media).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to query media: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, media)
}

// DeleteMedia handles DELETE /api/v1/media/{id}
func DeleteMedia(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		WriteError(w, http.StatusBadRequest, "Missing media id")
		return
	}

	var media models.Media
	if err := db.FromContext(r.Context()).First(&media, "id = ?", id).Error; err != nil {
		WriteError(w, http.StatusNotFound, "Media not found")
		return
	}

	// Delete file using storage provider
	provider := storage.GetActiveProviderForContext(r.Context())
	_ = provider.Delete(r.Context(), media.URL)

	// Fallback delete from local disk if it was stored locally
	if strings.HasPrefix(media.URL, "/uploads/") {
		trimmed := strings.TrimPrefix(media.URL, "/uploads/")
		localPath := filepath.Join(tenant.UploadDirFromContext(r.Context()), filepath.FromSlash(trimmed))
		_ = os.Remove(localPath)
	}

	if err := db.FromContext(r.Context()).Delete(&media).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to delete media record: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"message": "Media deleted successfully",
		"id":      media.ID,
	})
}
