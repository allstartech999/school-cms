// SVG Campus Plan rendering, geometry, snapping, alignment, PNG export & A4 print engine.
// Adapted for School CMS from the Thai School Map Builder (แผนผังโรงเรียน).

export const SVG_MAP_BASE = { w: 745, h: 832 };

export const SVG_ITEM_TYPES = {
  gable: 'อาคาร (หลังคาจั่ว)',
  roof: 'อาคาร (หลังคาปั้นหยา)',
  dome: 'โดม (หลังคาโค้ง)',
  field: 'สนามฟุตบอล',
  basket: 'สนามบาส',
  multi: 'สนามกีฬาอเนกประสงค์',
  court: 'สนามตะกร้อ/วอลเลย์',
  playground: 'สนามเด็กเล่น',
  farm: 'แปลงเกษตร',
  crop: 'ไร่/สวน',
  pond: 'บ่อน้ำ/บ่อปลา',
  road: 'ถนน',
  tree: 'ต้นไม้',
  palm: 'ต้นมะพร้าว/ปาล์ม',
  flag: 'เสาธง',
  sign: 'ป้าย',
  parking: 'โรงจอดรถ (หลังคาลาย)',
  sala: 'ศาลา',
  compass: 'สัญลักษณ์ทิศ (เข็มทิศ)',
  tank: 'ถังเก็บน้ำ',
  tower: 'หอถังสูง',
  shrine: 'ศาลพระภูมิ',
  buddha: 'พระพุทธรูป',
  image: 'รูปภาพ (ไอคอนของฉัน)',
};

export const SVG_ITEM_CATEGORIES = {
  edu: { name: 'อาคารเรียนและการเรียนรู้', color: '#2563eb', badgeClass: 'bg-blue-50 text-blue-800 border-blue-200' },
  sport: { name: 'กีฬาและนันทนาการ', color: '#16a34a', badgeClass: 'bg-green-50 text-green-800 border-green-200' },
  farm: { name: 'เกษตร', color: '#65a30d', badgeClass: 'bg-lime-50 text-lime-800 border-lime-200' },
  service: { name: 'บริการและที่พัก', color: '#d97706', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  other: { name: 'อื่น ๆ', color: '#64748b', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const SVG_ITEM_DEFAULTS = {
  gable: { w: 120, h: 60, color: '#EE8A3C', cat: 'edu', name: 'อาคารใหม่' },
  roof: { w: 80, h: 70, color: '#6E9E45', cat: 'edu', name: 'อาคารใหม่' },
  dome: { w: 140, h: 90, color: '#4A90C2', cat: 'sport', name: 'โดมอเนกประสงค์' },
  field: { w: 170, h: 280, color: '#138A1E', cat: 'sport', name: 'สนามฟุตบอล' },
  basket: { w: 200, h: 85, color: '#F08C3A', cat: 'sport', name: 'สนามบาส' },
  multi: { w: 200, h: 85, color: '#1E88E5', cat: 'sport', name: 'สนามกีฬาอเนกประสงค์' },
  court: { w: 60, h: 80, color: '#8BC17A', cat: 'sport', name: 'สนามตะกร้อ' },
  playground: { w: 160, h: 55, color: '#F6D96B', cat: 'sport', name: 'สนามเด็กเล่น' },
  farm: { w: 80, h: 110, color: '#F3E3C3', cat: 'farm', name: 'แปลงเกษตร' },
  crop: { w: 100, h: 200, color: '#CFE6B3', cat: 'farm', name: 'ไร่' },
  pond: { w: 70, h: 45, color: '#7CC6EE', cat: 'farm', name: 'บ่อเลี้ยงปลา' },
  road: { w: 200, h: 25, color: '#C9C9C9', cat: 'other', name: 'ถนน' },
  tree: { w: 28, h: 30, color: '#3F8A35', cat: 'other', name: '' },
  palm: { w: 24, h: 26, color: '#4F9A3A', cat: 'other', name: '' },
  flag: { w: 18, h: 30, color: '#C0392B', cat: 'other', name: 'เสาธง' },
  sign: { w: 100, h: 26, color: '#E8742C', cat: 'service', name: 'ป้ายโรงเรียน' },
  parking: { w: 80, h: 100, color: '#9AA3AD', cat: 'service', name: 'โรงจอดรถ' },
  sala: { w: 55, h: 50, color: '#B5562C', cat: 'other', name: 'ศาลา' },
  compass: { w: 80, h: 80, color: '#C0392B', cat: 'other', name: 'ทิศ' },
  tank: { w: 40, h: 48, color: '#2E86DE', cat: 'service', name: 'ถังเก็บน้ำ' },
  tower: { w: 46, h: 86, color: '#2E86DE', cat: 'service', name: 'หอถังสูง' },
  shrine: { w: 38, h: 56, color: '#C0392B', cat: 'other', name: 'ศาลพระภูมิ' },
  buddha: { w: 42, h: 58, color: '#D4A017', cat: 'other', name: 'พระพุทธรูป' },
  image: { w: 50, h: 50, color: '#9AA3AD', cat: 'other', name: 'ไอคอนของฉัน' },
};

export const SYMBOL_LEGEND_ROWS = [
  ['gable', '#6E9E45', 44, 24, 'อาคาร (หลังคาจั่ว)'],
  ['roof', '#EE8A3C', 36, 28, 'อาคาร (หลังคาปั้นหยา)'],
  ['dome', '#4A90C2', 44, 26, 'โดมอเนกประสงค์ (หลังคาโค้ง)'],
  ['tree', '#3F8A35', 26, 28, 'ต้นไม้'],
  ['palm', '#4F9A3A', 24, 26, 'ต้นมะพร้าว / ปาล์ม'],
  ['road', '#C9C9C9', 44, 14, 'ถนน'],
  ['pond', '#7CC6EE', 40, 24, 'บ่อน้ำ'],
  ['flag', '#C0392B', 16, 26, 'เสาธง'],
  ['compass', '#C0392B', 34, 34, 'สัญลักษณ์ทิศ (น = เหนือ)'],
  ['tank', '#2E86DE', 22, 26, 'ถังเก็บน้ำ'],
  ['tower', '#2E86DE', 20, 36, 'หอถังสูง'],
  ['shrine', '#C0392B', 24, 36, 'ศาลพระภูมิ'],
  ['buddha', '#D4A017', 26, 36, 'พระพุทธรูป'],
];

export const DEFAULT_SVG_TEMPLATE_ITEMS = [
  { id: 't-road-main', no: '', name: 'ถนนหน้าโรงเรียน', detail: '', trot: '', type: 'road', category: 'other', img: '', x: 30, y: 740, w: 685, h: 36, rot: 0, color: '#C9C9C9' },
  { id: 't-road-in', no: '', name: 'ทางเข้าหลัก', detail: '', trot: '', type: 'road', category: 'other', img: '', x: 354, y: 505, w: 38, h: 240, rot: 0, color: '#D4D4D4' },
  { id: 't-sign', no: '', name: 'ป้ายโรงเรียน', detail: 'ประตูทางเข้าหลัก', trot: '', type: 'sign', category: 'service', img: '', x: 323, y: 706, w: 100, h: 26, rot: 0, color: '#E8742C' },
  { id: 't-field', no: '6', name: 'สนามฟุตบอล', detail: 'พื้นที่กิจกรรมและพลศึกษา', trot: '', type: 'field', category: 'sport', img: '', x: 248, y: 245, w: 250, h: 175, rot: 0, color: '#138A1E' },
  { id: 't-flag', no: '7', name: 'เสาธง', detail: 'ลานหน้าเสาธง', trot: '', type: 'flag', category: 'other', img: '', x: 364, y: 448, w: 18, h: 34, rot: 0, color: '#C0392B' },
  { id: 't-bld-1', no: '1', name: 'อาคารอำนวยการ', detail: 'ห้องผู้อำนวยการ งานทะเบียน ธุรการ', trot: '', type: 'roof', category: 'edu', img: '', x: 273, y: 120, w: 200, h: 76, rot: 0, color: '#6E9E45' },
  { id: 't-bld-2', no: '2', name: 'อาคารเรียน|หลัก', detail: 'แบบ สปช.105/29', trot: '', type: 'gable', category: 'edu', img: '', x: 80, y: 250, w: 82, h: 180, rot: 0, color: '#EE8A3C' },
  { id: 't-hall', no: '3', name: 'หอประชุม|อเนกประสงค์', detail: 'สถานที่จัดพิธีการและกิจกรรม', trot: '', type: 'roof', category: 'edu', img: '', x: 540, y: 230, w: 135, h: 105, rot: 0, color: '#5D8AA8' },
  { id: 't-canteen', no: '4', name: 'โรงอาหาร', detail: 'บริการอาหารกลางวันและสวัสดิการ', trot: '', type: 'gable', category: 'service', img: '', x: 540, y: 375, w: 135, h: 72, rot: 0, color: '#C8642B' },
  { id: 't-basket', no: '5', name: 'สนามบาส', detail: 'สนามกีฬาเอนกประสงค์', trot: '', type: 'basket', category: 'sport', img: '', x: 90, y: 500, w: 195, h: 90, rot: 0, color: '#F08C3A' },
  { id: 't-play', no: '8', name: 'สนามเด็กเล่น', detail: 'พื้นที่เรียนรู้ระดับปฐมวัย', trot: '', type: 'playground', category: 'sport', img: '', x: 450, y: 520, w: 165, h: 60, rot: 0, color: '#F6D96B' },
  { id: 't-parking', no: '9', name: 'โรงจอดรถ', detail: 'ที่จอดรถครูและบุคลากร', trot: '', type: 'parking', category: 'service', img: '', x: 520, y: 615, w: 130, h: 75, rot: 0, color: '#9AA3AD' },
  { id: 't-farm', no: '10', name: 'แปลงเกษตร', detail: 'ศูนย์การเรียนรู้เศรษฐกิจพอเพียง', trot: '', type: 'farm', category: 'farm', img: '', x: 85, y: 618, w: 105, h: 85, rot: 0, color: '#F3E3C3' },
  { id: 't-pond', no: '11', name: 'บ่อเลี้ยงปลา', detail: 'แหล่งน้ำและฐานเกษตร', trot: '', type: 'pond', category: 'farm', img: '', x: 205, y: 632, w: 80, h: 56, rot: 0, color: '#7CC6EE' },
  { id: 't-shrine', no: '12', name: 'ศาลพระภูมิ', detail: '', trot: '', type: 'shrine', category: 'other', img: '', x: 416, y: 642, w: 36, h: 52, rot: 0, color: '#C0392B' },
  { id: 't-tower', no: '13', name: 'หอถังสูง', detail: '', trot: '', type: 'tower', category: 'service', img: '', x: 635, y: 112, w: 46, h: 84, rot: 0, color: '#2E86DE' },
  { id: 't-compass', no: '', name: 'ทิศ', detail: '', trot: '', type: 'compass', category: 'other', img: '', x: 74, y: 92, w: 80, h: 80, rot: 0, color: '#C0392B' },
  { id: 't-tree-1', no: '', name: '', detail: '', trot: '', type: 'tree', category: 'other', img: '', x: 215, y: 145, w: 30, h: 32, rot: 0, color: '#3F8A35' },
  { id: 't-tree-2', no: '', name: '', detail: '', trot: '', type: 'tree', category: 'other', img: '', x: 515, y: 145, w: 30, h: 32, rot: 0, color: '#3F8A35' },
  { id: 't-palm-1', no: '', name: '', detail: '', trot: '', type: 'palm', category: 'other', img: '', x: 318, y: 455, w: 26, h: 28, rot: 0, color: '#4F9A3A' },
  { id: 't-palm-2', no: '', name: '', detail: '', trot: '', type: 'palm', category: 'other', img: '', x: 406, y: 455, w: 26, h: 28, rot: 0, color: '#4F9A3A' },
];

export function escXml(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
  ));
}

export function toHex(c, fallback = '#888888') {
  return /^#[0-9a-f]{6}$/i.test(String(c || '').trim()) ? String(c).trim().toUpperCase() : fallback;
}

export function shadeColor(hex, amt) {
  let c = String(hex || '#888888').replace('#', '');
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  let n = parseInt(c, 16);
  if (Number.isNaN(n)) n = 0x888888;
  const r = n >> 16;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const f = (v) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export function driveImgUrl(u) {
  const s = String(u || '').trim();
  const m = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w600` : s;
}

function P(pts) {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('') + 'Z';
}

function shapeHip(w, h, c) {
  const o = shadeColor(c, -0.45);
  let s = '';
  let r;
  if (w >= h) {
    r = h / 2;
    s += `<path d="${P([[0, 0], [w, 0], [w - r, r], [r, r]])}" fill="${shadeColor(c, 0.2)}"/>`;
    s += `<path d="${P([[0, h], [w, h], [w - r, r], [r, r]])}" fill="${shadeColor(c, -0.22)}"/>`;
    s += `<path d="${P([[0, 0], [r, r], [0, h]])}" fill="${c}"/>`;
    s += `<path d="${P([[w, 0], [w - r, r], [w, h]])}" fill="${shadeColor(c, -0.1)}"/>`;
    s += `<path d="M0 0L${r} ${r}H${w - r}L${w} 0M0 ${h}L${r} ${r}M${w} ${h}L${w - r} ${r}" stroke="${o}" stroke-width="1" fill="none"/>`;
  } else {
    r = w / 2;
    s += `<path d="${P([[0, 0], [0, h], [r, h - r], [r, r]])}" fill="${shadeColor(c, 0.2)}"/>`;
    s += `<path d="${P([[w, 0], [w, h], [r, h - r], [r, r]])}" fill="${shadeColor(c, -0.22)}"/>`;
    s += `<path d="${P([[0, 0], [w, 0], [r, r]])}" fill="${c}"/>`;
    s += `<path d="${P([[0, h], [w, h], [r, h - r]])}" fill="${shadeColor(c, -0.1)}"/>`;
    s += `<path d="M0 0L${r} ${r}V${h - r}L0 ${h}M${w} 0L${r} ${r}M${w} ${h}L${r} ${h - r}" stroke="${o}" stroke-width="1" fill="none"/>`;
  }
  return `<g filter="url(#svg-map-shadow)">${s}<rect width="${w}" height="${h}" fill="none" stroke="${o}" stroke-width="1.4"/></g>`;
}

function shapeGable(w, h, c, ribs) {
  const o = shadeColor(c, -0.45);
  let s = '';
  let e;
  let i;
  if (h > w) {
    e = Math.min(w * 0.45, h * 0.3);
    s += `<path d="${P([[0, 0], [w / 2, e], [w / 2, h], [0, h]])}" fill="${shadeColor(c, 0.18)}"/>`;
    s += `<path d="${P([[w, 0], [w / 2, e], [w / 2, h], [w, h]])}" fill="${shadeColor(c, -0.2)}"/>`;
    s += `<path d="${P([[0, 0], [w, 0], [w / 2, e]])}" fill="${shadeColor(c, 0.42)}"/>`;
    if (ribs) {
      for (i = e + 8; i < h; i += 8) s += `<path d="M0 ${i}H${w}" stroke="${o}" stroke-opacity=".25"/>`;
    }
    s += `<path d="M${w / 2} ${e}V${h}" stroke="${shadeColor(c, 0.55)}" stroke-width="2"/>`;
    s += `<path d="M0 0L${w / 2} ${e}L${w} 0" stroke="${o}" fill="none"/>`;
  } else {
    e = Math.min(h * 0.45, w * 0.3);
    s += `<path d="${P([[0, 0], [e, h / 2], [w, h / 2], [w, 0]])}" fill="${shadeColor(c, 0.18)}"/>`;
    s += `<path d="${P([[0, h], [e, h / 2], [w, h / 2], [w, h]])}" fill="${shadeColor(c, -0.2)}"/>`;
    s += `<path d="${P([[0, 0], [0, h], [e, h / 2]])}" fill="${shadeColor(c, 0.42)}"/>`;
    if (ribs) {
      for (i = e + 8; i < w; i += 8) s += `<path d="M${i} 0V${h}" stroke="${o}" stroke-opacity=".25"/>`;
    }
    s += `<path d="M${e} ${h / 2}H${w}" stroke="${shadeColor(c, 0.55)}" stroke-width="2"/>`;
    s += `<path d="M0 0L${e} ${h / 2}L0 ${h}" stroke="${o}" fill="none"/>`;
  }
  return `<g filter="url(#svg-map-shadow)">${s}<rect width="${w}" height="${h}" fill="none" stroke="${o}" stroke-width="1.4"/></g>`;
}

function shapeTree(w, h, c) {
  const d = shadeColor(c, -0.38);
  const l = shadeColor(c, 0.28);
  const r = Math.min(w, h * 0.85) * 0.3;
  return `<g filter="url(#svg-map-shadow)"><rect x="${w * 0.44}" y="${h * 0.55}" width="${w * 0.12}" height="${h * 0.45}" fill="#7A4E2A"/>` +
    `<circle cx="${w * 0.3}" cy="${h * 0.45}" r="${r * 0.85}" fill="${d}"/>` +
    `<circle cx="${w * 0.7}" cy="${h * 0.45}" r="${r * 0.85}" fill="${d}"/>` +
    `<circle cx="${w * 0.5}" cy="${h * 0.32}" r="${r}" fill="${c}"/>` +
    `<circle cx="${w * 0.33}" cy="${h * 0.3}" r="${r * 0.7}" fill="${c}"/>` +
    `<circle cx="${w * 0.67}" cy="${h * 0.3}" r="${r * 0.7}" fill="${c}"/>` +
    `<circle cx="${w * 0.42}" cy="${h * 0.2}" r="${r * 0.38}" fill="${l}"/></g>`;
}

function shapePalm(w, h, c) {
  const cx = w / 2;
  const cy = h * 0.3;
  let s = `<path d="M${cx} ${h}Q${cx + w * 0.12} ${h * 0.65} ${cx} ${cy}" stroke="#8A5A2B" stroke-width="${Math.max(1.5, w * 0.08)}" fill="none"/>`;
  [-160, -120, -60, -20, 20, 160].forEach((a) => {
    s += `<ellipse cx="${cx + w * 0.22}" cy="${cy}" rx="${w * 0.24}" ry="${h * 0.07}" fill="${a % 40 === 0 ? c : shadeColor(c, -0.25)}" transform="rotate(${a} ${cx} ${cy})"/>`;
  });
  return `<g filter="url(#svg-map-shadow)">${s}</g>`;
}

function shapeCompass(w, h, c) {
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) / 2;
  let s = '';
  const pt = (a, L) => {
    const t = (a * Math.PI) / 180;
    return [cx + Math.sin(t) * L, cy - Math.cos(t) * L];
  };
  const star = (a, L, wd, c1, c2) => {
    const tip = pt(a, L);
    const lft = pt(a - 90, wd);
    const rgt = pt(a + 90, wd);
    return `<path d="${P([[cx, cy], tip, lft])}" fill="${c1}"/><path d="${P([[cx, cy], tip, rgt])}" fill="${c2}"/>`;
  };
  s += `<circle cx="${cx}" cy="${cy}" r="${R * 0.98}" fill="#fff" stroke="#1B1F24" stroke-width="${Math.max(1.2, R * 0.04)}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R * 0.66}" fill="none" stroke="#9AA3AD" stroke-width="${Math.max(0.6, R * 0.015)}"/>`;
  [45, 135, 225, 315].forEach((a) => { s += star(a, R * 0.48, R * 0.1, '#B8C0C8', '#7E8892'); });
  s += star(90, R * 0.7, R * 0.15, '#3A4048', '#1B1F24');
  s += star(180, R * 0.7, R * 0.15, '#3A4048', '#1B1F24');
  s += star(270, R * 0.7, R * 0.15, '#3A4048', '#1B1F24');
  s += star(0, R * 0.78, R * 0.15, shadeColor(c, 0.15), shadeColor(c, -0.3));
  s += `<circle cx="${cx}" cy="${cy}" r="${R * 0.07}" fill="#fff" stroke="#1B1F24" stroke-width="${Math.max(0.6, R * 0.02)}"/>`;
  const fs = Math.max(7, R * 0.22);
  [[0, 'น', c], [90, 'ออ', '#1B1F24'], [180, 'ต', '#1B1F24'], [270, 'ตก', '#1B1F24']].forEach((d) => {
    const p2 = pt(d[0], R * 0.83);
    s += `<text x="${p2[0]}" y="${p2[1] + fs * 0.36}" text-anchor="middle" font-family="Sarabun,Prompt,sans-serif" font-weight="700" font-size="${fs}" fill="${d[2]}" transform="rotate(${d[0]} ${p2[0]} ${p2[1]})">${d[1]}</text>`;
  });
  return `<g filter="url(#svg-map-shadow)">${s}</g>`;
}

function tankBody(x, y, w, h, c) {
  const ry = Math.min(h * 0.14, w * 0.22);
  const o = shadeColor(c, -0.45);
  let s = '';
  s += `<path d="M${x} ${y + ry}V${y + h - ry}A${w / 2} ${ry} 0 0 0 ${x + w} ${y + h - ry}V${y + ry}Z" fill="${c}" stroke="${o}" stroke-width="1.2"/>`;
  s += `<rect x="${x + w * 0.12}" y="${y + ry}" width="${w * 0.16}" height="${h - ry * 1.6}" fill="${shadeColor(c, 0.4)}" opacity=".75"/>`;
  s += `<rect x="${x + w * 0.72}" y="${y + ry}" width="${w * 0.28}" height="${h - ry * 1.4}" fill="${shadeColor(c, -0.28)}" opacity=".6"/>`;
  for (let i = 1; i <= 2; i += 1) {
    const by = y + ry + ((h - 2 * ry) * i) / 3;
    s += `<path d="M${x} ${by}A${w / 2} ${ry * 0.9} 0 0 0 ${x + w} ${by}" fill="none" stroke="${shadeColor(c, -0.35)}" stroke-width="1.2"/>`;
  }
  s += `<ellipse cx="${x + w / 2}" cy="${y + ry}" rx="${w / 2}" ry="${ry}" fill="${shadeColor(c, 0.3)}" stroke="${o}" stroke-width="1.2"/>`;
  s += `<ellipse cx="${x + w / 2}" cy="${y + ry}" rx="${w * 0.14}" ry="${ry * 0.35}" fill="${shadeColor(c, -0.2)}"/>`;
  return s;
}

function shapeTank(w, h, c) {
  return `<g filter="url(#svg-map-shadow)">${tankBody(0, 0, w, h, c)}</g>`;
}

function shapeTower(w, h, c) {
  const th = h * 0.45;
  const lg = '#6B7480';
  const top = th - Math.min(th * 0.14, w * 0.22) * 0.5;
  const l1 = w * 0.18;
  const r1 = w * 0.82;
  const l0 = 1;
  const r0 = w - 1;
  let s = `<path d="M${l1} ${top}L${l0} ${h}M${r1} ${top}L${r0} ${h}M${w * 0.4} ${top}L${w * 0.33} ${h}M${w * 0.6} ${top}L${w * 0.67} ${h}" stroke="${lg}" stroke-width="${Math.max(1.5, w * 0.05)}" stroke-linecap="round"/>`;
  const n = 3;
  for (let i = 0; i < n; i += 1) {
    const ya = top + ((h - top) * i) / n;
    const yb = top + ((h - top) * (i + 1)) / n;
    const xa = l1 + ((l0 - l1) * i) / n;
    const xb = l1 + ((l0 - l1) * (i + 1)) / n;
    const xc = r1 + ((r0 - r1) * i) / n;
    const xd = r1 + ((r0 - r1) * (i + 1)) / n;
    s += `<path d="M${xa} ${ya}L${xd} ${yb}M${xc} ${ya}L${xb} ${yb}M${xb} ${yb}H${xd}" stroke="${lg}" stroke-width="1" opacity=".8"/>`;
  }
  s += `<rect x="${w * 0.08}" y="${th - 2}" width="${w * 0.84}" height="4" rx="1" fill="#4A525C"/>`;
  s += tankBody(w * 0.1, 0, w * 0.8, th, c);
  return `<g filter="url(#svg-map-shadow)">${s}</g>`;
}

function shapeShrine(w, h, c) {
  const cx = w / 2;
  const gd = '#D4A017';
  const gdd = '#9C7410';
  const cr = '#FFF6E0';
  const sw = Math.max(0.8, w * 0.03);
  let s = '';
  s += `<rect x="${w * 0.25}" y="${h * 0.93}" width="${w * 0.5}" height="${h * 0.07}" rx="1" fill="#C9CED4" stroke="#7E8892" stroke-width="${sw}"/>`;
  s += `<rect x="${w * 0.39}" y="${h * 0.56}" width="${w * 0.22}" height="${h * 0.38}" fill="#F2F2F2" stroke="#7E8892" stroke-width="${sw}"/>`;
  s += `<rect x="${w * 0.33}" y="${h * 0.56}" width="${w * 0.34}" height="${h * 0.04}" fill="${gd}"/>`;
  s += `<rect x="${w * 0.06}" y="${h * 0.5}" width="${w * 0.88}" height="${h * 0.06}" rx="1" fill="${gd}" stroke="${gdd}" stroke-width="${sw}"/>`;
  for (let i = 0; i < 7; i += 1) {
    const px = w * 0.09 + i * w * 0.137;
    s += `<rect x="${px}" y="${h * 0.44}" width="${w * 0.04}" height="${h * 0.06}" fill="${gd}"/>`;
  }
  s += `<rect x="${w * 0.07}" y="${h * 0.435}" width="${w * 0.86}" height="${h * 0.018}" fill="${gd}"/>`;
  s += `<rect x="${w * 0.24}" y="${h * 0.29}" width="${w * 0.52}" height="${h * 0.21}" fill="${cr}" stroke="${gdd}" stroke-width="${sw}"/>`;
  s += `<rect x="${w * 0.24}" y="${h * 0.29}" width="${w * 0.06}" height="${h * 0.21}" fill="${gd}"/>`;
  s += `<rect x="${w * 0.7}" y="${h * 0.29}" width="${w * 0.06}" height="${h * 0.21}" fill="${gd}"/>`;
  s += `<path d="M${w * 0.4} ${h * 0.5}V${h * 0.36}Q${cx} ${h * 0.31} ${w * 0.6} ${h * 0.36}V${h * 0.5}Z" fill="${shadeColor(c, -0.25)}" stroke="${gd}" stroke-width="${sw}"/>`;
  s += `<path d="${P([[w * 0.1, h * 0.31], [w * 0.9, h * 0.31], [w * 0.68, h * 0.17], [w * 0.32, h * 0.17]])}" fill="${c}" stroke="${gd}" stroke-width="${sw * 1.4}" stroke-linejoin="round"/>`;
  s += `<path d="${P([[w * 0.28, h * 0.19], [w * 0.72, h * 0.19], [cx, h * 0.04]])}" fill="${shadeColor(c, -0.18)}" stroke="${gd}" stroke-width="${sw * 1.4}" stroke-linejoin="round"/>`;
  s += `<path d="M${w * 0.4} ${h * 0.17}L${cx} ${h * 0.08}L${w * 0.6} ${h * 0.17}" fill="none" stroke="${gd}" stroke-width="${sw}"/>`;
  s += `<path d="M${cx} ${h * 0.05}Q${cx + w * 0.02} ${h * -0.01} ${cx + w * 0.08} ${h * 0.005}" fill="none" stroke="${gd}" stroke-width="${sw * 1.6}" stroke-linecap="round"/>`;
  s += `<path d="M${w * 0.1} ${h * 0.31}Q${w * 0.03} ${h * 0.3} ${w * 0.04} ${h * 0.24}M${w * 0.9} ${h * 0.31}Q${w * 0.97} ${h * 0.3} ${w * 0.96} ${h * 0.24}" fill="none" stroke="${gd}" stroke-width="${sw * 1.6}" stroke-linecap="round"/>`;
  s += `<path d="M${w * 0.28} ${h * 0.19}Q${w * 0.22} ${h * 0.18} ${w * 0.23} ${h * 0.13}M${w * 0.72} ${h * 0.19}Q${w * 0.78} ${h * 0.18} ${w * 0.77} ${h * 0.13}" fill="none" stroke="${gd}" stroke-width="${sw * 1.4}" stroke-linecap="round"/>`;
  return `<g filter="url(#svg-map-shadow)">${s}</g>`;
}

function shapeDome(w, h, c) {
  const o = shadeColor(c, -0.45);
  const rx = Math.min(w, h) * 0.14;
  let s = '';
  if (w >= h) {
    const bands = [
      [0, 1, shadeColor(c, -0.22)],
      [0.06, 0.88, shadeColor(c, -0.06)],
      [0.16, 0.68, shadeColor(c, 0.12)],
      [0.27, 0.44, shadeColor(c, 0.28)],
      [0.37, 0.22, shadeColor(c, 0.42)],
    ];
    bands.forEach(([yFrac, hFrac, fill]) => {
      s += `<rect x="0" y="${h * yFrac}" width="${w}" height="${h * hFrac}" rx="${rx * hFrac}" fill="${fill}"/>`;
    });
    const bow = Math.min(10, w * 0.06);
    const step = Math.max(12, w / 9);
    for (let x = step; x < w - step * 0.4; x += step) {
      const t = (x / w - 0.5) * 2; // -1..1
      const qx = x + t * bow;
      s += `<path d="M${x} ${1}Q${qx} ${h / 2} ${x} ${h - 1}" stroke="${o}" stroke-opacity=".28" stroke-width="1" fill="none"/>`;
    }
    // End arch outlines for 3D curved dome feel
    s += `<path d="M${rx} 1Q${-rx * 0.15} ${h / 2} ${rx} ${h - 1}" stroke="${o}" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`;
    s += `<path d="M${w - rx} 1Q${w + rx * 0.15} ${h / 2} ${w - rx} ${h - 1}" stroke="${o}" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`;
    s += `<path d="M${rx * 0.6} ${h * 0.48}H${w - rx * 0.6}" stroke="${shadeColor(c, 0.62)}" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;
  } else {
    const bands = [
      [0, 1, shadeColor(c, -0.22)],
      [0.06, 0.88, shadeColor(c, -0.06)],
      [0.16, 0.68, shadeColor(c, 0.12)],
      [0.27, 0.44, shadeColor(c, 0.28)],
      [0.37, 0.22, shadeColor(c, 0.42)],
    ];
    bands.forEach(([xFrac, wFrac, fill]) => {
      s += `<rect x="${w * xFrac}" y="0" width="${w * wFrac}" height="${h}" rx="${rx * wFrac}" fill="${fill}"/>`;
    });
    const bow = Math.min(10, h * 0.06);
    const step = Math.max(12, h / 9);
    for (let y = step; y < h - step * 0.4; y += step) {
      const t = (y / h - 0.5) * 2;
      const qy = y + t * bow;
      s += `<path d="M1 ${y}Q${w / 2} ${qy} ${w - 1} ${y}" stroke="${o}" stroke-opacity=".28" stroke-width="1" fill="none"/>`;
    }
    s += `<path d="M1 ${rx}Q${w / 2} ${-rx * 0.15} ${w - 1} ${rx}" stroke="${o}" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`;
    s += `<path d="M1 ${h - rx}Q${w / 2} ${h + rx * 0.15} ${w - 1} ${h - rx}" stroke="${o}" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`;
    s += `<path d="M${w * 0.48} ${rx * 0.6}V${h - rx * 0.6}" stroke="${shadeColor(c, 0.62)}" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;
  }
  return `<g filter="url(#svg-map-shadow)">${s}<rect width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${o}" stroke-width="1.4"/></g>`;
}

function shapeBuddha(w, h, c) {
  const cx = w / 2;
  const o = shadeColor(c, -0.45);
  const hi = shadeColor(c, 0.35);
  const mid = shadeColor(c, -0.16);
  const sw = Math.max(0.7, w * 0.025);
  let s = '';
  // Subtle halo behind head
  s += `<circle cx="${cx}" cy="${h * 0.27}" r="${w * 0.22}" fill="${hi}" fill-opacity=".35" stroke="${c}" stroke-opacity=".55" stroke-width="${sw}"/>`;
  // Pedestal base (ฐานชุกชี)
  s += `<rect x="${w * 0.12}" y="${h * 0.88}" width="${w * 0.76}" height="${h * 0.1}" rx="1.5" fill="#C9CED4" stroke="#7E8892" stroke-width="${sw}"/>`;
  s += `<rect x="${w * 0.17}" y="${h * 0.78}" width="${w * 0.66}" height="${h * 0.1}" rx="1.2" fill="${mid}" stroke="${o}" stroke-width="${sw}"/>`;
  // Lotus petals row (ฐานบัว)
  s += `<rect x="${w * 0.15}" y="${h * 0.72}" width="${w * 0.7}" height="${h * 0.065}" rx="2" fill="${c}" stroke="${o}" stroke-width="${sw}"/>`;
  for (let i = 0; i < 5; i += 1) {
    const px = w * 0.22 + i * w * 0.14;
    s += `<ellipse cx="${px}" cy="${h * 0.755}" rx="${w * 0.06}" ry="${h * 0.028}" fill="${hi}" stroke="${o}" stroke-width="${sw * 0.7}"/>`;
  }
  // Crossed legs (ขัดสมาธิ)
  s += `<path d="M${w * 0.18} ${h * 0.71}Q${w * 0.14} ${h * 0.6} ${w * 0.32} ${h * 0.58}H${w * 0.68}Q${w * 0.86} ${h * 0.6} ${w * 0.82} ${h * 0.71}Z" fill="${c}" stroke="${o}" stroke-width="${sw}"/>`;
  s += `<path d="M${w * 0.26} ${h * 0.67}Q${cx} ${h * 0.61} ${w * 0.74} ${h * 0.67}" fill="none" stroke="${mid}" stroke-width="${sw * 1.1}"/>`;
  // Torso & sloping shoulders
  s += `<path d="M${w * 0.33} ${h * 0.6}Q${w * 0.31} ${h * 0.44} ${w * 0.37} ${h * 0.38}H${w * 0.63}Q${w * 0.69} ${h * 0.44} ${w * 0.67} ${h * 0.6}Z" fill="${c}" stroke="${o}" stroke-width="${sw}"/>`;
  // Subtle folded robe highlight (จีวร)
  s += `<path d="M${w * 0.39} ${h * 0.39}L${w * 0.56} ${h * 0.59}" stroke="${hi}" stroke-width="${sw * 1.6}" stroke-linecap="round" opacity=".8"/>`;
  // Folded hands in meditation lap
  s += `<ellipse cx="${cx}" cy="${h * 0.615}" rx="${w * 0.11}" ry="${h * 0.032}" fill="${hi}" stroke="${o}" stroke-width="${sw * 0.8}"/>`;
  // Neck & Head
  s += `<rect x="${cx - w * 0.055}" y="${h * 0.33}" width="${w * 0.11}" height="${h * 0.06}" fill="${c}" stroke="${o}" stroke-width="${sw * 0.7}"/>`;
  s += `<ellipse cx="${w * 0.37}" cy="${h * 0.29}" rx="${w * 0.025}" ry="${h * 0.05}" fill="${c}" stroke="${o}" stroke-width="${sw * 0.7}"/>`;
  s += `<ellipse cx="${w * 0.63}" cy="${h * 0.29}" rx="${w * 0.025}" ry="${h * 0.05}" fill="${c}" stroke="${o}" stroke-width="${sw * 0.7}"/>`;
  s += `<ellipse cx="${cx}" cy="${h * 0.27}" rx="${w * 0.115}" ry="${h * 0.095}" fill="${c}" stroke="${o}" stroke-width="${sw}"/>`;
  // Ushnisha & flame finial (เกตุมาลา / พระรัศมี)
  s += `<ellipse cx="${cx}" cy="${h * 0.175}" rx="${w * 0.065}" ry="${h * 0.032}" fill="${mid}" stroke="${o}" stroke-width="${sw * 0.7}"/>`;
  s += `<path d="M${cx} ${h * 0.04}Q${cx + w * 0.055} ${h * 0.11} ${cx + w * 0.03} ${h * 0.16}H${cx - w * 0.03}Q${cx - w * 0.055} ${h * 0.11} ${cx} ${h * 0.04}Z" fill="${hi}" stroke="${o}" stroke-width="${sw * 0.8}"/>`;
  // Subtle brow/eyes highlight
  s += `<path d="M${cx - w * 0.055} ${h * 0.265}Q${cx - w * 0.03} ${h * 0.278} ${cx - w * 0.01} ${h * 0.268}M${cx + w * 0.01} ${h * 0.268}Q${cx + w * 0.03} ${h * 0.278} ${cx + w * 0.055} ${h * 0.265}" fill="none" stroke="${o}" stroke-width="${sw * 0.8}" stroke-linecap="round"/>`;
  return `<g filter="url(#svg-map-shadow)">${s}</g>`;
}

export function getItemShapeSvg(it) {
  const w = Math.max(6, Number(it.w) || 40);
  const h = Math.max(6, Number(it.h) || 40);
  const c = it.color || '#888888';
  const L = 'rgba(255,255,255,.95)';
  const cx = w / 2;
  const cy = h / 2;
  let m;
  let s = '';

  switch (it.type) {
    case 'roof':
    case 'sala':
      return shapeHip(w, h, c);
    case 'gable':
      return shapeGable(w, h, c, false);
    case 'dome':
      return shapeDome(w, h, c);
    case 'parking':
      return shapeGable(w, h, c, true);
    case 'field':
      m = Math.min(w, h) * 0.06;
      s = `<rect width="${w}" height="${h}" fill="${c}" stroke="${shadeColor(c, -0.3)}" stroke-width="1.5"/>`;
      s += `<rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" fill="none" stroke="${L}" stroke-width="1.6"/>`;
      s += `<circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) * 0.15}" fill="none" stroke="${L}" stroke-width="1.6"/><circle cx="${cx}" cy="${cy}" r="1.8" fill="#fff"/>`;
      if (h >= w) {
        s += `<path d="M${m} ${cy}H${w - m}" stroke="${L}" stroke-width="1.6"/>`;
        s += `<rect x="${w * 0.22}" y="${m}" width="${w * 0.56}" height="${h * 0.14}" fill="none" stroke="${L}" stroke-width="1.6"/>`;
        s += `<rect x="${w * 0.22}" y="${h - m - h * 0.14}" width="${w * 0.56}" height="${h * 0.14}" fill="none" stroke="${L}" stroke-width="1.6"/>`;
        s += `<rect x="${w * 0.37}" y="${m}" width="${w * 0.26}" height="${h * 0.05}" fill="none" stroke="${L}" stroke-width="1.4"/>`;
        s += `<rect x="${w * 0.37}" y="${h - m - h * 0.05}" width="${w * 0.26}" height="${h * 0.05}" fill="none" stroke="${L}" stroke-width="1.4"/>`;
      } else {
        s += `<path d="M${cx} ${m}V${h - m}" stroke="${L}" stroke-width="1.6"/>`;
        s += `<rect x="${m}" y="${h * 0.22}" width="${w * 0.14}" height="${h * 0.56}" fill="none" stroke="${L}" stroke-width="1.6"/>`;
        s += `<rect x="${w - m - w * 0.14}" y="${h * 0.22}" width="${w * 0.14}" height="${h * 0.56}" fill="none" stroke="${L}" stroke-width="1.6"/>`;
        s += `<rect x="${m}" y="${h * 0.37}" width="${w * 0.05}" height="${h * 0.26}" fill="none" stroke="${L}" stroke-width="1.4"/>`;
        s += `<rect x="${w - m - w * 0.05}" y="${h * 0.37}" width="${w * 0.05}" height="${h * 0.26}" fill="none" stroke="${L}" stroke-width="1.4"/>`;
      }
      return s;
    case 'basket':
      m = 4;
      s = `<rect width="${w}" height="${h}" fill="${c}" stroke="${shadeColor(c, -0.35)}" stroke-width="1.5"/>`;
      if (w >= h) {
        const kw = w * 0.17;
        const kh = h * 0.36;
        s += `<rect x="${m}" y="${cy - kh / 2}" width="${kw}" height="${kh}" fill="${shadeColor(c, -0.18)}" stroke="#fff" stroke-width="1.5"/>`;
        s += `<rect x="${w - m - kw}" y="${cy - kh / 2}" width="${kw}" height="${kh}" fill="${shadeColor(c, -0.18)}" stroke="#fff" stroke-width="1.5"/>`;
        s += `<path d="M${m + kw} ${cy - kh / 2}A${kh / 2} ${kh / 2} 0 0 1 ${m + kw} ${cy + kh / 2}M${w - m - kw} ${cy - kh / 2}A${kh / 2} ${kh / 2} 0 0 0 ${w - m - kw} ${cy + kh / 2}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
        s += `<path d="M${cx} ${m}V${h - m}" stroke="#fff" stroke-width="1.5"/>`;
      } else {
        const kw2 = w * 0.36;
        const kh2 = h * 0.17;
        s += `<rect x="${cx - kw2 / 2}" y="${m}" width="${kw2}" height="${kh2}" fill="${shadeColor(c, -0.18)}" stroke="#fff" stroke-width="1.5"/>`;
        s += `<rect x="${cx - kw2 / 2}" y="${h - m - kh2}" width="${kw2}" height="${kh2}" fill="${shadeColor(c, -0.18)}" stroke="#fff" stroke-width="1.5"/>`;
        s += `<path d="M${m} ${cy}H${w - m}" stroke="#fff" stroke-width="1.5"/>`;
      }
      s += `<circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) * 0.16}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
      s += `<rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
      return `<g filter="url(#svg-map-shadow)">${s}</g>`;
    case 'multi':
      m = Math.min(w, h) * 0.12;
      s = `<rect width="${w}" height="${h}" fill="#2EAD5A" stroke="${shadeColor('#2EAD5A', -0.35)}" stroke-width="1.5"/>`;
      s += `<rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" fill="${c}" stroke="#fff" stroke-width="1.5"/>`;
      const rr = Math.min(w, h) * 0.2;
      if (w >= h) {
        s += `<path d="M${m} ${cy - rr}A${rr} ${rr} 0 0 1 ${m} ${cy + rr}Z" fill="#E53935" stroke="#fff"/>`;
        s += `<path d="M${w - m} ${cy - rr}A${rr} ${rr} 0 0 0 ${w - m} ${cy + rr}Z" fill="#E53935" stroke="#fff"/>`;
        s += `<path d="M${cx} ${m}V${h - m}" stroke="#FFD54F" stroke-width="2"/>`;
      } else {
        s += `<path d="M${cx - rr} ${m}A${rr} ${rr} 0 0 0 ${cx + rr} ${m}Z" fill="#E53935" stroke="#fff"/>`;
        s += `<path d="M${cx - rr} ${h - m}A${rr} ${rr} 0 0 1 ${cx + rr} ${h - m}Z" fill="#E53935" stroke="#fff"/>`;
        s += `<path d="M${m} ${cy}H${w - m}" stroke="#FFD54F" stroke-width="2"/>`;
      }
      s += `<circle cx="${cx}" cy="${cy}" r="${rr * 0.5}" fill="#E53935" stroke="#fff"/>`;
      return `<g filter="url(#svg-map-shadow)">${s}</g>`;
    case 'court':
      s = `<rect width="${w}" height="${h}" fill="${c}" stroke="${shadeColor(c, -0.35)}" stroke-width="1.5"/>`;
      s += `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" fill="none" stroke="${L}" stroke-width="1.5"/>`;
      s += h >= w ? `<path d="M2 ${cy}H${w - 2}" stroke="#fff" stroke-width="3"/>` : `<path d="M${cx} 2V${h - 2}" stroke="#fff" stroke-width="3"/>`;
      return `<g filter="url(#svg-map-shadow)">${s}</g>`;
    case 'playground':
      return `<g filter="url(#svg-map-shadow)"><rect width="${w}" height="${h}" rx="6" fill="${c}" stroke="${shadeColor(c, -0.35)}" stroke-width="1.5"/><rect width="${w}" height="${h}" rx="6" fill="url(#svg-map-pYellow)"/></g>`;
    case 'farm':
      return `<rect width="${w}" height="${h}" fill="${c}" stroke="${shadeColor(c, -0.45)}" stroke-width="1.5"/><rect width="${w}" height="${h}" fill="url(#svg-map-pRows)"/>`;
    case 'crop':
      return `<rect width="${w}" height="${h}" fill="${c}" stroke="${shadeColor(c, -0.45)}" stroke-width="1.5"/><rect width="${w}" height="${h}" fill="url(#svg-map-pDots)"/>`;
    case 'pond':
      s = `<rect width="${w}" height="${h}" rx="${Math.min(w, h) * 0.35}" fill="${c}" stroke="${shadeColor(c, -0.4)}" stroke-width="1.5"/>`;
      for (let y = h * 0.3; y < h * 0.8; y += h * 0.22) {
        s += `<path d="M${w * 0.2} ${y}q${w * 0.075} -4 ${w * 0.15} 0t${w * 0.15} 0t${w * 0.15} 0t${w * 0.15} 0" stroke="#fff" stroke-opacity=".8" fill="none" stroke-width="1.3"/>`;
      }
      return s;
    case 'road':
      return `<rect width="${w}" height="${h}" fill="${c}"/>`;
    case 'tree':
      return shapeTree(w, h, c);
    case 'compass':
      return shapeCompass(w, h, c);
    case 'tank':
      return shapeTank(w, h, c);
    case 'tower':
      return shapeTower(w, h, c);
    case 'shrine':
      return shapeShrine(w, h, c);
    case 'buddha':
      return shapeBuddha(w, h, c);
    case 'image':
      if (it.img) {
        return `<image href="${escXml(driveImgUrl(it.img))}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
      }
      return `<rect width="${w}" height="${h}" rx="6" fill="#F1F3F5" stroke="#9AA3AD" stroke-dasharray="4 3"/>` +
        `<path d="M${w * 0.25} ${h * 0.7}L${w * 0.45} ${h * 0.45}L${w * 0.6} ${h * 0.6}L${w * 0.68} ${h * 0.5}L${w * 0.8} ${h * 0.7}Z" fill="#9AA3AD"/>` +
        `<circle cx="${w * 0.68}" cy="${h * 0.3}" r="${Math.min(w, h) * 0.07}" fill="#9AA3AD"/>`;
    case 'palm':
      return shapePalm(w, h, c);
    case 'flag':
      return `<path d="M2 0V${h}" stroke="#333" stroke-width="2.5"/>` +
        `<rect x="3" y="1" width="${w - 3}" height="${h * 0.45}" fill="#fff" stroke="#999" stroke-width=".6"/>` +
        `<rect x="3" y="1" width="${w - 3}" height="${h * 0.09}" fill="${c}"/>` +
        `<rect x="3" y="${1 + h * 0.36}" width="${w - 3}" height="${h * 0.09}" fill="${c}"/>` +
        `<rect x="3" y="${1 + h * 0.15}" width="${w - 3}" height="${h * 0.15}" fill="#1E3A8A"/>`;
    case 'sign':
      return `<g filter="url(#svg-map-shadow)"><rect width="${w}" height="${h}" rx="3" fill="${c}" stroke="${shadeColor(c, -0.4)}" stroke-width="1.2"/></g>`;
    default:
      return `<rect width="${w}" height="${h}" fill="${c}"/>`;
  }
}

export function getItemAabb(it) {
  const r = ((Number(it.rot) || 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  const bw = it.w * c + it.h * s;
  const bh = it.w * s + it.h * c;
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  return { l: cx - bw / 2, r: cx + bw / 2, t: cy - bh / 2, b: cy + bh / 2, cx, cy, w: bw, h: bh };
}

export function getGroupBox(list) {
  let g = null;
  list.forEach((it) => {
    const a = getItemAabb(it);
    if (!g) g = { l: a.l, r: a.r, t: a.t, b: a.b };
    else {
      g.l = Math.min(g.l, a.l);
      g.r = Math.max(g.r, a.r);
      g.t = Math.min(g.t, a.t);
      g.b = Math.max(g.b, a.b);
    }
  });
  if (g) {
    g.cx = (g.l + g.r) / 2;
    g.cy = (g.t + g.b) / 2;
    g.w = g.r - g.l;
    g.h = g.b - g.t;
  }
  return g;
}

export function getContentAspect(items) {
  if (!items || !items.length) return SVG_MAP_BASE.w / SVG_MAP_BASE.h;
  const g = getGroupBox(items);
  if (!g || !g.h) return SVG_MAP_BASE.w / SVG_MAP_BASE.h;
  const a = (g.w + 48) / (g.h + 48);
  return Math.max(0.7, Math.min(1.7, a));
}

export function getFitBox(items) {
  const g = items && items.length ? getGroupBox(items) : { l: 0, t: 0, r: SVG_MAP_BASE.w, b: SVG_MAP_BASE.h };
  const pad = 24;
  let l = g.l - pad;
  let t = g.t - pad;
  let w = (g.r - g.l) + pad * 2;
  let h = (g.b - g.t) + pad * 2;
  const asp = getContentAspect(items);
  if (w / h > asp) {
    const nh = w / asp;
    t -= (nh - h) / 2;
    h = nh;
  } else {
    const nw = h * asp;
    l -= (nw - w) / 2;
    w = nw;
  }
  return { x: l, y: t, w, h };
}

export function getTightBox(items) {
  const g = items && items.length ? getGroupBox(items) : { l: 0, t: 0, r: SVG_MAP_BASE.w, b: SVG_MAP_BASE.h };
  const pad = 20;
  return { x: g.l - pad, y: g.t - pad, w: (g.r - g.l) + pad * 2, h: (g.b - g.t) + pad * 2 };
}

function textLineSvg(x, y, str, fs, fill, halo, rot) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="Sarabun,Prompt,sans-serif" font-weight="700" font-size="${fs}" fill="${fill}"` +
    (halo ? ` paint-order="stroke" stroke="${halo}" stroke-width="3.2" stroke-linejoin="round"` : '') +
    (rot ? ` transform="rotate(${rot} ${x} ${y})"` : '') + `>${escXml(str)}</text>`;
}

export function getTextAngle(it, tallLocal) {
  const tr = it.trot;
  if (tr !== '' && tr != null && !Number.isNaN(Number(tr))) return Number(tr);
  const rot = (((Number(it.rot) || 0) % 360) + 360) % 360;
  const m90 = rot % 90;
  if (m90 < 2 || m90 > 88) {
    const ab = getItemAabb(it);
    if (it.type === 'road') return ab.h > ab.w ? -90 : 0;
    return ab.h > ab.w * 1.6 && ab.w < 90 ? -90 : 0;
  }
  let a = (tallLocal ? -90 : 0) + (Number(it.rot) || 0);
  a = ((((a % 360) + 540) % 360) - 180);
  if (a > 90) a -= 180;
  if (a < -90) a += 180;
  if (a === 90) a = -90;
  return a;
}

export function getItemLabelSvg(it) {
  const t = it.type;
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  let s = '';
  if (t === 'tree' || t === 'palm' || t === 'compass') return '';
  const lines = String(it.name || '').split('|').filter((x) => x !== '');
  const hasNo = it.no !== '' && it.no != null;
  const A = getTextAngle(it, t === 'road' ? it.h > it.w : (it.h > it.w * 1.6 && it.w < 90));
  const rad = (A * Math.PI) / 180;
  const cs = Math.cos(rad);
  const sn = Math.sin(rad);
  const rp = (fx, fy) => [cx + fx * cs - fy * sn, cy + fx * sn + fy * cs];
  const ab = getItemAabb(it);
  const along = Math.abs(A) > 45 ? ab.h : ab.w;
  const across = Math.abs(A) > 45 ? ab.w : ab.h;
  const bw = 24;
  const bh = 18;
  const box = (px, py) => (
    `<rect x="${px - bw / 2}" y="${py - bh / 2}" width="${bw}" height="${bh}" fill="#fff" stroke="#1B1F24" stroke-width="1.3"/>` +
    textLineSvg(px, py + 4.5, it.no, 12, '#111', '', 0)
  );

  if (t === 'road') {
    if (!lines.length) return '';
    const rfs = Math.max(9, Math.min(14, Math.min(it.w, it.h) * 0.55));
    const q = rp(0, rfs * 0.35);
    return textLineSvg(q[0], q[1], lines.join(' '), rfs, '#111', '', A);
  }
  if (t === 'tank' || t === 'tower' || t === 'shrine' || t === 'buddha' || t === 'image') {
    if (hasNo) {
      const tb = rp(0, t === 'tower' ? -it.h * 0.27 : (t === 'shrine' ? it.h * 0.24 : (t === 'buddha' ? it.h * 0.34 : 0)));
      s += box(tb[0], tb[1] + (t === 'tower' ? 0 : 2));
    }
    lines.forEach((ln, i) => {
      s += textLineSvg(cx, ab.b + 13 + i * 13, ln, 11, '#111', 'rgba(255,255,255,.95)', 0);
    });
    return s;
  }
  if (t === 'flag') {
    return textLineSvg(
      it.x + it.w + 22,
      cy + 4,
      lines.join(' '),
      11,
      '#111',
      'rgba(255,255,255,.95)',
      it.trot !== '' && it.trot != null && !Number.isNaN(Number(it.trot)) ? Number(it.trot) : 0
    );
  }
  const light = t === 'field' || t === 'basket' || t === 'multi' || t === 'sign';
  const fill = light ? '#fff' : '#111';
  const halo = light ? (t === 'sign' ? '' : 'rgba(0,0,0,.55)') : 'rgba(255,255,255,.95)';
  const fs = (t === 'field' || t === 'basket' || t === 'multi') ? 14 : Math.max(9, Math.min(14, across / 4 + 3));
  const lh = fs * 1.2;

  if (Math.abs(A) > 45 && t !== 'sign') {
    let fx0 = 0;
    if (hasNo) {
      const bx = along / 2 - Math.min(along * 0.22, 40);
      const bp = rp(A < 0 ? bx : -bx, 0);
      s += box(bp[0], bp[1]);
      fx0 = A < 0 ? (-along / 2 + bx - bh / 2) / 2 : (along / 2 - bx + bh / 2) / 2;
    }
    lines.forEach((ln, i) => {
      const fy = (i - (lines.length - 1) / 2) * lh + fs * 0.35;
      const q = rp(fx0, fy);
      s += textLineSvg(q[0], q[1], ln, fs, fill, halo, A);
    });
    return s;
  }

  const total = (hasNo && t !== 'sign' ? bh + 4 : 0) + lines.length * lh;
  let fy0 = -total / 2;
  if (hasNo && t !== 'sign') {
    const b2 = rp(0, fy0 + bh / 2);
    s += box(b2[0], b2[1]);
    fy0 += bh + 4;
  }
  lines.forEach((ln, i) => {
    const q = rp(0, fy0 + i * lh + fs * 0.95);
    s += textLineSvg(q[0], q[1], ln, fs, fill, halo, A);
  });
  if (hasNo && t === 'sign') {
    const sx = ab.l - 2;
    const sy = ab.t - 2;
    s += `<rect x="${sx - 10}" y="${sy - 8}" width="20" height="16" fill="#fff" stroke="#1B1F24" stroke-width="1.2"/>` +
      textLineSvg(sx, sy + 4, it.no, 11, '#111', '', 0);
  }
  return s;
}

export function getSvgDefsMarkup() {
  return `
    <pattern id="svg-map-pDots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.6" fill="#5E9E3E"/></pattern>
    <pattern id="svg-map-pYellow" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="3.6" fill="#E2B93B"/></pattern>
    <pattern id="svg-map-pRows" width="10" height="10" patternUnits="userSpaceOnUse"><rect x="4" width="2" height="10" fill="#B08A55"/></pattern>
    <pattern id="svg-map-pGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="rgba(30,58,95,.13)" stroke-width=".6"/></pattern>
    <filter id="svg-map-shadow" x="-10%" y="-10%" width="130%" height="140%"><feDropShadow dx="2" dy="3" stdDeviation="1.4" flood-color="#000" flood-opacity=".3"/></filter>
  `;
}

export function buildLegendGroups(items) {
  const map = {};
  (items || []).forEach((it) => {
    if (it.no === '' || it.no == null) return;
    const nm = String(it.name || '').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
    const full = nm + (it.detail ? ` ${it.detail}` : '');
    const key = String(it.no).trim();
    if (!key) return;
    if (!map[key]) map[key] = [];
    if (full && !map[key].includes(full)) map[key].push(full);
  });
  return Object.keys(map)
    .sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) || String(a).localeCompare(String(b)))
    .map((no) => ({ no, text: map[no].join(', ') }));
}

export function snapToGuides(box, items, selIds, k) {
  const th = 6 * k;
  let bx = null;
  let by = null;
  const lines = [];
  const xs = [box.l, box.cx, box.r];
  const ys = [box.t, box.cy, box.b];
  const selSet = new Set(selIds || []);

  items.forEach((it) => {
    if (selSet.has(it.id) || it.type === 'tree') return;
    const a = getItemAabb(it);
    const tx = [a.l, a.cx, a.r];
    const ty = [a.t, a.cy, a.b];
    xs.forEach((x) => tx.forEach((t) => {
      const d = t - x;
      if (Math.abs(d) <= th && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, v: t, a };
    }));
    ys.forEach((y) => ty.forEach((t) => {
      const d = t - y;
      if (Math.abs(d) <= th && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, v: t, a };
    }));
  });

  const base = { l: 0, r: SVG_MAP_BASE.w, t: 0, b: SVG_MAP_BASE.h, cx: SVG_MAP_BASE.w / 2, cy: SVG_MAP_BASE.h / 2 };
  xs.forEach((x) => {
    const d = base.cx - x;
    if (Math.abs(d) <= th && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, v: base.cx, a: base };
  });
  ys.forEach((y) => {
    const d = base.cy - y;
    if (Math.abs(d) <= th && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, v: base.cy, a: base };
  });

  const dx = bx ? bx.d : 0;
  const dy = by ? by.d : 0;
  if (bx) lines.push([bx.v, Math.min(box.t + dy, bx.a.t) - 10, bx.v, Math.max(box.b + dy, bx.a.b) + 10]);
  if (by) lines.push([Math.min(box.l + dx, by.a.l) - 10, by.v, Math.max(box.r + dx, by.a.r) + 10, by.v]);
  return { dx, dy, lines };
}

export function rotateItemsAroundCenter(items, idsToRotate, deg) {
  const d = Number(deg) || 0;
  if (!d) return items;
  const set = idsToRotate ? new Set(idsToRotate) : null;
  const targets = set ? items.filter((it) => set.has(it.id)) : items;
  if (!targets.length) return items;
  const g = getGroupBox(targets);
  const a = (d * Math.PI) / 180;
  const cs = Math.cos(a);
  const sn = Math.sin(a);
  return items.map((it) => {
    if (set && !set.has(it.id)) return it;
    const cx = it.x + it.w / 2 - g.cx;
    const cy = it.y + it.h / 2 - g.cy;
    const nx = g.cx + cx * cs - cy * sn;
    const ny = g.cy + cx * sn + cy * cs;
    return {
      ...it,
      x: Math.round((nx - it.w / 2) * 10) / 10,
      y: Math.round((ny - it.h / 2) * 10) / 10,
      rot: Math.round((((((Number(it.rot) || 0) + d) % 360) + 540) % 360) - 180),
    };
  });
}

export function alignSvgItems(items, selIds, alignMode, primaryId) {
  const selSet = new Set(selIds || []);
  const targets = items.filter((it) => selSet.has(it.id));
  if (!targets.length) return items;

  const updates = new Map();
  if (alignMode === 'rot0') {
    targets.forEach((it) => updates.set(it.id, { rot: 0 }));
  } else {
    const ref = targets.length === 1
      ? { l: 12, r: SVG_MAP_BASE.w - 12, t: 12, b: SVG_MAP_BASE.h - 12, cx: SVG_MAP_BASE.w / 2, cy: SVG_MAP_BASE.h / 2 }
      : getGroupBox(targets);
    const pri = targets.find((it) => it.id === primaryId) || targets[targets.length - 1];

    if (alignMode === 'sameW' || alignMode === 'sameH') {
      targets.forEach((it) => {
        if (it.id === pri.id) return;
        const cx = it.x + it.w / 2;
        const cy = it.y + it.h / 2;
        if (alignMode === 'sameW') updates.set(it.id, { w: pri.w, x: cx - pri.w / 2 });
        else updates.set(it.id, { h: pri.h, y: cy - pri.h / 2 });
      });
    } else if (alignMode === 'distH' || alignMode === 'distV') {
      if (targets.length < 3) return items;
      const hz = alignMode === 'distH';
      const arr = targets.map((it) => ({ it, a: getItemAabb(it) })).sort((p, q) => (hz ? p.a.cx - q.a.cx : p.a.cy - q.a.cy));
      const total = arr.reduce((sum, p) => sum + (hz ? p.a.w : p.a.h), 0);
      const first = arr[0].a;
      const last = arr[arr.length - 1].a;
      const span = hz ? last.r - first.l : last.b - first.t;
      const gap = (span - total) / (arr.length - 1);
      let pos = hz ? first.l : first.t;
      arr.forEach((p) => {
        if (hz) updates.set(p.it.id, { x: Math.round((p.it.x + (pos - p.a.l)) * 10) / 10 });
        else updates.set(p.it.id, { y: Math.round((p.it.y + (pos - p.a.t)) * 10) / 10 });
        pos += (hz ? p.a.w : p.a.h) + gap;
      });
    } else {
      targets.forEach((it) => {
        const a = getItemAabb(it);
        const patch = {};
        if (alignMode === 'left') patch.x = Math.round((it.x + (ref.l - a.l)) * 10) / 10;
        if (alignMode === 'right') patch.x = Math.round((it.x + (ref.r - a.r)) * 10) / 10;
        if (alignMode === 'hcenter') patch.x = Math.round((it.x + (ref.cx - a.cx)) * 10) / 10;
        if (alignMode === 'top') patch.y = Math.round((it.y + (ref.t - a.t)) * 10) / 10;
        if (alignMode === 'bottom') patch.y = Math.round((it.y + (ref.b - a.b)) * 10) / 10;
        if (alignMode === 'vcenter') patch.y = Math.round((it.y + (ref.cy - a.cy)) * 10) / 10;
        updates.set(it.id, patch);
      });
    }
  }

  return items.map((it) => (updates.has(it.id) ? { ...it, ...updates.get(it.id) } : it));
}

export function getCompassAngle(items, fallbackAngle = 0) {
  const cp = (items || []).find((it) => it.type === 'compass');
  if (cp) return Number(cp.rot) || 0;
  return Number(fallbackAngle) || 0;
}

export const SVG_EXPORT_DPI = 300;
const A4_LANDSCAPE_MM = { w: 297, h: 210 };

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Inject a PNG pHYs chunk right after IHDR so image editors / print tools
 * report the exact DPI (e.g. 300 DPI = 11811 pixels/meter).
 */
function injectPngDpi(arrayBuffer, dpi = SVG_EXPORT_DPI) {
  const data = new Uint8Array(arrayBuffer);
  // PNG signature (8) + IHDR chunk (4 len + 4 type + 13 data + 4 crc) = 33 bytes
  if (data.length < 33 || data[0] !== 0x89 || data[1] !== 0x50 || data[2] !== 0x4e || data[3] !== 0x47) {
    return new Blob([data], { type: 'image/png' });
  }
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21); // 4 len + 4 'pHYs' + 9 data + 4 crc
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9, false); // data length
  chunk[4] = 0x70; // 'p'
  chunk[5] = 0x48; // 'H'
  chunk[6] = 0x59; // 'Y'
  chunk[7] = 0x73; // 's'
  view.setUint32(8, ppm, false); // pixels per unit, X
  view.setUint32(12, ppm, false); // pixels per unit, Y
  chunk[16] = 1; // unit specifier: meter
  const crc = crc32(chunk.subarray(4, 17));
  view.setUint32(17, crc, false);

  const out = new Uint8Array(data.length + chunk.length);
  out.set(data.subarray(0, 33), 0);
  out.set(chunk, 33);
  out.set(data.subarray(33), 33 + chunk.length);
  return new Blob([out], { type: 'image/png' });
}

function loadSvgImage(xml) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('สร้างภาพ PNG ไม่สำเร็จ กรุณาลองใช้ปุ่มพิมพ์ / PDF แทน'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  });
}

function loadLogoImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapThaiCanvasText(ctx, text, maxWidth) {
  const raw = String(text || '').trim();
  if (!raw) return [''];
  if (ctx.measureText(raw).width <= maxWidth) return [raw];

  const segments = [];
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter('th', { granularity: 'word' });
    for (const part of seg.segment(raw)) {
      segments.push(part.segment);
    }
  } else {
    segments.push(...raw.split(/(\s+)/).filter(Boolean));
  }

  const lines = [];
  let line = '';
  for (const part of segments) {
    const test = line + part;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line.trimEnd());
      line = part.trimStart();
      // Hard-break single very long token if needed
      while (line && ctx.measureText(line).width > maxWidth && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) {
          cut--;
        }
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    } else {
      line = test;
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines.length ? lines : [''];
}

function triggerPngBlobDownload(canvas, fileName, dpi) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      try {
        if (!blob) {
          reject(new Error('สร้างภาพ PNG ไม่สำเร็จ กรุณาลองใช้ปุ่มพิมพ์ / PDF แทน'));
          return;
        }
        const buf = await blob.arrayBuffer();
        const dpiBlob = injectPngDpi(buf, dpi);
        const url = URL.createObjectURL(dpiBlob);
        const a = document.createElement('a');
        a.download = `${String(fileName || 'แผนผังโรงเรียน').replace(/[\\/:*?"<>|]/g, '_')}.png`;
        a.href = url;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        resolve(true);
      } catch (err) {
        reject(err);
      }
    }, 'image/png');
  });
}

function drawCompassOnCanvas(ctx, cx, cy, sizePx, angleDeg) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  const s = sizePx / 110;
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -50);
  ctx.lineTo(34, -10);
  ctx.lineTo(12, -10);
  ctx.lineTo(12, 46);
  ctx.lineTo(-12, 46);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-34, -10);
  ctx.closePath();
  ctx.fillStyle = '#111111';
  ctx.fill();
  ctx.restore();
}

export function buildCleanSvgString(items, viewBox, targetWidth, targetHeight) {
  const vb = viewBox || getFitBox(items);
  const w = targetWidth || SVG_MAP_BASE.w * 2;
  const h = targetHeight || SVG_MAP_BASE.h * 2;
  const itemsMarkup = (items || []).map((it) => {
    const tr = `translate(${it.x} ${it.y})${it.rot ? ` rotate(${it.rot} ${it.w / 2} ${it.h / 2})` : ''}`;
    return `<g transform="${tr}">${getItemShapeSvg(it)}</g>`;
  }).join('');
  const labelsMarkup = (items || []).map((it) => getItemLabelSvg(it)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" width="${w}" height="${h}">` +
    `<defs>${getSvgDefsMarkup()}</defs>${itemsMarkup}${labelsMarkup}</svg>`;
}

export async function exportSvgPlanToPng(items, fileName = 'แผนผังโรงเรียน', options = {}) {
  const dpi = Number(options?.dpi) >= 72 ? Number(options.dpi) : SVG_EXPORT_DPI;
  const includeDetails = Boolean(options?.includeDetails);
  const isoScene = options?.isoScene || null;
  const isoAngle = Number(options?.isoAngle) || 0;
  const plan = options?.plan || null;
  const settings = plan?.settings || options?.settings || {};
  const fallbackLogoUrl = options?.fallbackLogoUrl || '';

  const mmToPx = (mm) => (mm / 25.4) * dpi;
  const ptToPx = (pt) => (pt / 72) * dpi;
  const a4W = Math.round(mmToPx(A4_LANDSCAPE_MM.w)); // 3508 @ 300 DPI
  const a4H = Math.round(mmToPx(A4_LANDSCAPE_MM.h)); // 2480 @ 300 DPI

  // Ensure fonts are loaded before rasterizing text
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch { /* ignore */ }

  const buildMapSvg = (targetW, targetH, tight = true) => {
    const vb = isoScene && isoScene.viewBox
      ? isoScene.viewBox
      : (tight ? getTightBox(items) : getFitBox(items));
    if (isoScene && isoScene.viewBox && isoScene.bodyMarkup != null) {
      return {
        vb,
        xml:
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" width="${targetW}" height="${targetH}">` +
          `<defs>${getSvgDefsMarkup()}</defs>${isoScene.bodyMarkup}</svg>`,
      };
    }
    return {
      vb,
      xml: buildCleanSvgString(items, vb, targetW, targetH),
    };
  };

  // --- Mode 1: Map only (high-resolution 300 DPI) ---
  if (!includeDetails) {
    const vb = isoScene && isoScene.viewBox ? isoScene.viewBox : getTightBox(items);
    const ratio = vb.h > 0 ? vb.w / vb.h : 1.4;
    const maxEdge = a4W; // 3508 px at 300 DPI (~A4 width)
    const outW = ratio >= 1 ? maxEdge : Math.max(1, Math.round(maxEdge * ratio));
    const outH = ratio >= 1 ? Math.max(1, Math.round(maxEdge / ratio)) : maxEdge;

    const { xml } = buildMapSvg(outW, outH, true);
    const img = await loadSvgImage(xml);

    const cv = document.createElement('canvas');
    cv.width = outW;
    cv.height = outH;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, 0, 0, outW, outH);

    await triggerPngBlobDownload(cv, fileName, dpi);
    return true;
  }

  // --- Mode 2: Full A4 Landscape sheet with details (300 DPI: 3508 x 2480 px) ---
  const cv = document.createElement('canvas');
  cv.width = a4W;
  cv.height = a4H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, a4W, a4H);

  const fontFamily = 'Sarabun, Prompt, Anuphan, sans-serif';
  const padX = mmToPx(9);
  const padTop = mmToPx(7);
  const padBottom = mmToPx(6);
  const gap = mmToPx(4);

  const contentX = padX;
  const contentW = a4W - padX * 2;
  const headerH = mmToPx(26);

  // Header grid: 30mm | flex | 42mm
  const logoColW = mmToPx(30);
  const northColW = mmToPx(42);
  const titleColX = contentX + logoColW + gap;
  const titleColW = contentW - logoColW - northColW - gap * 2;

  // 1. Logo
  const logoSize = mmToPx(24);
  const logoX = contentX + (logoColW - logoSize) / 2;
  const logoY = padTop + (headerH - logoSize) / 2;
  const logoSrc = driveImgUrl(settings.logoUrl || fallbackLogoUrl || '');
  const logoImg = await loadLogoImageSafe(logoSrc);
  if (logoImg && logoImg.naturalWidth > 0) {
    const lr = logoImg.naturalWidth / logoImg.naturalHeight;
    let dw = logoSize;
    let dh = logoSize;
    if (lr >= 1) dh = logoSize / lr;
    else dw = logoSize * lr;
    try {
      ctx.drawImage(logoImg, logoX + (logoSize - dw) / 2, logoY + (logoSize - dh) / 2, dw, dh);
    } catch {
      // Fallback if tainted
    }
  } else {
    ctx.fillStyle = '#FFD27A';
    ctx.strokeStyle = '#E0A33D';
    ctx.lineWidth = mmToPx(0.4);
    ctx.fillRect(logoX, logoY, logoSize, logoSize);
    ctx.strokeRect(logoX, logoY, logoSize, logoSize);
    ctx.fillStyle = '#3A2A10';
    ctx.font = `700 ${ptToPx(9)}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ตราโรงเรียน', logoX + logoSize / 2, logoY + logoSize / 2);
  }

  // 2. Title lines
  const titleLines = [
    { text: settings.heading || 'แผนผัง', size: 17, color: '#1B1F24' },
    { text: settings.schoolName || '', size: 15.5, color: '#1B1F24' },
    { text: settings.office || '', size: 12.5, color: '#1B1F24' },
  ].filter((l) => String(l.text).trim());

  const titleLineHeights = titleLines.map((l) => ptToPx(l.size) * 1.32);
  const totalTitleH = titleLineHeights.reduce((a, b) => a + b, 0);
  let ty = padTop + (headerH - totalTitleH) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  titleLines.forEach((l, idx) => {
    ctx.fillStyle = l.color;
    ctx.font = `700 ${ptToPx(l.size)}px ${fontFamily}`;
    ctx.fillText(String(l.text), titleColX + titleColW / 2, ty, titleColW);
    ty += titleLineHeights[idx];
  });

  // 3. Compass (North arrow + rotated note)
  const compassAngle = getCompassAngle(items, settings.compassAngle) + (isoScene ? isoAngle : 0);
  const compassSize = mmToPx(19);
  const northX = contentX + contentW - northColW;
  const northCx = northX + northColW * 0.42;
  const northCy = padTop + headerH / 2;
  drawCompassOnCanvas(ctx, northCx, northCy, compassSize, compassAngle);
  ctx.save();
  ctx.translate(northCx + compassSize * 0.68, northCy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#1B1F24';
  ctx.font = `700 ${ptToPx(12.5)}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(settings.compassNote || 'ทิศเหนือ', 0, 0);
  ctx.restore();

  // Body area
  const bodyY = padTop + headerH + mmToPx(2.5);
  const bodyH = a4H - bodyY - padBottom;
  const leftW = mmToPx(72);
  const rightW = mmToPx(44);
  const mapColX = contentX + leftW + gap;
  const mapColW = contentW - leftW - rightW - gap * 2;
  const rightX = mapColX + mapColW + gap;

  // 4. Left column: Legend (รายละเอียด)
  const legend = buildLegendGroups(items);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1B1F24';
  ctx.font = `700 ${ptToPx(10)}px ${fontFamily}`;
  ctx.fillText('รายละเอียด', contentX, bodyY);

  const legendStartY = bodyY + ptToPx(10) * 1.45;
  const legendFontSize = legend.length > 26 ? 7.4 : legend.length > 16 ? 7.8 : 8.2;
  const legendLineH = ptToPx(legendFontSize) * 1.42;
  ctx.font = `400 ${ptToPx(legendFontSize)}px ${fontFamily}`;

  const useTwoCols = legend.length > 16;
  const colGap = mmToPx(4);
  const singleColW = useTwoCols ? (leftW - colGap) / 2 : leftW;
  const numColW = mmToPx(5.2);

  if (!legend.length) {
    ctx.fillStyle = '#64748B';
    ctx.fillText('ยังไม่มีรายการที่ใส่หมายเลข', contentX, legendStartY, leftW);
  } else {
    const splitIdx = useTwoCols ? Math.ceil(legend.length / 2) : legend.length;
    let legY0 = legendStartY;
    let legY1 = legendStartY;
    legend.forEach((g, idx) => {
      const col = useTwoCols && idx >= splitIdx ? 1 : 0;
      const curY = col === 0 ? legY0 : legY1;
      if (curY + legendLineH > bodyY + bodyH) return;
      const cx = contentX + col * (singleColW + colGap);
      ctx.fillStyle = '#1B1F24';
      ctx.font = `700 ${ptToPx(legendFontSize)}px ${fontFamily}`;
      ctx.fillText(`${g.no}.`, cx, curY);
      ctx.font = `400 ${ptToPx(legendFontSize)}px ${fontFamily}`;
      const wrapped = wrapThaiCanvasText(ctx, g.text, singleColW - numColW);
      wrapped.forEach((line, li) => {
        if (curY + li * legendLineH + legendLineH <= bodyY + bodyH) {
          ctx.fillText(line, cx + numColW, curY + li * legendLineH);
        }
      });
      const nextY = curY + wrapped.length * legendLineH + mmToPx(0.35);
      if (col === 0) legY0 = nextY;
      else legY1 = nextY;
    });
  }

  // 5. Right column: Symbols (สัญลักษณ์)
  const used = {};
  items.forEach((it) => { used[it.type] = true; });
  const symbols = SYMBOL_LEGEND_ROWS.filter((r) => used[r[0]] || r[0] === 'gable' || r[0] === 'roof');

  ctx.fillStyle = '#1B1F24';
  ctx.font = `700 ${ptToPx(10)}px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('สัญลักษณ์', rightX, bodyY);

  let symY = bodyY + ptToPx(10) * 1.45;
  const symFontPx = ptToPx(8);
  const symScale = dpi / 96; // keep icon physical size consistent in mm/pt
  for (const r of symbols) {
    const iconW = r[2];
    const iconH = r[3];
    const drawW = iconW * symScale * 0.92;
    const drawH = iconH * symScale * 0.92;
    const rowH = Math.max(drawH, symFontPx * 1.35);
    if (symY + rowH > bodyY + bodyH) break;

    const iconSvg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${iconW + 4} ${iconH + 4}" width="${Math.round(drawW)}" height="${Math.round(drawH)}">` +
      `<defs>${getSvgDefsMarkup()}</defs>${getItemShapeSvg({ type: r[0], w: iconW, h: iconH, color: r[1] })}</svg>`;
    try {
      const iconImg = await loadSvgImage(iconSvg);
      ctx.drawImage(iconImg, rightX, symY + (rowH - drawH) / 2, drawW, drawH);
    } catch { /* ignore individual icon failure */ }

    ctx.fillStyle = '#1B1F24';
    ctx.font = `400 ${symFontPx}px ${fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(String(r[4] || ''), rightX + drawW + mmToPx(2), symY + rowH / 2, rightW - drawW - mmToPx(2));
    ctx.textBaseline = 'top';
    symY += rowH + mmToPx(1.4);
  }

  // 6. Center column: High-resolution map SVG fitted proportionally
  const mapVb = isoScene && isoScene.viewBox ? isoScene.viewBox : getTightBox(items);
  const mapAspect = mapVb.h > 0 ? mapVb.w / mapVb.h : 1;
  const boxAspect = mapColW / bodyH;
  let drawMapW = mapColW;
  let drawMapH = bodyH;
  if (mapAspect > boxAspect) {
    drawMapH = mapColW / mapAspect;
  } else {
    drawMapW = bodyH * mapAspect;
  }
  const rasterW = Math.max(1, Math.round(drawMapW));
  const rasterH = Math.max(1, Math.round(drawMapH));
  const { xml: mapXml } = buildMapSvg(rasterW, rasterH, true);
  const mapImg = await loadSvgImage(mapXml);
  const mapDrawX = mapColX + (mapColW - drawMapW) / 2;
  const mapDrawY = bodyY + (bodyH - drawMapH) / 2;
  ctx.drawImage(mapImg, mapDrawX, mapDrawY, drawMapW, drawMapH);

  await triggerPngBlobDownload(cv, fileName, dpi);
  return true;
}

export function printSvgPlanA4(plan, fallbackLogoUrl = '', options = {}) {
  const settings = plan?.settings || {};
  const items = plan?.items || [];
  const includeDetails = options?.includeDetails !== false;
  const isoScene = options?.isoScene || null;
  const isoAngle = Number(options?.isoAngle) || 0;
  const svgMarkup = isoScene && isoScene.viewBox && isoScene.bodyMarkup != null
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${isoScene.viewBox.x} ${isoScene.viewBox.y} ${isoScene.viewBox.w} ${isoScene.viewBox.h}" style="width:100%;height:100%;display:block"><defs>${getSvgDefsMarkup()}</defs>${isoScene.bodyMarkup}</svg>`
    : buildCleanSvgString(items, getTightBox(items))
        .replace(`width="${SVG_MAP_BASE.w * 2}" height="${SVG_MAP_BASE.h * 2}"`, 'style="width:100%;height:100%;display:block"');

  let html = '';
  if (!includeDetails) {
    html = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<title>${escXml((settings.heading || 'แผนผัง') + ' ' + (settings.schoolName || ''))}</title>
<link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @page { size: A4 landscape; margin: 0; }
  html, body { width: 297mm; height: 210mm; margin: 0; padding: 0; background: #fff; overflow: hidden; }
  .paper-only { width: 297mm; height: 209mm; padding: 6mm; display: flex; align-items: center; justify-content: center; }
</style>
</head>
<body>
  <div class="paper-only">${svgMarkup}</div>
  <script>window.onload=function(){setTimeout(function(){window.print();},350);};</script>
</body>
</html>`;
  } else {
    const legend = buildLegendGroups(items);
    const used = {};
    items.forEach((it) => { used[it.type] = true; });
    const symbols = SYMBOL_LEGEND_ROWS.filter((r) => used[r[0]] || r[0] === 'gable' || r[0] === 'roof');
    const compassAngle = getCompassAngle(items, settings.compassAngle) + (isoScene ? isoAngle : 0);
    const logoSrc = driveImgUrl(settings.logoUrl || fallbackLogoUrl || '');

    html = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<title>${escXml((settings.heading || 'แผนผัง') + ' ' + (settings.schoolName || ''))}</title>
<link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @page { size: A4 landscape; margin: 0; }
  html, body { width: 297mm; height: 210mm; margin: 0; padding: 0; background: #fff; font-family: Sarabun, Prompt, sans-serif; color: #1B1F24; overflow: hidden; }
  .paper { width: 297mm; height: 209mm; padding: 7mm 9mm 6mm; display: flex; flex-direction: column; overflow: hidden; }
  .phead { display: grid; grid-template-columns: 30mm minmax(0, 1fr) 42mm; gap: 4mm; align-items: center; }
  .logo { width: 24mm; height: 24mm; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .logo img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .logo.empty { background: #FFD27A; border: 1.5px solid #E0A33D; font-weight: 700; font-size: 9pt; color: #3A2A10; text-align: center; }
  .ptitle { text-align: center; line-height: 1.3; }
  .t1 { font-size: 17pt; font-weight: 700; }
  .t2 { font-size: 15.5pt; font-weight: 700; }
  .t3 { font-size: 12.5pt; font-weight: 700; margin-top: 1px; }
  .north { display: flex; align-items: center; justify-content: center; gap: 6px; }
  .north b { font-size: 13pt; font-weight: 700; writing-mode: vertical-rl; transform: rotate(180deg); }
  .pbody { flex: 1 1 auto; min-height: 0; display: flex; gap: 4mm; margin-top: 2mm; align-items: stretch; }
  .pleft { flex: 0 0 72mm; min-width: 0; }
  .pleft h3, .pright h3 { margin: 0 0 1.5mm; font-size: 10pt; font-weight: 700; }
  .pleft ol { margin: 0; padding: 0; list-style: none; font-size: 8.2pt; line-height: 1.4; }
  .pleft ol.many { column-count: 2; column-gap: 4mm; }
  .pleft li { display: flex; gap: 4px; break-inside: avoid; }
  .pleft li b { min-width: 5mm; font-weight: 700; }
  .pmap { flex: 1 1 auto; min-width: 0; height: 100%; display: flex; }
  .pright { flex: 0 0 44mm; min-width: 0; }
  .sym { display: grid; gap: 1.4mm; font-size: 8pt; }
  .sym div { display: flex; align-items: center; gap: 6px; }
</style>
</head>
<body>
  <div class="paper">
    <div class="phead">
      <div class="logo${logoSrc ? '' : ' empty'}">${logoSrc ? `<img src="${escXml(logoSrc)}" alt="ตราโรงเรียน">` : 'ตราโรงเรียน'}</div>
      <div class="ptitle">
        <div class="t1">${escXml(settings.heading || 'แผนผัง')}</div>
        <div class="t2">${escXml(settings.schoolName || '')}</div>
        <div class="t3">${escXml(settings.office || '')}</div>
      </div>
      <div class="north">
        <svg width="72" height="72" viewBox="-55 -55 110 110"><g transform="rotate(${compassAngle})"><path d="M0 -50 L34 -10 L12 -10 L12 46 L-12 46 L-12 -10 L-34 -10 Z" fill="#111"/></g></svg>
        <b>${escXml(settings.compassNote || 'ทิศเหนือ')}</b>
      </div>
    </div>
    <div class="pbody">
      <div class="pleft">
        <h3>รายละเอียด</h3>
        <ol class="${legend.length > 16 ? 'many' : ''}">
          ${legend.length ? legend.map((g) => `<li><b>${escXml(g.no)}.</b><span>${escXml(g.text)}</span></li>`).join('') : '<li>ยังไม่มีรายการที่ใส่หมายเลข</li>'}
        </ol>
      </div>
      <div class="pmap">${svgMarkup}</div>
      <div class="pright">
        <h3>สัญลักษณ์</h3>
        <div class="sym">
          ${symbols.map((r) => `<div><svg width="${r[2]}" height="${r[3]}" viewBox="-2 -2 ${r[2] + 4} ${r[3] + 4}">${getItemShapeSvg({ type: r[0], w: r[2], h: r[3], color: r[1] })}</svg><span>${escXml(r[4])}</span></div>`).join('')}
        </div>
      </div>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},350);};</script>
</body>
</html>`;
  }

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    try { document.body.removeChild(iframe); } catch { /* ignore */ }
  }, 60000);
}

export function createEmptySvgPlan(name = 'แผนผังใหม่', settings = {}, useTemplate = false) {
  const ts = Date.now().toString(36);
  const items = useTemplate
    ? DEFAULT_SVG_TEMPLATE_ITEMS.map((it, i) => ({ ...it, id: `t${ts}-${i}` }))
    : [];
  return {
    id: `plan-${ts}-${Math.floor(Math.random() * 1000)}`,
    name: name || 'แผนผังโรงเรียน',
    settings: {
      heading: settings.heading || 'แผนผัง',
      schoolName: settings.schoolName || '',
      office: settings.office || '',
      director: settings.director || '',
      logoUrl: settings.logoUrl || '',
      compassAngle: Number(settings.compassAngle) || 0,
      compassNote: settings.compassNote || 'ทิศเหนือ',
      showSign: settings.showSign !== false,
    },
    items,
  };
}
