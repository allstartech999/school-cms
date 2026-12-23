// 2.5D Isometric SVG renderer for School CMS campus plans.
// Converts existing 2D svgPlans items into crisp extruded vector buildings,
// pitched/hip/dome roofs, trees, landmarks, and depth-sorted ground layers
// with zero external 3D dependencies.

import { escXml, getItemShapeSvg, shadeColor } from './svgMapEngine';

const COS_ISO = Math.cos(Math.PI / 6); // 0.866025
const TILT_ISO = 0.46; // Slightly shallower than 0.5 for balanced architectural readability

const GROUND_TYPES = new Set([
  'road',
  'field',
  'basket',
  'multi',
  'court',
  'playground',
  'farm',
  'crop',
  'pond',
  'compass',
]);

const SKIP_LABEL_TYPES = new Set(['tree', 'palm', 'compass', 'road']);

function ptsStr(pts) {
  return pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

function poly(pts, fill, stroke = '', strokeWidth = 0.9, opacity = 1) {
  const st = stroke ? ` stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"` : '';
  const op = opacity < 1 ? ` opacity="${opacity}"` : '';
  return `<polygon points="${ptsStr(pts)}" fill="${fill}"${st}${op}/>`;
}

function line(a, b, stroke, strokeWidth = 1, opacity = 1) {
  const op = opacity < 1 ? ` opacity="${opacity}"` : '';
  return `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round"${op}/>`;
}

/**
 * Rotate a world point (x, y) around pivot (cx, cy) by quarter-turns (0, 90, 180, 270 deg).
 */
function rotateWorld(x, y, cx, cy, viewAngleDeg) {
  const rad = (viewAngleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const dx = x - cx;
  const dy = y - cy;
  return [dx * c - dy * s, dx * s + dy * c];
}

/**
 * Compute world-space corner points of an item (respecting item.rot),
 * then transform into rotated camera coordinates (rx, ry).
 */
function getItemWorldCorners(it) {
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  const rad = ((it.rot || 0) * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const local = [
    [-it.w / 2, -it.h / 2],
    [it.w / 2, -it.h / 2],
    [it.w / 2, it.h / 2],
    [-it.w / 2, it.h / 2],
  ];
  return local.map(([lx, ly]) => [cx + lx * c - ly * s, cy + lx * s + ly * c]);
}

function isoProject(rx, ry, z = 0) {
  return [(rx - ry) * COS_ISO, (rx + ry) * TILT_ISO - z];
}

/**
 * Build a 2D -> Isometric affine matrix for flat ground items.
 * Maps local item space (0..w, 0..h) through item.rot, pivot, viewAngle, and iso projection.
 */
function getItemGroundMatrix(it, cx, cy, viewAngleDeg) {
  const icx = it.x + it.w / 2;
  const icy = it.y + it.h / 2;
  const mapLocal = (lx, ly) => {
    const r = ((it.rot || 0) * Math.PI) / 180;
    const dx = lx - it.w / 2;
    const dy = ly - it.h / 2;
    const wx = icx + dx * Math.cos(r) - dy * Math.sin(r);
    const wy = icy + dx * Math.sin(r) + dy * Math.cos(r);
    const [rx, ry] = rotateWorld(wx, wy, cx, cy, viewAngleDeg);
    return isoProject(rx, ry, 0);
  };
  const p0 = mapLocal(0, 0);
  const px = mapLocal(1, 0);
  const py = mapLocal(0, 1);
  return `matrix(${(px[0] - p0[0]).toFixed(4)} ${(px[1] - p0[1]).toFixed(4)} ${(py[0] - p0[0]).toFixed(4)} ${(py[1] - p0[1]).toFixed(4)} ${p0[0].toFixed(2)} ${p0[1].toFixed(2)})`;
}

/**
 * Compute camera-rotated footprint corners plus helper projection for arbitrary local (u, v, z) in [0..w]x[0..h].
 */
function makeItemProjector(it, cx, cy, viewAngleDeg) {
  const icx = it.x + it.w / 2;
  const icy = it.y + it.h / 2;
  const rad = ((it.rot || 0) * Math.PI) / 180;
  const cr = Math.cos(rad);
  const sr = Math.sin(rad);

  const toRot = (u, v) => {
    const dx = u - it.w / 2;
    const dy = v - it.h / 2;
    const wx = icx + dx * cr - dy * sr;
    const wy = icy + dx * sr + dy * cr;
    return rotateWorld(wx, wy, cx, cy, viewAngleDeg);
  };

  const pt = (u, v, z = 0) => {
    const [rx, ry] = toRot(u, v);
    return isoProject(rx, ry, z);
  };

  const depthOf = (u, v) => {
    const [rx, ry] = toRot(u, v);
    return rx + ry;
  };

  return { toRot, pt, depthOf };
}

/**
 * Draw only the 2 visible vertical walls of a 4-corner prism (painter-sorted by face depth).
 */
function drawBoxWalls(pt, depthOf, w, h, z0, z1, baseWallHex, options = {}) {
  const { stroke = '#475569', strokeWidth = 0.7, windows = false } = options;
  const edges = [
    { a: [0, 0], b: [w, 0], shade: -0.04 },
    { a: [w, 0], b: [w, h], shade: -0.14 },
    { a: [w, h], b: [0, h], shade: -0.22 },
    { a: [0, h], b: [0, 0], shade: -0.09 },
  ];
  const withDepth = edges.map((e) => ({
    ...e,
    d: (depthOf(e.a[0], e.a[1]) + depthOf(e.b[0], e.b[1])) / 2,
  }));
  // Back faces first, front faces last
  withDepth.sort((a, b) => a.d - b.d);

  let out = '';
  for (const e of withDepth.slice(2)) {
    const p1 = pt(e.a[0], e.a[1], z0);
    const p2 = pt(e.b[0], e.b[1], z0);
    const p3 = pt(e.b[0], e.b[1], z1);
    const p4 = pt(e.a[0], e.a[1], z1);
    out += poly([p1, p2, p3, p4], shadeColor(baseWallHex, e.shade), stroke, strokeWidth);

    // Subtle horizontal window bands for buildings
    if (windows) {
      const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      const wallH = z1 - z0;
      const rows = wallH >= 32 ? 2 : 1;
      const cols = Math.max(1, Math.floor(len / 22));
      for (let r = 0; r < rows; r++) {
        const tz0 = z0 + wallH * (rows === 2 ? (r === 0 ? 0.2 : 0.58) : 0.32);
        const tz1 = tz0 + wallH * (rows === 2 ? 0.22 : 0.34);
        for (let c = 0; c < cols; c++) {
          const t0 = (c + 0.18) / cols;
          const t1 = (c + 0.82) / cols;
          const ux0 = e.a[0] + (e.b[0] - e.a[0]) * t0;
          const uy0 = e.a[1] + (e.b[1] - e.a[1]) * t0;
          const ux1 = e.a[0] + (e.b[0] - e.a[0]) * t1;
          const uy1 = e.a[1] + (e.b[1] - e.a[1]) * t1;
          out += poly(
            [pt(ux0, uy0, tz0), pt(ux1, uy1, tz0), pt(ux1, uy1, tz1), pt(ux0, uy0, tz1)],
            '#dbeafe',
            '#64748b',
            0.45,
            0.88
          );
        }
      }
    }
  }
  return out;
}

function drawGroundShadow(pt, w, h, offsetX = 7, offsetY = 6) {
  const sPts = [
    pt(offsetX, offsetY, 0),
    pt(w + offsetX, offsetY, 0),
    pt(w + offsetX, h + offsetY, 0),
    pt(offsetX, h + offsetY, 0),
  ];
  return poly(sPts, 'rgba(15,23,42,0.16)');
}

function renderGableIso(it, pt, depthOf) {
  const { w, h, color = '#EE8A3C' } = it;
  const wallH = Math.max(20, Math.min(44, Math.min(w, h) * 0.42 + 12));
  const ridgeH = wallH + Math.max(12, Math.min(26, Math.min(w, h) * 0.24));
  const wallColor = '#F4EFE6';
  const stroke = shadeColor(color, -0.45);
  let out = drawGroundShadow(pt, w, h, 8, 7);
  out += drawBoxWalls(pt, depthOf, w, h, 0, wallH, wallColor, { stroke: '#94A3B8', strokeWidth: 0.7, windows: true });

  const alongX = w >= h;
  const faces = [];
  if (alongX) {
    const r0 = [0, h / 2, ridgeH];
    const r1 = [w, h / 2, ridgeH];
    // Two roof slopes
    faces.push({
      d: (depthOf(w / 2, 0) + depthOf(w / 2, h / 2)) / 2,
      svg: poly([pt(0, 0, wallH), pt(w, 0, wallH), pt(r1[0], r1[1], r1[2]), pt(r0[0], r0[1], r0[2])], shadeColor(color, 0.14), stroke, 0.9),
    });
    faces.push({
      d: (depthOf(w / 2, h) + depthOf(w / 2, h / 2)) / 2,
      svg: poly([pt(0, h, wallH), pt(w, h, wallH), pt(r1[0], r1[1], r1[2]), pt(r0[0], r0[1], r0[2])], shadeColor(color, -0.18), stroke, 0.9),
    });
    // Two triangular gable ends
    faces.push({
      d: depthOf(0, h / 2),
      svg: poly([pt(0, 0, wallH), pt(0, h, wallH), pt(r0[0], r0[1], r0[2])], shadeColor(wallColor, -0.06), '#94A3B8', 0.75),
    });
    faces.push({
      d: depthOf(w, h / 2),
      svg: poly([pt(w, 0, wallH), pt(w, h, wallH), pt(r1[0], r1[1], r1[2])], shadeColor(wallColor, -0.16), '#94A3B8', 0.75),
    });
    faces.sort((a, b) => a.d - b.d);
    out += faces.map((f) => f.svg).join('');
    out += line(pt(r0[0], r0[1], r0[2]), pt(r1[0], r1[1], r1[2]), shadeColor(color, 0.35), 1.6);
  } else {
    const r0 = [w / 2, 0, ridgeH];
    const r1 = [w / 2, h, ridgeH];
    faces.push({
      d: (depthOf(0, h / 2) + depthOf(w / 2, h / 2)) / 2,
      svg: poly([pt(0, 0, wallH), pt(0, h, wallH), pt(r1[0], r1[1], r1[2]), pt(r0[0], r0[1], r0[2])], shadeColor(color, 0.14), stroke, 0.9),
    });
    faces.push({
      d: (depthOf(w, h / 2) + depthOf(w / 2, h / 2)) / 2,
      svg: poly([pt(w, 0, wallH), pt(w, h, wallH), pt(r1[0], r1[1], r1[2]), pt(r0[0], r0[1], r0[2])], shadeColor(color, -0.18), stroke, 0.9),
    });
    faces.push({
      d: depthOf(w / 2, 0),
      svg: poly([pt(0, 0, wallH), pt(w, 0, wallH), pt(r0[0], r0[1], r0[2])], shadeColor(wallColor, -0.06), '#94A3B8', 0.75),
    });
    faces.push({
      d: depthOf(w / 2, h),
      svg: poly([pt(0, h, wallH), pt(w, h, wallH), pt(r1[0], r1[1], r1[2])], shadeColor(wallColor, -0.16), '#94A3B8', 0.75),
    });
    faces.sort((a, b) => a.d - b.d);
    out += faces.map((f) => f.svg).join('');
    out += line(pt(r0[0], r0[1], r0[2]), pt(r1[0], r1[1], r1[2]), shadeColor(color, 0.35), 1.6);
  }
  return out;
}

function renderHipIso(it, pt, depthOf) {
  const { w, h, color = '#6E9E45' } = it;
  const wallH = Math.max(20, Math.min(44, Math.min(w, h) * 0.42 + 12));
  const ridgeH = wallH + Math.max(12, Math.min(28, Math.min(w, h) * 0.25));
  const wallColor = '#F3EFE7';
  const stroke = shadeColor(color, -0.45);
  let out = drawGroundShadow(pt, w, h, 8, 7);
  out += drawBoxWalls(pt, depthOf, w, h, 0, wallH, wallColor, { stroke: '#94A3B8', strokeWidth: 0.7, windows: true });

  const faces = [];
  if (w >= h) {
    const r = h * 0.42;
    const pA = [r, h / 2, ridgeH];
    const pB = [w - r, h / 2, ridgeH];
    faces.push({
      d: depthOf(w / 2, 0),
      svg: poly([pt(0, 0, wallH), pt(w, 0, wallH), pt(...pB), pt(...pA)], shadeColor(color, 0.16), stroke, 0.85),
    });
    faces.push({
      d: depthOf(w / 2, h),
      svg: poly([pt(0, h, wallH), pt(w, h, wallH), pt(...pB), pt(...pA)], shadeColor(color, -0.2), stroke, 0.85),
    });
    faces.push({
      d: depthOf(0, h / 2),
      svg: poly([pt(0, 0, wallH), pt(0, h, wallH), pt(...pA)], color, stroke, 0.85),
    });
    faces.push({
      d: depthOf(w, h / 2),
      svg: poly([pt(w, 0, wallH), pt(w, h, wallH), pt(...pB)], shadeColor(color, -0.1), stroke, 0.85),
    });
    faces.sort((a, b) => a.d - b.d);
    out += faces.map((f) => f.svg).join('');
    out += line(pt(...pA), pt(...pB), shadeColor(color, 0.35), 1.6);
  } else {
    const r = w * 0.42;
    const pA = [w / 2, r, ridgeH];
    const pB = [w / 2, h - r, ridgeH];
    faces.push({
      d: depthOf(0, h / 2),
      svg: poly([pt(0, 0, wallH), pt(0, h, wallH), pt(...pB), pt(...pA)], shadeColor(color, 0.16), stroke, 0.85),
    });
    faces.push({
      d: depthOf(w, h / 2),
      svg: poly([pt(w, 0, wallH), pt(w, h, wallH), pt(...pB), pt(...pA)], shadeColor(color, -0.2), stroke, 0.85),
    });
    faces.push({
      d: depthOf(w / 2, 0),
      svg: poly([pt(0, 0, wallH), pt(w, 0, wallH), pt(...pA)], color, stroke, 0.85),
    });
    faces.push({
      d: depthOf(w / 2, h),
      svg: poly([pt(0, h, wallH), pt(w, h, wallH), pt(...pB)], shadeColor(color, -0.1), stroke, 0.85),
    });
    faces.sort((a, b) => a.d - b.d);
    out += faces.map((f) => f.svg).join('');
    out += line(pt(...pA), pt(...pB), shadeColor(color, 0.35), 1.6);
  }
  return out;
}

function renderDomeIso(it, pt) {
  const { w, h, color = '#4A90C2' } = it;
  const colH = 22;
  const archH = Math.max(16, Math.min(28, Math.min(w, h) * 0.25));
  const stroke = shadeColor(color, -0.4);
  let out = drawGroundShadow(pt, w, h, 8, 7);
  // Concrete base
  out += poly([pt(0, 0, 0), pt(w, 0, 0), pt(w, h, 0), pt(0, h, 0)], '#CBD5E1', '#94A3B8', 0.8);
  // Corner pillars
  const pillars = [
    [3, 3],
    [w - 3, 3],
    [w - 3, h - 3],
    [3, h - 3],
  ];
  for (const [px, py] of pillars) {
    out += line(pt(px, py, 0), pt(px, py, colH), '#64748B', 2.6);
  }
  // Curved barrel vault strips
  const steps = 6;
  const alongX = w >= h;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const z0 = colH + Math.sin(t0 * Math.PI) * archH;
    const z1 = colH + Math.sin(t1 * Math.PI) * archH;
    const shade = 0.22 - Math.abs((t0 + t1) / 2 - 0.38) * 0.55;
    if (alongX) {
      out += poly(
        [pt(0, t0 * h, z0), pt(w, t0 * h, z0), pt(w, t1 * h, z1), pt(0, t1 * h, z1)],
        shadeColor(color, shade),
        stroke,
        0.65
      );
    } else {
      out += poly(
        [pt(t0 * w, 0, z0), pt(t0 * w, h, z0), pt(t1 * w, h, z1), pt(t1 * w, 0, z1)],
        shadeColor(color, shade),
        stroke,
        0.65
      );
    }
  }
  return out;
}

function renderParkingIso(it, pt) {
  const { w, h, color = '#9AA3AD' } = it;
  const colH = 18;
  let out = drawGroundShadow(pt, w, h, 5, 4);
  out += poly([pt(0, 0, 0), pt(w, 0, 0), pt(w, h, 0), pt(0, h, 0)], '#94A3B8', '#64748B', 0.7);
  // Posts
  const xs = [4, w - 4];
  const ys = [4, h / 2, h - 4];
  for (const x of xs) {
    for (const y of ys) {
      out += line(pt(x, y, 0), pt(x, y, colH), '#475569', 1.8);
    }
  }
  // Striped corrugated awning
  const stripes = 5;
  for (let i = 0; i < stripes; i++) {
    const t0 = i / stripes;
    const t1 = (i + 1) / stripes;
    const fill = i % 2 === 0 ? shadeColor(color, 0.14) : shadeColor(color, -0.06);
    out += poly(
      [pt(0, t0 * h, colH + 3), pt(w, t0 * h, colH + 3), pt(w, t1 * h, colH), pt(0, t1 * h, colH)],
      fill,
      shadeColor(color, -0.35),
      0.6
    );
  }
  return out;
}

function renderSalaIso(it, pt) {
  const { w, h, color = '#B5562C' } = it;
  const baseH = 4;
  const colH = 18;
  const peakH = 34;
  let out = drawGroundShadow(pt, w, h, 5, 5);
  out += poly([pt(0, 0, baseH), pt(w, 0, baseH), pt(w, h, baseH), pt(0, h, baseH)], '#D6C7B2', '#8B7355', 0.7);
  for (const [px, py] of [[4, 4], [w - 4, 4], [w - 4, h - 4], [4, h - 4]]) {
    out += line(pt(px, py, baseH), pt(px, py, colH), '#78350F', 2.2);
  }
  const apex = pt(w / 2, h / 2, peakH);
  const stroke = shadeColor(color, -0.4);
  out += poly([pt(-3, -3, colH), pt(w + 3, -3, colH), apex], shadeColor(color, 0.16), stroke, 0.8);
  out += poly([pt(w + 3, -3, colH), pt(w + 3, h + 3, colH), apex], shadeColor(color, -0.06), stroke, 0.8);
  out += poly([pt(w + 3, h + 3, colH), pt(-3, h + 3, colH), apex], shadeColor(color, -0.2), stroke, 0.8);
  out += poly([pt(-3, h + 3, colH), pt(-3, -3, colH), apex], shadeColor(color, 0.04), stroke, 0.8);
  return out;
}

function renderTreeIso(it, pt) {
  const { w, h, color = '#3F8A35' } = it;
  const r = Math.max(10, Math.min(w, h) * 0.52);
  const base = pt(w / 2, h / 2, 0);
  const top = pt(w / 2, h / 2, r * 1.45);
  let out = `<ellipse cx="${(base[0] + 5).toFixed(1)}" cy="${(base[1] + 2).toFixed(1)}" rx="${(r * 0.9).toFixed(1)}" ry="${(r * 0.45).toFixed(1)}" fill="rgba(15,23,42,0.16)"/>`;
  out += line(base, pt(w / 2, h / 2, r * 0.85), '#784A26', Math.max(2.6, r * 0.24));
  out += `<circle cx="${top[0].toFixed(1)}" cy="${(top[1] + r * 0.22).toFixed(1)}" r="${(r * 0.78).toFixed(1)}" fill="${shadeColor(color, -0.18)}"/>`;
  out += `<circle cx="${(top[0] - r * 0.28).toFixed(1)}" cy="${top[1].toFixed(1)}" r="${(r * 0.62).toFixed(1)}" fill="${color}"/>`;
  out += `<circle cx="${(top[0] + r * 0.24).toFixed(1)}" cy="${(top[1] - r * 0.14).toFixed(1)}" r="${(r * 0.55).toFixed(1)}" fill="${shadeColor(color, 0.2)}"/>`;
  return out;
}

function renderPalmIso(it, pt) {
  const { w, h, color = '#4F9A3A' } = it;
  const r = Math.max(10, Math.min(w, h) * 0.56);
  const base = pt(w / 2, h / 2, 0);
  const crown = pt(w / 2 + 2, h / 2 - 2, r * 2.1);
  let out = `<ellipse cx="${(base[0] + 6).toFixed(1)}" cy="${(base[1] + 2).toFixed(1)}" rx="${(r * 0.85).toFixed(1)}" ry="${(r * 0.36).toFixed(1)}" fill="rgba(15,23,42,0.15)"/>`;
  out += `<path d="M${base[0].toFixed(1)} ${base[1].toFixed(1)} Q${((base[0] + crown[0]) / 2 + 3).toFixed(1)} ${((base[1] + crown[1]) / 2).toFixed(1)} ${crown[0].toFixed(1)} ${crown[1].toFixed(1)}" stroke="#8B5A2B" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const angles = [0, 60, 120, 180, 240, 300];
  for (let i = 0; i < angles.length; i++) {
    const a = (angles[i] * Math.PI) / 180;
    const ex = crown[0] + Math.cos(a) * r * 1.15;
    const ey = crown[1] + Math.sin(a) * r * 0.65 + 4;
    const mx = crown[0] + Math.cos(a) * r * 0.6;
    const my = crown[1] + Math.sin(a) * r * 0.3 - 3;
    out += `<path d="M${crown[0].toFixed(1)} ${crown[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${i % 2 === 0 ? color : shadeColor(color, 0.16)}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  return out;
}

function renderFlagIso(it, pt) {
  const { w, h } = it;
  const b = pt(w / 2, h / 2, 0);
  const top = pt(w / 2, h / 2, 62);
  let out = `<ellipse cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" rx="9" ry="5" fill="#E2E8F0" stroke="#94A3B8" stroke-width="0.9"/>`;
  out += line(b, top, '#F8FAFC', 2.6);
  out += line(b, top, '#64748B', 1);
  // Thai tricolor flag
  const fx = top[0];
  const fy = top[1] + 2;
  out += `<rect x="${fx.toFixed(1)}" y="${fy.toFixed(1)}" width="18" height="2.4" fill="#DC2626"/>`;
  out += `<rect x="${fx.toFixed(1)}" y="${(fy + 2.4).toFixed(1)}" width="18" height="2.4" fill="#FFFFFF"/>`;
  out += `<rect x="${fx.toFixed(1)}" y="${(fy + 4.8).toFixed(1)}" width="18" height="4.8" fill="#1E3A8A"/>`;
  out += `<rect x="${fx.toFixed(1)}" y="${(fy + 9.6).toFixed(1)}" width="18" height="2.4" fill="#FFFFFF"/>`;
  out += `<rect x="${fx.toFixed(1)}" y="${(fy + 12).toFixed(1)}" width="18" height="2.4" fill="#DC2626"/>`;
  out += `<rect x="${fx.toFixed(1)}" y="${fy.toFixed(1)}" width="18" height="14.4" fill="none" stroke="#334155" stroke-width="0.4"/>`;
  return out;
}

function renderCylinderIso(cx, cy, rx, ry, z0, z1, color, stroke = '') {
  const bY = cy - z0;
  const tY = cy - z1;
  const st = stroke ? ` stroke="${stroke}" stroke-width="0.8"` : '';
  return (
    `<path d="M${(cx - rx).toFixed(1)} ${bY.toFixed(1)} L${(cx - rx).toFixed(1)} ${tY.toFixed(1)} A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${(cx + rx).toFixed(1)} ${tY.toFixed(1)} L${(cx + rx).toFixed(1)} ${bY.toFixed(1)} A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${(cx - rx).toFixed(1)} ${bY.toFixed(1)} Z" fill="${shadeColor(color, -0.08)}"${st}/>` +
    `<ellipse cx="${cx.toFixed(1)}" cy="${tY.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${shadeColor(color, 0.22)}"${st}/>`
  );
}

function renderTankIso(it, pt) {
  const { w, h, color = '#2E86DE' } = it;
  const base = pt(w / 2, h / 2, 0);
  const rx = Math.max(8, Math.min(w, h) * 0.42);
  const ry = rx * 0.52;
  return (
    `<ellipse cx="${(base[0] + 4).toFixed(1)}" cy="${(base[1] + 2).toFixed(1)}" rx="${(rx * 1.1).toFixed(1)}" ry="${(ry * 1.1).toFixed(1)}" fill="rgba(15,23,42,0.16)"/>` +
    renderCylinderIso(base[0], base[1], rx, ry, 0, 26, color, shadeColor(color, -0.45))
  );
}

function renderTowerIso(it, pt) {
  const { w, h, color = '#2E86DE' } = it;
  const base = pt(w / 2, h / 2, 0);
  const rx = Math.max(10, Math.min(w, h) * 0.34);
  const ry = rx * 0.52;
  let out = `<ellipse cx="${(base[0] + 5).toFixed(1)}" cy="${(base[1] + 2).toFixed(1)}" rx="${(rx * 1.1).toFixed(1)}" ry="${(ry * 1.1).toFixed(1)}" fill="rgba(15,23,42,0.16)"/>`;
  // 4 steel legs
  for (const [lx, ly] of [[-rx * 0.7, -ry * 0.6], [rx * 0.7, -ry * 0.6], [rx * 0.7, ry * 0.6], [-rx * 0.7, ry * 0.6]]) {
    out += line([base[0] + lx, base[1] + ly], [base[0] + lx * 0.85, base[1] + ly * 0.85 - 42], '#475569', 2);
  }
  out += renderCylinderIso(base[0], base[1], rx, ry, 42, 62, color, shadeColor(color, -0.45));
  return out;
}

function renderShrineIso(it, pt) {
  const { w, h, color = '#C0392B' } = it;
  const base = pt(w / 2, h / 2, 0);
  let out = `<ellipse cx="${(base[0] + 4).toFixed(1)}" cy="${(base[1] + 2).toFixed(1)}" rx="10" ry="5" fill="rgba(15,23,42,0.15)"/>`;
  out += line(base, pt(w / 2, h / 2, 24), '#F8FAFC', 4);
  out += line(base, pt(w / 2, h / 2, 24), '#94A3B8', 1);
  const top = pt(w / 2, h / 2, 24);
  out += `<rect x="${(top[0] - 8).toFixed(1)}" y="${(top[1] - 10).toFixed(1)}" width="16" height="10" fill="#FEF3C7" stroke="#B45309" stroke-width="0.8"/>`;
  out += `<polygon points="${(top[0] - 11).toFixed(1)},${(top[1] - 10).toFixed(1)} ${(top[0] + 11).toFixed(1)},${(top[1] - 10).toFixed(1)} ${top[0].toFixed(1)},${(top[1] - 24).toFixed(1)}" fill="${color}" stroke="${shadeColor(color, -0.4)}" stroke-width="0.8"/>`;
  return out;
}

function renderBuddhaIso(it, pt) {
  const { w, h, color = '#D4A017' } = it;
  const base = pt(w / 2, h / 2, 0);
  let out = `<ellipse cx="${(base[0] + 4).toFixed(1)}" cy="${(base[1] + 2).toFixed(1)}" rx="12" ry="6" fill="rgba(15,23,42,0.16)"/>`;
  out += renderCylinderIso(base[0], base[1], 11, 5.5, 0, 10, '#F1F5F9', '#94A3B8');
  const p = pt(w / 2, h / 2, 10);
  out += `<circle cx="${p[0].toFixed(1)}" cy="${(p[1] - 16).toFixed(1)}" r="10" fill="#FEF3C7" opacity="0.65"/>`;
  out += `<path d="M${(p[0] - 9).toFixed(1)} ${p[1].toFixed(1)} Q${p[0].toFixed(1)} ${(p[1] - 16).toFixed(1)} ${(p[0] + 9).toFixed(1)} ${p[1].toFixed(1)} Z" fill="${color}" stroke="#92400E" stroke-width="0.6"/>`;
  out += `<circle cx="${p[0].toFixed(1)}" cy="${(p[1] - 14).toFixed(1)}" r="4.5" fill="${shadeColor(color, 0.15)}" stroke="#92400E" stroke-width="0.6"/>`;
  out += `<polygon points="${(p[0] - 2).toFixed(1)},${(p[1] - 18).toFixed(1)} ${(p[0] + 2).toFixed(1)},${(p[1] - 18).toFixed(1)} ${p[0].toFixed(1)},${(p[1] - 25).toFixed(1)}" fill="${shadeColor(color, 0.25)}"/>`;
  return out;
}

function renderSignIso(it, pt, depthOf) {
  const { w, h, color = '#E8742C' } = it;
  let out = drawGroundShadow(pt, w, h, 3, 3);
  out += drawBoxWalls(pt, depthOf, w, h, 0, 14, color, { stroke: shadeColor(color, -0.45), strokeWidth: 0.7 });
  out += poly([pt(0, 0, 14), pt(w, 0, 14), pt(w, h, 14), pt(0, h, 14)], shadeColor(color, 0.2), shadeColor(color, -0.45), 0.7);
  return out;
}

function getLabelElevation(type, w, h) {
  switch (type) {
    case 'gable':
    case 'roof':
      return Math.max(20, Math.min(44, Math.min(w, h) * 0.42 + 12)) + Math.max(12, Math.min(26, Math.min(w, h) * 0.24)) + 10;
    case 'dome':
      return 22 + Math.max(16, Math.min(28, Math.min(w, h) * 0.25)) + 8;
    case 'tower':
      return 70;
    case 'flag':
      return 72;
    case 'sala':
      return 42;
    case 'shrine':
      return 50;
    case 'buddha':
      return 44;
    case 'tank':
      return 34;
    case 'parking':
      return 28;
    case 'sign':
      return 24;
    default:
      return 8;
  }
}

/**
 * Render an entire campus plan as a 2.5D Isometric SVG scene.
 * Returns { bodyMarkup, viewBox, aspect } ready for SvgCampusMapView.
 */
export function buildIsoScene(plan, selectedId = null, viewAngleDeg = 0) {
  const items = plan?.items || [];
  if (!items.length) {
    return {
      bodyMarkup: '',
      viewBox: { x: -300, y: -200, w: 600, h: 400 },
      aspect: 1.5,
    };
  }

  // World bounding box for ground slab & rotation pivot
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  items.forEach((it) => {
    getItemWorldCorners(it).forEach(([wx, wy]) => {
      if (wx < minX) minX = wx;
      if (wy < minY) minY = wy;
      if (wx > maxX) maxX = wx;
      if (wy > maxY) maxY = wy;
    });
  });
  const pad = 42;
  minX -= pad;
  minY -= pad;
  maxX += pad;
  maxY += pad;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  // Isometric campus base slab (grass top + soil skirt)
  const slabCorners = [
    [minX, minY],
    [maxX, minY],
    [maxX, maxY],
    [minX, maxY],
  ].map(([wx, wy]) => rotateWorld(wx, wy, cx, cy, viewAngleDeg));

  const slabTop = slabCorners.map(([rx, ry]) => isoProject(rx, ry, 0));
  const slabBot = slabCorners.map(([rx, ry]) => isoProject(rx, ry, -16));

  let baseSvg = '';
  // Subtle drop shadow beneath whole island
  baseSvg += poly(
    slabCorners.map(([rx, ry]) => isoProject(rx + 6, ry + 6, -22)),
    'rgba(15,23,42,0.12)'
  );
  // Visible front skirts
  const slabEdges = [0, 1, 2, 3].map((i) => {
    const j = (i + 1) % 4;
    const d = (slabCorners[i][0] + slabCorners[i][1] + slabCorners[j][0] + slabCorners[j][1]) / 2;
    return { i, j, d };
  }).sort((a, b) => a.d - b.d);

  slabEdges.slice(2).forEach((e, idx) => {
    baseSvg += poly(
      [slabTop[e.i], slabTop[e.j], slabBot[e.j], slabBot[e.i]],
      idx === 0 ? '#A39171' : '#8A795D',
      '#6F6048',
      0.8
    );
  });
  // Grass lawn top surface
  baseSvg += poly(slabTop, '#EAF4E1', '#B7CE9E', 1.2);

  // Split ground vs extruded items
  const groundItems = [];
  const tallItems = [];

  items.forEach((it, origIdx) => {
    const { pt, depthOf } = makeItemProjector(it, cx, cy, viewAngleDeg);
    const centerDepth = depthOf(it.w / 2, it.h / 2);
    const entry = { it, origIdx, pt, depthOf, centerDepth };
    if (GROUND_TYPES.has(it.type)) {
      groundItems.push(entry);
    } else {
      tallItems.push(entry);
    }
  });

  // Ground items preserve layering with roads underneath fields/courts
  groundItems.sort((a, b) => {
    const aIsRoad = a.it.type === 'road' ? 0 : 1;
    const bIsRoad = b.it.type === 'road' ? 0 : 1;
    if (aIsRoad !== bIsRoad) return aIsRoad - bIsRoad;
    return a.origIdx - b.origIdx;
  });

  // Extruded items depth-sorted back-to-front
  tallItems.sort((a, b) => a.centerDepth - b.centerDepth || a.origIdx - b.origIdx);

  const groundSvg = groundItems
    .map(({ it }) => {
      const m = getItemGroundMatrix(it, cx, cy, viewAngleDeg);
      const active = selectedId === it.id;
      const shape = getItemShapeSvg(it);
      const sel = active
        ? `<rect x="-3" y="-3" width="${it.w + 6}" height="${it.h + 6}" fill="none" stroke="#059669" stroke-width="3.5" stroke-dasharray="7 4" rx="2"/>`
        : '';
      return `<g data-svg-item-id="${escXml(it.id)}" transform="${m}" style="cursor:pointer">${shape}${sel}<rect width="${it.w}" height="${it.h}" fill="transparent"/></g>`;
    })
    .join('');

  const tallSvg = tallItems
    .map(({ it, pt, depthOf }) => {
      const active = selectedId === it.id;
      let inner = '';
      if (it.type === 'gable') inner = renderGableIso(it, pt, depthOf);
      else if (it.type === 'roof') inner = renderHipIso(it, pt, depthOf);
      else if (it.type === 'dome') inner = renderDomeIso(it, pt);
      else if (it.type === 'parking') inner = renderParkingIso(it, pt);
      else if (it.type === 'sala') inner = renderSalaIso(it, pt);
      else if (it.type === 'tree') inner = renderTreeIso(it, pt);
      else if (it.type === 'palm') inner = renderPalmIso(it, pt);
      else if (it.type === 'flag') inner = renderFlagIso(it, pt);
      else if (it.type === 'tank') inner = renderTankIso(it, pt);
      else if (it.type === 'tower') inner = renderTowerIso(it, pt);
      else if (it.type === 'shrine') inner = renderShrineIso(it, pt);
      else if (it.type === 'buddha') inner = renderBuddhaIso(it, pt);
      else if (it.type === 'sign') inner = renderSignIso(it, pt, depthOf);
      else {
        // Fallback for custom image icons: upright billboard or ground tile
        const m = getItemGroundMatrix(it, cx, cy, viewAngleDeg);
        inner = `<g transform="${m}">${getItemShapeSvg(it)}</g>`;
      }

      if (active) {
        inner =
          poly(
            [pt(-4, -4, 1), pt(it.w + 4, -4, 1), pt(it.w + 4, it.h + 4, 1), pt(-4, it.h + 4, 1)],
            'rgba(16,185,129,0.16)',
            '#059669',
            2.4
          ) + inner;
      }

      return `<g data-svg-item-id="${escXml(it.id)}" style="cursor:pointer">${inner}</g>`;
    })
    .join('');

  // Floating crisp number/name pins above buildings
  const labelSvg = items
    .map((it) => {
      if (SKIP_LABEL_TYPES.has(it.type)) return '';
      const no = String(it.no || '').trim();
      const shortName = String(it.name || '').replace(/\|/g, ' ').trim();
      if (!no && !shortName) return '';
      const { pt } = makeItemProjector(it, cx, cy, viewAngleDeg);
      const elev = getLabelElevation(it.type, it.w, it.h);
      const [lx, ly] = pt(it.w / 2, it.h / 2, elev);
      const active = selectedId === it.id;

      if (no) {
        const fill = active ? '#059669' : '#0F172A';
        return (
          `<g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)})" pointer-events="none">` +
          `<circle cx="0" cy="0" r="${active ? 12 : 10.5}" fill="${fill}" stroke="#FFFFFF" stroke-width="2"/>` +
          `<text x="0" y="3.8" text-anchor="middle" font-family="Sarabun, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">${escXml(no)}</text>` +
          `</g>`
        );
      }
      return '';
    })
    .join('');

  // Compute tight viewBox around the projected island + roof heights
  let vMinX = Infinity, vMinY = Infinity, vMaxX = -Infinity, vMaxY = -Infinity;
  [...slabTop, ...slabBot].forEach(([px, py]) => {
    if (px < vMinX) vMinX = px;
    if (py < vMinY) vMinY = py;
    if (px > vMaxX) vMaxX = px;
    if (py > vMaxY) vMaxY = py;
  });
  // Extra headroom at top for tall roofs / labels
  vMinY -= 82;
  vMaxY += 26;
  vMinX -= 32;
  vMaxX += 32;

  const vw = vMaxX - vMinX;
  const vh = vMaxY - vMinY;

  return {
    bodyMarkup: baseSvg + groundSvg + tallSvg + labelSvg,
    viewBox: { x: vMinX, y: vMinY, w: vw, h: vh },
    aspect: Math.max(0.8, Math.min(2.2, vw / vh)),
  };
}
