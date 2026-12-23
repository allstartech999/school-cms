#!/usr/bin/env bash
set -euo pipefail

# Package compiled School CMS single binaries into user-friendly Desktop bundles
# while keeping raw binaries untouched for the built-in self-updater.
#
# Usage:
#   ./scripts/package-desktop.sh <goos> <goarch> <binary-path> <out-dir> <version>

GOOS_TARGET="${1:?missing goos}"
GOARCH_TARGET="${2:?missing goarch}"
BIN_PATH="${3:?missing binary path}"
OUT_DIR="${4:?missing output dir}"
VERSION="${5:-dev}"

mkdir -p "$OUT_DIR"
OUT_DIR="$(cd "$OUT_DIR" && pwd)"

if [[ ! -f "$BIN_PATH" ]]; then
  echo "Error: binary not found at $BIN_PATH" >&2
  exit 1
fi

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

# Cross-platform zip helper: prefers `zip`, falls back to Python (preserving file mode bits) or PowerShell.
create_zip() {
  local src_dir="$1"
  local archive="$2"
  rm -f "$archive"
  if command -v zip >/dev/null 2>&1; then
    (cd "$src_dir" && zip -qry "$archive" .)
  elif command -v python3 >/dev/null 2>&1; then
    python3 - "$src_dir" "$archive" <<'PYEOF'
import os, stat, sys, zipfile
src_dir, archive = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as zf:
    for root, dirs, files in os.walk(src_dir):
        for name in sorted(files):
            full = os.path.join(root, name)
            rel = os.path.relpath(full, src_dir)
            st = os.stat(full)
            zi = zipfile.ZipInfo.from_file(full, rel)
            zi.external_attr = (st.st_mode & 0xFFFF) << 16
            with open(full, "rb") as f:
                zf.writestr(zi, f.read(), compress_type=zipfile.ZIP_DEFLATED)
PYEOF
  elif command -v powershell.exe >/dev/null 2>&1; then
    powershell.exe -NoProfile -Command "Compress-Archive -Path '${src_dir}/*' -DestinationPath '${archive}' -Force"
  else
    echo "Error: no zip tool available (zip, python3, or powershell.exe)" >&2
    exit 1
  fi
}

write_readme_th() {
  local dest="$1"
  local platform_note="$2"
  cat > "$dest" <<EOF
School CMS (${VERSION}) — วิธีใช้งานเบื้องต้น
============================================

1. เปิดโปรแกรม (ระบบจะสร้างฐานข้อมูล SQLite และเปิดเบราว์เซอร์ไปที่หน้าตั้งค่า /setup อัตโนมัติ)
   ${platform_note}
2. ข้อมูลทั้งหมดจะถูกเก็บไว้ในโฟลเดอร์ data/ และ uploads/ ข้างตัวโปรแกรม (ย้ายเครื่องหรือสำรองข้อมูลได้ง่าย)
3. หากต้องการหยุดการทำงาน ให้กด Ctrl+C หรือปิดหน้าต่างโปรแกรม

ตัวเลือกเพิ่มเติม (รันผ่าน Terminal / Command Prompt):
  --no-open   ไม่เปิดเบราว์เซอร์อัตโนมัติ
  --open      บังคับเปิดเบราว์เซอร์อัตโนมัติ
EOF
}

case "$GOOS_TARGET" in
  darwin)
    APP_DIR="${WORK_DIR}/SchoolCMS.app"
    mkdir -p "${APP_DIR}/Contents/MacOS" "${APP_DIR}/Contents/Resources"
    cp "$BIN_PATH" "${APP_DIR}/Contents/MacOS/school-cms"
    chmod +x "${APP_DIR}/Contents/MacOS/school-cms"

    cat > "${APP_DIR}/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>School CMS</string>
  <key>CFBundleDisplayName</key>
  <string>School CMS</string>
  <key>CFBundleIdentifier</key>
  <string>work.krufame.school-cms</string>
  <key>CFBundleVersion</key>
  <string>${VERSION#v}</string>
  <key>CFBundleShortVersionString</key>
  <string>${VERSION#v}</string>
  <key>CFBundleExecutable</key>
  <string>school-cms</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
EOF

    BUNDLE_DIR="${WORK_DIR}/bundle"
    mkdir -p "$BUNDLE_DIR"
    mv "$APP_DIR" "$BUNDLE_DIR/"
    write_readme_th "${BUNDLE_DIR}/วิธีใช้งาน.txt" "ดับเบิลคลิกที่ SchoolCMS.app (หาก macOS แจ้งเตือนความปลอดภัยครั้งแรก ให้คลิกขวาแล้วเลือก Open หรือรัน: xattr -dr com.apple.quarantine SchoolCMS.app)"

    ARCHIVE="${OUT_DIR}/SchoolCMS-${GOOS_TARGET}-${GOARCH_TARGET}.zip"
    create_zip "$BUNDLE_DIR" "$ARCHIVE"
    echo "Created macOS bundle: $ARCHIVE"
    ;;

  linux)
    PKG_NAME="SchoolCMS-${GOOS_TARGET}-${GOARCH_TARGET}"
    BUNDLE_DIR="${WORK_DIR}/${PKG_NAME}"
    mkdir -p "$BUNDLE_DIR"
    cp "$BIN_PATH" "${BUNDLE_DIR}/school-cms"
    chmod +x "${BUNDLE_DIR}/school-cms"

    cat > "${BUNDLE_DIR}/school-cms.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=School CMS
Comment=ระบบเว็บไซต์และ CMS สำหรับโรงเรียน
Exec=sh -c 'cd "$(dirname "$1")" && ./school-cms' _ %k
Terminal=true
Categories=Network;Office;Education;
EOF

    cat > "${BUNDLE_DIR}/install-desktop.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="${HOME}/.local/share/applications"
mkdir -p "$APP_DIR"
cat > "${APP_DIR}/school-cms.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=School CMS
Comment=ระบบเว็บไซต์และ CMS สำหรับโรงเรียน
Exec="${SCRIPT_DIR}/school-cms"
Path=${SCRIPT_DIR}
Terminal=true
Categories=Network;Office;Education;
DESKTOP
chmod +x "${SCRIPT_DIR}/school-cms" "${APP_DIR}/school-cms.desktop"
echo "ติดตั้งทางลัด School CMS ในเมนูแอปเรียบร้อยแล้ว"
EOF
    chmod +x "${BUNDLE_DIR}/install-desktop.sh"
    write_readme_th "${BUNDLE_DIR}/วิธีใช้งาน.txt" "รัน ./school-cms หรือรัน ./install-desktop.sh เพื่อเพิ่มทางลัดในเมนูแอปของ Ubuntu/Linux Desktop"

    ARCHIVE="${OUT_DIR}/${PKG_NAME}.tar.gz"
    rm -f "$ARCHIVE"
    tar -C "$WORK_DIR" -czf "$ARCHIVE" "$PKG_NAME"
    echo "Created Linux desktop bundle: $ARCHIVE"
    ;;

  windows)
    PKG_NAME="SchoolCMS-${GOOS_TARGET}-${GOARCH_TARGET}"
    BUNDLE_DIR="${WORK_DIR}/${PKG_NAME}"
    mkdir -p "$BUNDLE_DIR"
    cp "$BIN_PATH" "${BUNDLE_DIR}/school-cms.exe"

    cat > "${BUNDLE_DIR}/เริ่มใช้งาน.bat" <<'EOF'
@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo กำลังเปิด School CMS...
school-cms.exe
pause
EOF
    write_readme_th "${BUNDLE_DIR}/วิธีใช้งาน.txt" "ดับเบิลคลิกที่ school-cms.exe หรือ เริ่มใช้งาน.bat"

    ARCHIVE="${OUT_DIR}/${PKG_NAME}.zip"
    create_zip "$WORK_DIR" "$ARCHIVE"
    echo "Created Windows bundle: $ARCHIVE"
    ;;

  *)
    echo "Unsupported GOOS: $GOOS_TARGET" >&2
    exit 1
    ;;
esac
