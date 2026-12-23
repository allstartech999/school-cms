package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"school-cms/db"
	"school-cms/models"
	"strconv"
	"strings"
	"sync"
	"time"
)

var agentPostCreateMu sync.Mutex

// CreateOrDeduplicateAgentPost creates a new post or returns an existing duplicate
// matched by idempotency_key, source_url, or (title + category) within the last 10 minutes.
func CreateOrDeduplicateAgentPost(req models.AgentCreatePostRequest) (*models.Post, bool, error) {
	return CreateOrDeduplicateAgentPostWithContext(context.Background(), req)
}

// CreateOrDeduplicateAgentPostWithContext is the tenant-aware variant of CreateOrDeduplicateAgentPost.
func CreateOrDeduplicateAgentPostWithContext(ctx context.Context, req models.AgentCreatePostRequest) (*models.Post, bool, error) {
	title := strings.TrimSpace(req.Title)
	content := strings.TrimSpace(req.Content)
	layoutData := strings.TrimSpace(req.LayoutData)
	if title == "" || (content == "" && layoutData == "") {
		return nil, false, fmt.Errorf("title and either content or layout_data are required")
	}
	layoutType := strings.TrimSpace(req.LayoutType)
	if layoutType == "" {
		if layoutData != "" {
			layoutType = "blocks"
		} else {
			layoutType = "standard"
		}
	}

	category := strings.TrimSpace(req.Category)
	if category == "" {
		category = "ข่าวสาร AI"
	}
	agentName := strings.TrimSpace(req.AgentName)
	if agentName == "" {
		agentName = "AI Editorial Assistant"
	}
	author := strings.TrimSpace(req.Author)
	if author == "" {
		author = agentName
	}
	sourceURL := strings.TrimSpace(req.SourceURL)
	idempotencyKey := strings.TrimSpace(req.IdempotencyKey)

	status := "draft"
	if req.Publish {
		status = "published"
	}

	agentPostCreateMu.Lock()
	defer agentPostCreateMu.Unlock()

	database := db.FromContext(ctx)
	var existing models.Post
	if idempotencyKey != "" {
		if err := database.Where("idempotency_key = ?", idempotencyKey).First(&existing).Error; err == nil {
			return &existing, true, nil
		}
	}

	if sourceURL != "" {
		if err := database.Where("source_url = ?", sourceURL).Order("created_at DESC").First(&existing).Error; err == nil {
			return &existing, true, nil
		}
	}

	cutoff := time.Now().Add(-10 * time.Minute)
	if err := database.Where("title = ? AND category = ? AND created_at >= ?", title, category, cutoff).
		Order("created_at DESC").First(&existing).Error; err == nil {
		return &existing, true, nil
	}

	slug := GenerateSlug(title) + "-ai-" + strconv.FormatInt(time.Now().Unix(), 10)

	post := models.Post{
		Title:          title,
		Slug:           slug,
		Category:       category,
		Summary:        req.Summary,
		LayoutType:     layoutType,
		LayoutData:     layoutData,
		Content:        req.Content,
		ImageURL:       req.ImageURL,
		SourceURL:      sourceURL,
		IdempotencyKey: idempotencyKey,
		Author:         author,
		CreatedByAgent: true,
		AgentName:      agentName,
		Status:         status,
	}

	if err := database.Create(&post).Error; err != nil {
		return nil, false, err
	}

	return &post, false, nil
}

// AgentCreatePost handles POST /api/v1/agent/posts
// Protected by X-Agent-Key header
func AgentCreatePost(w http.ResponseWriter, r *http.Request) {
	var req models.AgentCreatePostRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	if strings.TrimSpace(req.Title) == "" || strings.TrimSpace(req.Content) == "" {
		WriteError(w, http.StatusBadRequest, "Title and Content are required")
		return
	}

	if strings.TrimSpace(req.Author) == "" {
		if ak := models.AgentKeyFromContext(r.Context()); ak != nil && strings.TrimSpace(ak.AuthorName) != "" {
			req.Author = strings.TrimSpace(ak.AuthorName)
		}
	}

	post, deduplicated, err := CreateOrDeduplicateAgentPostWithContext(r.Context(), req)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to insert agent post: "+err.Error())
		return
	}

	msg := "AI Post processed successfully"
	httpStatus := http.StatusCreated
	if deduplicated {
		msg = "Duplicate post detected; returning existing post"
		httpStatus = http.StatusOK
	}

	WriteJSON(w, httpStatus, map[string]any{
		"message":          msg,
		"deduplicated":     deduplicated,
		"id":               post.ID,
		"slug":             post.Slug,
		"status":           post.Status,
		"author":           post.Author,
		"created_by_agent": true,
		"agent_name":       post.AgentName,
	})
}

// AgentListPosts handles GET /api/v1/agent/posts
// Allows AI agents to read the current context of news to avoid duplicates or to summarize
func AgentListPosts(w http.ResponseWriter, r *http.Request) {
	var posts []models.Post
	if err := db.FromContext(r.Context()).Order("created_at DESC").Limit(30).Find(&posts).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"agent_context": "School News Feed for AI Agent",
		"total_count":   len(posts),
		"posts":         posts,
	})
}

// AgentListPages handles GET /api/v1/agent/pages
func AgentListPages(w http.ResponseWriter, r *http.Request) {
	var pages []models.Page
	if err := db.FromContext(r.Context()).Order("id ASC").Find(&pages).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, err.Error())
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"agent_context": "School Static Pages for AI Agent",
		"total_count":   len(pages),
		"pages":         pages,
	})
}

// AgentCreateOrUpdatePage handles POST /api/v1/agent/pages
// AI can create a new page with block layout or update existing one, and optionally place it on the Navbar
func AgentCreateOrUpdatePage(w http.ResponseWriter, r *http.Request) {
	var req models.AgentCreatePageRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Invalid JSON payload: "+err.Error())
		return
	}

	if strings.TrimSpace(req.Title) == "" {
		WriteError(w, http.StatusBadRequest, "Title is required")
		return
	}

	slug := req.Slug
	if slug == "" {
		slug = GenerateSlug(req.Title)
	}

	layoutType := req.LayoutType
	if layoutType == "" {
		layoutType = "blocks"
	}

	var layoutDataStr string
	if req.LayoutData != nil {
		switch v := req.LayoutData.(type) {
		case string:
			layoutDataStr = v
		default:
			b, err := json.Marshal(v)
			if err != nil {
				WriteError(w, http.StatusBadRequest, "Failed to marshal layout_data: "+err.Error())
				return
			}
			layoutDataStr = string(b)
		}
	}

	status := "draft"
	if req.Publish {
		status = "published"
	}

	agentName := req.AgentName
	if agentName == "" {
		agentName = "AI Layout Designer"
	}

	var existing models.Page
	res := db.FromContext(r.Context()).Where("slug = ?", slug).First(&existing)
	if res.Error == nil {
		// Update existing
		existing.Title = req.Title
		existing.LayoutType = layoutType
		existing.LayoutData = layoutDataStr
		if req.Content != "" {
			existing.Content = req.Content
		}
		existing.Status = status
		existing.ShowInMenu = req.ShowInMenu
		existing.MenuTitle = req.MenuTitle
		existing.MenuOrder = req.MenuOrder
		existing.MenuParent = req.MenuParent
		existing.ShowInBottomNav = req.ShowInBottomNav
		if req.MenuIcon != "" {
			existing.MenuIcon = req.MenuIcon
		}
		existing.CreatedByAgent = true
		existing.AgentName = agentName
		existing.UpdatedAt = time.Now()

		if err := db.FromContext(r.Context()).Save(&existing).Error; err != nil {
			WriteError(w, http.StatusInternalServerError, "Failed to update page: "+err.Error())
			return
		}

		WriteJSON(w, http.StatusOK, map[string]any{
			"message":          "Page updated successfully by AI",
			"id":               existing.ID,
			"slug":             existing.Slug,
			"status":           existing.Status,
			"show_in_menu":     existing.ShowInMenu,
			"menu_title":       existing.MenuTitle,
			"created_by_agent": true,
			"agent_name":       agentName,
		})
		return
	}

	// Create new page
	content := req.Content
	if content == "" {
		content = req.Title // Fallback text
	}

	page := models.Page{
		Title:           req.Title,
		Slug:            slug,
		LayoutType:      layoutType,
		LayoutData:      layoutDataStr,
		Content:         content,
		Status:          status,
		ShowInMenu:      req.ShowInMenu,
		MenuTitle:       req.MenuTitle,
		MenuOrder:       req.MenuOrder,
		MenuParent:      req.MenuParent,
		ShowInBottomNav: req.ShowInBottomNav,
		MenuIcon:        req.MenuIcon,
		CreatedByAgent:  true,
		AgentName:       agentName,
	}

	if err := db.FromContext(r.Context()).Create(&page).Error; err != nil {
		WriteError(w, http.StatusInternalServerError, "Failed to create page: "+err.Error())
		return
	}

	WriteJSON(w, http.StatusCreated, map[string]any{
		"message":          "Page created successfully by AI",
		"id":               page.ID,
		"slug":             page.Slug,
		"status":           page.Status,
		"show_in_menu":     page.ShowInMenu,
		"menu_title":       page.MenuTitle,
		"created_by_agent": true,
		"agent_name":       agentName,
	})
}
