# 🏫 School CMS (White-Label Self-Hosted School Website + AI Agent)

ระบบเว็บไซต์และ CMS สำหรับสถานศึกษาแบบ **White-Label Self-Hosted** ที่โรงเรียนใดก็สามารถนำไปติดตั้งและใช้งานได้เองทันที ขับเคลื่อนด้วย **Go 1.26 Single Binary (`//go:embed`)**, **SQLite / PostgreSQL 16 (GORM)** และ **React 19 (Vite + Tailwind CSS v4)** พร้อม **First-Run Setup Wizard (`/setup`)**, **ระบบเปลี่ยนสีประจำโรงเรียน**, **ตัวจัดการข้อมูลโรงเรียนแบบ UI** และ **MCP Server สำหรับ AI Agent**

> 📖 คู่มือการติดตั้งและดูแลรักษาฉบับภาษาไทย: [docs/SELF_HOSTING_TH.md](docs/SELF_HOSTING_TH.md)

---

## ✨ คุณสมบัติเด่น (Key Features)

- **White-Label พร้อมติดตั้งทันที (First-Run Setup Wizard `/setup`):**
  - เปิดเว็บครั้งแรกจะพาเข้าวิซาร์ด 4 ขั้นตอน: สร้างบัญชี Super Admin (ไม่ใช้ `admin123`) → กรอกข้อมูลโรงเรียนและอัปโหลดโลโก้ → เลือกสีประจำโรงเรียนพร้อม Live Preview → กรอกข้อมูลติดต่อและเลือกว่าจะสร้างข้อมูลตัวอย่างหรือไม่
- **ระบบสีประจำโรงเรียน (School Theme Engine):**
  - ชุดสีมาตรฐาน 8 แบบ (`emerald`, `royal-blue`, `crimson`, `purple`, `amber`, `sky`, `rose`, `indigo`) และ `custom` Hex color พร้อม SSR CSS injection ป้องกันหน้าจอกระพริบ (FOUC)
- **ตัวจัดการข้อมูลโรงเรียนแบบ UI (ไม่ต้องแก้โค้ดหรือ JSON):**
  - จัดการระบบ **E-Service** (พร้อมแม่แบบ สพฐ. SGS/DMC/ITA), **โครงสร้างและทำเนียบบุคลากร**, **ประวัติความเป็นมา วิสัยทัศน์ พันธกิจ เอกลักษณ์ และโซเชียลมีเดีย**
  - รองรับการอัปโหลดรูปภาพตรงและเลือกจากคลังสื่อได้ทุกฟอร์ม
- **รองรับ 2 โหมดฐานข้อมูล (SQLite & PostgreSQL):**
  - **SQLite (ค่าเริ่มต้น):** รันจบใน 1 Container หรือ 1 Binary เก็บไฟล์ที่ `./data/school-cms.db` (เปิด WAL mode อัตโนมัติ)
  - **PostgreSQL 16:** พร้อม `docker-compose.postgres.yml` และ Caddy Auto-HTTPS profile
- **สำรองและนำเข้าข้อมูล (JSON Backup Export/Import):**
  - ดาวน์โหลดไฟล์ `.json` (การตั้งค่า, ธีม, บุคลากร, E-Service, หน้าเพจ, ข่าวสาร) และนำเข้าแบบ `merge` หรือ `replace` ได้จากหน้าแอดมิน (ตัดรหัสผ่าน, `jwt_secret` และ API Keys ออกอัตโนมัติ)
- **Auto-Persisted `JWT_SECRET`:**
  - หากไม่กำหนด `JWT_SECRET` ใน `.env` ระบบจะสุ่มคีย์ปลอดภัยและเก็บไว้ในฐานข้อมูลอัตโนมัติ รีสตาร์ตเครื่องแล้วเซสชันไม่หลุด
- **AI Agent-Ready & MCP Server:**
  - รองรับ REST API (`/api/v1/agent/*`) และ MCP (Streamable HTTP `/mcp`, Legacy SSE `/mcp/sse`, และ `--mcp-stdio`)
- **Plugins & Storage Extensions:**
  - รองรับ Local Disk, Cloudflare R2, Amazon S3, Google Drive OAuth, ตัวนับผู้เข้าชม, ป้ายประกาศ, ริบบิ้น และแถบลิงก์หน่วยงาน

---

## 🚀 ติดตั้งด่วน (Quick Start)

### แบบที่ 1: SQLite (1 Container — ง่ายที่สุด)
```bash
git clone https://github.com/allstartech999/school-cms.git
cd school-cms
docker compose -f docker-compose.sqlite.yml up -d --build
```
เปิดเบราว์เซอร์ไปที่ `http://localhost:8080` เพื่อเริ่ม **Setup Wizard (`/setup`)**

### แบบที่ 2: PostgreSQL 16 (+ ตัวเลือก Auto-HTTPS ด้วย Caddy)
```bash
cp .env.example .env   # แก้ DB_PASSWORD และ JWT_SECRET
docker compose -f docker-compose.postgres.yml up -d --build

# หรือเปิด HTTPS อัตโนมัติด้วย Caddy:
cp Caddyfile.example Caddyfile   # แก้เป็นโดเมนของโรงเรียน
docker compose -f docker-compose.postgres.yml --profile https up -d --build
```

### แบบที่ 3: โหมดพัฒนา (Development Mode)
```bash
# Terminal 1 — Backend (Go + Air hot reload)
air

# Terminal 2 — Frontend (Vite dev server)
cd frontend && npm install && npm run dev
```

---

## 📡 API หลัก

### Setup & Public APIs
- `GET /api/v1/setup/status` — สถานะการตั้งค่าเริ่มต้น
- `POST /api/v1/setup/upload-logo` — อัปโหลดโลโก้ (เปิดเฉพาะก่อนตั้งค่าเสร็จ)
- `POST /api/v1/setup/complete` — บันทึกการตั้งค่าเริ่มต้นและสร้าง Super Admin
- `GET /api/v1/settings` / `PUT /api/v1/settings` — ข้อมูลอัตลักษณ์ ธีมสี การติดต่อ SEO และ JSON data
- `GET /api/v1/posts`, `/api/v1/pages`, `/api/v1/categories`, `/api/v1/homepage`, `/api/v1/menu`, `/api/v1/media`
- `GET /api/v1/images` และ `GET /uploads/{path}?w=...&q=...` — On-demand Image Optimizer (WebP)

### Admin APIs (`X-Admin-Token` / `Authorization: Bearer`)
- `POST /api/v1/admin/login`, `POST /api/v1/admin/verify`, `POST /api/v1/admin/change-password`
- `GET /api/v1/admin/backup/export` — ส่งออกไฟล์สำรอง `.json` (Admin only, ไม่รวม secrets)
- `POST /api/v1/admin/backup/import?mode=merge|replace` — นำเข้าไฟล์สำรอง `.json` (Admin only)
- CRUD: `/api/v1/posts`, `/api/v1/pages`, `/api/v1/categories`, `/api/v1/media/upload`, `/api/v1/users`, `/api/v1/agent-keys`, `/api/v1/extensions`

### AI Agent & MCP (`X-Agent-Key`)
- REST: `GET/POST /api/v1/agent/posts`, `GET/POST /api/v1/agent/pages`, `POST /api/v1/agent/media/fetch|batch|upload`
- MCP: `/mcp` (Streamable HTTP), `/mcp/sse` (legacy SSE), หรือ `./school-cms --mcp-stdio`

---

## 📄 ใบอนุญาต (License)
MIT License © 2026 School CMS Project
