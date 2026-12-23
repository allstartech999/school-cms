package middleware

import (
	"html"
	"net/http"
	"strings"
)

func wantsHTML(r *http.Request) bool {
	if strings.HasPrefix(r.URL.Path, "/api/") {
		return false
	}
	accept := strings.ToLower(r.Header.Get("Accept"))
	return strings.Contains(accept, "text/html") || strings.Contains(accept, "application/xhtml+xml")
}

func sanitizeDisplayHost(rawHost string) string {
	h := strings.TrimSpace(rawHost)
	if h == "" {
		return "-"
	}
	return html.EscapeString(h)
}

func writeSuspendedPage(w http.ResponseWriter, host string) {
	safeHost := sanitizeDisplayHost(host)

	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(http.StatusForbidden)

	page := strings.ReplaceAll(suspendedPageHTML, "{{HOST}}", safeHost)
	_, _ = w.Write([]byte(page))
}

const suspendedPageHTML = `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>เว็บไซต์หยุดให้บริการชั่วคราว</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap"
    rel="stylesheet"
  />
  <style>
    :root {
      --bg: #f4f7fb;
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --line: #e2e8f0;
      --line-strong: #cbd5e1;
      --text: #0f172a;
      --text-2: #334155;
      --muted: #64748b;

      --brand: #0d9488;
      --brand-2: #06b6d4;
      --indigo: #4f46e5;
      --violet: #7c3aed;
      --sky: #0284c7;

      --danger: #e11d48;
      --danger-bg: #fff1f2;
      --danger-bd: #fecdd3;

      --info-bg: #f0f9ff;
      --info-bd: #bae6fd;

      --radius-md: 12px;
      --radius-lg: 16px;
      --radius-xl: 22px;
      --shadow-xs: 0 1px 2px rgba(15, 23, 42, .04);
      --shadow-lg: 0 24px 48px -12px rgba(15, 23, 42, .16), 0 4px 12px rgba(15, 23, 42, .06);
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
    }

    body {
      min-height: 100vh;
      font-family: 'Inter', 'IBM Plex Sans Thai', system-ui, -apple-system, sans-serif;
      color: var(--text);
      background-color: var(--bg);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
      position: relative;
      display: flex;
      flex-direction: column;
    }

    body::before {
      content: '';
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      background-image:
        radial-gradient(900px 420px at 8% -8%, rgba(6, 182, 212, .12), transparent 60%),
        radial-gradient(760px 380px at 92% -4%, rgba(99, 102, 241, .11), transparent 60%),
        radial-gradient(640px 360px at 50% 108%, rgba(16, 185, 129, .09), transparent 60%);
      transform: translateZ(0);
    }

    .topbar {
      background: rgba(255, 255, 255, .88);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(226, 232, 240, .9);
    }

    .topbar-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 12px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }

    .brand-mark {
      width: 36px;
      height: 36px;
      border-radius: 11px;
      background: linear-gradient(135deg, #0d9488 0%, #06b6d4 52%, #4f46e5 100%);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 18px -6px rgba(13, 148, 136, .55);
      flex-shrink: 0;
    }

    .brand-title {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.015em;
      color: var(--text);
      line-height: 1.25;
    }

    .brand-sub {
      font-size: 12px;
      color: var(--muted);
      line-height: 1.25;
    }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 11px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      background: var(--danger-bg);
      color: var(--danger);
      border: 1px solid var(--danger-bd);
      white-space: nowrap;
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: currentColor;
    }

    .main {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px 16px 48px;
    }

    .card {
      width: min(520px, 100%);
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius-xl);
      padding: 34px 30px 28px;
      box-shadow: var(--shadow-lg);
      position: relative;
      overflow: hidden;
      animation: popIn .28s ease-out;
    }

    .card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 4px;
      background: linear-gradient(90deg, #0d9488, #06b6d4, #4f46e5, #8b5cf6);
    }

    .icon-wrap {
      width: 60px;
      height: 60px;
      border-radius: 18px;
      background: linear-gradient(135deg, #0d9488, #06b6d4 55%, #4f46e5);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 18px;
      box-shadow: 0 14px 26px -10px rgba(13, 148, 136, .55);
      position: relative;
    }

    .icon-sub-badge {
      position: absolute;
      right: -4px;
      bottom: -4px;
      width: 24px;
      height: 24px;
      border-radius: 999px;
      background: #fff;
      border: 1px solid var(--danger-bd);
      color: var(--danger);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 10px -2px rgba(15, 23, 42, .14);
    }

    .title {
      margin: 0 0 8px;
      font-size: 22px;
      font-weight: 700;
      text-align: center;
      letter-spacing: -0.02em;
      color: var(--text);
    }

    .subtitle {
      margin: 0 auto 22px;
      max-width: 420px;
      font-size: 14px;
      color: var(--muted);
      text-align: center;
      line-height: 1.65;
    }

    .info-box {
      background: var(--surface-soft);
      border: 1px solid var(--line);
      border-radius: var(--radius-lg);
      padding: 14px 16px;
      margin-bottom: 16px;
      display: grid;
      gap: 10px;
    }

    .info-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 13.5px;
    }

    .info-row + .info-row {
      padding-top: 10px;
      border-top: 1px dashed var(--line);
    }

    .info-label {
      color: var(--muted);
      font-weight: 500;
      flex-shrink: 0;
    }

    .info-value {
      color: var(--text);
      font-weight: 600;
      text-align: right;
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    .host-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12.5px;
      color: var(--text-2);
      background: #ffffff;
      border: 1px solid var(--line);
      padding: 2px 9px;
      border-radius: 7px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      max-width: 100%;
    }

    .note-box {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px 14px;
      border-radius: var(--radius-md);
      background: var(--info-bg);
      border: 1px solid var(--info-bd);
      color: #075985;
      font-size: 13px;
      line-height: 1.55;
      margin-bottom: 22px;
    }

    .note-box svg {
      flex-shrink: 0;
      margin-top: 2px;
      color: var(--sky);
    }

    .actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .btn-primary {
      flex: 1;
      min-width: 180px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 11px 16px;
      border: none;
      border-radius: 12px;
      background: linear-gradient(135deg, #0d9488 0%, #0284c7 60%, #4f46e5 100%);
      color: #fff;
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 10px 20px -8px rgba(2, 132, 199, .55);
      transition: transform .15s ease, filter .15s ease, box-shadow .15s ease;
    }

    .btn-primary:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }

    .btn-primary:active {
      transform: translateY(0);
    }

    .btn-secondary {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 11px 16px;
      border-radius: 12px;
      border: 1px solid var(--line);
      background: #fff;
      color: var(--text-2);
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: var(--shadow-xs);
      transition: background .15s ease, border-color .15s ease, color .15s ease;
    }

    .btn-secondary:hover {
      background: var(--surface-soft);
      border-color: var(--line-strong);
      color: var(--text);
    }

    .footer-meta {
      margin-top: 20px;
      padding-top: 14px;
      border-top: 1px solid #f1f5f9;
      text-align: center;
      font-size: 12px;
      color: var(--muted);
    }

    @keyframes popIn {
      from {
        opacity: 0;
        transform: translateY(10px) scale(.985);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    @media (max-width: 520px) {
      .topbar-inner {
        padding: 10px 14px;
      }
      .brand-sub {
        display: none;
      }
      .card {
        padding: 28px 20px 22px;
        border-radius: 18px;
      }
      .title {
        font-size: 19.5px;
      }
      .subtitle {
        font-size: 13.5px;
      }
      .info-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
      }
      .info-value {
        text-align: left;
      }
      .actions {
        flex-direction: column;
      }
      .btn-primary, .btn-secondary {
        width: 100%;
      }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/>
            <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/>
            <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>
          </svg>
        </div>
        <div>
          <div class="brand-title">School CMS Manager</div>
          <div class="brand-sub">ระบบจัดการเว็บไซต์โรงเรียน</div>
        </div>
      </div>
      <span class="status-pill">
        <span class="status-dot" aria-hidden="true"></span>
        <span>หยุดให้บริการ</span>
      </span>
    </div>
  </header>

  <main class="main">
    <section class="card" role="main" aria-labelledby="suspended-title">
      <div class="icon-wrap" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="10" x2="10" y1="15" y2="9"/>
          <line x1="14" x2="14" y1="15" y2="9"/>
        </svg>
        <span class="icon-sub-badge">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        </span>
      </div>

      <h1 id="suspended-title" class="title">เว็บไซต์หยุดให้บริการชั่วคราว</h1>
      <p class="subtitle">
        เว็บไซต์โรงเรียนนี้ถูกระงับการใช้งานชั่วคราวโดยผู้ดูแลระบบ
        ข้อมูลและไฟล์ทั้งหมดยังคงถูกเก็บรักษาไว้อย่างปลอดภัย
      </p>

      <div class="info-box">
        <div class="info-row">
          <span class="info-label">เว็บไซต์</span>
          <span class="info-value"><span class="host-chip">{{HOST}}</span></span>
        </div>
        <div class="info-row">
          <span class="info-label">สถานะปัจจุบัน</span>
          <span class="info-value">
            <span class="status-pill">
              <span class="status-dot" aria-hidden="true"></span>
              <span>หยุดให้บริการชั่วคราว</span>
            </span>
          </span>
        </div>
      </div>

      <div class="note-box">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <path d="M12 16v-4"/>
          <path d="M12 8h.01"/>
        </svg>
        <span>
          หากคุณเป็นผู้ดูแลระบบโรงเรียน กรุณาติดต่อผู้ดูแลแพลตฟอร์มเพื่อตรวจสอบสาเหตุและเปิดให้บริการอีกครั้ง
        </span>
      </div>

      <div class="actions">
        <button type="button" class="btn-primary" onclick="window.location.reload()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/>
            <path d="M21 3v5h-5"/>
          </svg>
          <span>ลองโหลดใหม่อีกครั้ง</span>
        </button>
        <button type="button" class="btn-secondary" onclick="if (history.length > 1) { history.back(); } else { window.location.reload(); }">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m12 19-7-7 7-7"/>
            <path d="M19 12H5"/>
          </svg>
          <span>ย้อนกลับ</span>
        </button>
      </div>

      <div class="footer-meta">
        ให้บริการโดย School CMS Manager · HTTP 403
      </div>
    </section>
  </main>
</body>
</html>
`
