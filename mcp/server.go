package mcp

import (
	"context"
	"encoding/json"
	"fmt"
	"school-cms/db"
	"school-cms/handlers"
	"school-cms/models"
	"strconv"
	"strings"
	"time"

	"github.com/mark3labs/mcp-go/mcp"
	"github.com/mark3labs/mcp-go/server"
)

const (
	BlockCatalogJSON = `{
  "description": "Block Layout Components Catalog for School CMS (WordPress Gutenberg style - Clean Green & White Theme)",
  "globalStyle": {
    "description": "Optional 'style' object supported on EVERY block alongside 'type' and 'props'.",
    "fields": {
      "bg": "none | white | soft | emerald | gradient | dark",
      "width": "default | narrow | normal | wide | full",
      "padding": "default | none | sm | md | lg | xl",
      "anchorId": "Optional HTML anchor id for #section jump links (alphanumeric, -, _)",
      "hideOnMobile": "boolean",
      "hideOnDesktop": "boolean"
    }
  },
  "blocks": {
    "hero_banner": {
      "description": "Top hero banner. Supports centered full-width or split 2-columns (text on left, image on right).",
      "required": ["heading"],
      "props": {
        "variant": "split | centered (default: split)",
        "badge": "Short announcement badge text (e.g. 'หลักสูตรใหม่ปี 2026')",
        "heading": "Main headline title",
        "subheading": "Supporting subtitle or tagline",
        "ctaText": "Label for Call-To-Action button (e.g. 'สมัครเรียนออนไลน์')",
        "ctaUrl": "Target URL for CTA button (e.g. 'news' or external url)",
        "imageUrl": "Image URL (recommend using upload_media_by_url to obtain a permanent school URL)"
      }
    },
    "stats_bar": {
      "description": "Showcase 3-4 key school statistics in clean emerald cards.",
      "required": ["items"],
      "props": {
        "title": "Optional section header",
        "items": [
          { "value": "100%", "label": "อัตราการศึกษาต่อ" },
          { "value": "15+", "label": "รางวัลระดับชาติ" },
          { "value": "1:1", "label": "แล็ปท็อปต่อผู้เรียน" }
        ]
      }
    },
    "feature_grid": {
      "description": "Grid of feature or curriculum cards (2, 3, or 4 columns).",
      "required": ["title", "items"],
      "props": {
        "title": "Section Title",
        "subtitle": "Brief explanatory subtitle",
        "columns": "2, 3, or 4 (default: 3)",
        "items": [
          {
            "icon": "Brain | Sparkles | Rocket | Trophy | Book | Cpu | Shield | Users | Award | Compass",
            "title": "Card title",
            "desc": "Card description"
          }
        ]
      }
    },
    "two_columns": {
      "description": "Side-by-side section with text on one side and a prominent image on the other.",
      "required": ["heading", "content"],
      "props": {
        "badge": "Optional topic badge",
        "heading": "Section Heading",
        "content": "Detailed paragraphs (Markdown supported)",
        "imageUrl": "Image URL",
        "imagePosition": "left | right (default: right)"
      }
    },
    "accordion_faq": {
      "description": "Frequently Asked Questions expandable accordion.",
      "required": ["title", "items"],
      "props": {
        "title": "FAQ Title",
        "subtitle": "Subtitle",
        "items": [
          { "q": "Question text?", "a": "Answer explanation." }
        ]
      }
    },
    "person_cards": {
      "description": "Personnel and executive staff directory cards with photo, name, role, department, and quote.",
      "required": ["title", "members"],
      "props": {
        "title": "Section Title (e.g. 'คณะผู้บริหารและหัวหน้ากลุ่มงาน')",
        "subtitle": "Brief subtitle",
        "members": [
          {
            "name": "ชื่อ-นามสกุล",
            "role": "ตำแหน่งหน้าที่ (เช่น ผู้อำนวยการโรงเรียน)",
            "position": "วิทยฐานะ (เช่น ชำนาญการพิเศษ)",
            "photo": "URL รูปถ่าย",
            "group": "กลุ่มบริหารงาน (เช่น กลุ่มบริหารงานวิชาการ)",
            "quote": "คำคมหรือวิสัยทัศน์สั้นๆ"
          }
        ]
      }
    },
    "rich_text": {
      "description": "Editorial rich text block supporting full Markdown headings, paragraphs, lists, and quotes.",
      "required": ["content"],
      "props": {
        "heading": "Optional block heading",
        "content": "Full markdown text content",
        "container": "normal | narrow (default: normal)"
      }
    },
    "image_gallery": {
      "description": "Image gallery grid for school events, facilities, and student activities.",
      "required": ["images"],
      "props": {
        "title": "Gallery Title",
        "columns": "2, 3, or 4 (default: 3)",
        "images": [
          { "url": "Image URL", "caption": "คำบรรยายภาพ", "alt": "Alt text" }
        ]
      }
    },
    "callout_banner": {
      "description": "Highlight announcement strip / Call-To-Action banner with customizable tone, icon, and button.",
      "required": ["heading"],
      "props": {
        "badge": "Short tag (e.g. 'ประกาศ')",
        "heading": "Main announcement title",
        "description": "Supporting detail text",
        "tone": "emerald | amber | blue | red | dark (default: emerald)",
        "icon": "Megaphone | AlertTriangle | Info | CheckCircle2 | Sparkles",
        "ctaText": "Button label",
        "ctaUrl": "Button target URL"
      }
    },
    "document_list": {
      "description": "Downloadable PDF/document list for announcements, regulations, ITA, and forms.",
      "required": ["items"],
      "props": {
        "title": "Section title",
        "subtitle": "Optional subtitle",
        "layout": "list | grid (default: list)",
        "items": [
          { "title": "ชื่อเอกสาร", "description": "คำอธิบายย่อ", "category": "หมวดหมู่", "date": "วันที่", "url": "Document URL" }
        ]
      }
    },
    "quick_links_grid": {
      "description": "Icon card grid for E-Services and quick external/internal links.",
      "required": ["items"],
      "props": {
        "title": "Section title",
        "subtitle": "Optional subtitle",
        "columns": "2, 3, or 4 (default: 3)",
        "items": [
          { "icon": "Globe | GraduationCap | FileText | Users | BookOpen | Shield | Calendar | Phone | Sparkles | Award | Building2", "color": "emerald | blue | amber | purple | rose | slate", "title": "Link label", "description": "Short description", "url": "Target URL" }
        ]
      }
    },
    "news_feed": {
      "description": "Dynamic feed that automatically pulls latest school posts from the database.",
      "required": [],
      "props": {
        "title": "Section title",
        "subtitle": "Optional subtitle",
        "category": "Optional category filter (empty = all)",
        "limit": "Number of posts (1-24, default: 6)",
        "layout": "grid | list (default: grid)"
      }
    },
    "data_table": {
      "description": "Responsive structured data table (e.g. admission schedule, tuition, curriculum).",
      "required": ["headers", "rows"],
      "props": {
        "title": "Table heading",
        "subtitle": "Optional subtitle",
        "striped": "boolean (default: true)",
        "caption": "Optional footnote below table",
        "headers": ["Column 1", "Column 2", "Column 3"],
        "rows": [["Cell 1", "Cell 2", "Cell 3"]]
      }
    },
    "video_embed": {
      "description": "Embed YouTube, Vimeo, Facebook video, or direct MP4/WebM URL.",
      "required": ["url"],
      "props": {
        "title": "Optional heading",
        "subtitle": "Optional subtitle",
        "url": "Video URL",
        "caption": "Optional caption below video",
        "aspectRatio": "16/9 | 4/3 (default: 16/9)"
      }
    },
    "timeline": {
      "description": "Vertical timeline for schedules, admission steps, or school milestones.",
      "required": ["items"],
      "props": {
        "title": "Timeline heading",
        "subtitle": "Optional subtitle",
        "items": [
          { "date": "วันที่/ปี", "title": "หัวข้อเหตุการณ์", "description": "รายละเอียด" }
        ]
      }
    },
    "tabs_section": {
      "description": "Tabbed content switcher to organize long sections compactly.",
      "required": ["tabs"],
      "props": {
        "title": "Optional section heading",
        "subtitle": "Optional subtitle",
        "tabs": [
          { "label": "ชื่อแท็บ", "heading": "หัวข้อในแท็บ", "content": "เนื้อหา" }
        ]
      }
    },
    "contact_card": {
      "description": "School contact details card (auto-fallbacks to siteSettings) with optional Google Maps iframe embed.",
      "required": [],
      "props": {
        "title": "Card heading",
        "subtitle": "Optional subtitle",
        "address": "Optional override address",
        "phone": "Optional override phone",
        "email": "Optional override email",
        "officeHours": "e.g. จันทร์ – ศุกร์ 08.00 – 16.30 น.",
        "mapEmbedUrl": "Google Maps embed iframe URL",
        "externalMapUrl": "Google Maps navigation link"
      }
    },
    "spacer_divider": {
      "description": "Configurable vertical spacer and divider line between sections.",
      "required": [],
      "props": {
        "size": "sm | md | lg | xl (default: md)",
        "style": "none | solid | dashed | emerald (default: solid)",
        "label": "Optional centered label text"
      }
    },
    "columns": {
      "description": "Nested multi-column layout container (1-4 columns). Each column holds an array of child block objects (same schema as top-level blocks).",
      "required": ["columns"],
      "props": {
        "layout": "1 | 2-equal | 2-left-wide | 2-right-wide | 3-equal | 4-equal (default: 2-equal)",
        "gap": "sm | md | lg (default: md)",
        "align": "top | center | stretch (default: top)",
        "columns": "Array of arrays of child block objects, e.g. [[{type:'rich_text', props:{...}}], [{type:'video_embed', props:{...}}]]"
      }
    }
  }
}`

	WritingGuidelines = `# แนวทางและข้อกำหนดการสื่อสารของโรงเรียน (School Editorial Guidelines)
1. **โทนเสียง (Tone of Voice):** เป็นมิตร สร้างสรรค์ สุภาพ ให้เกียรติ และถูกต้องตามหลักวิชาการ
2. **การอ้างอิงและรูปภาพ:** ใช้รูปภาพที่เป็นลิขสิทธิ์ถูกต้อง หรืออัปโหลดผ่านเครื่องมือ upload_media_by_url
3. **การจัด Layout หน้าเพจ (Full Site Editing):**
   - หน้าเพจควรเริ่มด้วย Hero Banner เสมอเพื่อดึงดูดความสนใจ
   - ตามด้วยข้อมูลสรุปแบบรวดเร็ว (Stats Bar หรือ Feature Grid)
   - ปิดท้ายด้วย FAQ, Person Cards หรือข้อมูลช่องทางการติดต่อ
4. **การนำหน้าเพจขึ้น Navbar (Navigation Menu):**
   - สามารถระบุ show_in_menu=true พร้อม menu_title (ชื่อสั้น) ได้ทันทีเมื่อสร้างเพจ
   - หากต้องการจัดกลุ่มเข้า Dropdown สามารถระบุ menu_parent="about" ได้
5. **ความถูกต้องของข้อมูล:** ตรวจสอบชื่อหลักสูตร วันเวลา และรายละเอียดกิจกรรมให้ชัดเจน`
)

// NewSchoolMCPServer creates and configures the School CMS MCP Server
func NewSchoolMCPServer() *server.MCPServer {
	s := server.NewMCPServer(
		"School CMS WordPress-like Agent Engine",
		"2.0.0",
		server.WithToolCapabilities(true),
		server.WithResourceCapabilities(true, false),
		server.WithPromptCapabilities(false),
	)

	registerTools(s)
	registerResources(s)

	return s
}

func registerTools(s *server.MCPServer) {
	// ==========================================
	// หมวด 1: Media Library (คลังสื่อ)
	// ==========================================

	// 1. Tool: upload_media_by_url
	s.AddTool(
		mcp.NewTool("upload_media_by_url",
			mcp.WithDescription("ดาวน์โหลดรูปภาพจาก URL ภายนอก (เช่น จาก AI Image Generator หรือ Web) มาบันทึกเก็บในคลังสื่อของโรงเรียนถาวร (ย่อขนาดและแปลงเป็น .webp อัตโนมัติ) และคืนค่า School URL สำหรับนำไปใช้ในหน้าเว็บ"),
			mcp.WithString("source_url", mcp.Required(), mcp.Description("URL ของไฟล์รูปภาพที่ต้องการดูดมาเก็บ")),
			mcp.WithString("alt_text", mcp.Description("คำบรรยายรูปภาพภาษาไทย เพื่อ Accessibility และ SEO")),
			mcp.WithString("agent_name", mcp.Description("ชื่อของ AI Agent ผู้เรียกใช้งาน")),
		),
		handleUploadMedia,
	)

	// 1b. Tool: upload_media_batch
	s.AddTool(
		mcp.NewTool("upload_media_batch",
			mcp.WithDescription("ดาวน์โหลดและอัปโหลดรูปภาพหลายรายการพร้อมกันแบบ Concurrent (5-10 ไฟล์พร้อมกัน ย่อขนาดและแปลงเป็น .webp อัตโนมัติ) ในคำขอเดียว ไม่จำกัดจำนวนภาพต่อโพสต์"),
			mcp.WithArray("items",
				mcp.Required(),
				mcp.Description("รายการรูปภาพที่ต้องการอัปโหลด [{source_url, alt_text}]"),
				mcp.Items(map[string]any{
					"type": "object",
					"properties": map[string]any{
						"source_url": map[string]any{"type": "string", "description": "URL ของไฟล์รูปภาพ"},
						"alt_text":   map[string]any{"type": "string", "description": "คำบรรยายรูปภาพ"},
					},
					"required": []string{"source_url"},
				}),
			),
			mcp.WithString("agent_name", mcp.Description("ชื่อของ AI Agent ผู้เรียกใช้งาน")),
		),
		handleUploadMediaBatch,
	)

	// 1c. Tool: upload_media_base64
	s.AddTool(
		mcp.NewTool("upload_media_base64",
			mcp.WithDescription("อัปโหลดไฟล์รูปภาพหรือเอกสารจากเครื่องโดยตรงแบบ Base64 (รองรับทั้ง raw base64 และ data URI) เพื่อลดปัญหาลิงก์ภายนอกหมดอายุหรือถูกบล็อก"),
			mcp.WithString("filename", mcp.Required(), mcp.Description("ชื่อไฟล์พร้อมนามสกุล เช่น photo.jpg หรือ document.pdf")),
			mcp.WithString("content_base64", mcp.Required(), mcp.Description("เนื้อหาไฟล์ที่เข้ารหัส Base64 (หรือ data:image/...;base64,...)")),
			mcp.WithString("alt_text", mcp.Description("คำบรรยายรูปภาพภาษาไทย")),
			mcp.WithString("agent_name", mcp.Description("ชื่อของ AI Agent ผู้เรียกใช้งาน")),
		),
		handleUploadMediaBase64,
	)

	// 2. Tool: list_media
	s.AddTool(
		mcp.NewTool("list_media",
			mcp.WithDescription("ค้นหาและดูรายการรูปภาพในคลังสื่อ (Media Library) เพื่อนำ URL รูปภาพเดิมกลับมาใช้ซ้ำในข่าว หน้าเพจ หรือแบนเนอร์"),
			mcp.WithNumber("limit", mcp.Description("จำนวนรูปภาพที่ต้องการดึง (ค่าเริ่มต้น 20)")),
		),
		handleListMedia,
	)

	// ==========================================
	// หมวด 2: Pages & Block Layouts (หน้าเพจ & เมนู)
	// ==========================================

	// 3. Tool: create_or_update_page
	s.AddTool(
		mcp.NewTool("create_or_update_page",
			mcp.WithDescription("สร้างหรือปรับปรุงหน้าเนื้อหาถาวรของโรงเรียน (Page) พร้อมจัดวาง Layout ด้วย Block สำเร็จรูป (เช่น Hero, Stats, Feature Grid, FAQ, Person Cards) และสามารถสั่งเอาขึ้น Navbar เมนูด้านบนได้ทันที"),
			mcp.WithString("title", mcp.Required(), mcp.Description("ชื่อหน้าเพจ เช่น หลักสูตรความเป็นเลิศปัญญาประดิษฐ์")),
			mcp.WithString("slug", mcp.Description("URL Slug ภาษาอังกฤษ เช่น ai-robotics (หากไม่ระบุจะถูกสร้างอัตโนมัติจาก Title)")),
			mcp.WithString("layout_type", mcp.Description("ประเภทของเลย์เอาต์ เช่น 'blocks' (แนะนำ) หรือ 'standard'")),
			mcp.WithString("layout_data", mcp.Required(), mcp.Description("JSON Array ของ Block Components ตามสเปกใน Resource school://blocks/catalog")),
			mcp.WithString("content", mcp.Description("เนื้อหาฉบับย่อหรือ Plain text fallback สำหรับการค้นหา")),
			mcp.WithBoolean("publish", mcp.Description("เผยแพร่ทันที (true) หรือบันทึกเป็นฉบับร่าง draft (false)")),
			mcp.WithBoolean("show_in_menu", mcp.Description("นำหน้าเพจนี้ขึ้นแสดงบน Navigation Bar ของเว็บไซต์ทันทีหรือไม่ (true/false)")),
			mcp.WithString("menu_title", mcp.Description("ข้อความสั้นบนปุ่มเมนู Navbar (เช่น 'หลักสูตร AI') หากไม่ระบุจะใช้ Title")),
			mcp.WithNumber("menu_order", mcp.Description("ลำดับการแสดงผลบนเมนู (ตัวเลขน้อยแสดงก่อน)")),
			mcp.WithString("menu_parent", mcp.Description("จัดเป็นเมนูย่อย Dropdown ใต้หมวดหมู่ใด (เช่น 'about' หรือเว้นว่างไว้เพื่อเป็นเมนูหลัก)")),
			mcp.WithString("agent_name", mcp.Description("ชื่อของ AI Agent")),
		),
		handleCreateOrUpdatePage,
	)

	// 4. Tool: get_page
	s.AddTool(
		mcp.NewTool("get_page",
			mcp.WithDescription("ดึงข้อมูลและโค้ดบล็อก (Layout Data) ของหน้าเพจตาม ID หรือ Slug เพื่อนำมาตรวจสอบหรือต่อยอดแก้ไข"),
			mcp.WithString("slug_or_id", mcp.Required(), mcp.Description("Slug หรือ ID ของหน้าเพจ")),
		),
		handleGetPage,
	)

	// 5. Tool: delete_page
	s.AddTool(
		mcp.NewTool("delete_page",
			mcp.WithDescription("ลบหน้าเพจที่ไม่ต้องการออกจากระบบ (ระบบจะปลดออกจาก Navbar อัตโนมัติ)"),
			mcp.WithString("slug_or_id", mcp.Required(), mcp.Description("Slug หรือ ID ของหน้าเพจที่ต้องการลบ")),
		),
		handleDeletePage,
	)

	// 6. Tool: list_pages
	s.AddTool(
		mcp.NewTool("list_pages",
			mcp.WithDescription("ดึงรายการหน้าเพจทั้งหมดของโรงเรียน เพื่อดูโครงสร้าง Slug และสถานะการแสดงผลบน Navbar"),
		),
		handleListPages,
	)

	// ==========================================
	// หมวด 3: Posts & Articles (ข่าวสารและบทความ)
	// ==========================================

	// 7. Tool: create_school_post
	s.AddTool(
		mcp.NewTool("create_school_post",
			mcp.WithDescription("สร้างข่าวสาร ประชาสัมพันธ์ หรือประกาศด่วนของโรงเรียน (รองรับทั้ง Unified Blocks ผ่าน layout_data และ Markdown ผ่าน content พร้อม idempotency_key และ source_url เพื่อป้องกันการสร้างโพสต์ซ้ำอัตโนมัติ)"),
			mcp.WithString("title", mcp.Required(), mcp.Description("หัวข้อข่าว")),
			mcp.WithString("category", mcp.Description("หมวดหมู่ข่าว เช่น 'วิชาการ', 'กิจกรรม', 'ข่าวสาร AI', 'ทั่วไป'")),
			mcp.WithString("summary", mcp.Description("เนื้อหาสรุปย่อ 2-3 บรรทัดสำหรับการแสดงบนการ์ดหน้าแรก")),
			mcp.WithString("layout_type", mcp.Description("ประเภทเลย์เอาต์: 'blocks' (แนะนำ ใช้ร่วมกับ layout_data) หรือ 'standard' (Markdown)")),
			mcp.WithString("layout_data", mcp.Description("JSON Array ของ Block Components ตามสเปกใน Resource school://blocks/catalog (ใช้ได้เหมือนหน้าเพจทุกประการ)")),
			mcp.WithString("content", mcp.Description("เนื้อหาข่าวฉบับเต็ม (Markdown หรือ Plain text fallback สำหรับการค้นหา)")),
			mcp.WithString("image_url", mcp.Description("URL รูปภาพปกข่าว")),
			mcp.WithString("source_url", mcp.Description("URL ต้นทางของข่าว (เช่น ลิงก์ Facebook หรือเว็บไซต์ต้นฉบับ) เพื่อป้องกันโพสต์ซ้ำ")),
			mcp.WithString("idempotency_key", mcp.Description("คีย์อ้างอิงเฉพาะสำหรับป้องกันการสร้างโพสต์ซ้ำเมื่อมีการ Retry")),
			mcp.WithString("author", mcp.Description("ชื่อผู้เขียน (Author Name) เช่น ชื่อครู ฝ่ายงาน หรือผู้เขียนบทความ (หากไม่ระบุจะใช้ชื่อ agent_name)")),
			mcp.WithBoolean("publish", mcp.Description("เผยแพร่ทันที (true) หรือบันทึกเป็น draft (false)")),
			mcp.WithString("agent_name", mcp.Description("ชื่อของ AI Agent")),
		),
		handleCreatePost,
	)

	// 8. Tool: update_school_post
	s.AddTool(
		mcp.NewTool("update_school_post",
			mcp.WithDescription("แก้ไขเนื้อหา ข้อมูล บล็อกเลย์เอาต์ หรือสถานะของข่าวสารเดิมที่มีอยู่ในระบบ"),
			mcp.WithString("id_or_slug", mcp.Required(), mcp.Description("ID หรือ Slug ของข่าวที่ต้องการแก้ไข")),
			mcp.WithString("title", mcp.Description("หัวข้อข่าวใหม่ (หากต้องการเปลี่ยน)")),
			mcp.WithString("category", mcp.Description("หมวดหมู่ข่าวใหม่")),
			mcp.WithString("summary", mcp.Description("ข้อความสรุปย่อใหม่")),
			mcp.WithString("layout_type", mcp.Description("ประเภทเลย์เอาต์ใหม่: 'blocks' หรือ 'standard'")),
			mcp.WithString("layout_data", mcp.Description("JSON Array ของ Block Components ตามสเปกใน Resource school://blocks/catalog")),
			mcp.WithString("content", mcp.Description("เนื้อหาข่าวฉบับเต็มใหม่ (Markdown หรือ fallback text)")),
			mcp.WithString("image_url", mcp.Description("URL รูปภาพปกข่าวใหม่")),
			mcp.WithString("author", mcp.Description("ชื่อผู้เขียนใหม่ (หากต้องการเปลี่ยน)")),
			mcp.WithBoolean("publish", mcp.Description("เปลี่ยนสถานะเป็น published (true) หรือ draft (false)")),
		),
		handleUpdatePost,
	)

	// 9. Tool: get_school_post
	s.AddTool(
		mcp.NewTool("get_school_post",
			mcp.WithDescription("อ่านเนื้อหาฉบับเต็มและสถิติของข่าวตาม ID หรือ Slug เพื่อให้ Agent นำข้อมูลไปวิเคราะห์หรือรีไรท์"),
			mcp.WithString("id_or_slug", mcp.Required(), mcp.Description("ID หรือ Slug ของข่าว")),
		),
		handleGetPost,
	)

	// 10. Tool: delete_school_post
	s.AddTool(
		mcp.NewTool("delete_school_post",
			mcp.WithDescription("ลบข่าวสารออกจากระบบตาม ID หรือ Slug"),
			mcp.WithString("id_or_slug", mcp.Required(), mcp.Description("ID หรือ Slug ของข่าวที่ต้องการลบ")),
		),
		handleDeletePost,
	)

	// 11. Tool: list_recent_posts
	s.AddTool(
		mcp.NewTool("list_recent_posts",
			mcp.WithDescription("ดึงรายการข่าวสารล่าสุดของโรงเรียน เพื่อใช้อ่านเป็น Context ในการเขียนข่าวหรือป้องกันการสร้างข่าวซ้ำ รองรับการแบ่งหน้า (Pagination)"),
			mcp.WithNumber("limit", mcp.Description("จำนวนข่าวที่ต้องการดึง (ค่าเริ่มต้น 10)")),
			mcp.WithNumber("page", mcp.Description("เลขหน้าที่ต้องการดึง (ค่าเริ่มต้น 1)")),
			mcp.WithString("category", mcp.Description("กรองตามหมวดหมู่ (เช่น 'วิชาการ', 'กิจกรรม')")),
		),
		handleListPosts,
	)

	// ==========================================
	// หมวด 4: Homepage & Site Navigation Customizer
	// ==========================================

	// 12. Tool: get_homepage_config
	s.AddTool(
		mcp.NewTool("get_homepage_config",
			mcp.WithDescription("อ่านโครงสร้างและการตั้งค่าหน้าแรก (Hero Banner, ประกาศข่าวด่วน, Sections ที่เปิดใช้งาน, บล็อกพิเศษ)"),
		),
		handleGetHomepageConfig,
	)

	// 13. Tool: update_homepage_config
	s.AddTool(
		mcp.NewTool("update_homepage_config",
			mcp.WithDescription("ปรับแต่งการแสดงผลของหน้าแรก (Site Editor) เช่น เปลี่ยนพาดหัว Hero Banner, ข้อความประกาศด่วน, หรือเปิด/ปิด Section ต่างๆ"),
			mcp.WithString("hero_heading", mcp.Description("พาดหัวใหญ่ใน Hero Banner")),
			mcp.WithString("hero_subheading", mcp.Description("คำขวัญหรือข้อความสนับสนุน")),
			mcp.WithString("hero_badge", mcp.Description("ข้อความป้าย Badge")),
			mcp.WithString("hero_primary_cta", mcp.Description("ข้อความบนปุ่มกดหลัก")),
			mcp.WithString("hero_primary_url", mcp.Description("ลิงก์ปลายทางของปุ่มกดหลัก")),
			mcp.WithString("hero_image_url", mcp.Description("URL ภาพพื้นหลังหรือภาพแบนเนอร์")),
			mcp.WithString("announcement", mcp.Description("ข้อความแถบวิ่งข่าวด่วน (Ticker)")),
			mcp.WithBoolean("show_ticker", mcp.Description("เปิด/ปิดแถบข่าวด่วน")),
			mcp.WithBoolean("show_slider", mcp.Description("เปิด/ปิดสไลด์ข่าวแนะนำ")),
			mcp.WithBoolean("show_eservices", mcp.Description("เปิด/ปิดพอร์ทัลบริการ E-Service")),
			mcp.WithBoolean("show_recent_news", mcp.Description("เปิด/ปิดเซกชันข่าวล่าสุด")),
			mcp.WithString("layout_mode", mcp.Description("โหมดเลย์เอาต์หน้าแรก: 'blocks' (บล็อกอิสระ 100%) หรือ 'legacy'")),
			mcp.WithString("custom_blocks", mcp.Description("JSON Array ของ Block ทั้งหมดที่ต้องการแสดงในหน้าแรก")),
		),
		handleUpdateHomepageConfig,
	)

	// 14. Tool: manage_navigation_menu
	s.AddTool(
		mcp.NewTool("manage_navigation_menu",
			mcp.WithDescription("จัดการเมนูนำทาง (Navigation Bar) ของเว็บไซต์: ตรวจสอบเมนู, เพิ่มหน้าเพจเข้าเมนู, ปลดหน้าเพจออก, ย้ายเมนูไปไว้ใต้ Parent อื่น, หรือรีเซ็ตเมนู"),
			mcp.WithString("action", mcp.Required(), mcp.Description("การกระทำ: 'get' (ดูเมนูปัจจุบัน), 'move_item' (ย้ายเมนู เช่น contact ไปไว้ใต้ about), 'add_page' (เพิ่มเพจเข้าเมนู), 'remove_page' (ปลดเพจออกจากเมนู), 'set_menu' (บันทึกโครงสร้างเมนูแบบ JSON), 'reset' (รีเซ็ตเป็นค่าเริ่มต้น)")),
			mcp.WithString("item_id", mcp.Description("ID หรือ Slug ของเมนูที่ต้องการย้าย เช่น 'contact', 'news'")),
			mcp.WithString("slug", mcp.Description("Slug ของหน้าเพจ (สำหรับ action 'add_page' หรือ 'remove_page')")),
			mcp.WithString("title", mcp.Description("ชื่อปุ่มเมนูที่ต้องการแสดง")),
			mcp.WithString("parent", mcp.Description("ระบุ Parent Dropdown เช่น 'about'")),
			mcp.WithNumber("order", mcp.Description("ลำดับของเมนู")),
			mcp.WithString("menu_json", mcp.Description("JSON Array ของ MenuItem ทั้งหมด (สำหรับ action 'set_menu')")),
		),
		handleManageNavigationMenu,
	)

	// ==========================================
	// หมวด 5: School Identity & Site Settings (อัตลักษณ์ โลโก้ และ Favicon)
	// ==========================================

	// 15. Tool: get_site_settings
	s.AddTool(
		mcp.NewTool("get_site_settings",
			mcp.WithDescription("อ่านการตั้งค่าอัตลักษณ์และข้อมูลหลักของโรงเรียน (ชื่อโรงเรียน, สังกัด, URL โลโก้ school logo, URL Favicon สำหรับแท็บเบราว์เซอร์)"),
		),
		handleGetSiteSettings,
	)

	// 16. Tool: update_site_settings
	s.AddTool(
		mcp.NewTool("update_site_settings",
			mcp.WithDescription("ปรับปรุงการตั้งค่าอัตลักษณ์ ธีมสี ข้อมูลติดต่อ และ SEO ของโรงเรียน"),
			mcp.WithString("logo_url", mcp.Description("URL รูปภาพโลโก้/ตราสัญลักษณ์โรงเรียน (เช่น /images/placeholder-logo.svg หรือ URL ที่อัปโหลดผ่าน upload_media_by_url)")),
			mcp.WithString("favicon_url", mcp.Description("URL รูปภาพ Favicon สำหรับแท็บเบราว์เซอร์ (เช่น /images/placeholder-logo.svg หรือ URL ที่อัปโหลดผ่าน upload_media_by_url)")),
			mcp.WithString("school_name", mcp.Description("ชื่อโรงเรียนภาษาไทย")),
			mcp.WithString("school_name_en", mcp.Description("ชื่อโรงเรียนภาษาอังกฤษ")),
			mcp.WithString("school_short_name", mcp.Description("อักษรย่อโรงเรียน (เช่น ส.ก., ร.ร.ต.)")),
			mcp.WithString("school_subtitle", mcp.Description("ข้อความสังกัดหรือหน่วยงานต้นสังกัด")),
			mcp.WithString("school_subtitle_short", mcp.Description("ข้อความสังกัดแบบสั้นสำหรับแสดงบน Navbar")),
			mcp.WithString("school_motto", mcp.Description("คำขวัญโรงเรียน")),
			mcp.WithString("school_vision", mcp.Description("วิสัยทัศน์โรงเรียน")),
			mcp.WithString("theme_preset", mcp.Description("ชุดสีประจำโรงเรียน (emerald, royal-blue, crimson, purple, amber, sky, rose, indigo, custom)")),
			mcp.WithString("theme_primary_color", mcp.Description("สีหลักแบบ Hex เช่น #059669 (ใช้เมื่อ theme_preset=custom)")),
			mcp.WithString("theme_secondary_color", mcp.Description("สีรองแบบ Hex เช่น #0D9488 (ใช้เมื่อ theme_preset=custom)")),
			mcp.WithString("school_address", mcp.Description("ที่อยู่โรงเรียน")),
			mcp.WithString("school_address_note", mcp.Description("หมายเหตุที่อยู่เพิ่มเติม")),
			mcp.WithString("school_phone", mcp.Description("เบอร์โทรศัพท์")),
			mcp.WithString("school_email", mcp.Description("อีเมลติดต่อ")),
			mcp.WithString("school_website", mcp.Description("เว็บไซต์ทางการ")),
			mcp.WithString("school_office_hours", mcp.Description("เวลาทำการ")),
			mcp.WithString("school_map_query", mcp.Description("คำค้นหาสำหรับ Google Maps Embed")),
			mcp.WithString("school_directions", mcp.Description("คำอธิบายเส้นทางการเดินทาง")),
			mcp.WithString("school_campus_label", mcp.Description("ป้ายพื้นที่โรงเรียน (เช่น Campus 32 ไร่)")),
			mcp.WithString("social_links_json", mcp.Description("JSON Array ของลิงก์โซเชียลมีเดีย")),
			mcp.WithString("e_services_json", mcp.Description("JSON Array ของรายการระบบ E-Service")),
			mcp.WithString("personnel_json", mcp.Description("JSON Object ข้อมูลผู้บริหารและบุคลากร (director, administrators, teachers)")),
			mcp.WithString("school_profile_json", mcp.Description("JSON Object ข้อมูลประวัติและเอกลักษณ์โรงเรียน")),
			mcp.WithString("seo_title", mcp.Description("พาดหัว SEO ประจำเว็บไซต์")),
			mcp.WithString("seo_description", mcp.Description("คำอธิบายเว็บไซต์สำหรับผลการค้นหาบน Search Engine และการแชร์ลิงก์โซเชียล")),
			mcp.WithString("seo_keywords", mcp.Description("คำค้นหาหลัก (Keywords) คั่นด้วยเครื่องหมายจุลภาค")),
			mcp.WithString("og_default_image", mcp.Description("URL รูปภาพเริ่มต้นสำหรับ Open Graph เมื่อแชร์ลิงก์")),
			mcp.WithString("google_site_verification", mcp.Description("รหัสยืนยันตัวตนสำหรับ Google Search Console")),
		),
		handleUpdateSiteSettings,
	)
}

func registerResources(s *server.MCPServer) {
	// Resource 1: school://blocks/catalog
	resBlocks := mcp.NewResource(
		"school://blocks/catalog",
		"School CMS Layout Blocks Catalog",
		mcp.WithResourceDescription("คู่มือระบุโครงสร้าง JSON และ Props ของ Block Components ทั้งหมดสำหรับการจัดหน้าเพจและหน้าแรก"),
		mcp.WithMIMEType("application/json"),
	)
	s.AddResource(resBlocks, func(ctx context.Context, request mcp.ReadResourceRequest) ([]mcp.ResourceContents, error) {
		return []mcp.ResourceContents{
			mcp.TextResourceContents{
				URI:      "school://blocks/catalog",
				MIMEType: "application/json",
				Text:     BlockCatalogJSON,
			},
		}, nil
	})

	// Resource 2: school://guidelines/writing
	resGuidelines := mcp.NewResource(
		"school://guidelines/writing",
		"School Editorial Guidelines",
		mcp.WithResourceDescription("แนวทางการเขียนข่าวและการจัดหน้านโยบายโรงเรียน"),
		mcp.WithMIMEType("text/markdown"),
	)
	s.AddResource(resGuidelines, func(ctx context.Context, request mcp.ReadResourceRequest) ([]mcp.ResourceContents, error) {
		return []mcp.ResourceContents{
			mcp.TextResourceContents{
				URI:      "school://guidelines/writing",
				MIMEType: "text/markdown",
				Text:     WritingGuidelines,
			},
		}, nil
	})

	// Resource 3: school://settings
	resSettings := mcp.NewResource(
		"school://settings",
		"School Identity & Site Settings",
		mcp.WithResourceDescription("การตั้งค่าอัตลักษณ์โรงเรียน เช่น ชื่อโรงเรียน, URL โลโก้, URL Favicon, และสังกัด"),
		mcp.WithMIMEType("application/json"),
	)
	s.AddResource(resSettings, func(ctx context.Context, request mcp.ReadResourceRequest) ([]mcp.ResourceContents, error) {
		settings := handlers.GetSiteSettingsInternalWithContext(ctx)
		b, _ := json.MarshalIndent(settings, "", "  ")
		return []mcp.ResourceContents{
			mcp.TextResourceContents{
				URI:      "school://settings",
				MIMEType: "application/json",
				Text:     string(b),
			},
		}, nil
	})
}

// ==========================================
// Handlers Implementation
// ==========================================

func handleUploadMedia(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	sourceURL, err := request.RequireString("source_url")
	if err != nil {
		return mcp.NewToolResultError("source_url parameter is required"), nil
	}

	altText := request.GetString("alt_text", "ภาพประกอบจาก AI Agent")
	agentName := request.GetString("agent_name", "School AI Assistant")

	media, err := handlers.SaveMediaFromURLWithContext(ctx, sourceURL, altText, agentName)
	if err != nil {
		return mcp.NewToolResultError(fmt.Sprintf("Failed to fetch and store media: %v", err)), nil
	}

	resJSON, _ := json.MarshalIndent(media, "", "  ")
	return mcp.NewToolResultText(fmt.Sprintf("Media uploaded successfully!\nURL: %s\nID: %d\nDetails:\n%s", media.URL, media.ID, string(resJSON))), nil
}

func handleUploadMediaBatch(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	args := request.GetArguments()
	rawItems, ok := args["items"]
	if !ok || rawItems == nil {
		return mcp.NewToolResultError("items parameter is required"), nil
	}

	rawBytes, err := json.Marshal(rawItems)
	if err != nil {
		return mcp.NewToolResultError("invalid items format: " + err.Error()), nil
	}

	var items []models.BatchMediaItem
	if err := json.Unmarshal(rawBytes, &items); err != nil {
		return mcp.NewToolResultError("items must be an array of {source_url, alt_text}: " + err.Error()), nil
	}
	if len(items) == 0 {
		return mcp.NewToolResultError("items array cannot be empty"), nil
	}

	agentName := request.GetString("agent_name", "School AI Assistant")
	results := handlers.SaveMediaBatch(ctx, items, agentName, 6)

	succeeded := 0
	for _, r := range results {
		if r.Success {
			succeeded++
		}
	}

	payload := map[string]any{
		"total":     len(results),
		"succeeded": succeeded,
		"failed":    len(results) - succeeded,
		"results":   results,
	}
	resJSON, _ := json.MarshalIndent(payload, "", "  ")
	return mcp.NewToolResultText(string(resJSON)), nil
}

func handleUploadMediaBase64(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	filename, err := request.RequireString("filename")
	if err != nil {
		return mcp.NewToolResultError("filename parameter is required"), nil
	}
	contentBase64, err := request.RequireString("content_base64")
	if err != nil {
		return mcp.NewToolResultError("content_base64 parameter is required"), nil
	}

	altText := request.GetString("alt_text", "ภาพประกอบจาก AI Agent")
	agentName := request.GetString("agent_name", "School AI Assistant")

	media, err := handlers.SaveMediaFromBase64(ctx, filename, contentBase64, "", altText, agentName)
	if err != nil {
		return mcp.NewToolResultError(fmt.Sprintf("Failed to upload base64 media: %v", err)), nil
	}

	resJSON, _ := json.MarshalIndent(media, "", "  ")
	return mcp.NewToolResultText(fmt.Sprintf("Media uploaded successfully!\nURL: %s\nID: %d\nDetails:\n%s", media.URL, media.ID, string(resJSON))), nil
}

func handleListMedia(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	limit := 20
	if l := request.GetInt("limit", 20); l > 0 && l <= 100 {
		limit = l
	}

	var mediaList []models.Media
	if err := db.FromContext(ctx).Order("created_at DESC").Limit(limit).Find(&mediaList).Error; err != nil {
		return mcp.NewToolResultError("Failed to list media: " + err.Error()), nil
	}

	b, _ := json.MarshalIndent(mediaList, "", "  ")
	return mcp.NewToolResultText(string(b)), nil
}

func handleCreateOrUpdatePage(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	title, err := request.RequireString("title")
	if err != nil {
		return mcp.NewToolResultError("title is required"), nil
	}

	slug := request.GetString("slug", "")
	if slug == "" {
		slug = handlers.GenerateSlug(title)
	}

	layoutType := request.GetString("layout_type", "blocks")
	layoutData := request.GetString("layout_data", "[]")
	content := request.GetString("content", title)
	publish := request.GetBool("publish", false)
	showInMenu := request.GetBool("show_in_menu", false)
	showInBottomNav := request.GetBool("show_in_bottom_nav", false)
	menuIcon := request.GetString("menu_icon", "")
	menuTitle := request.GetString("menu_title", "")
	menuOrder := request.GetInt("menu_order", 0)
	menuParent := request.GetString("menu_parent", "")
	agentName := request.GetString("agent_name", "School AI Architect")

	status := "draft"
	if publish {
		status = "published"
	}

	var existing models.Page
	res := db.FromContext(ctx).Where("slug = ?", slug).First(&existing)
	if res.Error == nil {
		// Update existing
		existing.Title = title
		existing.LayoutType = layoutType
		existing.LayoutData = layoutData
		existing.Content = content
		existing.Status = status
		existing.ShowInMenu = showInMenu
		existing.ShowInBottomNav = showInBottomNav
		if menuIcon != "" {
			existing.MenuIcon = menuIcon
		}
		if menuTitle != "" {
			existing.MenuTitle = menuTitle
		}
		if menuOrder != 0 {
			existing.MenuOrder = menuOrder
		}
		if menuParent != "" {
			existing.MenuParent = menuParent
		}
		existing.CreatedByAgent = true
		existing.AgentName = agentName
		existing.UpdatedAt = time.Now()

		if err := db.FromContext(ctx).Save(&existing).Error; err != nil {
			return mcp.NewToolResultError("Failed to update page: " + err.Error()), nil
		}

		return mcp.NewToolResultText(fmt.Sprintf("Page updated successfully!\nID: %d\nSlug: %s\nStatus: %s\nShowInMenu: %t\nShowInBottomNav: %t\nURL: /page/%s", existing.ID, existing.Slug, existing.Status, existing.ShowInMenu, existing.ShowInBottomNav, existing.Slug)), nil
	}

	// Create new
	page := models.Page{
		Title:           title,
		Slug:            slug,
		LayoutType:      layoutType,
		LayoutData:      layoutData,
		Content:         content,
		Status:          status,
		ShowInMenu:      showInMenu,
		MenuTitle:       menuTitle,
		MenuOrder:       menuOrder,
		MenuParent:      menuParent,
		ShowInBottomNav: showInBottomNav,
		MenuIcon:        menuIcon,
		CreatedByAgent:  true,
		AgentName:       agentName,
	}

	if err := db.FromContext(ctx).Create(&page).Error; err != nil {
		return mcp.NewToolResultError("Failed to create page: " + err.Error()), nil
	}

	return mcp.NewToolResultText(fmt.Sprintf("Page created successfully!\nID: %d\nSlug: %s\nStatus: %s\nShowInMenu: %t\nURL: /page/%s", page.ID, page.Slug, page.Status, page.ShowInMenu, page.Slug)), nil
}

func handleGetPage(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	slugOrID, err := request.RequireString("slug_or_id")
	if err != nil {
		return mcp.NewToolResultError("slug_or_id is required"), nil
	}

	var page models.Page
	var dbErr error
	if id, err := strconv.ParseUint(slugOrID, 10, 64); err == nil {
		dbErr = db.FromContext(ctx).Where("id = ?", id).First(&page).Error
	} else {
		dbErr = db.FromContext(ctx).Where("slug = ?", slugOrID).First(&page).Error
	}

	if dbErr != nil {
		return mcp.NewToolResultError("Page not found: " + dbErr.Error()), nil
	}

	b, _ := json.MarshalIndent(page, "", "  ")
	return mcp.NewToolResultText(string(b)), nil
}

func handleDeletePage(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	slugOrID, err := request.RequireString("slug_or_id")
	if err != nil {
		return mcp.NewToolResultError("slug_or_id is required"), nil
	}

	var res error
	if id, err := strconv.ParseUint(slugOrID, 10, 64); err == nil {
		res = db.FromContext(ctx).Where("id = ?", id).Delete(&models.Page{}).Error
	} else {
		res = db.FromContext(ctx).Where("slug = ?", slugOrID).Delete(&models.Page{}).Error
	}

	if res != nil {
		return mcp.NewToolResultError("Failed to delete page: " + res.Error()), nil
	}

	return mcp.NewToolResultText(fmt.Sprintf("Page '%s' deleted successfully", slugOrID)), nil
}

func handleListPages(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	var pages []models.Page
	if err := db.FromContext(ctx).Order("menu_order ASC, id ASC").Find(&pages).Error; err != nil {
		return mcp.NewToolResultError("Failed to list pages: " + err.Error()), nil
	}

	b, _ := json.MarshalIndent(pages, "", "  ")
	return mcp.NewToolResultText(string(b)), nil
}

func handleCreatePost(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	title, err := request.RequireString("title")
	if err != nil {
		return mcp.NewToolResultError("title is required"), nil
	}

	content := request.GetString("content", "")
	layoutData := request.GetString("layout_data", "")
	layoutType := request.GetString("layout_type", "")
	if strings.TrimSpace(content) == "" && strings.TrimSpace(layoutData) == "" {
		return mcp.NewToolResultError("either content or layout_data is required"), nil
	}
	if layoutType == "" {
		if strings.TrimSpace(layoutData) != "" {
			layoutType = "blocks"
		} else {
			layoutType = "standard"
		}
	}

	author := strings.TrimSpace(request.GetString("author", ""))
	if author == "" {
		if ak := models.AgentKeyFromContext(ctx); ak != nil && strings.TrimSpace(ak.AuthorName) != "" {
			author = strings.TrimSpace(ak.AuthorName)
		}
	}

	req := models.AgentCreatePostRequest{
		Title:          title,
		Category:       request.GetString("category", "ข่าวสาร AI"),
		Summary:        request.GetString("summary", ""),
		LayoutType:     layoutType,
		LayoutData:     layoutData,
		Content:        content,
		ImageURL:       request.GetString("image_url", ""),
		SourceURL:      request.GetString("source_url", ""),
		IdempotencyKey: request.GetString("idempotency_key", ""),
		Author:         author,
		Publish:        request.GetBool("publish", false),
		AgentName:      request.GetString("agent_name", "AI Reporter"),
	}

	post, deduplicated, err := handlers.CreateOrDeduplicateAgentPostWithContext(ctx, req)
	if err != nil {
		return mcp.NewToolResultError("Failed to create post: " + err.Error()), nil
	}

	if deduplicated {
		return mcp.NewToolResultText(fmt.Sprintf("Duplicate post detected (returning existing post).\nID: %d\nSlug: %s\nStatus: %s\nAuthor: %s\nDeduplicated: true", post.ID, post.Slug, post.Status, post.Author)), nil
	}

	return mcp.NewToolResultText(fmt.Sprintf("News post created successfully!\nID: %d\nSlug: %s\nStatus: %s\nAuthor: %s", post.ID, post.Slug, post.Status, post.Author)), nil
}

func handleUpdatePost(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	idOrSlug, err := request.RequireString("id_or_slug")
	if err != nil {
		return mcp.NewToolResultError("id_or_slug is required"), nil
	}

	var post models.Post
	var dbErr error
	if id, err := strconv.ParseUint(idOrSlug, 10, 64); err == nil {
		dbErr = db.FromContext(ctx).Where("id = ?", id).First(&post).Error
	} else {
		dbErr = db.FromContext(ctx).Where("slug = ?", idOrSlug).First(&post).Error
	}

	if dbErr != nil {
		return mcp.NewToolResultError("Post not found: " + dbErr.Error()), nil
	}

	if title := request.GetString("title", ""); title != "" {
		post.Title = title
	}
	if category := request.GetString("category", ""); category != "" {
		post.Category = category
	}
	if summary := request.GetString("summary", ""); summary != "" {
		post.Summary = summary
	}
	if content := request.GetString("content", ""); content != "" {
		post.Content = content
	}
	if layoutData := request.GetString("layout_data", ""); layoutData != "" {
		post.LayoutData = layoutData
		if request.GetString("layout_type", "") == "" {
			post.LayoutType = "blocks"
		}
	}
	if layoutType := request.GetString("layout_type", ""); layoutType != "" {
		post.LayoutType = layoutType
	}
	if img := request.GetString("image_url", ""); img != "" {
		post.ImageURL = img
	}
	if author := strings.TrimSpace(request.GetString("author", "")); author != "" {
		post.Author = author
	}

	// Check if publish boolean was supplied
	if args, ok := request.Params.Arguments.(map[string]any); ok {
		if val, exists := args["publish"]; exists {
			if b, ok := val.(bool); ok {
				if b {
					post.Status = "published"
				} else {
					post.Status = "draft"
				}
			}
		}
	}
	post.UpdatedAt = time.Now()

	if err := db.FromContext(ctx).Save(&post).Error; err != nil {
		return mcp.NewToolResultError("Failed to update post: " + err.Error()), nil
	}

	return mcp.NewToolResultText(fmt.Sprintf("Post updated successfully!\nID: %d\nSlug: %s\nStatus: %s\nAuthor: %s", post.ID, post.Slug, post.Status, post.Author)), nil
}

func handleGetPost(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	idOrSlug, err := request.RequireString("id_or_slug")
	if err != nil {
		return mcp.NewToolResultError("id_or_slug is required"), nil
	}

	var post models.Post
	var dbErr error
	if id, err := strconv.ParseUint(idOrSlug, 10, 64); err == nil {
		dbErr = db.FromContext(ctx).Where("id = ?", id).First(&post).Error
	} else {
		dbErr = db.FromContext(ctx).Where("slug = ?", idOrSlug).First(&post).Error
	}

	if dbErr != nil {
		return mcp.NewToolResultError("Post not found: " + dbErr.Error()), nil
	}

	b, _ := json.MarshalIndent(post, "", "  ")
	return mcp.NewToolResultText(string(b)), nil
}

func handleDeletePost(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	idOrSlug, err := request.RequireString("id_or_slug")
	if err != nil {
		return mcp.NewToolResultError("id_or_slug is required"), nil
	}

	var res error
	if id, err := strconv.ParseUint(idOrSlug, 10, 64); err == nil {
		res = db.FromContext(ctx).Where("id = ?", id).Delete(&models.Post{}).Error
	} else {
		res = db.FromContext(ctx).Where("slug = ?", idOrSlug).Delete(&models.Post{}).Error
	}

	if res != nil {
		return mcp.NewToolResultError("Failed to delete post: " + res.Error()), nil
	}

	return mcp.NewToolResultText(fmt.Sprintf("Post '%s' deleted successfully", idOrSlug)), nil
}

func handleListPosts(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	limit := 10
	if l := request.GetInt("limit", 10); l > 0 && l <= 50 {
		limit = l
	}
	page := 1
	if p := request.GetInt("page", 1); p > 0 {
		page = p
	}
	category := request.GetString("category", "")

	query := db.FromContext(ctx).Model(&models.Post{}).Order("created_at DESC")
	if category != "" && category != "ทั้งหมด" {
		query = query.Where("category = ?", category)
	}

	offset := (page - 1) * limit
	var posts []models.Post
	if err := query.Offset(offset).Limit(limit).Find(&posts).Error; err != nil {
		return mcp.NewToolResultError("Failed to list posts: " + err.Error()), nil
	}

	b, _ := json.MarshalIndent(posts, "", "  ")
	return mcp.NewToolResultText(string(b)), nil
}

func handleGetHomepageConfig(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	cfg := handlers.GetHomepageConfigInternalWithContext(ctx)
	b, _ := json.MarshalIndent(cfg, "", "  ")
	return mcp.NewToolResultText(string(b)), nil
}

func handleUpdateHomepageConfig(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	cfg := handlers.GetHomepageConfigInternalWithContext(ctx)

	if h := request.GetString("hero_heading", ""); h != "" {
		cfg.Hero.Heading = h
	}
	if s := request.GetString("hero_subheading", ""); s != "" {
		cfg.Hero.Subheading = s
	}
	if b := request.GetString("hero_badge", ""); b != "" {
		cfg.Hero.Badge = b
	}
	if cta := request.GetString("hero_primary_cta", ""); cta != "" {
		cfg.Hero.PrimaryCTA = cta
	}
	if url := request.GetString("hero_primary_url", ""); url != "" {
		cfg.Hero.PrimaryURL = url
	}
	if img := request.GetString("hero_image_url", ""); img != "" {
		cfg.Hero.ImageURL = img
	}
	if a := request.GetString("announcement", ""); a != "" {
		cfg.Announcement = a
	}
	args, _ := request.Params.Arguments.(map[string]any)
	if args != nil {
		if val, ok := args["show_ticker"]; ok {
			if b, ok := val.(bool); ok {
				cfg.ShowTicker = b
			}
		}
		if val, ok := args["show_slider"]; ok {
			if b, ok := val.(bool); ok {
				cfg.ShowSlider = b
			}
		}
		if val, ok := args["show_eservices"]; ok {
			if b, ok := val.(bool); ok {
				cfg.ShowEServices = b
			}
		}
		if val, ok := args["show_recent_news"]; ok {
			if b, ok := val.(bool); ok {
				cfg.ShowRecentNews = b
			}
		}
	}
	explicitLayoutMode := request.GetString("layout_mode", "")
	if explicitLayoutMode == "blocks" || explicitLayoutMode == "legacy" {
		cfg.LayoutMode = explicitLayoutMode
	}
	if cb := request.GetString("custom_blocks", ""); cb != "" {
		var parsed []any
		if err := json.Unmarshal([]byte(cb), &parsed); err != nil {
			return mcp.NewToolResultError("Invalid custom_blocks JSON array: " + err.Error()), nil
		}
		cfg.CustomBlocks = cb
		if len(parsed) > 0 && explicitLayoutMode != "legacy" {
			cfg.LayoutMode = "blocks"
		}
	}

	if err := handlers.SaveHomepageConfigInternalWithContext(ctx, cfg); err != nil {
		return mcp.NewToolResultError("Failed to save homepage config: " + err.Error()), nil
	}

	resJSON, _ := json.MarshalIndent(cfg, "", "  ")
	return mcp.NewToolResultText("Homepage configuration updated successfully!\n" + string(resJSON)), nil
}

func handleManageNavigationMenu(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	action, err := request.RequireString("action")
	if err != nil {
		return mcp.NewToolResultError("action is required ('get', 'move_item', 'add_page', 'remove_page', 'set_menu', 'reset')"), nil
	}

	switch strings.ToLower(action) {
	case "reset":
		_ = db.FromContext(ctx).Where("key = ?", "nav_menu").Delete(&models.Setting{})
		return mcp.NewToolResultText("Navigation menu has been reset to dynamic defaults."), nil

	case "move_item":
		itemID := request.GetString("item_id", "")
		if itemID == "" {
			itemID = request.GetString("slug", "")
		}
		if itemID == "" {
			return mcp.NewToolResultError("item_id (or slug) is required for move_item (e.g. 'contact')"), nil
		}
		parentID := request.GetString("parent", "")
		if parentID == "" {
			return mcp.NewToolResultError("parent is required for move_item (e.g. 'about')"), nil
		}

		currentMenu := handlers.GetNavigationMenuInternalWithContext(ctx)
		var targetItem *models.MenuItem
		var newTopMenu []models.MenuItem

		// 1. Find and remove target item from top-level or any child
		for _, item := range currentMenu {
			if strings.EqualFold(item.ID, itemID) || strings.EqualFold(item.Path, itemID) {
				cp := item
				targetItem = &cp
				continue
			}
			// Also check if it's currently inside a child and needs moving
			var keptChildren []models.MenuItem
			for _, child := range item.Children {
				if strings.EqualFold(child.ID, itemID) || strings.EqualFold(child.Path, itemID) || (itemID == "contact" && child.Path == "contact") {
					cp := child
					targetItem = &cp
					continue
				}
				keptChildren = append(keptChildren, child)
			}
			item.Children = keptChildren
			newTopMenu = append(newTopMenu, item)
		}

		if targetItem == nil {
			return mcp.NewToolResultError(fmt.Sprintf("Item '%s' not found in navigation menu", itemID)), nil
		}

		// 2. Attach targetItem into parent
		parentFound := false
		for i := range newTopMenu {
			if strings.EqualFold(newTopMenu[i].ID, parentID) || strings.EqualFold(newTopMenu[i].Path, parentID) {
				targetItem.Order = len(newTopMenu[i].Children) + 1
				if customOrder := request.GetInt("order", 0); customOrder != 0 {
					targetItem.Order = customOrder
				}
				if title := request.GetString("title", ""); title != "" {
					targetItem.Title = title
				}
				newTopMenu[i].Children = append(newTopMenu[i].Children, *targetItem)
				parentFound = true
				break
			}
		}

		if !parentFound {
			return mcp.NewToolResultError(fmt.Sprintf("Parent '%s' not found in navigation menu", parentID)), nil
		}

		if err := handlers.SaveNavigationMenuInternalWithContext(ctx, newTopMenu); err != nil {
			return mcp.NewToolResultError("Failed to save updated menu: " + err.Error()), nil
		}

		b, _ := json.MarshalIndent(newTopMenu, "", "  ")
		return mcp.NewToolResultText(fmt.Sprintf("Successfully moved '%s' under '%s'!\n\nUpdated Navigation Menu:\n%s", targetItem.Title, parentID, string(b))), nil

	case "set_menu":
		menuJSON, err := request.RequireString("menu_json")
		if err != nil {
			return mcp.NewToolResultError("menu_json is required for set_menu"), nil
		}
		var items []models.MenuItem
		if err := json.Unmarshal([]byte(menuJSON), &items); err != nil {
			return mcp.NewToolResultError("Invalid menu_json: " + err.Error()), nil
		}
		if err := handlers.SaveNavigationMenuInternalWithContext(ctx, items); err != nil {
			return mcp.NewToolResultError("Failed to save menu: " + err.Error()), nil
		}
		return mcp.NewToolResultText("Navigation menu set successfully!"), nil

	case "add_page":
		slug, err := request.RequireString("slug")
		if err != nil {
			return mcp.NewToolResultError("slug is required for add_page"), nil
		}

		var page models.Page
		if err := db.FromContext(ctx).Where("slug = ?", slug).First(&page).Error; err != nil {
			return mcp.NewToolResultError("Page with slug '" + slug + "' not found"), nil
		}

		page.ShowInMenu = true
		if title := request.GetString("title", ""); title != "" {
			page.MenuTitle = title
		}
		if parent := request.GetString("parent", ""); parent != "" {
			page.MenuParent = parent
		}
		if order := request.GetInt("order", 0); order != 0 {
			page.MenuOrder = order
		}
		if err := db.FromContext(ctx).Save(&page).Error; err != nil {
			return mcp.NewToolResultError("Failed to update page menu flag: " + err.Error()), nil
		}

		return mcp.NewToolResultText(fmt.Sprintf("Page '%s' (%s) added to navigation menu successfully!", page.Title, page.Slug)), nil

	case "remove_page":
		slug, err := request.RequireString("slug")
		if err != nil {
			return mcp.NewToolResultError("slug is required for remove_page"), nil
		}

		res := db.FromContext(ctx).Model(&models.Page{}).Where("slug = ?", slug).Update("show_in_menu", false)
		if res.Error != nil {
			return mcp.NewToolResultError("Failed to remove page from menu: " + res.Error.Error()), nil
		}

		return mcp.NewToolResultText(fmt.Sprintf("Page '%s' removed from navigation menu.", slug)), nil

	case "get":
		fallthrough
	default:
		menu := handlers.GetNavigationMenuInternalWithContext(ctx)
		b, _ := json.MarshalIndent(menu, "", "  ")
		return mcp.NewToolResultText(string(b)), nil
	}
}

func handleGetSiteSettings(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	settings := handlers.GetSiteSettingsInternalWithContext(ctx)
	resJSON, err := json.MarshalIndent(settings, "", "  ")
	if err != nil {
		return mcp.NewToolResultError("Failed to encode settings: " + err.Error()), nil
	}
	return mcp.NewToolResultText(string(resJSON)), nil
}

func handleUpdateSiteSettings(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
	req := models.UpdateSiteSettingsRequest{}
	args := request.GetArguments()
	if args != nil {
		setStr := func(key string, target **string) {
			if val, ok := args[key]; ok {
				if s, ok := val.(string); ok {
					v := strings.TrimSpace(s)
					*target = &v
				}
			}
		}
		setNonEmptyStr := func(key string, target **string) {
			if val, ok := args[key]; ok {
				if s, ok := val.(string); ok && strings.TrimSpace(s) != "" {
					v := strings.TrimSpace(s)
					*target = &v
				}
			}
		}

		setNonEmptyStr("school_name", &req.SchoolName)
		setNonEmptyStr("school_name_en", &req.SchoolNameEn)
		setStr("school_short_name", &req.SchoolShortName)
		setNonEmptyStr("school_subtitle", &req.SchoolSubtitle)
		setStr("school_subtitle_short", &req.SchoolSubtitleShort)
		setStr("school_motto", &req.SchoolMotto)
		setStr("school_vision", &req.SchoolVision)
		setNonEmptyStr("logo_url", &req.LogoURL)
		setNonEmptyStr("favicon_url", &req.FaviconURL)
		setNonEmptyStr("theme_preset", &req.ThemePreset)
		setNonEmptyStr("theme_primary_color", &req.ThemePrimaryColor)
		setNonEmptyStr("theme_secondary_color", &req.ThemeSecondaryColor)
		setStr("school_address", &req.SchoolAddress)
		setStr("school_address_note", &req.SchoolAddressNote)
		setStr("school_phone", &req.SchoolPhone)
		setStr("school_email", &req.SchoolEmail)
		setStr("school_website", &req.SchoolWebsite)
		setStr("school_office_hours", &req.SchoolOfficeHours)
		setStr("school_map_query", &req.SchoolMapQuery)
		setStr("school_directions", &req.SchoolDirections)
		setStr("school_campus_label", &req.SchoolCampusLabel)
		setStr("social_links_json", &req.SocialLinksJSON)
		setStr("e_services_json", &req.EServicesJSON)
		setStr("personnel_json", &req.PersonnelJSON)
		setStr("school_profile_json", &req.SchoolProfileJSON)
		setNonEmptyStr("seo_title", &req.SeoTitle)
		setNonEmptyStr("seo_description", &req.SeoDescription)
		setNonEmptyStr("seo_keywords", &req.SeoKeywords)
		setNonEmptyStr("og_default_image", &req.OgDefaultImage)
		setStr("google_site_verification", &req.GoogleSiteVerification)
	}

	updated, err := handlers.SaveSiteSettingsInternalWithContext(ctx, req)
	if err != nil {
		return mcp.NewToolResultError("Failed to update site settings: " + err.Error()), nil
	}

	resJSON, _ := json.MarshalIndent(updated, "", "  ")
	return mcp.NewToolResultText("School identity & site settings updated successfully!\n" + string(resJSON)), nil
}
