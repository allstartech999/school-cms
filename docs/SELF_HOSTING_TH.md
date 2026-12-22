# คู่มือการติดตั้งและดูแลรักษา School CMS (Self-Hosted)

คู่มือนี้อธิบายวิธีติดตั้ง **School CMS** สำหรับโรงเรียนหรือสถานศึกษาที่ต้องการนำระบบไปรันบนเซิร์ฟเวอร์หรือ VPS ของตนเอง

---

## วิธีที่ 1: ติดตั้งแบบง่ายที่สุดด้วย SQLite (1 Container)

เหมาะสำหรับโรงเรียนขนาดเล็ก–กลาง หรือต้องการทดลองใช้งานทันทีโดยไม่ต้องตั้งค่า PostgreSQL แยก

```bash
git clone https://github.com/allstartech999/school-cms.git
cd school-cms
docker compose -f docker-compose.sqlite.yml up -d --build
```

- เปิดเบราว์เซอร์ไปที่ `http://<IP-หรือ-โดเมน>:8080`
- ระบบจะพาเข้าสู่หน้า **Setup Wizard (`/setup`)** อัตโนมัติ
- ข้อมูลทั้งหมดจะถูกเก็บไว้ในโฟลเดอร์:
  - `./data/school-cms.db` — ฐานข้อมูล SQLite (เปิดโหมด WAL อัตโนมัติ)
  - `./uploads/` — ไฟล์รูปภาพและเอกสารที่อัปโหลด

> สามารถเปลี่ยนพอร์ตได้ด้วยการกำหนด `APP_PORT=8000 docker compose -f docker-compose.sqlite.yml up -d`

---

## วิธีที่ 2: ติดตั้งแบบ Production ด้วย PostgreSQL 16 + HTTPS อัตโนมัติ

เหมาะสำหรับโรงเรียนขนาดใหญ่หรือระบบที่รองรับผู้เข้าชมพร้อมกันจำนวนมาก

1. คัดลอกไฟล์ตั้งค่าและกำหนดรหัสผ่านที่ปลอดภัย:
   ```bash
   cp .env.example .env
   ```
   แก้ไขค่าใน `.env` อย่างน้อย 2 ค่า:
   ```env
   DB_PASSWORD=รหัสผ่านฐานข้อมูลที่คาดเดายาก
   JWT_SECRET=ข้อความสุ่มยาวอย่างน้อย32ตัวอักษร
   ```
2. **รันเฉพาะ HTTP (กรณีมี Nginx/Cloudflare Tunnel อยู่แล้ว):**
   ```bash
   docker compose -f docker-compose.postgres.yml up -d --build
   ```
3. **หรือเปิด HTTPS อัตโนมัติด้วย Caddy (Let's Encrypt SSL):**
   - ชี้ DNS `A Record` ของโดเมนโรงเรียนมาที่ IP ของเซิร์ฟเวอร์
   - คัดลอกและแก้ชื่อโดเมนใน `Caddyfile`:
     ```bash
     cp Caddyfile.example Caddyfile
     nano Caddyfile
     ```
   - สั่งรันพร้อม profile `https`:
     ```bash
     docker compose -f docker-compose.postgres.yml --profile https up -d --build
     ```

---

## วิธีที่ 3: ติดตั้งแบบ Single Binary (ไม่ต้องใช้ Docker)

```bash
# 1. คอมไพล์ Frontend
cd frontend
npm ci
npm run build
cd ..

# 2. คอมไพล์ Go Binary (ต้องมี gcc และ libwebp-dev)
CGO_ENABLED=1 go build -ldflags="-s -w" -o school-cms .

# 3. รันทันที (ค่าเริ่มต้นจะใช้ SQLite ที่ ./data/school-cms.db)
./school-cms
```

---

## การตั้งค่าครั้งแรก (First-Run Setup Wizard `/setup`)

เมื่อเปิดเว็บครั้งแรก ระบบจะให้ตั้งค่า 4 ขั้นตอน:
1. **บัญชีผู้ดูแลระบบสูงสุด (Super Admin):** ตั้งชื่อผู้ใช้และรหัสผ่าน (อย่างน้อย 6 ตัวอักษร และห้ามใช้ `admin123`)
2. **ข้อมูลสถานศึกษา:** ชื่อไทย/อังกฤษ อักษรย่อ สังกัด คำขวัญ วิสัยทัศน์ และอัปโหลดโลโก้โรงเรียน
3. **สีประจำโรงเรียน & ธีม:** เลือกชุดสีสำเร็จรูป 8 แบบ หรือกำหนดรหัสสี Hex เอง พร้อมตัวอย่างแสดงผลทันที
4. **ข้อมูลติดต่อ & เนื้อหาเริ่มต้น:** กรอกที่อยู่/โทร/อีเมล/แผนที่ และเลือกระหว่าง **สร้างข้อมูลตัวอย่างเริ่มต้น (แนะนำ)** หรือ **เริ่มจากเว็บเปล่า**

หลังตั้งค่าเสร็จ API สำหรับ Setup (`/api/v1/setup/complete` และ `/api/v1/setup/upload-logo`) จะถูกปิดตาย (`403 Forbidden`) อัตโนมัติ

---

## การจัดการข้อมูลโรงเรียนหลังติดตั้ง

เข้าสู่ระบบหลังบ้าน (`/admin`):
- **แท็บ ข้อมูลโรงเรียน:** แก้ไขรายการ **E-Service** (มีปุ่มโหลดแม่แบบ สพฐ. SGS/DMC/ITA), **โครงสร้างและทำเนียบบุคลากร**, **ประวัติความเป็นมา เอกลักษณ์ และโซเชียลมีเดีย**
- **แท็บ ตั้งค่า & รหัสผ่าน:** แก้ไขชื่อโรงเรียน โลโก้ Favicon **เปลี่ยนสีประจำโรงเรียน**, ข้อมูลติดต่อ, SEO และ **สำรอง/นำเข้าข้อมูล (.json)**
- **แท็บ ปลั๊กอิน & ส่วนเสริม:** เชื่อมต่อ Cloudflare R2, Amazon S3, Google Drive, ตัวนับผู้เข้าชม, ป๊อปอัป, ริบบิ้น และแถบลิงก์หน่วยงาน

---

## การสำรองข้อมูลและการย้ายเครื่อง (Backup & Restore)

1. **สำรองข้อมูลเชิงโครงสร้างผ่านหน้าเว็บ (JSON Backup):**
   - ไปที่ **ตั้งค่า & รหัสผ่าน → สำรองและนำเข้าข้อมูลโรงเรียน (JSON Backup)**
   - กด **ดาวน์โหลดไฟล์สำรอง (.json)** (ไม่รวมรหัสผ่านผู้ใช้, `jwt_secret`, Agent Keys และรหัสผ่าน Cloud Storage)
   - นำไปกดนำเข้าในเครื่องใหม่ได้ทั้งโหมด **Merge** (ผสานข้อมูล) และ **Replace** (แทนที่ข่าวและหน้าเพจทั้งหมด)
2. **สำรองไฟล์อัปโหลดและฐานข้อมูลฉบับเต็ม:**
   - **โหมด SQLite:** สำรองโฟลเดอร์ `./data/` และ `./uploads/`
   - **โหมด PostgreSQL:** สำรอง `./uploads/` และรัน `pg_dump`:
     ```bash
     docker exec school-cms-db pg_dump -U school_cms school_cms > backup.sql
     ```

---

## การอัปเกรดเวอร์ชัน

### แบบที่ 1: อัปเดตผ่านหน้าเว็บ `/admin` (เหมือน WordPress)
ระบบจะตรวจสอบเวอร์ชันใหม่จาก GitHub Releases และแสดงแถบแจ้งเตือนในหน้า **ภาพรวม** และแท็บ **ตั้งค่า & รหัสผ่าน → อัปเดตระบบ**:
- **Single Binary:** กดปุ่ม **อัปเดตตอนนี้** ได้ทันที (สำรองข้อมูลใน `./data/backups/` + ตรวจ SHA256 + สลับไฟล์แบบ atomic + รีสตาร์ตอัตโนมัติ)
- **Docker + Watchtower Sidecar (แนะนำหากอยากกดปุ่มเดียวอัปเดต Docker Image):**
  1. ใช้ `image: ghcr.io/allstartech999/school-cms:latest` ในไฟล์ compose
  2. เพิ่มค่าใน `.env`:
     ```env
     WATCHTOWER_TOKEN=ข้อความสุ่มยาวอย่างน้อย32ตัวอักษร
     WATCHTOWER_UPDATE_URL=http://watchtower:8080/v1/update
     ```
  3. รันพร้อม `--profile autoupdate`:
     ```bash
     # โหมด SQLite
     docker compose -f docker-compose.sqlite.yml --profile autoupdate up -d
     # หรือโหมด PostgreSQL
     docker compose -f docker-compose.postgres.yml --profile autoupdate up -d
     ```
  หลังจากนั้นเมื่อมีเวอร์ชันใหม่ แอดมินสามารถกดปุ่มอัปเดตในหน้าเว็บเพื่อให้ Watchtower ดึง Docker Image ใหม่ทั้งก้อนและสลับคอนเทนเนอร์ให้อัตโนมัติ

### แบบที่ 2: อัปเดตผ่านคำสั่ง (Manual)
```bash
git pull
# โหมด SQLite
docker compose -f docker-compose.sqlite.yml up -d --build
# หรือโหมด PostgreSQL
docker compose -f docker-compose.postgres.yml up -d --build
```
ฐานข้อมูลเดิมจะถูก Auto-Migrate ให้อัตโนมัติและไม่เด้งกลับไปหน้า `/setup`

---

## ตาราง Environment Variables

| ตัวแปร | ค่าเริ่มต้น | คำอธิบาย |
| :--- | :--- | :--- |
| `PORT` | `8080` | พอร์ตที่เซิร์ฟเวอร์เปิดรับการเชื่อมต่อ |
| `APP_ENV` | `development` | ตั้งเป็น `production` เพื่อเปิด Cache assets |
| `DB_DRIVER` | *(auto)* | `sqlite` หรือ `postgres` (ถ้าไม่ตั้งและไม่มี `DB_HOST`/`DATABASE_URL` จะเลือก `sqlite`) |
| `SQLITE_PATH` | `./data/school-cms.db` | พาธไฟล์ SQLite (โหมด `sqlite`) |
| `DB_HOST` / `DB_PORT` | `localhost` / `5432` | ที่อยู่ PostgreSQL (โหมด `postgres`) |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `school_cms` | ข้อมูลเชื่อมต่อ PostgreSQL |
| `DATABASE_URL` | *(ว่าง)* | Connection URI แบบเต็ม (ถ้ามีจะใช้แทน `DB_*`) |
| `JWT_SECRET` | *(auto-persist)* | คีย์เซ็น JWT (ถ้าไม่ตั้ง ระบบจะสุ่ม 32 bytes และบันทึกในตาราง `settings` อัตโนมัติ) |
| `SITE_URL` | *(auto-detect)* | โดเมนหลักสำหรับสร้าง Canonical URL และ Sitemap |
| `SETUP_TOKEN` | *(ว่าง)* | รหัสผ่านสำหรับเปิดใช้หน้า `/setup` ครั้งแรก (หากตั้งค่าไว้ ต้องส่งผ่าน `?token=...` หรือ header `X-Setup-Token`) |
| `BOOTSTRAP_AGENT_KEY` | *(ว่าง)* | สร้าง Agent Key อัตโนมัติเมื่อเริ่มระบบครั้งแรกสำหรับเชื่อมกับระบบจัดการกลาง (ต้องยาวอย่างน้อย 24 ตัวอักษร) |
| `DISABLE_SELF_UPDATE` | `false` | ตั้งเป็น `true` เพื่อซ่อนปุ่มและปิดการอัปเดตระบบจากหน้า `/admin` เมื่อมีผู้ดูแลแพลตฟอร์มอัปเดตให้ |
| `AUTO_SEED_ADMIN` | `false` | ตั้งเป็น `true` หากต้องการข้าม `/setup` และสร้างบัญชีเริ่มต้นอัตโนมัติ (ไม่แนะนำสำหรับ Production) |
