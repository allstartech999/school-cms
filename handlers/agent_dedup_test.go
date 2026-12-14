package handlers

import (
	"school-cms/db"
	"school-cms/models"
	"testing"
)

func TestCreateOrDeduplicateAgentPost(t *testing.T) {
	database, err := db.InitTestDB()
	if err != nil {
		t.Fatalf("Failed to init test db: %v", err)
	}
	sqlDB, _ := database.DB()
	defer sqlDB.Close()

	// 1. Create initial post with idempotency_key and source_url
	first, dedup, err := CreateOrDeduplicateAgentPost(models.AgentCreatePostRequest{
		Title:          "กิจกรรมวันวิทยาศาสตร์ 2569",
		Category:       "วิชาการ",
		Content:        "รายละเอียดกิจกรรมวันวิทยาศาสตร์",
		SourceURL:      "https://example.com/news/101",
		IdempotencyKey: "req-abc-123",
		AgentName:      "TestBot",
		Publish:        true,
	})
	if err != nil {
		t.Fatalf("Unexpected error creating first post: %v", err)
	}
	if dedup {
		t.Fatalf("Expected first post not to be deduplicated")
	}

	// 2. Retry with same idempotency_key -> should return existing post
	second, dedup, err := CreateOrDeduplicateAgentPost(models.AgentCreatePostRequest{
		Title:          "กิจกรรมวันวิทยาศาสตร์ 2569 (ชื่อเปลี่ยน)",
		Category:       "ทั่วไป",
		Content:        "รายละเอียด",
		IdempotencyKey: "req-abc-123",
		AgentName:      "TestBot",
	})
	if err != nil {
		t.Fatalf("Unexpected error on idempotency_key retry: %v", err)
	}
	if !dedup || second.ID != first.ID {
		t.Fatalf("Expected deduplicated post ID %d, got %d (dedup=%v)", first.ID, second.ID, dedup)
	}

	// 3. Retry with same source_url -> should return existing post
	third, dedup, err := CreateOrDeduplicateAgentPost(models.AgentCreatePostRequest{
		Title:     "หัวข้ออื่น",
		Category:  "ทั่วไป",
		Content:   "รายละเอียด",
		SourceURL: "https://example.com/news/101",
		AgentName: "TestBot",
	})
	if err != nil {
		t.Fatalf("Unexpected error on source_url retry: %v", err)
	}
	if !dedup || third.ID != first.ID {
		t.Fatalf("Expected deduplicated post ID %d, got %d (dedup=%v)", first.ID, third.ID, dedup)
	}

	// 4. Retry with same title + category within 10 minutes -> should return existing post
	fourth, dedup, err := CreateOrDeduplicateAgentPost(models.AgentCreatePostRequest{
		Title:     "กิจกรรมวันวิทยาศาสตร์ 2569",
		Category:  "วิชาการ",
		Content:   "รายละเอียดซ้ำ",
		AgentName: "TestBot",
	})
	if err != nil {
		t.Fatalf("Unexpected error on title+category retry: %v", err)
	}
	if !dedup || fourth.ID != first.ID {
		t.Fatalf("Expected deduplicated post ID %d, got %d (dedup=%v)", first.ID, fourth.ID, dedup)
	}

	// 5. Different title -> should create a new post
	fifth, dedup, err := CreateOrDeduplicateAgentPost(models.AgentCreatePostRequest{
		Title:     "กิจกรรมวันภาษาไทย 2569",
		Category:  "วิชาการ",
		Content:   "รายละเอียดกิจกรรมวันภาษาไทย",
		Author:    "กลุ่มสาระการเรียนรู้ภาษาไทย",
		AgentName: "TestBot",
	})
	if err != nil {
		t.Fatalf("Unexpected error creating distinct post: %v", err)
	}
	if dedup || fifth.ID == first.ID {
		t.Fatalf("Expected new distinct post, got dedup=%v id=%d", dedup, fifth.ID)
	}
	if first.Author != "TestBot" {
		t.Fatalf("Expected default author 'TestBot', got %q", first.Author)
	}
	if fifth.Author != "กลุ่มสาระการเรียนรู้ภาษาไทย" {
		t.Fatalf("Expected explicit author 'กลุ่มสาระการเรียนรู้ภาษาไทย', got %q", fifth.Author)
	}
}
