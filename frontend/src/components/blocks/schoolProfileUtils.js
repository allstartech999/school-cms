import {
  Award,
  BookOpen,
  Compass,
  Flag,
  Flame,
  GraduationCap,
  Heart,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
} from 'lucide-react';

export function parseSchoolProfile(siteSettings) {
  if (!siteSettings?.school_profile_json) return {};
  try {
    const parsed = JSON.parse(siteSettings.school_profile_json);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export const PILLAR_ICON_OPTIONS = [
  { key: 'BookOpen', label: 'หนังสือ' },
  { key: 'Award', label: 'รางวัล/กีฬา' },
  { key: 'Heart', label: 'คุณธรรม/หัวใจ' },
  { key: 'Users', label: 'ชุมชน/กลุ่มคน' },
  { key: 'GraduationCap', label: 'วิชาการ' },
  { key: 'Star', label: 'ดาว/ความเป็นเลิศ' },
  { key: 'Sparkles', label: 'ประกาย/ความคิด' },
  { key: 'Trophy', label: 'ถ้วยรางวัล' },
  { key: 'ShieldCheck', label: 'ความปลอดภัย/วินัย' },
  { key: 'Target', label: 'เป้าหมาย' },
  { key: 'Compass', label: 'วิสัยทัศน์' },
  { key: 'Flag', label: 'ธง/นำหน้า' },
  { key: 'Flame', label: 'คบเพลิง' },
];

export const PILLAR_ICON_MAP = {
  BookOpen,
  Award,
  Heart,
  Users,
  GraduationCap,
  Star,
  Sparkles,
  Trophy,
  ShieldCheck,
  Target,
  Compass,
  Flag,
  Flame,
};

export function resolvePillarIcon(icon) {
  if (typeof icon === 'function' || (typeof icon === 'object' && icon !== null)) {
    return icon;
  }
  return PILLAR_ICON_MAP[icon] || BookOpen;
}

export const DEFAULT_MOTTO_PILLARS = [
  { title: 'เรียนดี', desc: 'มุ่งเน้นความเป็นเลิศทางวิชาการและทักษะแห่งอนาคต', icon: 'BookOpen' },
  { title: 'กีฬาเด่น', desc: 'ส่งเสริมสุขภาพพลานามัย มีน้ำใจนักกีฬา', icon: 'Award' },
  { title: 'เน้นคุณธรรม', desc: 'ปลูกฝังคุณธรรม ความซื่อสัตย์สุจริต และระเบียบวินัย', icon: 'Heart' },
  { title: 'นำชุมชน', desc: 'ประสานพลังร่วมพัฒนาท้องถิ่นและสิ่งแวดล้อม', icon: 'Users' },
];

export function normalizeColorSwatches(swatches, siteSettings) {
  if (Array.isArray(swatches) && swatches.length > 0) {
    return swatches
      .map((c) => (typeof c === 'string' ? c.trim() : ''))
      .filter((c) => /^#[0-9a-fA-F]{3,8}$/.test(c));
  }
  const primary = siteSettings?.theme_primary_color || '#059669';
  return [primary, '#FFFFFF'];
}

export function buildDefaultEmblems(props = {}, siteSettings = {}) {
  const profile = parseSchoolProfile(siteSettings);
  const schoolFullName =
    props.schoolFullName || profile.schoolFullName || siteSettings?.school_name || 'สถานศึกษา';
  const items = [];
  const emblem2d =
    props.emblem2d || profile.emblem2d || siteSettings?.logo_url || '/images/placeholder-logo.svg';
  if (emblem2d) {
    items.push({
      url: emblem2d,
      caption: 'ตราสัญลักษณ์รูปแบบดิจิทัล (Graphic)',
      alt: `ตราสัญลักษณ์${schoolFullName}`,
    });
  }
  const emblem3d = props.emblem3d || profile.emblem3d || '';
  if (emblem3d) {
    items.push({
      url: emblem3d,
      caption: 'ตราสัญลักษณ์ประติมากรรมนูนสีทอง (Relief)',
      alt: `ตราสัญลักษณ์${schoolFullName} แบบประติมากรรมนูนสีทอง`,
    });
  }
  return items;
}

export function buildDefaultIdentityRows(props = {}, siteSettings = {}) {
  const profile = parseSchoolProfile(siteSettings);
  const schoolFullName =
    props.schoolFullName || profile.schoolFullName || siteSettings?.school_name || 'สถานศึกษา';
  const abbreviation =
    props.abbreviation ?? profile.abbreviation ?? siteSettings?.school_short_name ?? '';
  const emblemMeaning =
    props.emblemMeaning ||
    profile.emblemMeaning ||
    'สามารถแก้ไขความหมายตราสัญลักษณ์ได้จากการตั้งค่าข้อมูลสถานศึกษา';
  const colors = props.colors || profile.colors || {};
  const colorSwatches = normalizeColorSwatches(colors.swatches || profile.colors?.swatches, siteSettings);
  const paliMotto = props.paliMotto || profile.paliMotto || null;
  const motto =
    props.motto || profile.basicMotto || profile.motto || siteSettings?.school_motto || '';
  const mottoPillars = Array.isArray(props.mottoPillars)
    ? props.mottoPillars
    : DEFAULT_MOTTO_PILLARS;
  const vision = props.vision || profile.vision || siteSettings?.school_vision || '';

  const rows = [
    {
      type: 'abbreviation',
      label: abbreviation ? 'ชื่อ อักษรย่อ' : 'ชื่อสถานศึกษา',
      abbreviation: abbreviation || '',
      schoolFullName,
    },
    {
      type: 'text',
      label: 'ตราสัญลักษณ์',
      value: emblemMeaning,
    },
    {
      type: 'colors',
      label: 'สีประจำโรงเรียน',
      value: colors.primary || 'ตามธีมสีประจำโรงเรียน',
      swatches: colorSwatches,
    },
  ];

  if (paliMotto?.pali) {
    rows.push({
      type: 'motto_pali',
      label: 'คติพจน์',
      pali: paliMotto.pali,
      meaning: paliMotto.meaning || '',
    });
  }

  if (motto) {
    rows.push({
      type: 'motto',
      label: 'คำขวัญ',
      value: motto,
      showPillars: true,
      pillars: mottoPillars.map((item) => ({
        title: item.title || '',
        desc: item.desc || '',
        icon: typeof item.icon === 'string' ? item.icon : 'BookOpen',
      })),
    });
  }

  if (vision) {
    rows.push({
      type: 'vision',
      label: 'วิสัยทัศน์',
      value: vision,
    });
  }

  return rows;
}

export function splitSchoolBasicInfoBlock(props = {}, siteSettings = {}) {
  const profile = parseSchoolProfile(siteSettings);
  const schoolFullName =
    props.schoolFullName || profile.schoolFullName || siteSettings?.school_name || 'สถานศึกษา';
  const subtitle =
    props.subtitle || profile.subtitle || siteSettings?.school_subtitle || schoolFullName;
  const paliMotto = props.paliMotto || profile.paliMotto || null;
  const serviceLocation =
    props.serviceLocation || profile.serviceLocation || siteSettings?.school_address || '';
  const serviceSchools = Array.isArray(props.serviceSchools)
    ? props.serviceSchools
    : Array.isArray(profile.serviceSchools)
    ? profile.serviceSchools
    : [];

  const blocks = [
    {
      type: 'school_identity_header',
      props: {
        badge: 'ข้อมูลสถานศึกษา',
        title: props.title || 'ข้อมูลพื้นฐานโรงเรียน',
        subtitle,
        align: 'center',
      },
    },
    {
      type: 'school_emblems',
      props: {
        title: 'ตราสัญลักษณ์โรงเรียน',
        subtitle: `เครื่องหมายประจำ${schoolFullName}`,
        captionTitle: `ตราสัญลักษณ์${schoolFullName}`,
        captionSubtitle: paliMotto?.pali || '',
        items: buildDefaultEmblems(props, siteSettings),
      },
    },
    {
      type: 'school_identity_table',
      props: {
        title: 'ข้อมูลพื้นฐานและเอกลักษณ์สถานศึกษา',
        rows: buildDefaultIdentityRows(props, siteSettings),
      },
    },
  ];

  if (serviceSchools.length > 0) {
    blocks.push({
      type: 'school_service_area',
      props: {
        title: 'โรงเรียนในเขตพื้นที่บริการ',
        subtitle: `โรงเรียนเครือข่ายในเขตพื้นที่บริการของ${schoolFullName}`,
        location: serviceLocation,
        showCount: true,
        schools: [...serviceSchools],
      },
    });
  }

  return blocks;
}
