package mcp

import (
	"context"
	"school-cms/db"
	"school-cms/models"
	"testing"

	mcplib "github.com/mark3labs/mcp-go/mcp"
)

func TestMCPPostAuthorSupport(t *testing.T) {
	database, err := db.InitTestDB()
	if err != nil {
		t.Fatalf("Failed to init test db: %v", err)
	}
	sqlDB, _ := database.DB()
	defer sqlDB.Close()

	ctx := context.Background()

	// 1. Create post with explicit author via MCP handleCreatePost
	createReq := mcplib.CallToolRequest{}
	createReq.Params.Name = "create_school_post"
	createReq.Params.Arguments = map[string]any{
		"title":      "ข่าวทดสอบผู้เขียน MCP",
		"content":    "เนื้อหาทดสอบ",
		"author":     "ครูกิตติยศ",
		"agent_name": "TestAgent",
		"publish":    true,
	}

	res, err := handleCreatePost(ctx, createReq)
	if err != nil {
		t.Fatalf("handleCreatePost returned error: %v", err)
	}
	if res.IsError {
		t.Fatalf("handleCreatePost returned tool error: %v", res.Content)
	}

	var post models.Post
	if err := db.DB.Where("title = ?", "ข่าวทดสอบผู้เขียน MCP").First(&post).Error; err != nil {
		t.Fatalf("Failed to query created post: %v", err)
	}
	if post.Author != "ครูกิตติยศ" {
		t.Fatalf("expected author 'ครูกิตติยศ', got %q", post.Author)
	}
	if post.AgentName != "TestAgent" {
		t.Fatalf("expected agent_name 'TestAgent', got %q", post.AgentName)
	}

	// 2. Update post author via MCP handleUpdatePost
	updateReq := mcplib.CallToolRequest{}
	updateReq.Params.Name = "update_school_post"
	updateReq.Params.Arguments = map[string]any{
		"id_or_slug": post.Slug,
		"author":     "งานประชาสัมพันธ์",
	}

	upRes, err := handleUpdatePost(ctx, updateReq)
	if err != nil {
		t.Fatalf("handleUpdatePost returned error: %v", err)
	}
	if upRes.IsError {
		t.Fatalf("handleUpdatePost returned tool error: %v", upRes.Content)
	}

	var updated models.Post
	if err := db.DB.First(&updated, post.ID).Error; err != nil {
		t.Fatalf("Failed to query updated post: %v", err)
	}
	if updated.Author != "งานประชาสัมพันธ์" {
		t.Fatalf("expected updated author 'งานประชาสัมพันธ์', got %q", updated.Author)
	}

	// 3. Fallback to AgentKey.AuthorName from context when author argument is omitted
	keyCtx := models.WithAgentKey(ctx, &models.AgentKey{
		Name:       "PR Bot Key",
		AuthorName: "ฝ่ายประชาสัมพันธ์โรงเรียน",
	})
	fallbackReq := mcplib.CallToolRequest{}
	fallbackReq.Params.Name = "create_school_post"
	fallbackReq.Params.Arguments = map[string]any{
		"title":      "ข่าวทดสอบผู้เขียนจาก API Key",
		"content":    "เนื้อหาทดสอบ fallback",
		"agent_name": "FallbackAgent",
		"publish":    true,
	}

	fbRes, err := handleCreatePost(keyCtx, fallbackReq)
	if err != nil {
		t.Fatalf("handleCreatePost with AgentKey context returned error: %v", err)
	}
	if fbRes.IsError {
		t.Fatalf("handleCreatePost with AgentKey context returned tool error: %v", fbRes.Content)
	}

	var fbPost models.Post
	if err := db.DB.Where("title = ?", "ข่าวทดสอบผู้เขียนจาก API Key").First(&fbPost).Error; err != nil {
		t.Fatalf("Failed to query fallback post: %v", err)
	}
	if fbPost.Author != "ฝ่ายประชาสัมพันธ์โรงเรียน" {
		t.Fatalf("expected author from AgentKey 'ฝ่ายประชาสัมพันธ์โรงเรียน', got %q", fbPost.Author)
	}
}
