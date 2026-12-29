const TEMPLATE_STORAGE_KEY = 'school_cms_template';

export const DEFAULT_SITE_TEMPLATE = 'modern-glass';

export const SITE_TEMPLATES = [
  {
    id: 'modern-glass',
    name: 'โมเดิร์นสดใส',
    description: 'มุมโค้งมน สีสันสดใส พร้อมเอฟเฟกต์เบาๆ เหมาะกับโรงเรียนยุคใหม่',
    headerVariant: 'vibrant',
    footerVariant: 'vibrant',
    defaultHeroLayout: 'glass',
    homeSectionOrder: [
      'hero',
      'highlights',
      'eservices',
      'news',
      'documents',
      'pride',
      'gallery',
      'director',
      'campus',
      'plugins',
      'custom_blocks',
    ],
    previewStyle: {
      header: 'gradient',
      hero: 'glass',
      radius: 'rounded-md',
      accent: 'pill',
    },
  },
  {
    id: 'classic-prestige',
    name: 'รัฐบาลชั้นนำ',
    description: 'แถบเมนู 2 ชั้นเป็นทางการ ข่าวและบริการแยกหมวดอ่านง่าย เหมือนเว็บโรงเรียนประจำจังหวัด',
    headerVariant: 'double-bar',
    footerVariant: 'formal-4col',
    defaultHeroLayout: 'slider',
    homeSectionOrder: [
      'hero',
      'highlights',
      'eservices',
      'news',
      'documents',
      'pride',
      'director',
      'gallery',
      'campus',
      'plugins',
      'custom_blocks',
    ],
    previewStyle: {
      header: 'double',
      hero: 'slider',
      radius: 'rounded-sm',
      accent: 'bar',
    },
  },
  {
    id: 'science-minimal',
    name: 'วิทยาศาสตร์ / สาธิต',
    description: 'พื้นขาวสะอาด เส้นขอบบางคม เน้นผลงานวิชาการและข้อมูลที่อ่านสบายตา',
    headerVariant: 'single-clean',
    footerVariant: 'minimal-light',
    defaultHeroLayout: 'minimal',
    homeSectionOrder: [
      'hero',
      'pride',
      'news',
      'eservices',
      'campus',
      'documents',
      'gallery',
      'director',
      'plugins',
      'custom_blocks',
    ],
    previewStyle: {
      header: 'clean',
      hero: 'minimal',
      radius: 'rounded-xs',
      accent: 'line',
    },
  },
  {
    id: 'storytelling',
    name: 'เอกชน / นานาชาติ',
    description: 'ภาพหน้าปกเต็มจอ เมนูโปร่งใส เน้นเรื่องเล่า กิจกรรม และบรรยากาศในโรงเรียน',
    headerVariant: 'overlay',
    footerVariant: 'editorial-dark',
    defaultHeroLayout: 'editorial',
    homeSectionOrder: [
      'hero',
      'director',
      'gallery',
      'campus',
      'news',
      'pride',
      'eservices',
      'documents',
      'plugins',
      'custom_blocks',
    ],
    previewStyle: {
      header: 'overlay',
      hero: 'editorial',
      radius: 'rounded-none',
      accent: 'sharp',
    },
  },
];

export function isValidSiteTemplate(id) {
  const normalized = String(id || '').toLowerCase().trim();
  return SITE_TEMPLATES.some((t) => t.id === normalized);
}

export function getTemplatePreset(id) {
  const normalized = String(id || '').toLowerCase().trim();
  return SITE_TEMPLATES.find((t) => t.id === normalized) || SITE_TEMPLATES[0];
}

export function applySiteTemplate(templateId, { persist = true } = {}) {
  if (typeof document === 'undefined') return;
  const preset = getTemplatePreset(templateId);
  document.documentElement.setAttribute('data-template', preset.id);
  if (persist) {
    try {
      localStorage.setItem(TEMPLATE_STORAGE_KEY, preset.id);
    } catch {
      // ignore storage errors
    }
  }
}

export function applyCachedSiteTemplate() {
  if (typeof document === 'undefined') return;
  if (document.documentElement.hasAttribute('data-template')) return;
  try {
    const saved = localStorage.getItem(TEMPLATE_STORAGE_KEY);
    if (saved && isValidSiteTemplate(saved)) {
      document.documentElement.setAttribute('data-template', saved);
    }
  } catch {
    // ignore storage errors
  }
}
