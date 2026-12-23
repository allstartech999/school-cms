import {
  DEFAULT_SVG_TEMPLATE_ITEMS,
  SVG_ITEM_CATEGORIES,
  createEmptySvgPlan,
} from './svgMapEngine';

export const MAP_MODES = [
  {
    id: 'svg_plan',
    label: 'แผนผังโรงเรียน (SVG Editor)',
    shortLabel: 'แผนผัง SVG',
    description: 'ลากวาง ย่อขยาย หมุน จัดแนว ไอคอนโรงเรียนไทย 22 แบบ ส่งออก PNG และพิมพ์ A4 แนวนอนได้',
  },
  {
    id: 'image_hotspot',
    label: 'แผนที่ภาพ + ปักหมุด',
    shortLabel: 'แผนที่ภาพ',
    description: 'อัปโหลดภาพถ่ายโดรนหรือภาพวาดมุมสูง แล้วคลิกปักหมุดอาคารได้ทันที',
  },
];

export const BUILDING_CATEGORIES = [
  { id: 'office', label: 'อาคารอำนวยการ', color: '#059669', roof: '#047857', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { id: 'academic', label: 'อาคารเรียน', color: '#2563eb', roof: '#1d4ed8', badgeClass: 'bg-blue-50 text-blue-800 border-blue-200' },
  { id: 'hall', label: 'หอประชุม / กิจกรรม', color: '#7c3aed', roof: '#6d28d9', badgeClass: 'bg-violet-50 text-violet-800 border-violet-200' },
  { id: 'canteen', label: 'โรงอาหาร / สวัสดิการ', color: '#d97706', roof: '#b45309', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'sports', label: 'สนามกีฬา', color: '#16a34a', roof: '#15803d', badgeClass: 'bg-green-50 text-green-800 border-green-200' },
  { id: 'landmark', label: 'จุดสำคัญ / ประตู', color: '#dc2626', roof: '#b91c1c', badgeClass: 'bg-rose-50 text-rose-800 border-rose-200' },
  { id: 'other', label: 'อื่นๆ / สวน', color: '#64748b', roof: '#475569', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
];

export const MESH_TYPES = [
  { id: 'building', label: 'อาคารเรียน/สำนักงาน', defaultW: 120, defaultD: 54, defaultFloors: 3, defaultColor: '#e2e8f0', defaultRoof: '#0f766e' },
  { id: 'hall', label: 'หอประชุมหลังคาสูง', defaultW: 130, defaultD: 80, defaultFloors: 2, defaultColor: '#f1f5f9', defaultRoof: '#6d28d9' },
  { id: 'field', label: 'สนามกีฬา / ลาน', defaultW: 160, defaultD: 100, defaultFloors: 0, defaultColor: '#22c55e', defaultRoof: '#16a34a' },
  { id: 'flagpole', label: 'เสาธง / อนุสาวรีย์', defaultW: 40, defaultD: 40, defaultFloors: 2, defaultColor: '#f8fafc', defaultRoof: '#dc2626' },
  { id: 'garden', label: 'สวน / พื้นที่สีเขียว', defaultW: 70, defaultD: 50, defaultFloors: 0, defaultColor: '#86efac', defaultRoof: '#4ade80' },
  { id: 'gate', label: 'ประตูทางเข้า', defaultW: 60, defaultD: 20, defaultFloors: 1, defaultColor: '#e2e8f0', defaultRoof: '#b91c1c' },
];

export const DEFAULT_CAMPUS_MAP = {
  mode: 'svg_plan',
  title: 'แผนผังอาคารและสถานที่ภายในโรงเรียน',
  subtitle: 'สำรวจตำแหน่งอาคารเรียน ห้องสำคัญ และสิ่งอำนวยความสะดวกภายในสถานศึกษา',
  mapImageUrl: '',
  glbUrl: '',
  gridSize: { width: 640, height: 460 },
  activePlanId: 'plan-default',
  presets: [],
  svgPlans: [
    {
      id: 'plan-default',
      name: 'ผังโรงเรียนหลัก',
      settings: {
        heading: 'แผนผัง',
        schoolName: '',
        office: '',
        director: '',
        logoUrl: '',
        compassAngle: 0,
        compassNote: 'ทิศเหนือ',
        showSign: true,
      },
      items: DEFAULT_SVG_TEMPLATE_ITEMS.map((it) => ({ ...it })),
    },
  ],
  buildings: [
    {
      id: 'bld-office',
      code: 'อาคาร 1',
      name: 'อาคารอำนวยการ',
      category: 'office',
      description: 'ห้องผู้อำนวยการ งานบริหารทั่วไป งานวิชาการ งานทะเบียน และห้องประชุม',
      rooms: 'ชั้น 1: งานทะเบียน, ประชาสัมพันธ์\nชั้น 2: ห้องผู้อำนวยการ, ห้องประชุม',
      imageUrl: '',
      linkUrl: '',
      pin2d: { x: 50, y: 42 },
      mesh3d: { type: 'building', x: 0, z: -30, w: 150, d: 56, floors: 2, rotY: 0, color: '#f8fafc', roofColor: '#047857' },
    },
    {
      id: 'bld-academic-1',
      code: 'อาคาร 2',
      name: 'อาคารเรียนหลัก',
      category: 'academic',
      description: 'ห้องเรียนประจำชั้น กลุ่มสาระการเรียนรู้วิทยาศาสตร์ และห้องปฏิบัติการคอมพิวเตอร์',
      rooms: 'ชั้น 1-3: ห้องเรียนและห้องปฏิบัติการ',
      imageUrl: '',
      linkUrl: '',
      pin2d: { x: 28, y: 48 },
      mesh3d: { type: 'building', x: -165, z: 30, w: 120, d: 56, floors: 3, rotY: 90, color: '#eff6ff', roofColor: '#1d4ed8' },
    },
    {
      id: 'bld-hall',
      code: 'หอประชุม',
      name: 'หอประชุมเอนกประสงค์',
      category: 'hall',
      description: 'สถานที่จัดกิจกรรมโรงเรียน พิธีการ ประชุมผู้ปกครอง และกิจกรรมนักเรียน',
      rooms: 'โถงใหญ่รองรับกิจกรรมส่วนรวม',
      imageUrl: '',
      linkUrl: '',
      pin2d: { x: 74, y: 38 },
      mesh3d: { type: 'hall', x: 175, z: -40, w: 130, d: 86, floors: 2, rotY: 0, color: '#f5f3ff', roofColor: '#6d28d9' },
    },
    {
      id: 'bld-canteen',
      code: 'โรงอาหาร',
      name: 'โรงอาหารและสวัสดิการ',
      category: 'canteen',
      description: 'บริการอาหารกลางวัน น้ำดื่ม และสหกรณ์โรงเรียน',
      rooms: 'โซนร้านค้าและที่นั่งรับประทานอาหาร',
      imageUrl: '',
      linkUrl: '',
      pin2d: { x: 74, y: 66 },
      mesh3d: { type: 'building', x: 175, z: 90, w: 120, d: 64, floors: 1, rotY: 0, color: '#fffbeb', roofColor: '#b45309' },
    },
    {
      id: 'bld-field',
      code: 'สนาม',
      name: 'สนามฟุตบอลและลานกีฬา',
      category: 'sports',
      description: 'สนามกีฬาเอนกประสงค์สำหรับกิจกรรมพลศึกษาและการแข่งขันกีฬา',
      rooms: 'พื้นที่กลางแจ้ง',
      imageUrl: '',
      linkUrl: '',
      pin2d: { x: 50, y: 74 },
      mesh3d: { type: 'field', x: -10, z: 105, w: 175, d: 105, floors: 0, rotY: 0, color: '#22c55e', roofColor: '#16a34a' },
    },
    {
      id: 'bld-flag',
      code: 'เสาธง',
      name: 'ลานหน้าเสาธง',
      category: 'landmark',
      description: 'จุดรวมแถวหน้าเสาธงตอนเช้าและศูนย์กลางการเชื่อมต่อระหว่างอาคาร',
      rooms: 'ลานกิจกรรมกลางแจ้ง',
      imageUrl: '',
      linkUrl: '',
      pin2d: { x: 50, y: 58 },
      mesh3d: { type: 'flagpole', x: 0, z: 28, w: 38, d: 38, floors: 2, rotY: 0, color: '#f8fafc', roofColor: '#dc2626' },
    },
  ],
};

export function getCategoryMeta(categoryId) {
  return (
    BUILDING_CATEGORIES.find((c) => c.id === categoryId) ||
    BUILDING_CATEGORIES[BUILDING_CATEGORIES.length - 1]
  );
}

export function getSvgCategoryMeta(catId) {
  return SVG_ITEM_CATEGORIES[catId] || SVG_ITEM_CATEGORIES.other;
}

function normalizeSvgItem(it, idx) {
  return {
    id: it?.id || `svg-${idx + 1}`,
    no: it?.no == null ? '' : String(it.no),
    name: it?.name == null ? '' : String(it.name),
    detail: it?.detail == null ? '' : String(it.detail),
    trot: it?.trot == null ? '' : String(it.trot),
    type: it?.type || 'gable',
    category: SVG_ITEM_CATEGORIES[it?.category] ? it.category : 'other',
    img: it?.img || '',
    x: Number.isFinite(Number(it?.x)) ? Number(it.x) : 100,
    y: Number.isFinite(Number(it?.y)) ? Number(it.y) : 100,
    w: Math.max(6, Number.isFinite(Number(it?.w)) ? Number(it.w) : 80),
    h: Math.max(6, Number.isFinite(Number(it?.h)) ? Number(it.h) : 50),
    rot: Number.isFinite(Number(it?.rot)) ? Number(it.rot) : 0,
    color: it?.color || '#EE8A3C',
    locked: Boolean(it?.locked),
  };
}

function normalizeSvgPlan(plan, idx, defaultHeader = {}) {
  const s = plan?.settings || {};
  return {
    id: plan?.id || `plan-${idx + 1}`,
    name: plan?.name || `ผังโรงเรียน ${idx + 1}`,
    settings: {
      heading: s.heading || 'แผนผัง',
      schoolName: s.schoolName || defaultHeader.schoolName || '',
      office: s.office || defaultHeader.office || '',
      director: s.director || defaultHeader.director || '',
      logoUrl: s.logoUrl || defaultHeader.logoUrl || '',
      compassAngle: Number.isFinite(Number(s.compassAngle)) ? Number(s.compassAngle) : 0,
      compassNote: s.compassNote || 'ทิศเหนือ',
      showSign: s.showSign !== false,
    },
    items: Array.isArray(plan?.items) ? plan.items.map(normalizeSvgItem) : [],
  };
}

export function normalizeCampusMap(raw, siteSettings = null) {
  const defaultHeader = {
    schoolName: siteSettings?.school_name || '',
    office: siteSettings?.school_affiliation || '',
    logoUrl: siteSettings?.school_logo || '',
    director: '',
  };

  if (!raw || typeof raw !== 'object') {
    const plan = createEmptySvgPlan('ผังโรงเรียนหลัก', defaultHeader, true);
    plan.id = 'plan-default';
    return {
      ...DEFAULT_CAMPUS_MAP,
      gridSize: { ...DEFAULT_CAMPUS_MAP.gridSize },
      activePlanId: plan.id,
      presets: [],
      svgPlans: [plan],
      buildings: DEFAULT_CAMPUS_MAP.buildings.map((b) => ({
        ...b,
        pin2d: { ...b.pin2d },
        mesh3d: { ...b.mesh3d },
      })),
    };
  }

  // Migrate legacy builder_3d / glb_model to svg_plan
  const validMode = raw.mode === 'image_hotspot' ? 'image_hotspot' : 'svg_plan';
  const buildings = Array.isArray(raw.buildings)
    ? raw.buildings.map((b, idx) => {
        const cat = getCategoryMeta(b?.category);
        return {
          id: b?.id || `bld-${idx + 1}`,
          code: b?.code || `จุดที่ ${idx + 1}`,
          name: b?.name || `อาคาร ${idx + 1}`,
          category: cat.id,
          description: b?.description || '',
          rooms: b?.rooms || '',
          imageUrl: b?.imageUrl || '',
          linkUrl: b?.linkUrl || '',
          pin2d: {
            x: Number.isFinite(Number(b?.pin2d?.x)) ? Number(b.pin2d.x) : 50,
            y: Number.isFinite(Number(b?.pin2d?.y)) ? Number(b.pin2d.y) : 50,
          },
          mesh3d: {
            type: b?.mesh3d?.type || 'building',
            x: Number.isFinite(Number(b?.mesh3d?.x)) ? Number(b.mesh3d.x) : 0,
            z: Number.isFinite(Number(b?.mesh3d?.z)) ? Number(b.mesh3d.z) : 0,
            w: Math.max(20, Number.isFinite(Number(b?.mesh3d?.w)) ? Number(b.mesh3d.w) : 100),
            d: Math.max(20, Number.isFinite(Number(b?.mesh3d?.d)) ? Number(b.mesh3d.d) : 50),
            floors: Math.max(0, Math.min(10, Number.isFinite(Number(b?.mesh3d?.floors)) ? Number(b.mesh3d.floors) : 2)),
            rotY: Number.isFinite(Number(b?.mesh3d?.rotY)) ? Number(b.mesh3d.rotY) : 0,
            color: b?.mesh3d?.color || '#f8fafc',
            roofColor: b?.mesh3d?.roofColor || cat.roof,
          },
        };
      })
    : [];

  let svgPlans = Array.isArray(raw.svgPlans) && raw.svgPlans.length > 0
    ? raw.svgPlans.map((plan, idx) => normalizeSvgPlan(plan, idx, defaultHeader))
    : [];

  if (svgPlans.length === 0) {
    const starter = createEmptySvgPlan('ผังโรงเรียนหลัก', defaultHeader, true);
    starter.id = 'plan-default';
    svgPlans = [starter];
  }

  const activePlanId = svgPlans.some((p) => p.id === raw.activePlanId)
    ? raw.activePlanId
    : svgPlans[0].id;

  const presets = Array.isArray(raw.presets)
    ? raw.presets.map((p, idx) => ({
        id: p?.id || `preset-${idx + 1}`,
        name: String(p?.name || 'รายการของฉัน'),
        type: p?.type || 'gable',
        color: p?.color || '#EE8A3C',
        w: Math.max(6, Number(p?.w) || 60),
        h: Math.max(6, Number(p?.h) || 60),
        cat: SVG_ITEM_CATEGORIES[p?.cat] ? p.cat : 'other',
        img: p?.img || '',
      }))
    : [];

  return {
    mode: validMode,
    title: raw.title || DEFAULT_CAMPUS_MAP.title,
    subtitle: raw.subtitle ?? DEFAULT_CAMPUS_MAP.subtitle,
    mapImageUrl: raw.mapImageUrl || '',
    glbUrl: raw.glbUrl || '',
    gridSize: {
      width: Math.max(320, Number(raw.gridSize?.width) || 640),
      height: Math.max(240, Number(raw.gridSize?.height) || 460),
    },
    activePlanId,
    presets,
    svgPlans,
    buildings,
  };
}

export function createEmptyBuilding(index = 1) {
  return {
    id: `bld-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    code: `อาคาร ${index}`,
    name: `อาคารใหม่ ${index}`,
    category: 'academic',
    description: '',
    rooms: '',
    imageUrl: '',
    linkUrl: '',
    pin2d: { x: 50, y: 50 },
    mesh3d: {
      type: 'building',
      x: 0,
      z: 0,
      w: 110,
      d: 52,
      floors: 2,
      rotY: 0,
      color: '#f8fafc',
      roofColor: '#1d4ed8',
    },
  };
}
