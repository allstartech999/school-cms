# 🏫 School CMS

ระบบเว็บไซต์และ CMS สำหรับโรงเรียนแบบ **Self-Hosted / Zero-Config** — รันจบใน **Single Binary** เดียว (Go 1.26 + React 19 + `//go:embed`) ไม่ต้องมี `.env` ก็เปิดใช้งานได้ทันที พร้อมหน้าตั้งค่าครั้งแรก (`/setup`), ระบบธีมสีประจำโรงเรียน, สำรองข้อมูล JSON และ MCP Server สำหรับ AI Agent

> 📖 คู่มือการติดตั้งและดูแลรักษาฉบับเต็ม: [docs/SELF_HOSTING_TH.md](docs/SELF_HOSTING_TH.md)

---

## ⚡ เริ่มต้นใช้งาน (Quick Start)

เมื่อเปิดเว็บครั้งแรก ระบบจะสร้างฐานข้อมูล **SQLite** ที่ `./data/school-cms.db`, สุ่ม `JWT_SECRET` เก็บไว้ให้อัตโนมัติ และพาไปหน้า **Setup Wizard (`/setup`)**

### 1. Linux Server (แนะนำ — ไม่ต้องใช้ `.env`)

#### รันไฟล์ Binary ตรง ๆ
```bash
# ดาวน์โหลดให้ตรงกับสถาปัตยกรรม (amd64 หรือ arm64) จากหน้า GitHub Releases
chmod +x school-cms-linux-amd64
./school-cms-linux-amd64
```
ระบบเปิดที่ `http://localhost:8080` (ถ้าพอร์ต `8080` ไม่ว่างและไม่ได้ตั้ง `PORT` จะขยับไปพอร์ตถัดไปให้อัตโนมัติ) จากนั้นสามารถทำ Reverse Proxy (Caddy / Nginx / Cloudflare Tunnel) ชี้มาที่พอร์ตนี้ได้เลย

<details>
<summary>ตัวอย่าง <code>systemd</code> service (ให้รันอัตโนมัติและรองรับ Self-Update)</summary>

```ini
# /etc/systemd/system/school-cms.service
[Unit]
Description=School CMS
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/school-cms
ExecStart=/opt/school-cms/school-cms-linux-amd64 --no-open
Environment=PORT=8080
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```
</details>

<details>
<summary>ตัวอย่าง Reverse Proxy (Caddy / Nginx)</summary>

**Caddy**
```caddyfile
school.example.ac.th {
    reverse_proxy 127.0.0.1:8080
}
```

**Nginx**
```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```
</details>

#### หรือรันด้วย Docker (SQLite)
```bash
git clone https://github.com/allstartech999/school-cms.git
cd school-cms
docker compose -f docker-compose.sqlite.yml up -d --build
```

---

### 2. ทดลองใช้ / รันบน Desktop (Windows / macOS / Ubuntu)

ดาวน์โหลดแพ็กเกจจากหน้า **GitHub Releases** — แตกไฟล์แล้วเปิดใช้งานได้ทันที (เปิดเบราว์เซอร์ให้อัตโนมัติ):

| ระบบ | ไฟล์ที่แนะนำ | วิธีเปิด |
| :--- | :--- | :--- |
| **Windows** | `SchoolCMS-windows-amd64.zip` | แตกไฟล์แล้วดับเบิลคลิก `เริ่มใช้งาน.bat` หรือ `school-cms.exe` |
| **macOS (Apple Silicon)** | `SchoolCMS-darwin-arm64.zip` | แตกไฟล์แล้วเปิด `SchoolCMS.app` |
| **macOS (Intel)** | `SchoolCMS-darwin-amd64.zip` | แตกไฟล์แล้วเปิด `SchoolCMS.app` |
| **Ubuntu / Linux Desktop** | `SchoolCMS-linux-amd64.tar.gz` | แตกไฟล์แล้วรัน `./school-cms` หรือ `./install-desktop.sh` |

> macOS: หากขึ้นแจ้งเตือนความปลอดภัยครั้งแรก (ยังไม่ได้ code-sign) ให้รัน `xattr -dr com.apple.quarantine SchoolCMS.app`  
> Flag เสริม: `--no-open` (ไม่เปิดเบราว์เซอร์อัตโนมัติ) · `--open` (บังคับเปิดเบราว์เซอร์)

---

### 3. Production ด้วย PostgreSQL (ตัวเลือก)
```bash
cp .env.example .env   # แก้ DB_PASSWORD และ JWT_SECRET
docker compose -f docker-compose.postgres.yml up -d --build

# เปิด HTTPS อัตโนมัติด้วย Caddy
cp Caddyfile.example Caddyfile   # แก้เป็นโดเมนของโรงเรียน
docker compose -f docker-compose.postgres.yml --profile https up -d --build
```

### 4. โหมดพัฒนา (Development)
```bash
# Terminal 1 — Backend (Go + Air hot reload)
air

# Terminal 2 — Frontend (Vite dev server)
cd frontend && npm install && npm run dev
```

---

## ⚙️ การตั้งค่า (`.env` เป็นตัวเลือกทั้งหมด)

ค่าส่วนใหญ่ (ชื่อโรงเรียน, โลโก้, ธีมสี, บุคลากร, E-Service, SEO, Google Drive / R2 / S3, Agent Key) **ตั้งค่าทีหลังผ่านหน้าแอดมินได้เลย**  
หากต้องการปรับค่าระดับระบบ ให้สร้างไฟล์ `.env` วางข้างไฟล์โปรแกรมแล้วรีสตาร์ต:

| ตัวแปร | ค่าเริ่มต้น | ใช้ทำอะไร |
| :--- | :--- | :--- |
| `PORT` | `8080` | กำหนดพอร์ต (ถ้าไม่ตั้งและชน จะ fallback ไป `8081–8099`) |
| `APP_ENV` | `production` (release) | โหมดการทำงาน (`production` / `development`) |
| `SITE_URL` | — | โดเมนหลักสำหรับ SEO, `sitemap.xml`, `robots.txt` |
| `DB_DRIVER` / `DATABASE_URL` | `sqlite` | เปลี่ยนเป็น `postgres` หากไม่ใช้ SQLite |
| `SQLITE_PATH` | `./data/school-cms.db` | ตำแหน่งไฟล์ SQLite |
| `JWT_SECRET` | สุ่มและเก็บใน DB | กำหนด secret สำหรับ JWT เอง |
| `DISABLE_SELF_UPDATE` | `false` | ปิดระบบอัปเดตในหน้าแอดมิน |

ดูรายการตัวอย่างครบชุดได้ที่ [.env.example](.env.example)

---

## ✨ ความสามารถหลัก

- **First-Run Setup Wizard (`/setup`):** ตั้งชื่อโรงเรียน โลโก้ สีประจำโรงเรียน และสร้าง Super Admin ใน 4 ขั้นตอน (ไม่มีรหัสผ่าน default)
- **Theme & UI Manager:** ชุดสี 8 แบบ + Custom Hex, จัดการข่าวสาร หน้าเพจ เมนู E-Service และทำเนียบบุคลากรผ่าน UI ทั้งหมด
- **Media & Extensions:** ย่อ/แปลงรูปเป็น WebP อัตโนมัติ รองรับ Local Disk, Cloudflare R2, S3, Google Drive OAuth, ตัวนับผู้เข้าชม และป้ายประกาศ
- **Backup & Self-Update:** ส่งออก/นำเข้าข้อมูล `.json` (ตัด secrets ออกอัตโนมัติ) และอัปเดตระบบจากหน้าแอดมิน
- **AI Agent & MCP:** รองรับ REST API (`/api/v1/agent/*`) และ MCP (`/mcp`, `/mcp/sse`, `--mcp-stdio`)

---

## 📡 สรุป API หลัก

| กลุ่ม | Endpoint |
| :--- | :--- |
| **Setup** | `GET /api/v1/setup/status`, `POST /api/v1/setup/upload-logo`, `POST /api/v1/setup/complete` |
| **Public** | `GET /api/v1/settings`, `/posts`, `/pages`, `/categories`, `/homepage`, `/menu`, `/media`, `/images`, `/uploads/{path}` |
| **Admin** (`Authorization: Bearer` / `X-Admin-Token`) | `/api/v1/admin/login`, `/verify`, `/change-password`, `/backup/export`, `/backup/import`, CRUD `/posts`, `/pages`, `/categories`, `/media/upload`, `/users`, `/agent-keys`, `/extensions` |
| **AI Agent & MCP** (`X-Agent-Key`) | `/api/v1/agent/posts`, `/pages`, `/media/fetch\|batch\|upload`, `/mcp`, `/mcp/sse`, `--mcp-stdio` |

---

## 📄 ใบอนุญาต (License)
MIT License © 2026 School CMS Project
