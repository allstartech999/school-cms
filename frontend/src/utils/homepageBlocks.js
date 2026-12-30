/**
 * Pure helpers & presets for the 100% custom-block homepage builder.
 * Never hardcode single-school names, logos, or assets in presets —
 * read school identity dynamically from siteSettings.
 */

export function parseHomepageBlocks(raw) {
  if (!raw) return [];
  let parsed = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((b) => b && typeof b === 'object' && typeof b.type === 'string' && b.type.trim() !== '')
    .map((b) => {
      const normalized = {
        type: b.type.trim(),
        props: b.props && typeof b.props === 'object' && !Array.isArray(b.props) ? { ...b.props } : {},
      };
      if (b.style && typeof b.style === 'object' && !Array.isArray(b.style) && Object.keys(b.style).length > 0) {
        normalized.style = { ...b.style };
      }
      if (b.hidden === true) {
        normalized.hidden = true;
      }
      return normalized;
    });
}

export function hasCustomHomepageBlocks(homepageConfig) {
  if (!homepageConfig || typeof homepageConfig !== 'object') return false;
  if (homepageConfig.layout_mode === 'blocks') return true;
  if (homepageConfig.layout_mode === 'legacy') return false;
  return parseHomepageBlocks(homepageConfig.custom_blocks).length > 0;
}

function defaultQuickLinks() {
  return [
    {
      icon: 'Sparkles',
      color: 'emerald',
      title: 'ข่าวสารและกิจกรรม',
      description: 'ติดตามข่าวประชาสัมพันธ์ล่าสุด',
      url: '/news',
    },
    {
      icon: 'FileText',
      color: 'blue',
      title: 'เอกสารและประกาศ',
      description: 'คำสั่ง ระเบียบ และหนังสือราชการ',
      url: '/news',
    },
    {
      icon: 'Globe',
      color: 'amber',
      title: 'E-Service',
      description: 'ระบบบริการออนไลน์โรงเรียน',
      url: '/eservice',
    },
    {
      icon: 'Phone',
      color: 'rose',
      title: 'ติดต่อเรา',
      description: 'ที่อยู่ เบอร์โทร และแผนที่เดินทาง',
      url: '/contact',
    },
  ];
}

function getIdentityDefaults(siteSettings) {
  return {
    schoolName: String(siteSettings?.school_name || 'สถานศึกษาคุณภาพ').trim(),
    subtitle: String(
      siteSettings?.school_subtitle || siteSettings?.school_subtitle_short || 'ยินดีต้อนรับสู่เว็บไซต์สถานศึกษา'
    ).trim(),
    vision: String(
      siteSettings?.school_vision || siteSettings?.school_motto || 'มุ่งมั่นพัฒนาผู้เรียนสู่ความเป็นเลิศ'
    ).trim(),
    imageUrl: String(siteSettings?.hero_image_url || '/images/placeholder-news.svg').trim() || '/images/placeholder-news.svg',
  };
}

export const HOMEPAGE_PRESETS = [
  {
    id: 'modern-glass',
    title: 'โมเดิร์นสดใส',
    description: 'ประกาศด่วน แบนเนอร์เต็มจอ ทางลัด 4 ช่อง ข่าวสาร บริการออนไลน์ และสารผู้บริหาร',
    buildBlocks: (siteSettings) => {
      const id = getIdentityDefaults(siteSettings);
      return [
        {
          type: 'announcement_ticker',
          props: {
            badge: 'ประกาศด่วน',
            text: '',
            linkText: 'ดูประกาศทั้งหมด',
            linkUrl: '/news',
            tone: 'emerald',
          },
        },
        {
          type: 'hero_banner',
          props: {
            variant: 'fullscreen',
            badge: id.subtitle,
            heading: id.schoolName,
            subheading: id.vision,
            ctaText: 'เข้าสู่ระบบ E-Service',
            ctaUrl: '/eservice',
            secondaryCtaText: 'ข่าวสารและกิจกรรม',
            secondaryCtaUrl: '/news',
            imageUrl: id.imageUrl,
            overlayOpacity: 70,
          },
        },
        {
          type: 'quick_links_grid',
          props: {
            title: '',
            subtitle: '',
            columns: 4,
            items: defaultQuickLinks(),
          },
          style: { bg: 'white', padding: 'sm' },
        },
        {
          type: 'news_feed',
          props: {
            title: 'ข่าวสารและกิจกรรมล่าสุด',
            subtitle: 'ติดตามความเคลื่อนไหวและกิจกรรมของสถานศึกษา',
            category: '',
            limit: 6,
            layout: 'grid',
            viewAllText: 'ดูข่าวทั้งหมด',
            viewAllUrl: '/news',
          },
          style: { bg: 'soft', padding: 'md' },
        },
        {
          type: 'e_services_grid',
          props: {
            badge: 'ระบบสารสนเทศออนไลน์',
            title: 'บริการ E-Service',
            subtitle: 'ศูนย์รวมระบบสารสนเทศและบริการออนไลน์สำหรับนักเรียน ครู และผู้ปกครอง',
            columns: 3,
            showFilter: false,
            showSearch: false,
            showImages: false,
          },
          style: { bg: 'gradient', padding: 'md' },
        },
        {
          type: 'pride_showcase',
          props: {
            badge: 'Pride & Awards',
            title: 'ผลงานและความภาคภูมิใจ',
            category: '',
            limit: 4,
            viewAllText: 'ทั้งหมด',
            viewAllUrl: '/news',
          },
        },
        {
          type: 'director_message',
          props: {
            badge: '',
            quote: '',
            name: '',
            role: '',
            photo: '',
            ctaText: 'โครงสร้างและบุคลากร',
            ctaUrl: '/pages/personnel',
            syncFromSettings: true,
          },
        },
      ];
    },
  },
  {
    id: 'classic-prestige',
    title: 'รัฐบาลชั้นนำ',
    description: 'เน้นความเป็นทางการ แถบข่าวด่วน ลิสต์ข่าวประชาสัมพันธ์ ประกาศและเอกสารราชการ',
    buildBlocks: (siteSettings) => {
      const id = getIdentityDefaults(siteSettings);
      return [
        {
          type: 'contact_info_bar',
          props: {
            phone: '',
            email: '',
            officeHours: '',
            showPhone: true,
            showEmail: true,
            showOfficeHours: true,
            tone: 'emerald',
            syncFromSettings: true,
          },
        },
        {
          type: 'announcement_ticker',
          props: {
            badge: 'ข่าวประชาสัมพันธ์',
            text: '',
            linkText: 'ดูประกาศทั้งหมด',
            linkUrl: '/news',
            tone: 'slate',
          },
        },
        {
          type: 'hero_banner',
          props: {
            variant: 'fullscreen',
            badge: id.subtitle,
            heading: id.schoolName,
            subheading: id.vision,
            ctaText: 'ข้อมูลพื้นฐานโรงเรียน',
            ctaUrl: '/pages/basic-info',
            secondaryCtaText: 'ติดต่อสอบถาม',
            secondaryCtaUrl: '/contact',
            imageUrl: id.imageUrl,
            overlayOpacity: 75,
          },
        },
        {
          type: 'quick_links_grid',
          props: {
            title: 'ทางลัดบริการสำคัญ',
            subtitle: '',
            columns: 4,
            items: defaultQuickLinks(),
          },
          style: { bg: 'soft', padding: 'md' },
        },
        {
          type: 'news_feed',
          props: {
            title: 'ข่าวและประกาศล่าสุด',
            subtitle: 'ข่าวประชาสัมพันธ์ กิจกรรม และประกาศราชการ',
            category: '',
            limit: 6,
            layout: 'list',
            viewAllText: 'ดูข่าวทั้งหมด',
            viewAllUrl: '/news',
          },
          style: { bg: 'white', padding: 'md' },
        },
        {
          type: 'pride_showcase',
          props: {
            badge: 'Pride & Awards',
            title: 'ผลงานและความภาคภูมิใจ',
            category: '',
            limit: 4,
            viewAllText: 'ทั้งหมด',
            viewAllUrl: '/news',
          },
        },
        {
          type: 'director_message',
          props: {
            badge: '',
            quote: '',
            name: '',
            role: '',
            photo: '',
            ctaText: 'โครงสร้างและบุคลากร',
            ctaUrl: '/pages/personnel',
            syncFromSettings: true,
          },
          style: { bg: 'soft', padding: 'sm' },
        },
        {
          type: 'e_services_grid',
          props: {
            badge: 'ศูนย์บริการออนไลน์',
            title: 'ระบบ E-Service สถานศึกษา',
            subtitle: 'รวมระบบสารสนเทศและบริการอิเล็กทรอนิกส์สำหรับทุกกลุ่มผู้ใช้',
            columns: 3,
            showFilter: true,
            showSearch: false,
            showImages: false,
          },
          style: { bg: 'white', padding: 'md' },
        },
      ];
    },
  },
  {
    id: 'science-minimal',
    title: 'วิทยาศาสตร์ / สาธิต',
    description: 'เน้นพื้นที่สะอาดตา แบนเนอร์ 2 คอลัมน์ ผลงานเด่น ข่าววิชาการ และแผนผังอาคารเรียน',
    buildBlocks: (siteSettings) => {
      const id = getIdentityDefaults(siteSettings);
      return [
        {
          type: 'hero_banner',
          props: {
            variant: 'split',
            badge: id.subtitle,
            heading: id.schoolName,
            subheading: id.vision,
            ctaText: 'ดูข่าวสารและผลงาน',
            ctaUrl: '/news',
            secondaryCtaText: 'บริการออนไลน์',
            secondaryCtaUrl: '/eservice',
            imageUrl: id.imageUrl,
          },
        },
        {
          type: 'stats_bar',
          props: {
            title: 'ข้อมูลสถานศึกษาโดยสรุป',
            items: [
              { value: '100%', label: 'มุ่งเน้นคุณภาพผู้เรียน' },
              { value: '8', label: 'กลุ่มสาระการเรียนรู้' },
              { value: '24/7', label: 'ระบบบริการออนไลน์' },
            ],
          },
          style: { bg: 'soft', padding: 'md' },
        },
        {
          type: 'pride_showcase',
          props: {
            badge: 'Pride & Awards',
            title: 'ผลงานและความภาคภูมิใจ',
            category: '',
            limit: 4,
            viewAllText: 'ทั้งหมด',
            viewAllUrl: '/news',
          },
        },
        {
          type: 'news_feed',
          props: {
            title: 'ข่าวสารและผลงานวิชาการ',
            subtitle: '',
            category: '',
            limit: 6,
            layout: 'grid',
            viewAllText: 'ทั้งหมด',
            viewAllUrl: '/news',
          },
          style: { bg: 'white', padding: 'md' },
        },
        {
          type: 'e_services_grid',
          props: {
            badge: 'ระบบดิจิทัล',
            title: 'บริการ E-Service',
            subtitle: '',
            columns: 3,
            showFilter: false,
            showSearch: false,
            showImages: false,
          },
          style: { bg: 'soft', padding: 'md' },
        },
        {
          type: 'school_map',
          props: {},
          style: { bg: 'white', padding: 'md' },
        },
        {
          type: 'director_message',
          props: {
            badge: '',
            quote: '',
            name: '',
            role: '',
            photo: '',
            ctaText: 'โครงสร้างและบุคลากร',
            ctaUrl: '/pages/personnel',
            syncFromSettings: true,
          },
          style: { bg: 'soft', padding: 'sm' },
        },
      ];
    },
  },
  {
    id: 'storytelling',
    title: 'เอกชน / นานาชาติ',
    description: 'ภาพหน้าปกเต็มตา เล่าเรื่องผ่านสารผู้บริหาร ภาพบรรยากาศ และคำเชิญชวนสมัครเรียน',
    buildBlocks: (siteSettings) => {
      const id = getIdentityDefaults(siteSettings);
      return [
        {
          type: 'hero_banner',
          props: {
            variant: 'fullscreen',
            badge: id.subtitle,
            heading: id.schoolName,
            subheading: id.vision,
            ctaText: 'รู้จักโรงเรียนของเรา',
            ctaUrl: '/pages/history',
            secondaryCtaText: 'ติดต่อเรา',
            secondaryCtaUrl: '/contact',
            imageUrl: id.imageUrl,
            overlayOpacity: 60,
          },
        },
        {
          type: 'director_message',
          props: {
            badge: '',
            quote: '',
            name: '',
            role: '',
            photo: '',
            ctaText: 'โครงสร้างและบุคลากร',
            ctaUrl: '/pages/personnel',
            syncFromSettings: true,
          },
          style: { bg: 'white', padding: 'lg' },
        },
        {
          type: 'news_feed',
          props: {
            title: 'เรื่องราวและกิจกรรมล่าสุด',
            subtitle: 'บรรยากาศการเรียนรู้และกิจกรรมรอบรั้วโรงเรียน',
            category: '',
            limit: 6,
            layout: 'grid',
            viewAllText: 'ดูเรื่องราวทั้งหมด',
            viewAllUrl: '/news',
          },
          style: { bg: 'soft', padding: 'lg' },
        },
        {
          type: 'pride_showcase',
          props: {
            badge: 'Pride & Awards',
            title: 'ผลงานและความภาคภูมิใจ',
            category: '',
            limit: 4,
            viewAllText: 'ทั้งหมด',
            viewAllUrl: '/news',
          },
        },
        {
          type: 'callout_banner',
          props: {
            badge: 'ติดต่อสอบถาม',
            heading: 'ยินดีต้อนรับผู้ปกครองและนักเรียนทุกท่าน',
            description: 'ติดต่อสอบถามข้อมูลหลักสูตร กิจกรรม หรือนัดหมายเยี่ยมชมสถานศึกษาได้ที่ช่องทางติดต่อของเรา',
            tone: 'emerald',
            icon: 'Megaphone',
            ctaText: 'ติดต่อโรงเรียน',
            ctaUrl: '/contact',
          },
          style: { bg: 'white', padding: 'lg' },
        },
      ];
    },
  },
  {
    id: 'blank',
    title: 'หน้าว่าง (จัดเองทั้งหมด)',
    description: 'เริ่มจากหน้าเปล่า แล้วเลือกเพิ่มและจัดลำดับบล็อกตามต้องการ',
    buildBlocks: () => [],
  },
];

export function buildBlocksFromLegacyHomepageConfig(homepageConfig, siteSettings, activeTemplate) {
  const cfg = homepageConfig || {};
  const hero = cfg.hero || {};
  const idDefaults = getIdentityDefaults(siteSettings);
  const existingCustom = parseHomepageBlocks(cfg.custom_blocks);
  const order = Array.isArray(activeTemplate?.homeSectionOrder) && activeTemplate.homeSectionOrder.length > 0
    ? activeTemplate.homeSectionOrder
    : ['hero', 'highlights', 'eservices', 'news', 'documents', 'pride', 'gallery', 'director', 'campus', 'custom_blocks'];

  const blocks = [];

  if (activeTemplate?.headerVariant === 'double-bar') {
    blocks.push({
      type: 'contact_info_bar',
      props: {
        phone: '',
        email: '',
        officeHours: '',
        showPhone: true,
        showEmail: true,
        showOfficeHours: true,
        tone: 'emerald',
        syncFromSettings: true,
      },
    });
  }

  for (const sectionId of order) {
    switch (sectionId) {
      case 'hero': {
        if (cfg.show_ticker !== false && String(cfg.announcement || '').trim()) {
          blocks.push({
            type: 'announcement_ticker',
            props: {
              badge: 'ประกาศด่วน',
              text: String(cfg.announcement).trim(),
              linkText: 'ดูประกาศทั้งหมด',
              linkUrl: '/news',
              tone: 'emerald',
            },
          });
        }
        const rawVariant = hero.layout === 'split' ? 'split' : 'fullscreen';
        blocks.push({
          type: 'hero_banner',
          props: {
            variant: rawVariant,
            badge: hero.show_badge === false ? '' : hero.badge || idDefaults.subtitle,
            heading: hero.heading || idDefaults.schoolName,
            subheading: hero.subheading || idDefaults.vision,
            ctaText: hero.primary_cta || 'เข้าสู่ระบบ E-Service',
            ctaUrl: hero.primary_url || '/eservice',
            secondaryCtaText: hero.secondary_cta || '',
            secondaryCtaUrl: hero.secondary_url || '',
            imageUrl: hero.image_url || idDefaults.imageUrl,
            overlayOpacity:
              hero.overlay_opacity !== undefined && hero.overlay_opacity !== null
                ? Number(hero.overlay_opacity)
                : 70,
          },
        });
        break;
      }
      case 'highlights':
        blocks.push({
          type: 'quick_links_grid',
          props: {
            title: '',
            subtitle: '',
            columns: 4,
            items: defaultQuickLinks(),
          },
          style: { bg: 'white', padding: 'sm' },
        });
        break;
      case 'eservices':
        if (cfg.show_eservices !== false) {
          blocks.push({
            type: 'e_services_grid',
            props: {
              badge: 'ระบบสารสนเทศออนไลน์',
              title: 'บริการ E-Service',
              subtitle: 'รวมระบบบริการออนไลน์สำหรับนักเรียน ผู้ปกครอง ครู และศิษย์เก่า',
              columns: 3,
              showFilter: false,
              showSearch: false,
              showImages: false,
            },
            style: { bg: 'gradient', padding: 'md' },
          });
        }
        break;
      case 'news':
        if (cfg.show_recent_news !== false) {
          blocks.push({
            type: 'news_feed',
            props: {
              title: 'ข่าวสารและกิจกรรม',
              subtitle: '',
              category: '',
              limit: 6,
              layout: 'grid',
              viewAllText: 'ทั้งหมด',
              viewAllUrl: '/news',
            },
            style: { bg: 'white', padding: 'md' },
          });
        }
        break;
      case 'pride':
        if (cfg.show_pride !== false) {
          blocks.push({
            type: 'pride_showcase',
            props: {
              badge: 'Pride & Awards',
              title: 'ผลงานและความภาคภูมิใจ',
              category: '',
              limit: 4,
              viewAllText: 'ทั้งหมด',
              viewAllUrl: '/news',
            },
          });
        }
        break;
      case 'director':
        if (cfg.show_director !== false) {
          blocks.push({
            type: 'director_message',
            props: {
              badge: '',
              quote: '',
              name: '',
              role: '',
              photo: '',
              ctaText: 'โครงสร้างและบุคลากร',
              ctaUrl: '/pages/personnel',
              syncFromSettings: true,
            },
            style: { bg: 'soft', padding: 'sm' },
          });
        }
        break;
      case 'campus':
        if (cfg.show_campus_explorer === true) {
          blocks.push({
            type: 'school_map',
            props: {},
            style: { bg: 'white', padding: 'md' },
          });
        }
        break;
      case 'custom_blocks':
        blocks.push(...existingCustom);
        break;
      default:
        break;
    }
  }

  return blocks;
}
