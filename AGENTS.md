# Agent Guidelines for School CMS

## 🔄 Runtime & Development Workflow
- **Dev Architecture (Two Processes):**
  - **Backend (Port 8080):** Go API server reloaded live via `air` (`.air.toml`).
    - **DO NOT** restart the Go server manually (`go run main.go`, etc.) after making backend code changes; saving files automatically triggers `air` hot reload.
  - **Frontend (Port 3000):** Vite dev server (`cd frontend && npm run dev`).
    - Proxies `/api` and `/uploads` directly to `http://localhost:8080`.
    - Must keep `server.host: true` and `server.allowedHosts: true` in `vite.config.js` for external/tunnel access.

- **Cloudflare Tunnel (`tunnel.krufame.work`):**
  - Runs as a systemd user service (`systemctl --user status cloudflared`).
  - Routes `https://tunnel.krufame.work` -> `http://localhost:3000` (Vite).
  - For the tunnel to function, both Vite (port 3000) and Air (port 8080) must be running.

- **Background Process Management via tmux:**
  - If running servers in the background, use standard tmux sessions:
    - `dev-backend`: `air` in project root.
    - `dev-frontend`: `npm run dev` in `frontend/`.
  - Ensure PATH includes `$HOME/.local/bin`, `$HOME/.local/go/bin`, and `$HOME/.local/node/bin` (or `source ~/.bashrc`).

## 🛠️ Stack & Architecture
- **Backend:** Go (`net/http` standard library router, GORM ORM, PostgreSQL driver).
- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide Icons.
- **Embedded Production Binary:** Production serves single binary via `//go:embed all:dist`.
- **Pure Go Image Processing (`CGO_ENABLED=0`):** Uses `github.com/kolesa-team/go-webp/v2` (`v2.1.0`, Pure Go + SIMD) instead of `chai2010/webp` / CGO `libwebp`. No `gcc`, `libwebp-dev`, or `CGO_ENABLED=1` required.
- **No `SETUP_TOKEN` Gate:** The initial setup wizard (`handlers/setup.go`) no longer requires `SETUP_TOKEN` / `X-Setup-Token`.
- **Theme Flash Prevention:** Keep SSR `<style id="school-theme-vars">` injection (`handlers/seo.go`) aligned with `applyCachedSchoolTheme()` (`frontend/src/main.jsx`) and `frontend/src/App.jsx` so custom themes do not flash green on first paint.

## 🎨 Admin UI & UX Guidelines
- **Plain Language for School Admins:** Avoid exposing developer/infrastructure jargon (e.g., `GitHub Releases`, `Watchtower`, `SHA256`, `atomic`, `os/arch`, `(แคช)`, deploy-mode badges) in end-user/admin UI copy.
- **Auto-Detect Silently:** Detect OS, architecture, and deployment mode (`docker` / `watchtower` / `binary`) on the backend and present simple Thai status + action buttons (e.g., current version, last checked, update or not).
- **Color Pickers (Canva-style Dropdown):** Use the reusable `ColorPicker` component (`frontend/src/components/admin/ui/ColorPicker.jsx`) instead of native `<input type="color">`. Keep it collapsed as a compact dropdown trigger showing only the current color swatch and hex code until clicked; expand the 2D saturation/brightness pad, hue slider, shade strip, and hex input inside a popover that closes on outside click, `Esc`, or Done.
- **Admin UI Consistency & Safety:**
  - Use `useConfirmDialog()` instead of native `window.confirm()`. It returns `{ confirm, confirmDialog }` (always render `{confirmDialog}` in JSX) and accepts `{ title, message, confirmLabel, cancelLabel, tone: 'primary' | 'danger' }` — do not guess names like `ConfirmDialogElement`, `confirmText`, or `danger`, or `await confirm(...)` will hang silently with no modal.
  - Keep `Modal` scroll locking compensating for scrollbar width (`paddingRight`) with ref counting so opening popups never shifts the page horizontally.
  - Keep `ColorPicker` popovers positioned `fixed` and clamped to viewport bounds so they are never clipped inside `overflow-y-auto` sidebars.
  - For interactive SVG canvases: guard `e.pointerType === 'mouse' && e.button !== 0`, read `e.target?.closest?.(...)` before `setPointerCapture`, clean up via `releasePointerCapture` and `onLostPointerCapture`, use a fixed canvas frame (never dynamic `aspectRatio` tied to item bounds), and attach `wheel` zoom listeners natively with `{ passive: false }` so zooming does not scroll the page.
  - Use `text-sm` for Thai form labels, inputs, and primary buttons (avoid `text-[11px]` for primary content).
  - Avoid duplicate card headings (`<h3>`) that repeat the top `<h1>` rendered by `AdminDashboard`.
  - Pair form `<label htmlFor>` with input `id`, and mask API keys/secrets by default with a reveal toggle.
  - Include unsaved-change guards and sticky save bars on long settings/customizer forms (reverting live theme previews if navigating away without saving).
  - Use canonical app routes (`/posts/:id`, `/pages/:slug`) rather than legacy hash links (`#post/`, `#page/`).
  - **Centralized Feedback Widget:** Use `https://feedback.krufame.work/widget.js` (`data-app="school-cms"`, `data-hide-fab`) in `frontend/index.html` instead of a local feedback DB/tab. Trigger it via `window.KrufameFeedback?.open()` / `data-krfb-open` from `AdaptiveBottomNav` (mobile bottom bar), the desktop footer, and `AdminSidebar` (`ช่วยเหลือ → ส่งข้อเสนอแนะ`).

## 🧩 Visual Blocks & Frontend Commits
- **Prefer Composable Sub-Blocks:** Build page sections in `frontend/src/components/blocks/` and `VisualBlockEditor.jsx` as small, independent sub-blocks with editable labels, reorderable items, and toggleable sub-elements instead of monolithic all-in-one blocks with hardcoded content.
- **Backward-Compatible Splits:** When splitting a legacy monolithic block (e.g., `school_basic_info` → `school_identity_header`, `school_emblems`, `school_identity_table`, `school_service_area`), keep the legacy block as a thin wrapper composing the new sub-blocks and provide a one-click split button in `VisualBlockEditor.jsx` via `commit(next)` so Undo/Redo works.
- **Dynamic Color Swatches vs. Theme Chrome:** General `emerald-*` Tailwind classes automatically map to the active school theme via `--color-emerald-*` (`frontend/src/utils/theme.js`). However, school-identity color swatch previews must store configurable hex arrays edited with `<ColorPicker />`, never hardcoded `bg-emerald-600`/`bg-white` bars.
- **No Split View in `VisualBlockEditor` (Use Live Preview Tab):** Default `VisualBlockEditor.jsx` to full-width `visual` mode (`แก้ไข`) and do not re-introduce a cramped split view alongside `VisualContentEditor` (narrow columns truncate block inserter buttons). Use the separate live preview tab (`/preview/page?channel=<id>`, `PageLivePreview.jsx`) synced in real time via `BroadcastChannel` + `localStorage` snapshot (`frontend/src/utils/livePreview.js`).
- **WordPress-Style Fullscreen Editors (`PageEditorModal` / `PostEditorModal`):** Keep both editors full-screen (`Modal fullScreen={true}` with `bodyClassName="flex-1 flex flex-col min-h-0 overflow-hidden"`): a wide white writing canvas on the left (borderless title + `VisualBlockEditor seamless={true}` with sticky toolbar and no `max-h` inner scrollbar) and a collapsible right-hand Settings sidebar toggled from the header. Pass `embedded={true}` to nested `VisualContentEditor` instances inside `rich_text` / `columns` blocks so toolbars and borders do not double up.
- **Frontend Commits Include `dist/`:** When committing `frontend/src/` changes in this repo, run `cd frontend && npm run build` and include the updated `dist/` bundle in the same commit (since Go embeds `dist/`). Check `git status` to avoid staging unrelated working-tree modifications.
- **Inline Editor Empty-State Invariant:** In `editable={true}` mode, never hide optional embeds, maps, action buttons, links, or media slots (e.g., `{value && (...)}` or `return null`) when props are empty — always show a dashed placeholder and inline edit/input trigger directly on the canvas (with one-click defaults from `siteSettings` where available, such as `school_map_query` / `school_address` for `ContactCardBlock`). Keep `!editable` public renders strictly free of editor chrome and hidden when empty.
- **Concrete Verification Over Abstract Test Advice:** Because `oxlint` and `vite build` cannot detect missing empty-state/inline UX, proactively audit affected block components for `{value && (...)}` gaps when modifying visual blocks, and run the repo's actual `vitest` and Playwright tests instead of merely recommending tests.
- **Fresh-Install Seed Parity (`db/db.go` & `db/setup.go`):** When fixing or changing a default page's block layout (e.g., `contact` → `contact_card`), never patch only the live DB — update both `seedInitialData` (`db/db.go`) and `SeedSampleContentForSchool` (`db/setup.go`) using shared `default*LayoutData` constants, and cover both paths with a regression test in `db/setup_test.go`.

## 📦 Releases & Self-Updater
- **Default Branch:** `master`.
- **Local Cross-Compile Release (Zero GitHub Actions Quota):** Auto runners in `.github/workflows/docker-publish.yml` have been removed (only a manual `workflow_dispatch` `test` job remains) to preserve GitHub Actions quota. Build locally with `CGO_ENABLED=0` for `linux/amd64`, `linux/arm64`, `darwin/amd64`, `darwin/arm64`, and `windows/amd64`, generate `checksums.txt`, and publish Docker images/release assets manually.
- **End-to-End Release Flow (Ask First, Then Run All 3 Steps):** **Never** create a git tag, publish a GitHub Release, or push `:latest` Docker images automatically — always ask for explicit user confirmation first so releases do not unexpectedly affect users. Once the user explicitly approves/requests a release tag (e.g., `v1.0.x`), execute all 3 steps continuously without pausing after `git push`: (1) push tag to `origin` (dual GitHub + GitLab) and cross-compile all 5 `CGO_ENABLED=0` binaries + `checksums.txt` into scratch space; (2) run `gh release create <tag>` with all 6 assets marked `--latest` (note: `gh release view --json` has no `isLatest` field); (3) package the prebuilt `school-cms-linux-amd64` and `school-cms-linux-arm64` binaries into a thin `alpine:3.21` Dockerfile using `TARGETOS`/`TARGETARCH` and push `:X.Y.Z` + `:vX.Y.Z` + `:latest` via `docker buildx build --platform linux/amd64,linux/arm64 --push` (~25s). **Always include the unprefixed `:X.Y.Z` tag** — `school-cms-manager` strips `v` from GitHub tags and pulls `ghcr.io/allstartech999/school-cms:X.Y.Z`. **Do NOT** run `go build` for `linux/arm64` inside Docker/QEMU (takes 6+ min and can appear stuck).
- **Build Once on Release + Deploy:** `/var/www/school-cms/docker-compose.yml` on `fame_vps` currently uses `build: .`. When publishing a release tag and deploying to `fame_vps` together, prefer reusing the prebuilt `linux/amd64` binary or pulling `ghcr.io/allstartech999/school-cms:<tag>` instead of compiling Go twice.
- **Docker Images:** `ghcr.io/allstartech999/school-cms:<X.Y.Z>`, `:v<X.Y.Z>`, and `:latest` (multi-arch `linux/amd64`, `linux/arm64`; `school-cms-manager` pulls unprefixed `<X.Y.Z>`).
- **GHCR Push Auth:** Run `docker push` and `gh auth` as user `fame` on the local build host (not as `root` and not on a remote VPS). `/home/fame/.local/bin/gh` needs the `write:packages` scope (`gh auth refresh -s write:packages && gh auth token | docker login ghcr.io -u allstartech999 --password-stdin`).
- **Cross-Platform Restart:** Keep OS-specific restart logic split (`handlers/updater_unix.go` uses `SIGTERM`; `handlers/updater_windows.go` uses `os.Exit(0)`).
- **GitLab Mirror:** GitLab ignores `.github/workflows/`; updates and Docker images are served from GitHub (`allstartech999/school-cms`).

## 💾 Storage & Multi-School Assets
- **Pluggable Storage Extensions:** Media uploads go through `storage.GetActiveProvider()` (`storage/storage.go`), which supports `storage-local`, `storage-r2`, `storage-s3`, `storage-minio`, `storage-filo` (API microservice or Google Drive OAuth returning `https://lh3.googleusercontent.com/d/<fileID>`), and `storage-google-drive`. Always check `settings.active_storage_extension`, the `extensions` table (`category = 'storage'`), and `FORCE_FILO_STORAGE` before diagnosing where uploads are stored.
- **Multi-School Hygiene:** Keep `frontend/public/images/` strictly limited to generic `placeholder-*.svg` files. Do not commit or hardcode single-school assets (e.g., school logos/banners) in `public/` or component defaults; upload them into the `media` library via the active storage provider and reference them via `siteSettings`.

## 🧪 Testing & Mobile Viewport Safety
- **Two-Layer Frontend Tests:**
  - **Unit / Contract (`cd frontend && npm run test`):** `vitest` + `jsdom` (~2s). Fast regression checks for block contracts (`blocks.contract.test.jsx`) and Markdown/overflow/z-index contracts (`PostContent.test.jsx`). Note: `jsdom` does not compute real CSS layout or pixel overlap.
  - **Responsive Layout Smoke (`cd frontend && npm run test:e2e`):** `@playwright/test` + Chromium (`frontend/e2e/layout.spec.js`, ~18s). Runs at mobile (`390x664`, simulating an active address bar) and desktop (`1280x720`) to verify `scrollWidth <= innerWidth`, modal inner overflow, unoccluded controls (`elementFromPoint`), and zero uncaught `pageerror`. Default `PLAYWRIGHT_BASE_URL` is `http://localhost:8080` (Go server serving embedded `dist/`); override with `PLAYWRIGHT_BASE_URL=http://localhost:3000` for Vite dev server.
- **Mobile Modal & Post Overflow Invariants:**
  - Use `dvh` (`h-[100dvh]`, `max-h-[90dvh]`, `env(safe-area-inset-top/bottom)`) instead of `vh` on full-screen/bottom-sheet modals so mobile browser address bars never hide the top edge or close button.
  - Keep `overflow-hidden` / `overscroll-none` on modal backdrops, lock `document.body.style.overflow = 'hidden'` while open, put mobile sheet close buttons in a non-scrolling `shrink-0` header, and apply `overflow-y-auto overflow-x-hidden overscroll-contain` to the inner scroll area.
  - Keep the Post Reader Modal (`z-[80]`) above sticky chrome (`Header` `z-50`, `AdminBar` `z-[60]`, `ForcedDesktop` banner `z-[70]`, floating `AdaptiveModeSwitcher` `z-50`) and below the top loading bar (`z-[100]`).
  - Keep `min-w-0 max-w-full wrap-anywhere` on post content containers and links, and recursively parse inline Markdown (`renderInline`) inside `**...**`, `~~...~~`, and `*...*` so nested links never render as raw unbroken URLs.
  - **Vitest Scope Gotcha:** `cd frontend && npm run test` currently picks up `e2e/layout.spec.js` (a Playwright spec) and fails that suite; run `cd frontend && npx vitest run src/` for unit/contract tests and `npm run test:e2e` for Playwright.
  - **Mobile Campus Map Directory:** Keep `CampusExplorerSection`'s searchable building directory (`สารบัญจุดบนแผนผัง`) hidden below `lg` (`hidden lg:flex`) so mobile users get the zoomable map and selected building card without a long stacked list.
