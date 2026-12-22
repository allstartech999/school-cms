import { useState, useEffect } from 'react';
import { 
  Menu, 
  X, 
  Phone, 
  Eye, 
  Calendar, 
  Search, 
  ArrowRight, 
  Clock, 
  MapPin, 
  Mail, 
  Sparkles,
  Award,
  ExternalLink,
  Users,
  Building2,
  FileText,
  Compass,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  GraduationCap,
  ArrowUpRight,
  UserCheck,
  Lock,
  LayoutDashboard
} from 'lucide-react';
import { fetchPosts, fetchPost, fetchStats, fetchSiteSettings, fetchHomepageConfig, fetchMenu, fetchPage, fetchCategories, fetchPublicExtensions, fetchSetupStatus } from './api';
import { applySchoolTheme } from './utils/theme';
import SetupWizard from './components/setup/SetupWizard';
import SchoolHistoryBlock from './components/blocks/SchoolHistoryBlock';
import BlockRenderer from './components/BlockRenderer';
import PostContent from './components/PostContent';
import PostShareButtons from './components/PostShareButtons';
import OptimizedImage from './components/OptimizedImage';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminLogin from './components/admin/AdminLogin';
import { useAdaptive } from './context/AdaptiveContext';
import AdaptiveBottomNav from './components/adaptive/AdaptiveBottomNav';
import AdaptiveModeSwitcher from './components/adaptive/AdaptiveModeSwitcher';
import { NewsCardSkeleton, PostDetailSkeleton, DynamicPageSkeleton } from './components/skeleton';
import ParticleHeroCanvas from './components/home/ParticleHeroCanvas';
import { TiltCard, MagneticButton } from './components/home/MagneticTilt';
import CampusExplorerSection from './components/home/CampusExplorerSection';
import AnnouncementTicker from './components/home/AnnouncementTicker';
import OfficialDocsSection from './components/home/OfficialDocsSection';
import PrideShowcaseSection from './components/home/PrideShowcaseSection';
import ActivityGallerySection from './components/home/ActivityGallerySection';
import LearningAreasSection from './components/home/LearningAreasSection';
import PluginHost from './components/plugins/PluginHost';
import CommandPalette from './components/home/CommandPalette';
import FloatingDock from './components/home/FloatingDock';

const ACCENT_THEMES = [
  {
    topBar: 'from-emerald-500 to-teal-400',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    button: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20',
    link: 'text-emerald-600',
    cardHover: 'hover:border-emerald-400',
  },
  {
    topBar: 'from-sky-500 to-cyan-400',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    button: 'bg-sky-600 hover:bg-sky-700 shadow-sky-500/20',
    link: 'text-sky-600',
    cardHover: 'hover:border-sky-400',
  },
  {
    topBar: 'from-amber-500 to-orange-400',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    button: 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20',
    link: 'text-amber-600',
    cardHover: 'hover:border-amber-400',
  },
  {
    topBar: 'from-rose-500 to-pink-400',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    button: 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/20',
    link: 'text-rose-600',
    cardHover: 'hover:border-rose-400',
  },
  {
    topBar: 'from-violet-500 to-purple-400',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    button: 'bg-violet-600 hover:bg-violet-700 shadow-violet-500/20',
    link: 'text-violet-600',
    cardHover: 'hover:border-violet-400',
  },
];

function parseJSONSafe(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

const DEFAULT_SITE_SETTINGS = {
  school_name: 'โรงเรียนตัวอย่าง',
  school_name_en: 'Sample School',
  school_short_name: '',
  school_subtitle: 'ระบบบริหารจัดการเว็บไซต์สถานศึกษา',
  school_subtitle_short: '',
  school_motto: '',
  school_vision: '',
  logo_url: '/images/placeholder-logo.svg',
  favicon_url: '/images/placeholder-logo.svg',
  theme_preset: 'emerald',
  theme_primary_color: '#059669',
  theme_secondary_color: '#0D9488',
  school_address: '',
  school_address_note: '',
  school_phone: '',
  school_email: '',
  school_website: '',
  school_office_hours: 'จันทร์ – ศุกร์: 08:30 – 16:30 น.',
  school_map_query: '',
  school_directions: '',
  school_campus_label: '',
  social_links_json: '',
  e_services_json: '',
  personnel_json: '',
  school_profile_json: '',
  seo_title: '',
  seo_description: '',
  seo_keywords: '',
  og_default_image: '',
  google_site_verification: '',
};

const DEFAULT_E_SERVICES = [
  {
    id: 'sgs',
    title: 'ระบบประเมินผลการเรียนออนไลน์ (SGS)',
    category: 'นักเรียน / ครู / ผู้ปกครอง',
    desc: 'Secondary Grading System ระบบประเมินผลการเรียนออนไลน์ ตรวจสอบผลการเรียนและบันทึกคะแนน สพฐ.',
    url: 'https://sgs.bopp-obec.info/',
    manualUrl: 'https://sgs.bopp-obec.info/Data/Manual.zip',
    badge: 'สพฐ. OBEC',
  },
];

function getCategoryBadgeClass(category = '') {
  const c = category.toLowerCase();
  if (c.includes('วิชาการ') || c.includes('แนะแนว') || c.includes('เรียน')) {
    return 'text-sky-700 bg-sky-50 border-sky-200';
  }
  if (c.includes('กิจกรรม') || c.includes('กีฬา') || c.includes('วันสำคัญ')) {
    return 'text-amber-700 bg-amber-50 border-amber-200';
  }
  if (c.includes('รางวัล') || c.includes('ผลงาน') || c.includes('ดีเด่น')) {
    return 'text-rose-700 bg-rose-50 border-rose-200';
  }
  if (c.includes('ประกาศ') || c.includes('รับสมัคร') || c.includes('นโยบาย')) {
    return 'text-violet-700 bg-violet-50 border-violet-200';
  }
  return 'text-emerald-700 bg-emerald-50 border-emerald-200';
}

export default function App() {
  const { isMobile, isTablet, isForcedDesktop, isForcedMobile, setMode } = useAdaptive();
  const showMobileNav = (isMobile || isTablet) && !isForcedDesktop;
  const [currentPage, setCurrentPage] = useState('home'); // 'home' | 'about' | 'eservice' | 'news' | 'contact' | 'dynamic_page'
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [stats, setStats] = useState({
    ...DEFAULT_SITE_SETTINGS,
    total_posts: 0,
    total_pages: 0
  });
  const [homepageConfig, setHomepageConfig] = useState(() => {
    try {
      const cached =
        localStorage.getItem('school_cms_homepage_config') ||
        localStorage.getItem('ppk_homepage_config');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.hero) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return {
      hero: {
        badge: 'ยินดีต้อนรับสู่เว็บไซต์สถานศึกษา',
        heading: '',
        subheading: '',
        primary_cta: 'เข้าสู่ระบบ E-Service',
        primary_url: 'eservice',
        image_url: '/images/placeholder-news.svg'
      },
      announcement: '',
      show_ticker: true,
      show_slider: true,
      show_eservices: true,
      show_recent_news: true,
      show_trending: true,
      show_director: true,
      show_campus_explorer: false,
      show_spatial_story: false
    };
  });
  const [menuItems, setMenuItems] = useState([]);
  const defaultNavItems = [
    { id: 'home', title: 'หน้าแรก', path: 'home' },
    { 
      id: 'about', 
      title: 'เกี่ยวกับโรงเรียน', 
      path: 'about',
      children: [
        { id: 'about-history', title: 'ประวัติความเป็นมาและวิสัยทัศน์', path: '/page/history' },
        { id: 'about-basic-info', title: 'ข้อมูลพื้นฐานโรงเรียน', path: '/page/basic-info' },
        { id: 'about-personnel', title: 'โครงสร้างและบุคลากร', path: '/page/personnel' },
      ]
    },
    { id: 'eservice', title: 'ระบบ E-Service', path: 'eservice' },
    { id: 'news', title: 'ข่าวและประกาศ', path: 'news' },
    { id: 'contact', title: 'ติดต่อเรา', path: 'contact' },
  ];
  const visibleMenuItems = (() => {
    const list = Array.isArray(menuItems) && menuItems.length > 0 ? menuItems : defaultNavItems;
    const filtered = list.filter(item => item && item.show_in_menu !== false);
    return filtered.length > 0 ? filtered : defaultNavItems;
  })();
  const [activeDynamicPage, setActiveDynamicPage] = useState(null);
  const [loadingDynamicPage, setLoadingDynamicPage] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('ทั้งหมด');
  const [searchQuery, setSearchQuery] = useState('');
  const [newsCurrentPage, setNewsCurrentPage] = useState(1);
  const postsPerPage = 9;
  const [readingPost, setReadingPost] = useState(null);
  const [loadingPost, setLoadingPost] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [facultyCategoryFilter, setFacultyCategoryFilter] = useState('all'); // 'all' | 'teacher' | 'staff'

  // Admin Auth States
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem('school_admin_token') || '');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => !!localStorage.getItem('school_admin_token'));
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [adminTab, setAdminTab] = useState('overview');
  const [adminSection, setAdminSection] = useState(null);

  const ADMIN_TAB_TO_SLUG = {
    overview: 'overview',
    posts: 'posts',
    pages: 'pages',
    media: 'media',
    extensions: 'extensions',
    customizer: 'customizer',
    school_data: 'school-data',
    users: 'users',
    agent_keys: 'agent-keys',
    settings: 'settings',
  };

  const SLUG_TO_ADMIN_TAB = {
    '': 'overview',
    overview: 'overview',
    posts: 'posts',
    pages: 'pages',
    media: 'media',
    extensions: 'extensions',
    customizer: 'customizer',
    'school-data': 'school_data',
    school_data: 'school_data',
    users: 'users',
    'agent-keys': 'agent_keys',
    agent_keys: 'agent_keys',
    settings: 'settings',
  };

  const parseAdminRoute = (pathname, hash) => {
    let rest = '';
    if (pathname.startsWith('/admin/')) {
      rest = pathname.slice('/admin/'.length).split('?')[0];
    } else if (hash.startsWith('admin/')) {
      rest = hash.slice('admin/'.length).split('?')[0];
    }
    const parts = rest.split('/').filter(Boolean);
    const tab = SLUG_TO_ADMIN_TAB[parts[0] || ''] || 'overview';
    const section = parts[1] || null;
    return { tab, section };
  };

  const getAdminRoutePath = (tab, section = null) => {
    const slug = ADMIN_TAB_TO_SLUG[tab] || 'overview';
    if (section && (tab === 'settings' || tab === 'school_data')) {
      return `/admin/${slug}/${section}`;
    }
    return `/admin/${slug}`;
  };

  // Categories list (Dynamic)
  const [categoryList, setCategoryList] = useState(['วิชาการ', 'กิจกรรม', 'ประชาสัมพันธ์', 'ทั่วไป']);
  const categories = ['ทั้งหมด', ...categoryList];

  const handleAdminLoginSuccess = (token, mustChange = false) => {
    setAdminToken(token);
    setIsAdminLoggedIn(true);
    setMustChangePassword(mustChange);
    setShowAdminLoginModal(false);
    setCurrentPage('admin');
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', getAdminRoutePath(adminTab, adminSection));
    }
  };

  const handleAdminTabChange = (tab, section = null) => {
    const normalized = SLUG_TO_ADMIN_TAB[tab] || 'overview';
    const nextSection = (normalized === 'settings' || normalized === 'school_data') ? section : null;
    setAdminTab(normalized);
    setAdminSection(nextSection);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.history && window.history.pushState) {
      const nextPath = getAdminRoutePath(normalized, nextSection);
      if (window.location.pathname !== nextPath) {
        window.history.pushState(null, '', nextPath);
      }
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('school_admin_token');
    localStorage.removeItem('school_admin_user');
    setAdminToken('');
    setIsAdminLoggedIn(false);
    navigateTo('home');
  };

  const [publicExtensions, setPublicExtensions] = useState([]);
  const [setupState, setSetupState] = useState({ checked: false, needsSetup: false, dbDriver: '' });

  const loadDynamicPage = async (slug, updateHistory = false) => {
    setLoadingDynamicPage(true);
    setCurrentPage('dynamic_page');
    setReadingPost(null);
    if (updateHistory && window.history && window.history.pushState) {
      window.history.pushState(null, '', `/pages/${slug}`);
    }
    try {
      const pageData = await fetchPage(slug);
      setActiveDynamicPage(pageData);
    } catch (err) {
      console.error('Failed to load dynamic page:', err);
      setActiveDynamicPage(null);
    } finally {
      setLoadingDynamicPage(false);
    }
  };

  const openPostByIdOrSlug = async (idOrSlug) => {
    setLoadingPost(true);
    setCurrentPage('news');
    setActiveDynamicPage(null);
    try {
      const fullPost = await fetchPost(idOrSlug);
      setReadingPost(fullPost);
    } catch (err) {
      console.error('Failed to load post by URL:', err);
    } finally {
      setLoadingPost(false);
    }
  };

  // Sync routing: support both clean pathnames (/posts/:id, /pages/:slug) and hash routes (#page/...)
  useEffect(() => {
    const handleLocationChange = () => {
      const pathname = window.location.pathname;
      const hash = window.location.hash.replace('#', '');

      // 1. Direct post URL: /posts/:id or /post/:id or #post/:id
      if (pathname.startsWith('/posts/') || pathname.startsWith('/post/') || hash.startsWith('post/')) {
        let identifier = '';
        if (hash.startsWith('post/')) {
          identifier = hash.replace(/^post\//, '');
        } else if (pathname.startsWith('/posts/')) {
          identifier = pathname.replace(/^\/posts\//, '');
        } else {
          identifier = pathname.replace(/^\/post\//, '');
        }
        identifier = identifier.split('/')[0].split('?')[0];
        if (identifier) {
          openPostByIdOrSlug(identifier);
          return;
        }
      }

      // 2. Direct dynamic page URL: /pages/:slug or /page/:slug or #page/:slug
      if (pathname.startsWith('/pages/') || pathname.startsWith('/page/') || hash.startsWith('page/')) {
        let slug = '';
        if (hash.startsWith('page/')) {
          slug = hash.replace(/^page\//, '');
        } else if (pathname.startsWith('/pages/')) {
          slug = pathname.replace(/^\/pages\//, '');
        } else {
          slug = pathname.replace(/^\/page\//, '');
        }
        slug = slug.split('/')[0].split('?')[0];
        if (slug) {
          loadDynamicPage(slug);
          return;
        }
      }

      if (pathname === '/basic-info' || hash === 'basic-info') {
        loadDynamicPage('basic-info');
        return;
      }

      if (pathname === '/history' || pathname === '/history-vision' || hash === 'history' || hash === 'history-vision') {
        loadDynamicPage('history');
        return;
      }

      if (pathname === '/personnel' || pathname === '/faculty' || hash === 'personnel' || hash === 'faculty') {
        loadDynamicPage('personnel');
        return;
      }

      if (pathname === '/admin' || pathname.startsWith('/admin/') || hash === 'admin' || hash.startsWith('admin/') || hash === 'login') {
        const { tab: parsedTab, section: parsedSection } = parseAdminRoute(pathname, hash);
        setAdminTab(parsedTab);
        setAdminSection(parsedSection);
        const token = localStorage.getItem('school_admin_token');
        if (token) {
          setIsAdminLoggedIn(true);
          setAdminToken(token);
          setCurrentPage('admin');
          setActiveDynamicPage(null);
          setReadingPost(null);
        } else {
          setShowAdminLoginModal(true);
        }
        return;
      }

      const cleanPath = pathname.replace(/^\//, '');
      if (cleanPath === 'setup') {
        setCurrentPage('home');
        setActiveDynamicPage(null);
        setReadingPost(null);
        return;
      }
      if (cleanPath === '' || cleanPath === 'home' || (!cleanPath && !hash) || hash === 'home') {
        setCurrentPage('home');
        setActiveDynamicPage(null);
        setReadingPost(null);
        return;
      }

      const knownSections = ['about', 'eservice', 'news', 'contact'];
      if (knownSections.includes(cleanPath)) {
        setCurrentPage(cleanPath);
        setActiveDynamicPage(null);
        setReadingPost(null);
        return;
      }
      if (knownSections.includes(hash)) {
        setCurrentPage(hash);
        setActiveDynamicPage(null);
        setReadingPost(null);
        return;
      }
    };

    handleLocationChange();
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  const navigateTo = (target) => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (!target) return;
    if (
      target === 'admin' ||
      target === '/admin' ||
      target.startsWith('admin/') ||
      target.startsWith('/admin/') ||
      target === 'login'
    ) {
      const normalizedPath = target.startsWith('/') ? target : `/${target}`;
      const targetTab = target === 'login' ? 'overview' : parseAdminTab(normalizedPath, '');
      setAdminTab(targetTab);
      const token = localStorage.getItem('school_admin_token');
      if (token) {
        setIsAdminLoggedIn(true);
        setAdminToken(token);
        setCurrentPage('admin');
        if (window.history && window.history.pushState) {
          window.history.pushState(null, '', getAdminRoutePath(targetTab));
        }
        setActiveDynamicPage(null);
        setReadingPost(null);
      } else {
        setShowAdminLoginModal(true);
      }
      return;
    }

    if (target.startsWith('/page/') || target.startsWith('page/') || target.startsWith('/pages/') || target.startsWith('pages/')) {
      const slug = target.replace(/^\/?(pages|page)\//, '');
      loadDynamicPage(slug, true);
    } else if (target === 'basic-info' || target === '/basic-info') {
      loadDynamicPage('basic-info', true);
    } else if (target === 'history' || target === '/history' || target === 'history-vision' || target === '/history-vision') {
      loadDynamicPage('history', true);
    } else if (target === 'personnel' || target === '/personnel' || target === 'faculty' || target === '/faculty') {
      loadDynamicPage('personnel', true);
    } else if (target.startsWith('http://') || target.startsWith('https://')) {
      window.open(target, '_blank');
    } else {
      const cleanRoute = target.replace(/^#/, '').replace(/^\//, '');
      setCurrentPage(cleanRoute);
      if (window.history && window.history.pushState) {
        window.history.pushState(null, '', cleanRoute === 'home' ? '/' : `/${cleanRoute}`);
      }
      setActiveDynamicPage(null);
      setReadingPost(null);
    }
  };

  // Structured dynamic school data parsed from siteSettings JSON fields
  const eServices = (() => {
    if (siteSettings?.e_services_json && siteSettings.e_services_json.trim() !== '') {
      const parsed = parseJSONSafe(siteSettings.e_services_json, null);
      if (Array.isArray(parsed)) return parsed;
    }
    return DEFAULT_E_SERVICES;
  })();

  const personnel = (() => {
    const parsed = parseJSONSafe(siteSettings?.personnel_json, null);
    if (parsed && typeof parsed === 'object') {
      return {
        director: parsed.director || null,
        administrators: Array.isArray(parsed.administrators) ? parsed.administrators : [],
        teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
      };
    }
    return { director: null, administrators: [], teachers: [] };
  })();
  const director = personnel.director;
  const administrators = personnel.administrators;
  const teachers = personnel.teachers;

  const schoolProfile = (() => {
    const parsed = parseJSONSafe(siteSettings?.school_profile_json, null);
    return parsed && typeof parsed === 'object' ? parsed : {};
  })();

  const socialLinks = (() => {
    const parsed = parseJSONSafe(siteSettings?.social_links_json, null);
    return Array.isArray(parsed) ? parsed : [];
  })();

  // Apply school color theme whenever theme settings change
  useEffect(() => {
    applySchoolTheme({
      preset: siteSettings?.theme_preset || 'emerald',
      primaryColor: siteSettings?.theme_primary_color || '#059669',
      secondaryColor: siteSettings?.theme_secondary_color || '#0D9488',
    });
  }, [siteSettings?.theme_preset, siteSettings?.theme_primary_color, siteSettings?.theme_secondary_color]);

  // Load initial data from backend if available
  useEffect(() => {
    Promise.all([
      fetchSetupStatus().catch(() => null),
      fetchPosts({ limit: 50 }).catch(() => null),
      fetchStats().catch(() => null),
      fetchSiteSettings().catch(() => null),
      fetchHomepageConfig().catch(() => null),
      fetchMenu().catch(() => null),
      fetchCategories().catch(() => null),
      fetchPublicExtensions().catch(() => null)
    ])
      .then(([setupStatus, postsData, statsData, settingsData, hpCfg, menuData, categoriesData, publicExtData]) => {
        if (setupStatus) {
          const needs = !!setupStatus.needs_setup;
          setSetupState({ checked: true, needsSetup: needs, dbDriver: setupStatus.db_driver || '' });
          if (needs && window.location.pathname !== '/setup' && window.history?.replaceState) {
            window.history.replaceState(null, '', '/setup');
          } else if (!needs && window.location.pathname === '/setup' && window.history?.replaceState) {
            window.history.replaceState(null, '', '/');
          }
        } else {
          setSetupState(prev => ({ ...prev, checked: true }));
        }
        if (Array.isArray(postsData)) {
          setPosts(postsData);
        } else if (postsData && Array.isArray(postsData.data)) {
          setPosts(postsData.data);
        }
        if (statsData) {
          setStats(statsData);
        }
        if (settingsData) {
          setSiteSettings(prev => ({ ...prev, ...settingsData }));
        }
        if (hpCfg) {
          setHomepageConfig(prev => ({ ...prev, ...hpCfg }));
          try {
            localStorage.setItem('school_cms_homepage_config', JSON.stringify(hpCfg));
          } catch {
            // ignore storage errors
          }
        }
        if (Array.isArray(menuData) && menuData.length > 0) {
          setMenuItems(menuData);
        }
        if (Array.isArray(categoriesData) && categoriesData.length > 0) {
          setCategoryList(categoriesData.map(c => c.name));
        }
        if (publicExtData && Array.isArray(publicExtData.extensions)) {
          setPublicExtensions(publicExtData.extensions);
        }
      })
      .catch(err => {
        console.error('Error fetching data:', err);
      })
      .finally(() => {
        setLoadingPosts(false);
        setInitialLoading(false);
      });
  }, []);

  const handleClosePost = () => {
    setReadingPost(null);
    setLoadingPost(false);
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path.startsWith('/posts/') || path.startsWith('/post/') || hash.startsWith('#post/')) {
      if (window.history && window.history.pushState) {
        window.history.pushState(null, '', currentPage === 'news' ? '/news' : '/');
      }
    }
  };

  // Dynamic Favicon and Document Title & SEO tags sync
  useEffect(() => {
    const activeSettings = siteSettings || stats || DEFAULT_SITE_SETTINGS;
    const faviconUrl = activeSettings?.favicon_url || activeSettings?.logo_url || '/images/placeholder-logo.svg';
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = faviconUrl;

    const schoolName = activeSettings?.school_name || 'School CMS';
    let title = activeSettings?.seo_title || `${schoolName}${activeSettings?.school_subtitle ? ` – ${activeSettings.school_subtitle}` : ''}`;
    let canonical = window.location.origin + '/';
    let description = activeSettings?.seo_description || activeSettings?.school_subtitle || `เว็บไซต์อย่างเป็นทางการของ${schoolName}`;

    if (readingPost) {
      title = `${readingPost.title} | ${schoolName}`;
      canonical = `${window.location.origin}/posts/${readingPost.id}`;
      if (readingPost.summary) {
        description = readingPost.summary;
      } else if (readingPost.content) {
        description = readingPost.content.replace(/<[^>]*>/g, ' ').trim().slice(0, 160);
      }
    } else if (activeDynamicPage) {
      title = `${activeDynamicPage.title} | ${schoolName}`;
      canonical = `${window.location.origin}/pages/${activeDynamicPage.slug}`;
      if (activeDynamicPage.content) {
        description = activeDynamicPage.content.replace(/<[^>]*>/g, ' ').trim().slice(0, 160);
      }
    } else if (currentPage === 'about') {
      title = `เกี่ยวกับโรงเรียน | ${schoolName}`;
      canonical = `${window.location.origin}/about`;
    } else if (currentPage === 'history') {
      title = `ประวัติความเป็นมาและวิสัยทัศน์ | ${schoolName}`;
      canonical = `${window.location.origin}/history`;
    } else if (currentPage === 'news') {
      title = `ข่าวสารและกิจกรรม | ${schoolName}`;
      canonical = `${window.location.origin}/news`;
    } else if (currentPage === 'eservice') {
      title = `ระบบบริการออนไลน์ (E-Service) | ${schoolName}`;
      canonical = `${window.location.origin}/eservice`;
    } else if (currentPage === 'contact') {
      title = `ติดต่อเรา | ${schoolName}`;
      canonical = `${window.location.origin}/contact`;
    }

    document.title = title;

    // Canonical Link
    let canonicalEl = document.querySelector('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonical);

    // Meta Description
    let metaDescEl = document.querySelector('meta[name="description"]');
    if (!metaDescEl) {
      metaDescEl = document.createElement('meta');
      metaDescEl.setAttribute('name', 'description');
      document.head.appendChild(metaDescEl);
    }
    metaDescEl.setAttribute('content', description);

    // Open Graph dynamic tags sync
    const ogTitleEl = document.querySelector('meta[property="og:title"]');
    if (ogTitleEl) ogTitleEl.setAttribute('content', title);
    const ogDescEl = document.querySelector('meta[property="og:description"]');
    if (ogDescEl) ogDescEl.setAttribute('content', description);
    const ogUrlEl = document.querySelector('meta[property="og:url"]');
    if (ogUrlEl) ogUrlEl.setAttribute('content', canonical);
  }, [siteSettings, stats, readingPost, activeDynamicPage, currentPage]);

  // Keyboard shortcut: ESC to close reading modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClosePost();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage]);

  // Filtered posts
  const filteredPosts = posts.filter(post => {
    const matchesCategory = selectedCategory === 'ทั้งหมด' || post.category === selectedCategory;
    const matchesSearch = searchQuery === '' || 
      post.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.summary?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.content?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Reset pagination when filter changes
  useEffect(() => {
    setNewsCurrentPage(1);
  }, [selectedCategory, searchQuery]);

  const totalNewsPages = Math.ceil(filteredPosts.length / postsPerPage) || 1;
  const paginatedPosts = filteredPosts.slice(
    (newsCurrentPage - 1) * postsPerPage,
    newsCurrentPage * postsPerPage
  );

  const handleOpenPost = async (post) => {
    setLoadingPost(true);
    setReadingPost(post);
    if (window.history && window.history.pushState) {
      window.history.pushState({ postId: post.id }, '', `/posts/${post.id}`);
    }
    try {
      const fullPost = await fetchPost(post.id || post.slug);
      setReadingPost(fullPost);
      setPosts(prev => prev.map(p => p.id === post.id ? { ...p, views: (p.views || 0) + 1 } : p));
    } catch (err) {
      console.error('Error opening post:', err);
    } finally {
      setLoadingPost(false);
    }
  };

  const formatThaiDate = (dateString) => {
    if (!dateString) return 'เร็วๆ นี้';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const handleSetupComplete = (res, goToAdmin = false) => {
    if (res?.token) {
      localStorage.setItem('school_admin_token', res.token);
      setAdminToken(res.token);
      setIsAdminLoggedIn(true);
      setMustChangePassword(false);
    }
    if (res?.user) {
      localStorage.setItem('school_admin_user', JSON.stringify(res.user));
    }
    if (res?.settings) {
      setSiteSettings(prev => ({ ...prev, ...res.settings }));
    }
    setSetupState(prev => ({ ...prev, checked: true, needsSetup: false }));

    // Refresh site data after setup finishes
    Promise.all([
      fetchPosts({ limit: 50 }).catch(() => null),
      fetchStats().catch(() => null),
      fetchHomepageConfig().catch(() => null),
      fetchMenu().catch(() => null),
      fetchCategories().catch(() => null),
      fetchPublicExtensions().catch(() => null),
    ]).then(([postsData, statsData, hpCfg, menuData, categoriesData, publicExtData]) => {
      if (Array.isArray(postsData)) setPosts(postsData);
      else if (postsData && Array.isArray(postsData.data)) setPosts(postsData.data);
      if (statsData) setStats(statsData);
      if (hpCfg) setHomepageConfig(prev => ({ ...prev, ...hpCfg }));
      if (Array.isArray(menuData) && menuData.length > 0) setMenuItems(menuData);
      if (Array.isArray(categoriesData) && categoriesData.length > 0) setCategoryList(categoriesData.map(c => c.name));
      if (publicExtData && Array.isArray(publicExtData.extensions)) setPublicExtensions(publicExtData.extensions);
    }).catch(() => {});

    if (goToAdmin) {
      setAdminTab('overview');
      setCurrentPage('admin');
      if (window.history?.pushState) window.history.pushState(null, '', '/admin/overview');
    } else {
      navigateTo('home');
    }
  };

  if (setupState.needsSetup) {
    return (
      <SetupWizard
        dbDriver={setupState.dbDriver}
        onSetupComplete={handleSetupComplete}
      />
    );
  }

  if (currentPage === 'admin') {
    if (!isAdminLoggedIn) {
      return (
        <AdminLogin
          onClose={() => navigateTo('home')}
          onLoginSuccess={handleAdminLoginSuccess}
          schoolInfo={siteSettings}
        />
      );
    }

    const adminContent = (
      <div className={`flex flex-col flex-1 ${isForcedDesktop ? 'w-[1200px] min-w-[1200px] mx-auto' : 'w-full'}`}>
        <AdminDashboard
          onLogout={handleAdminLogout}
          onSiteSettingsUpdated={(saved) => setSiteSettings(prev => ({ ...prev, ...saved }))}
          onViewSite={() => {
            setLoadingPosts(true);
            fetchCategories().then(c => { if (Array.isArray(c) && c.length > 0) setCategoryList(c.map(x => x.name)); }).catch(() => {});
            fetchSiteSettings().then(s => { if (s) setSiteSettings(prev => ({ ...prev, ...s })); }).catch(() => {});
            fetchStats().then(st => { if (st) setStats(st); }).catch(() => {});
            fetchHomepageConfig().then(cfg => { if (cfg) setHomepageConfig(prev => ({ ...prev, ...cfg })); }).catch(() => {});
            fetchPublicExtensions().then(res => { if (res && Array.isArray(res.extensions)) setPublicExtensions(res.extensions); }).catch(() => {});
            fetchPosts({ limit: 50 }).then(p => { 
              if (Array.isArray(p)) setPosts(p); 
              else if (p && Array.isArray(p.data)) setPosts(p.data); 
            }).catch(() => {}).finally(() => {
              setLoadingPosts(false);
            });
            navigateTo('home');
          }}
          token={adminToken}
          initialMustChangePassword={mustChangePassword}
          activeTab={adminTab}
          activeSection={adminSection}
          onTabChange={handleAdminTabChange}
        />
        <AdaptiveBottomNav
          menuItems={menuItems}
          currentPage={currentPage}
          activeDynamicPage={activeDynamicPage}
          onNavigate={navigateTo}
          isAdminLoggedIn={isAdminLoggedIn}
          newsCount={posts?.length || 0}
        />
      </div>
    );

    if (isForcedMobile) {
      return (
        <div className="min-h-screen bg-slate-900/10 py-6 px-3 flex flex-col items-center justify-start overflow-y-auto selection:bg-emerald-100 selection:text-emerald-800">
          <div className="w-full max-w-[430px] mb-3 bg-emerald-950 text-emerald-100 text-xs py-2 px-4 rounded-2xl flex items-center justify-between shadow-md border border-emerald-800/80">
            <div className="flex items-center gap-2">
              <span>📱</span>
              <span className="font-semibold">จำลอง "มุมมองมือถือ (Mobile View)"</span>
            </div>
            <button
              onClick={() => setMode('auto')}
              className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold transition cursor-pointer border border-emerald-500/50"
            >
              กลับสู่โหมดอัตโนมัติ
            </button>
          </div>
          <div className="w-full max-w-[430px] min-h-[90vh] bg-[var(--school-cream,#F4F8F5)] text-[#334155] rounded-3xl shadow-2xl border border-slate-300/80 overflow-hidden relative flex flex-col">
            {adminContent}
          </div>
          <AdaptiveModeSwitcher />
        </div>
      );
    }

    if (isForcedDesktop) {
      return (
        <div className="min-h-screen bg-slate-900/5 overflow-x-auto selection:bg-emerald-100 selection:text-emerald-800">
          <div className="w-[1200px] min-w-[1200px] mx-auto min-h-screen bg-[var(--school-cream,#F4F8F5)] text-[#334155] flex flex-col shadow-xl">
            {adminContent}
          </div>
          <AdaptiveModeSwitcher />
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[var(--school-cream,#F4F8F5)] text-[#334155] flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-800">
        {adminContent}
        <AdaptiveModeSwitcher />
      </div>
    );
  }

  const appContent = (
    <div className={`flex flex-col flex-1 ${isForcedDesktop ? 'w-[1200px] min-w-[1200px] mx-auto' : 'w-full'}`}>
      {/* Top Initial Loading Progress Bar */}
      {initialLoading && (
        <div className="fixed top-0 left-0 right-0 h-0.5 z-[100] overflow-hidden bg-emerald-100">
          <div className="h-full w-full skeleton-strip-emerald" />
        </div>
      )}

      {/* Forced Desktop Mode Notification Banner */}
      {isForcedDesktop && (
        <div className="bg-emerald-950 text-emerald-100 text-xs py-2 px-4 border-b border-emerald-800 sticky top-0 z-[70] flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <span>💻</span>
            <span className="font-semibold">กำลังแสดงผลใน "มุมมองเดสก์ท็อป (Desktop View 1,200px)"</span>
            <span className="text-emerald-300/80 text-[11px] hidden sm:inline">• เลื่อนแนวนอนเพื่อดูข้อมูลเต็มจอ</span>
          </div>
          <button
            onClick={() => setMode('auto')}
            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 border border-emerald-500/50"
          >
            กลับสู่โหมดอัตโนมัติ
          </button>
        </div>
      )}

      {/* Admin Floating / Sticky Top Bar when logged in */}
      {isAdminLoggedIn && (
        <div className="bg-emerald-950 text-white text-xs px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between border-b border-emerald-800/80 sticky top-0 z-[60] shadow-sm gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-semibold text-emerald-300 truncate text-[11px] sm:text-xs">
              <span className="hidden xs:inline">เข้าสู่ระบบ: </span>Admin
            </span>
            <span className="hidden md:inline text-emerald-100/70 text-[11px]">• จัดการเนื้อหา ข่าวสาร และเว็บไซต์โรงเรียน</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => navigateTo('admin')}
              className="px-2.5 sm:px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium text-[11px] sm:text-xs transition cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">ระบบหลังบ้าน (Dashboard)</span>
              <span className="sm:hidden">Dashboard</span>
            </button>
            <button
              onClick={handleAdminLogout}
              className="px-2 sm:px-2.5 py-1 bg-black/40 hover:bg-black/60 text-red-200 hover:text-red-100 rounded-lg text-[11px] sm:text-xs transition cursor-pointer"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      )}

      {/* 1. Header (Vibrant Emerald-Primary Layout with Colorful Accent Strip) */}
      <header className={`bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] sticky ${isAdminLoggedIn ? 'top-[37px]' : 'top-0'} z-50 transition-all shadow-2xs`}>
        <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-400 via-sky-400 to-amber-400" />
        <div className={`max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 h-20 flex items-center justify-between gap-3 lg:gap-4 ${isForcedDesktop ? 'w-[1200px] min-w-[1200px]' : ''}`}>
          
          {/* Logo & School Name */}
          <div 
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer select-none group shrink-0" 
            onClick={() => navigateTo('home')}
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50 to-sky-50 flex items-center justify-center p-1 border border-emerald-200/80 shadow-xs shrink-0 overflow-hidden group-hover:scale-105 transition">
              <img 
                src={siteSettings?.logo_url || '/images/placeholder-logo.svg'} 
                alt={`ตราสัญลักษณ์${siteSettings?.school_name || 'สถานศึกษา'}`} 
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/images/placeholder-logo.svg';
                }}
              />
            </div>
            <div>
              <span className="font-bold text-sm sm:text-base text-[#0F172A] leading-tight tracking-tight group-hover:text-emerald-600 transition whitespace-nowrap block">
                {siteSettings?.school_name || 'School CMS'}
              </span>
              {(siteSettings?.school_subtitle_short || siteSettings?.school_subtitle) && (
                <p className="text-[11px] text-[#64748B] font-medium whitespace-nowrap">
                  {siteSettings?.school_subtitle_short || siteSettings?.school_subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Desktop Navigation Links & Action Button Group */}
          <div className={`${showMobileNav ? 'hidden' : 'flex'} items-center justify-end gap-2 xl:gap-3 min-w-0 flex-1`}>
            <nav className="flex items-center gap-0.5 xl:gap-1 min-w-0">
            {visibleMenuItems.map((item) => {
              const active = currentPage === item.path || 
                (currentPage === 'dynamic_page' && activeDynamicPage?.slug === item.path?.replace(/^\/?page\//, '')) ||
                (item.children && item.children.some(child => 
                  currentPage === child.path || 
                  (currentPage === 'dynamic_page' && activeDynamicPage?.slug === child.path?.replace(/^\/?page\//, ''))
                ));

              if (item.children && item.children.length > 0) {
                return (
                  <div className="relative group" key={item.id || item.path}>
                    <button
                      onClick={() => navigateTo(item.path)}
                      className={`px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-semibold whitespace-nowrap rounded-xl transition-colors flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'text-emerald-800 bg-emerald-50 border border-emerald-200/70'
                          : 'text-[#334155] hover:text-[#059669] hover:bg-emerald-50/70'
                      }`}
                    >
                      <span>{item.title}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#059669] transition" />
                    </button>
                    {/* Dropdown Menu */}
                    <div className="absolute left-0 top-full pt-2 hidden group-hover:block z-50 min-w-[220px] animate-in fade-in duration-100">
                      <div className="bg-white rounded-2xl shadow-xl border border-[#E2E8F0] p-2 space-y-1">
                        {item.children.map((child) => {
                          const childActive = currentPage === child.path || 
                            (currentPage === 'dynamic_page' && activeDynamicPage?.slug === child.path?.replace(/^\/?page\//, ''));
                          return (
                            <button
                              key={child.id || child.path}
                              onClick={() => navigateTo(child.path)}
                              className={`w-full text-left px-3 py-2 text-xs rounded-xl flex items-center gap-2 transition cursor-pointer font-semibold ${
                                childActive
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'text-[#334155] hover:bg-emerald-50 hover:text-emerald-800'
                              }`}
                            >
                              <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${childActive ? 'text-[#059669]' : 'text-[#94A3B8]'}`} />
                              <span className="truncate">{child.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <button
                  key={item.id || item.path}
                  onClick={() => navigateTo(item.path)}
                  className={`px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-semibold whitespace-nowrap rounded-xl transition-colors cursor-pointer ${
                    active
                      ? 'text-emerald-800 bg-emerald-50 border border-emerald-200/70'
                      : 'text-[#334155] hover:text-[#059669] hover:bg-emerald-50/70'
                  }`}
                >
                  {item.title}
                </button>
              );
            })}
          </nav>

            {/* Instant Omnisearch Trigger (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setShowCommandPalette(true)}
              className="h-9 px-2.5 rounded-full bg-slate-100/90 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200/80 hover:border-emerald-300 text-xs font-medium transition cursor-pointer inline-flex items-center gap-1.5 shrink-0"
              title="ค้นหาด่วน (Ctrl+K หรือ ⌘K)"
            >
              <Search className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden 2xl:inline">ค้นหา...</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold text-slate-500 bg-white rounded border border-slate-200">
                ⌘K
              </kbd>
            </button>

            {/* Right Action Button (Login / Admin Portal) */}
            <button 
              type="button"
              onClick={() => navigateTo('admin')}
              className="relative group overflow-hidden h-9 px-4 rounded-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:via-emerald-400 hover:to-teal-500 text-white font-semibold text-xs whitespace-nowrap shrink-0 shadow-[0_2px_10px_rgba(16,185,129,0.3)] hover:shadow-[0_4px_16px_rgba(16,185,129,0.45)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 cursor-pointer border border-emerald-300/40 inline-flex items-center gap-2"
            >
              {/* Shimmer sweep effect */}
              <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />
              
              {/* Glowing indicator dot */}
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white shadow-xs"></span>
              </span>

              <span className="relative tracking-normal whitespace-nowrap font-medium drop-shadow-xs">
                {isAdminLoggedIn ? 'ระบบหลังบ้าน' : 'เข้าสู่ระบบ'}
              </span>
              {isAdminLoggedIn ? (
                <LayoutDashboard className="relative w-3.5 h-3.5 text-emerald-100 group-hover:text-white transition-transform duration-200 shrink-0" />
              ) : (
                <Lock className="relative w-3.5 h-3.5 text-emerald-100 group-hover:text-white transition-transform duration-200 shrink-0" />
              )}
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className={showMobileNav ? 'block' : 'hidden'}>
            <button 
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-[#0F172A] hover:text-[#059669] transition cursor-pointer rounded-xl hover:bg-emerald-50/70 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className={`${showMobileNav ? 'block' : 'hidden'} border-t border-[#E2E8F0] bg-white px-6 py-4 space-y-1.5 shadow-lg`}>
            {visibleMenuItems.map((item) => {
              const active = currentPage === item.path || 
                (currentPage === 'dynamic_page' && activeDynamicPage?.slug === item.path?.replace(/^\/?page\//, '')) ||
                (item.children && item.children.some(child => 
                  currentPage === child.path || 
                  (currentPage === 'dynamic_page' && activeDynamicPage?.slug === child.path?.replace(/^\/?page\//, ''))
                ));
              return (
                <div key={item.id || item.path} className="space-y-1">
                  <button 
                    onClick={() => navigateTo(item.path)}
                    className={`block w-full text-left py-2.5 px-3 rounded-xl text-sm font-semibold flex items-center justify-between ${
                      active ? 'bg-emerald-50 text-emerald-800' : 'text-[#334155] hover:bg-emerald-50/70'
                    }`}
                  >
                    <span>{item.title}</span>
                    {item.children && item.children.length > 0 && <ChevronDown className="w-4 h-4 text-[#64748B]" />}
                  </button>
                  {item.children && item.children.length > 0 && (
                    <div className="pl-4 space-y-1 border-l-2 border-[#10B981] ml-3 py-1">
                      {item.children.map((child) => {
                        const childActive = currentPage === child.path || 
                          (currentPage === 'dynamic_page' && activeDynamicPage?.slug === child.path?.replace(/^\/?page\//, ''));
                        return (
                          <button
                            key={child.id || child.path}
                            onClick={() => navigateTo(child.path)}
                            className={`block w-full text-left py-2 px-2.5 text-xs font-semibold rounded-lg transition ${
                              childActive
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'text-[#334155] hover:text-[#059669]'
                            }`}
                          >
                            • {child.title}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Mobile Action Button (Login / Admin Portal) */}
            <div className="pt-3 pb-1">
              <button 
                type="button"
                onClick={() => navigateTo('admin')}
                className="w-full relative group overflow-hidden px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 text-white font-bold text-sm shadow-[0_4px_16px_rgba(16,185,129,0.3)] active:scale-[0.98] transition-all duration-200 cursor-pointer border border-emerald-400/40 flex items-center justify-center gap-2"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                </span>
                <span>{isAdminLoggedIn ? 'ระบบหลังบ้าน (Dashboard)' : 'เข้าสู่ระบบแอดมิน'}</span>
                {isAdminLoggedIn ? (
                  <LayoutDashboard className="w-4 h-4 text-emerald-100" />
                ) : (
                  <Lock className="w-4 h-4 text-emerald-100" />
                )}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className={`flex-1 ${isForcedDesktop ? 'w-[1200px] min-w-[1200px] mx-auto overflow-x-auto' : ''}`}>

          {/* ========================================================= */}
          {/* PAGE 1: หน้าแรก (HOME - Akat Clean Layout in Emerald Tone) */}
          {/* ========================================================= */}
          {currentPage === 'home' && (() => {
            const prideMatchRe = /ผลงาน|รางวัล|ดีเด่น|เกียรติบัตร|ชนะเลิศ|ความภาคภูมิใจ/i;
            const orderMatchRe = /คำสั่ง|หนังสือราชการ|ระเบียบ|นโยบาย/i;
            const pridePosts = posts.filter(p => prideMatchRe.test(`${p?.category || ''} ${p?.title || ''} ${p?.summary || ''}`)).slice(0, 4);
            const prideIds = new Set(pridePosts.map(p => p.id));
            const orderIds = new Set(posts.filter(p => orderMatchRe.test(`${p?.category || ''} ${p?.title || ''}`)).slice(0, 5).map(p => p.id));
            const dedupedNews = posts.filter(p => !prideIds.has(p.id) && !orderIds.has(p.id));
            const recentNewsPosts = (dedupedNews.length >= 3 ? dedupedNews : posts).slice(0, 6);
            const galleryExcludeIds = [
              ...prideIds,
              ...recentNewsPosts.map(p => p.id),
            ];
            return (
            <div className="animate-in fade-in duration-200">
              {homepageConfig?.show_ticker !== false && homepageConfig?.announcement && (
                <AnnouncementTicker
                  announcement={homepageConfig.announcement}
                  onViewNews={() => navigateTo('news')}
                />
              )}
              
              {/* Signature Hero (Focused & Clean) */}
              <section className="relative min-h-[580px] pb-32 pt-16 flex items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-700 text-center">
                
                {/* Background Photo with Fresh Theme Gradient & Ambient Orbs */}
                <div className="absolute inset-0 z-0">
                  {homepageConfig?.hero?.image_url && (
                    <img 
                      src={homepageConfig.hero.image_url} 
                      alt={`บรรยากาศการเรียนรู้${siteSettings?.school_name || ''}`}
                      className="w-full h-full object-cover opacity-40 scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/95 via-emerald-700/55 to-teal-700/45"></div>
                  <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/25 blur-3xl pointer-events-none" />
                  <div className="absolute top-1/4 -right-20 w-80 h-80 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />
                </div>

                {/* Interactive Particle & Education Glyphs Canvas */}
                <ParticleHeroCanvas showEduEffects={homepageConfig?.hero?.show_edu_effects !== false} />

                {/* Floating Education & Identity Glass Chips (Customizable via Admin Homepage Customizer) */}
                {homepageConfig?.hero?.show_chips !== false && (() => {
                  const defaultHeroChips = [
                    { emoji: '🏫', label: siteSettings?.school_short_name || 'สถานศึกษาคุณภาพ', color: 'emerald' },
                    { emoji: '📚', label: 'Active Learning', color: 'amber' },
                    { emoji: '🔬', label: 'STEM & นวัตกรรม', color: 'violet' },
                    { emoji: '💻', label: 'ห้องเรียนดิจิทัล', color: 'rose' },
                    { emoji: '🎓', label: 'ทักษะศตวรรษที่ 21', color: 'emerald' },
                    { emoji: '🌿', label: siteSettings?.school_campus_label || 'พื้นที่แห่งการเรียนรู้', color: 'sky' },
                  ];
                  const configuredChips = Array.isArray(homepageConfig?.hero?.chips)
                    ? homepageConfig.hero.chips.filter((c) => c && (c.label || '').trim() !== '')
                    : [];
                  const heroChips = (configuredChips.length > 0 ? configuredChips : defaultHeroChips).slice(0, 6);
                  const chipColorClass = {
                    emerald: 'glass-chip-emerald',
                    amber: 'glass-chip-amber',
                    violet: 'glass-chip-violet',
                    rose: 'glass-chip-rose',
                    sky: 'glass-chip-sky',
                  };
                  const chipPositions = [
                    'left-[3%] xl:left-[6%] top-[17%] inline-flex text-xs lg:text-sm',
                    'left-[2%] xl:left-[4%] top-[44%] hidden lg:inline-flex text-xs',
                    'left-[4%] xl:left-[7%] bottom-[28%] inline-flex text-xs lg:text-sm',
                    'right-[3%] xl:right-[6%] top-[18%] inline-flex text-xs lg:text-sm',
                    'right-[2%] xl:right-[4%] top-[45%] hidden lg:inline-flex text-xs',
                    'right-[4%] xl:right-[7%] bottom-[28%] inline-flex text-xs lg:text-sm',
                  ];
                  return (
                    <div className="absolute inset-0 z-1 pointer-events-none hidden md:block">
                      {heroChips.map((chip, idx) => (
                        <span
                          key={idx}
                          className={`${chipColorClass[chip.color] || 'glass-chip-emerald'} ${chipPositions[idx]} items-center gap-1.5 px-3.5 py-2 rounded-2xl font-bold absolute shadow-lg`}
                        >
                          {chip.emoji ? `${chip.emoji} ` : ''}{chip.label}
                        </span>
                      ))}
                    </div>
                  );
                })()}

                {/* Center 3D Tilt Glass Card */}
                <TiltCard maxTilt={4} className="relative z-10 max-w-4xl mx-4 glass-hero-card rounded-[32px] p-8 sm:p-12 text-center shadow-2xl">
                  
                  {/* Big Theme Gradient Title */}
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold site-emerald tracking-tight leading-tight mb-3">
                    {homepageConfig?.hero?.heading || siteSettings?.school_name || 'School CMS'}
                  </h1>

                  {/* Concise 1-Line Subtitle */}
                  <p className="text-xs sm:text-sm text-[#475569] max-w-lg mx-auto font-medium leading-relaxed whitespace-pre-line">
                    {homepageConfig?.hero?.subheading || siteSettings?.school_vision || siteSettings?.school_motto || siteSettings?.school_subtitle}
                  </p>

                  {/* Primary Action Buttons */}
                  {(() => {
                    const primaryLabel = homepageConfig?.hero?.primary_cta?.trim() || 'เข้าสู่ระบบ E-Service';
                    const primaryUrl = homepageConfig?.hero?.primary_url?.trim() || 'eservice';
                    const secondaryLabel = homepageConfig?.hero?.secondary_cta?.trim() || 'ข่าวและประกาศล่าสุด';
                    const secondaryUrl = homepageConfig?.hero?.secondary_url?.trim() || '#news-section';
                    const isExternalPrimary = /^https?:\/\//i.test(primaryUrl);
                    const isHashPrimary = primaryUrl.startsWith('#');
                    const isExternalSecondary = /^https?:\/\//i.test(secondaryUrl);
                    return (
                      <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
                        {isExternalPrimary || isHashPrimary ? (
                          <MagneticButton
                            href={primaryUrl}
                            className="inline-flex h-12 px-6 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white items-center gap-2 text-xs sm:text-sm font-bold shadow-lg shadow-emerald-500/30 transition cursor-pointer"
                          >
                            <span>{primaryLabel}</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </MagneticButton>
                        ) : (
                          <MagneticButton
                            onClick={() => navigateTo(primaryUrl)}
                            className="inline-flex h-12 px-6 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white items-center gap-2 text-xs sm:text-sm font-bold shadow-lg shadow-emerald-500/30 transition cursor-pointer"
                          >
                            <span>{primaryLabel}</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </MagneticButton>
                        )}
                        {isExternalSecondary || secondaryUrl.startsWith('#') ? (
                          <MagneticButton
                            href={secondaryUrl}
                            className="inline-flex h-12 px-6 rounded-full bg-white/95 hover:bg-emerald-50 text-emerald-800 border border-emerald-200 items-center gap-2 text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
                          >
                            <span>{secondaryLabel}</span>
                            <ChevronDown className="w-4 h-4 text-emerald-600" />
                          </MagneticButton>
                        ) : (
                          <MagneticButton
                            onClick={() => navigateTo(secondaryUrl)}
                            className="inline-flex h-12 px-6 rounded-full bg-white/95 hover:bg-emerald-50 text-emerald-800 border border-emerald-200 items-center gap-2 text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
                          >
                            <span>{secondaryLabel}</span>
                            <ChevronDown className="w-4 h-4 text-emerald-600" />
                          </MagneticButton>
                        )}
                      </div>
                    );
                  })()}

                </TiltCard>
              </section>

              {/* Compact 4-Tile Quick Access Bar */}
              <section id="highlights" className="relative z-20 -mt-16 sm:-mt-20 max-w-5xl mx-auto px-4 sm:px-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  
                  <button
                    type="button"
                    onClick={() => document.getElementById('news-section')?.scrollIntoView({ behavior: 'smooth' })}
                    className="akat-card px-4 py-5 flex flex-col items-center justify-center gap-2.5 text-center hover:border-emerald-400 cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center group-hover:scale-105 transition">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-[#0F172A] group-hover:text-emerald-700 transition">ข่าวสาร</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => document.getElementById('docs-section')?.scrollIntoView({ behavior: 'smooth' })}
                    className="akat-card px-4 py-5 flex flex-col items-center justify-center gap-2.5 text-center hover:border-sky-400 cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center group-hover:scale-105 transition">
                      <FileText className="w-5 h-5" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-[#0F172A] group-hover:text-sky-700 transition">เอกสาร / คำสั่ง</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('eservice')}
                    className="akat-card px-4 py-5 flex flex-col items-center justify-center gap-2.5 text-center hover:border-amber-400 cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center group-hover:scale-105 transition">
                      <ExternalLink className="w-5 h-5" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-[#0F172A] group-hover:text-amber-700 transition">E-Service</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="akat-card px-4 py-5 flex flex-col items-center justify-center gap-2.5 text-center hover:border-rose-400 cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center group-hover:scale-105 transition">
                      <Phone className="w-5 h-5" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-[#0F172A] group-hover:text-rose-700 transition">ติดต่อเรา</span>
                  </button>

                </div>
              </section>

              {/* Balanced E-Service Section (Compact Grid up to 6 Services) */}
              {homepageConfig?.show_eservices !== false && eServices.length > 0 && (
              <section id="eservice-section" className="scroll-mt-20 py-12 sm:py-14 bg-gradient-to-br from-emerald-50/70 via-white to-[#EFF6FF]/70 border-b border-[#E2E8F0] mt-10 sm:mt-12">
                <div className="max-w-6xl mx-auto px-4 sm:px-6">
                  
                  <div className="flex items-end justify-between mb-6 gap-4">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] leading-tight">
                        บริการ E-Service
                      </h2>
                      <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                        รวมระบบบริการออนไลน์สำหรับนักเรียน ผู้ปกครอง ครู และศิษย์เก่า
                      </p>
                    </div>
                    <button 
                      onClick={() => navigateTo('eservice')}
                      className="px-4 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs transition flex items-center gap-1 shadow-xs shrink-0 cursor-pointer"
                    >
                      <span>ทั้งหมด ({eServices.length})</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {eServices.slice(0, 6).map((srv, idx) => {
                      const theme = ACCENT_THEMES[idx % ACCENT_THEMES.length];
                      const IconComp = [GraduationCap, Award, Users, Compass, FileText, ExternalLink][idx % 6];
                      return (
                      <a
                        key={srv.id}
                        href={srv.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`akat-card overflow-hidden flex flex-col justify-between group ${theme.cardHover}`}
                      >
                        <div className={`h-1 w-full bg-gradient-to-r ${theme.topBar}`} />
                        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
                          <div>
                            <div className="flex items-start justify-between gap-3 mb-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition group-hover:scale-105 ${theme.badge}`}>
                                  <IconComp className="w-4 h-4" />
                                </span>
                                <div className="min-w-0">
                                  <span className={`inline-block text-[10px] font-bold border px-2 py-0.5 rounded-md truncate max-w-full ${theme.badge}`}>
                                    {srv.badge || 'E-Service'}
                                  </span>
                                  {srv.category && (
                                    <p className="text-[11px] text-[#64748B] font-medium truncate mt-0.5">
                                      {srv.category}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className={`w-7 h-7 rounded-full text-white flex items-center justify-center shrink-0 shadow-xs transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${theme.button}`}>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                            <h4 className="font-bold text-sm sm:text-[15px] text-[#0F172A] leading-snug line-clamp-1 group-hover:text-emerald-700 transition">
                              {srv.title}
                            </h4>
                            <p className="text-xs text-[#64748B] mt-1 leading-relaxed line-clamp-2 min-h-[2.4em]">
                              {srv.desc || 'เข้าใช้งานระบบบริการออนไลน์ของโรงเรียนได้ทันที'}
                            </p>
                          </div>

                          <div className="pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                            <span className={`font-bold inline-flex items-center gap-1 ${theme.link}`}>
                              <span>เข้าใช้งาน</span>
                              <ArrowRight className="w-3.5 h-3.5 transition group-hover:translate-x-0.5" />
                            </span>
                            {srv.manualUrl && (
                              <span className="text-[11px] font-medium text-[#64748B]">
                                มีคู่มือ
                              </span>
                            )}
                          </div>
                        </div>
                      </a>
                      );
                    })}
                  </div>

                </div>
              </section>
              )}

              {/* Vibrant News / Articles Section (Deduped) */}
              {homepageConfig?.show_recent_news !== false && (
              <section id="news-section" className="scroll-mt-20 py-16 max-w-6xl mx-auto px-4 sm:px-6">
                
                <div className="flex items-center justify-between mb-6 gap-4">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                    ข่าวสารและกิจกรรม
                  </h2>
                  <button 
                    onClick={() => navigateTo('news')}
                    className="px-4 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs transition flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <span>ทั้งหมด</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {loadingPosts ? (
                    <NewsCardSkeleton count={6} variant="akat" />
                  ) : recentNewsPosts.length === 0 ? (
                    <div className="col-span-full py-10 text-center text-xs text-neutral-400 bg-white rounded-2xl border border-neutral-100">
                      ยังไม่มีบทความในขณะนี้
                    </div>
                  ) : (
                    recentNewsPosts.map((post) => (
                      <article 
                        key={post.id}
                        onClick={() => handleOpenPost(post)}
                        className="akat-card overflow-hidden cursor-pointer flex flex-col group"
                      >
                        <div className="aspect-16/10 w-full overflow-hidden bg-gradient-to-br from-emerald-50 to-sky-50">
                          <OptimizedImage 
                            src={post.image_url || '/images/placeholder-news.svg'} 
                            alt={post.title} 
                            width={600}
                            quality={75}
                            responsive={true}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        </div>
                        <div className="p-4 sm:p-5 space-y-2">
                          <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                            <span className={`font-bold border px-2 py-0.5 rounded-md text-[10px] ${getCategoryBadgeClass(post.category)}`}>
                              {post.category}
                            </span>
                            <span>{formatThaiDate(post.created_at)}</span>
                          </div>
                          <h4 className="font-bold text-sm sm:text-base text-[#0F172A] group-hover:text-[#059669] transition leading-snug line-clamp-2">
                            {post.title}
                          </h4>
                        </div>
                      </article>
                    ))
                  )}
                </div>

              </section>
              )}

              {/* WPT-Style: Official Documents & Orders */}
              {homepageConfig?.show_documents !== false && (
                <OfficialDocsSection
                  posts={posts}
                  onOpenPost={handleOpenPost}
                  onViewCategory={(cat) => {
                    setSelectedCategory(cat);
                    setNewsCurrentPage(1);
                    navigateTo('news');
                  }}
                  formatDate={formatThaiDate}
                />
              )}

              {/* WPT-Style: Pride & Awards Showcase (Real Award Posts Only) */}
              {homepageConfig?.show_pride !== false && (
                <PrideShowcaseSection
                  posts={pridePosts}
                  onOpenPost={handleOpenPost}
                  onViewAll={() => {
                    setSelectedCategory('ผลงานและรางวัล');
                    setNewsCurrentPage(1);
                    navigateTo('news');
                  }}
                  formatDate={formatThaiDate}
                />
              )}

              {/* WPT-Style: Activity Photo Gallery with Lightbox (Deduped) */}
              {homepageConfig?.show_gallery !== false && (
                <ActivityGallerySection
                  posts={posts}
                  excludeIds={galleryExcludeIds}
                  onOpenPost={handleOpenPost}
                  onViewAll={() => {
                    setSelectedCategory('ภาพกิจกรรม');
                    setNewsCurrentPage(1);
                    navigateTo('news');
                  }}
                  formatDate={formatThaiDate}
                />
              )}

              {/* Minimal Director & Vision Showcase (Shown when configured) */}
              {homepageConfig?.show_director !== false && director?.name && (
                <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6">
                  <div className="bg-white rounded-[32px] border border-emerald-100 shadow-lg p-6 sm:p-10 flex flex-col md:flex-row items-center gap-8">
                    <div className="w-44 sm:w-52 rounded-[24px] overflow-hidden aspect-4/5 bg-gradient-to-br from-emerald-50 to-sky-50 shrink-0 shadow-md border border-emerald-100">
                      <OptimizedImage 
                        src={director.photo || siteSettings?.logo_url || '/images/placeholder-logo.svg'} 
                        alt={`${director.name} ${director.role || ''}`}
                        width={360}
                        quality={80}
                        fallbackSrc="/images/placeholder-logo.svg"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="text-center md:text-left space-y-4 flex-1">
                      <div>
                        <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A]">{director.name}</h3>
                        {director.role && (
                          <p className="text-sm text-emerald-600 font-semibold mt-0.5">{director.role}</p>
                        )}
                      </div>
                      {(siteSettings?.school_motto || director.quote) && (
                        <p className="text-sm sm:text-base text-[#475569] font-medium">
                          “{siteSettings?.school_motto || director.quote}”
                        </p>
                      )}
                      {Array.isArray(director.badges) && director.badges.length > 0 && (
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                          {director.badges.map((b, i) => (
                            <span
                              key={i}
                              className="px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold"
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => navigateTo('about')}
                        className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <span>โครงสร้างและบุคลากร</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Interactive Campus Explorer (Opt-in per school via customizer) */}
              {homepageConfig?.show_campus_explorer === true && (
                <CampusExplorerSection
                  onNavigate={navigateTo}
                  schoolName={siteSettings?.school_name || 'สถานศึกษา'}
                  campusLabel={siteSettings?.school_campus_label || 'Interactive Campus'}
                  locationLabel={siteSettings?.school_address || ''}
                />
              )}

              {/* Homepage Slot Plugins (Partner Links Carousel / Visitor Section) */}
              <PluginHost extensions={publicExtensions} slot="homepage" isHome={true} />

              {/* Optional Custom Homepage Blocks Rendered from MCP / Site Editor */}
              {homepageConfig?.custom_blocks && (
                <div className="py-6 max-w-6xl mx-auto px-4 sm:px-6">
                  <BlockRenderer blocks={homepageConfig.custom_blocks} siteSettings={siteSettings} />
                </div>
              )}

            </div>
            );
          })()}

          {/* ========================================================= */}
          {/* PAGE 2: เกี่ยวกับโรงเรียน (ABOUT SCHOOL - Apple Minimal)   */}
          {/* ========================================================= */}
          {currentPage === 'about' && (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 animate-in fade-in duration-200">
              
              {/* Header Title */}
              <div className="text-center max-w-3xl mx-auto mb-12">
                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider mb-2.5 shadow-2xs">
                  แผนผังโครงสร้างสายการบริหาร{siteSettings?.school_subtitle_short ? ` • ${siteSettings.school_subtitle_short}` : ''}
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold site-emerald tracking-tight">
                  โครงสร้างการบริหารและทำเนียบบุคลากร
                </h1>
                <p className="text-xs sm:text-sm text-[#64748B] mt-2.5 font-medium max-w-xl mx-auto">
                  {siteSettings?.school_name || 'สถานศึกษา'}{siteSettings?.school_subtitle ? ` • ${siteSettings.school_subtitle}` : ''}
                </p>
                
                {/* Fast Anchor Navigation Bar */}
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 mt-6">
                  <button
                    onClick={() => navigateTo('history')}
                    className="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-emerald-600" />
                    <span>ประวัติ & วิสัยทัศน์</span>
                  </button>
                  <button
                    onClick={() => navigateTo('page/basic-info')}
                    className="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>ข้อมูลพื้นฐานโรงเรียน (ตรา/คำขวัญ)</span>
                  </button>
                  {director?.name && (
                    <a
                      href="#director"
                      className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-emerald-50 text-[#0F172A] hover:text-emerald-600 border border-[#E2E8F0] hover:border-emerald-400 transition shadow-xs flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>ผู้บริหารสถานศึกษา</span>
                    </a>
                  )}
                  {administrators.length > 0 && (
                    <a
                      href="#departments"
                      className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-emerald-50 text-[#0F172A] hover:text-emerald-600 border border-[#E2E8F0] hover:border-emerald-400 transition shadow-xs flex items-center gap-1.5"
                    >
                      <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>กลุ่มบริหารงานหลัก</span>
                    </a>
                  )}
                  {teachers.length > 0 && (
                    <a
                      href="#faculty"
                      className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-emerald-50 text-[#0F172A] hover:text-emerald-600 border border-[#E2E8F0] hover:border-emerald-400 transition shadow-xs flex items-center gap-1.5"
                    >
                      <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                      <span>คณะครูและบุคลากร</span>
                    </a>
                  )}
                </div>
              </div>

              {!director?.name && administrators.length === 0 && teachers.length === 0 && (
                <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2 shadow-xs mb-10">
                  <Users className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">ยังไม่มีข้อมูลโครงสร้างและทำเนียบบุคลากร</p>
                  <p className="text-xs text-slate-500">
                    ผู้ดูแลระบบสามารถเพิ่มข้อมูลผู้บริหาร กลุ่มงาน และรายชื่อครูผ่านการตั้งค่าข้อมูลบุคลากรในระบบหลังบ้าน
                  </p>
                </div>
              )}

              {/* LEVEL 1: ผู้บริหารสถานศึกษา */}
              {director?.name && (
                <div id="director" className="scroll-mt-24">
                  <div className="max-w-2xl mx-auto akat-card p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-8 text-center sm:text-left relative z-10 shadow-lg border-2 border-emerald-100">
                    <div className="w-36 h-48 sm:w-44 sm:h-56 rounded-2xl overflow-hidden bg-emerald-50 border-2 border-emerald-400/40 shadow-md shrink-0">
                      <img 
                        src={director.photo || siteSettings?.logo_url || '/images/placeholder-logo.svg'} 
                        alt={`${director.name} ${director.role || ''}`} 
                        className="w-full h-full object-cover object-top"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = siteSettings?.logo_url || '/images/placeholder-logo.svg';
                        }}
                      />
                    </div>
                    <div className="flex-1 space-y-2.5">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                        <span>ผู้บริหารสูงสุดของสถานศึกษา (School Director)</span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                        {director.name}
                      </h2>
                      {director.role && (
                        <p className="text-sm font-bold text-emerald-600">{director.role}</p>
                      )}
                      {director.position && (
                        <p className="text-xs text-[#64748B] font-medium">{director.position}</p>
                      )}
                      {Array.isArray(director.badges) && director.badges.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#64748B]">
                          {director.badges.map((b, i) => (
                            <span key={i} className="bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md font-bold text-emerald-700">
                              {b}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {administrators.length > 0 && (
                    <>
                      <div className="flex flex-col items-center my-6">
                        <div className="w-0.5 h-10 bg-gradient-to-b from-emerald-500 to-emerald-600"></div>
                        <div className="px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-xs flex items-center gap-1.5 z-10">
                          <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>โครงสร้างการบริหาร {administrators.length} กลุ่มงานหลักสถานศึกษา</span>
                        </div>
                        <div className="w-0.5 h-6 bg-emerald-600"></div>
                      </div>

                      <div className="hidden lg:block relative max-w-5xl mx-auto -mt-6 mb-8">
                        <div className="h-0.5 bg-emerald-200 w-3/4 mx-auto"></div>
                        <div className="grid grid-cols-4 w-3/4 mx-auto">
                          {administrators.slice(0, 4).map((_, i) => (
                            <div key={i} className="flex justify-center"><div className="w-0.5 h-6 bg-emerald-200"></div></div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* LEVEL 2: กลุ่มบริหารงาน */}
              {administrators.length > 0 && (
                <div id="departments" className="scroll-mt-24">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {administrators.map((admin, idx) => (
                      <div 
                        key={idx} 
                        className="akat-card p-6 flex flex-col justify-between text-center relative hover:shadow-xl transition-all"
                      >
                        <div>
                          <div className="mb-4">
                            <span className="inline-block px-3 py-1 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                              {admin.group}
                            </span>
                          </div>
                          <div className="w-28 h-36 rounded-2xl overflow-hidden bg-emerald-50 border border-emerald-100 shadow-xs mx-auto mb-4">
                            <img 
                              src={admin.photo || siteSettings?.logo_url || '/images/placeholder-logo.svg'} 
                              alt={admin.name} 
                              className="w-full h-full object-cover object-top"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = siteSettings?.logo_url || '/images/placeholder-logo.svg';
                              }}
                            />
                          </div>
                          <h3 className="font-bold text-sm sm:text-base text-[#0F172A] leading-tight">
                            {admin.name}
                          </h3>
                          <p className="text-xs text-emerald-600 font-bold mt-1">{admin.role}</p>
                          <p className="text-[11px] text-[#64748B] mt-0.5">{admin.position}</p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-[#E2E8F0] text-left">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] block mb-2">
                            ภาระหน้าที่หลัก
                          </span>
                          <ul className="space-y-1.5 text-xs text-[#475569]">
                            {admin.duties && admin.duties.map((duty, dIdx) => (
                              <li key={dIdx} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                <span className="leading-tight text-[11px]">{duty}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 8 Learning Areas (Moved here from homepage for cleaner IA) */}
              <div className="my-12 rounded-3xl overflow-hidden border border-slate-200/70">
                <LearningAreasSection
                  onNavigate={() => {
                    setFacultyCategoryFilter('teacher');
                    document.getElementById('faculty')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              </div>

              {/* LEVEL 3: ทำเนียบคณะครูและบุคลากร */}
              {teachers.length > 0 && (
                <>
                  <div className="flex flex-col items-center my-10">
                    <div className="w-0.5 h-10 bg-gradient-to-b from-emerald-600 to-emerald-400"></div>
                    <div className="px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-xs flex items-center gap-1.5 z-10">
                      <GraduationCap className="w-4 h-4 text-emerald-600" />
                      <span>คณะครูผู้สอนและบุคลากรทางการศึกษาประจำสถานศึกษา</span>
                    </div>
                    <div className="w-0.5 h-6 bg-emerald-400"></div>
                  </div>

                  <div id="faculty" className="scroll-mt-24">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 pb-4 border-b border-[#E2E8F0]">
                      <div>
                        <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
                          ทำเนียบคณะครูและบุคลากรทางการศึกษา
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          บุคลากรผู้ปฏิบัติหน้าที่จัดการเรียนการสอนและสนับสนุนการศึกษา ({teachers.length} ท่าน)
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 bg-white p-1 rounded-full border border-[#E2E8F0] shadow-xs">
                        <button
                          onClick={() => setFacultyCategoryFilter('all')}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                            facultyCategoryFilter === 'all'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                          }`}
                        >
                          ทั้งหมด ({teachers.length})
                        </button>
                        <button
                          onClick={() => setFacultyCategoryFilter('teacher')}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                            facultyCategoryFilter === 'teacher'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                          }`}
                        >
                          กลุ่มสาระการเรียนรู้ ({teachers.filter(t => t.category === 'teacher').length})
                        </button>
                        <button
                          onClick={() => setFacultyCategoryFilter('staff')}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                            facultyCategoryFilter === 'staff'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                          }`}
                        >
                          ฝ่ายสนับสนุน ({teachers.filter(t => t.category === 'staff').length})
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                      {teachers
                        .filter(t => facultyCategoryFilter === 'all' || t.category === facultyCategoryFilter)
                        .map((t, idx) => (
                          <div 
                            key={idx} 
                            className="akat-card p-5 text-center flex flex-col items-center justify-between hover:shadow-lg transition-all group"
                          >
                            <div className="flex flex-col items-center w-full">
                              <div className="w-24 h-32 rounded-2xl overflow-hidden bg-emerald-50 border border-emerald-100 shadow-xs mb-3.5 group-hover:scale-105 transition-transform duration-300">
                                <img 
                                  src={t.photo || siteSettings?.logo_url || '/images/placeholder-logo.svg'} 
                                  alt={t.name} 
                                  className="w-full h-full object-cover object-top"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = siteSettings?.logo_url || '/images/placeholder-logo.svg';
                                  }}
                                />
                              </div>
                              <h4 className="font-bold text-xs sm:text-sm text-[#0F172A] leading-tight group-hover:text-emerald-600 transition line-clamp-1">
                                {t.name}
                              </h4>
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 mt-1.5">
                                {t.position}
                              </span>
                            </div>
                            <div className="mt-3.5 pt-2.5 border-t border-[#E2E8F0] w-full">
                              <p className="text-[11px] font-semibold text-[#334155] line-clamp-1">
                                {t.subject || t.department}
                              </p>
                              <p className="text-[10px] text-[#94A3B8] mt-0.5">
                                {t.category === 'staff' ? 'ฝ่ายสนับสนุนการศึกษา' : 'ผู้ปฏิบัติหน้าที่การสอน'}
                              </p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </>
              )}

            </div>
          )}

          {/* ========================================================= */}
          {/* PAGE: ประวัติความเป็นมาและวิสัยทัศน์ (HISTORY & VISION ROUTE) */}
          {/* ========================================================= */}
          {currentPage === 'history' && (
            <div className="py-6">
              <SchoolHistoryBlock siteSettings={siteSettings} {...schoolProfile} />
            </div>
          )}

          {/* ========================================================= */}
          {/* PAGE 3: ระบบสารสนเทศ E-SERVICES (Apple Minimal)           */}
          {/* ========================================================= */}
          {currentPage === 'eservice' && (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 animate-in fade-in duration-200">
              
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full">
                  ระบบสารสนเทศออนไลน์
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight site-emerald mt-3">
                  บริการอิเล็กทรอนิกส์ E-Service
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] mt-2">
                  ศูนย์รวมระบบสารสนเทศ การประเมินผลการเรียน และบริการอิเล็กทรอนิกส์
                </p>
              </div>

              {eServices.length === 0 ? (
                <div className="py-16 text-center bg-white rounded-3xl border border-neutral-200/80 p-8 shadow-xs">
                  <ExternalLink className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
                  <h4 className="text-sm font-semibold text-neutral-800">ยังไม่มีรายการระบบบริการออนไลน์</h4>
                  <p className="text-xs text-neutral-500 mt-1">ผู้ดูแลระบบสามารถเพิ่มรายการ E-Service ได้จากแท็บ "ข้อมูลโรงเรียน" ในระบบหลังบ้าน</p>
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {eServices.map((service, idx) => {
                  const theme = ACCENT_THEMES[idx % ACCENT_THEMES.length];
                  return (
                  <div 
                    key={service.id} 
                    className={`akat-card overflow-hidden flex flex-col justify-between ${theme.cardHover}`}
                  >
                    <div className={`h-1.5 w-full bg-gradient-to-r ${theme.topBar}`} />
                    <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${theme.badge}`}>
                          {service.badge}
                        </span>
                        <span className="text-[11px] text-[#64748B] font-medium">
                          {service.category}
                        </span>
                      </div>
                      <h4 className="font-bold text-base text-[#0F172A] leading-snug">
                        {service.title}
                      </h4>
                      <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
                        {service.desc}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
                      <a 
                        href={service.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-4 py-2 text-white rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 shadow-sm cursor-pointer ${theme.button}`}
                      >
                        <span>เข้าสู่ระบบ</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                      {service.manualUrl && (
                        <a 
                          href={service.manualUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`text-xs hover:underline flex items-center gap-1 font-semibold ${theme.link}`}
                        >
                          คู่มือการใช้งาน
                        </a>
                      )}
                    </div>
                    </div>
                  </div>
                  );
                })}
              </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* PAGE 4: ข่าวสารและประกาศ (NEWS & ARTICLES - Apple Minimal) */}
          {/* ========================================================= */}
          {currentPage === 'news' && (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 animate-in fade-in duration-200">
              
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full">
                  ข่าวประชาสัมพันธ์
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight site-emerald mt-3">
                  ข่าวสารและกิจกรรมโรงเรียน
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] mt-2">
                  ติดตามประกาศ กิจกรรมวิชาการ และผลงานนักเรียนล่าสุด
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10 pb-6 border-b border-emerald-100">
                <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                        selectedCategory === cat
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-sm shadow-emerald-500/25'
                          : 'bg-white text-[#475569] border border-slate-200 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50/50'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-emerald-600/70 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="ค้นหาข่าวสาร..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-white rounded-full border border-slate-200 text-xs focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition"
                  />
                </div>
              </div>

              {/* News Grid */}
              {loadingPosts ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  <NewsCardSkeleton count={6} variant="archive" />
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="py-20 text-center bg-white rounded-3xl border border-neutral-200/80 p-8">
                  <FileText className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
                  <p className="text-xs font-medium text-neutral-500">ไม่พบข่าวสารในหมวดหมู่นี้</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {paginatedPosts.map((post) => (
                      <article 
                        key={post.id}
                        onClick={() => handleOpenPost(post)}
                        className="akat-card overflow-hidden cursor-pointer flex flex-col justify-between group"
                      >
                        <div className="aspect-16/10 w-full overflow-hidden bg-gradient-to-br from-emerald-50 to-sky-50">
                          <OptimizedImage 
                            src={post.image_url || '/images/placeholder-news.svg'} 
                            alt={post.title} 
                            width={600}
                            quality={75}
                            responsive={true}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        </div>
                        <div className="p-6 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 text-[11px] text-[#64748B] mb-2.5">
                              <span className={`font-bold border px-2.5 py-0.5 rounded-md text-[10px] ${getCategoryBadgeClass(post.category)}`}>
                                {post.category}
                              </span>
                              <span>•</span>
                              <span>{formatThaiDate(post.created_at)}</span>
                            </div>
                            <h4 className="font-bold text-base text-[#0F172A] group-hover:text-[#059669] transition leading-snug line-clamp-2">
                              {post.title}
                            </h4>
                            <p className="text-xs text-[#64748B] mt-2 line-clamp-2 leading-relaxed font-normal">
                              {post.summary || post.content}
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-[#E2E8F0] text-xs font-bold text-[#059669] flex items-center justify-between">
                            <span className="flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">อ่านต่อ <ArrowRight className="w-3.5 h-3.5" /></span>
                            <span className="text-[#94A3B8] font-normal flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {post.views || 0}</span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* News Pagination Bar */}
                  {totalNewsPages > 1 && (
                    <div className="mt-12 pt-8 border-t border-neutral-200/60 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="text-xs text-neutral-500">
                        แสดง <span className="font-medium text-neutral-900">{(newsCurrentPage - 1) * postsPerPage + 1}</span> ถึง{' '}
                        <span className="font-medium text-neutral-900">{Math.min(newsCurrentPage * postsPerPage, filteredPosts.length)}</span> จากทั้งหมด{' '}
                        <span className="font-medium text-neutral-900">{filteredPosts.length}</span> ข่าว
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setNewsCurrentPage(p => Math.max(1, p - 1));
                            window.scrollTo({ top: 350, behavior: 'smooth' });
                          }}
                          disabled={newsCurrentPage === 1}
                          className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>ก่อนหน้า</span>
                        </button>

                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalNewsPages }, (_, i) => i + 1).map((page) => {
                            if (
                              totalNewsPages > 7 &&
                              page !== 1 &&
                              page !== totalNewsPages &&
                              Math.abs(page - newsCurrentPage) > 1
                            ) {
                              if (page === 2 || page === totalNewsPages - 1) {
                                return <span key={page} className="px-1 text-xs text-neutral-400">...</span>;
                              }
                              return null;
                            }
                            return (
                              <button
                                key={page}
                                onClick={() => {
                                  setNewsCurrentPage(page);
                                  window.scrollTo({ top: 350, behavior: 'smooth' });
                                }}
                                className={`w-8 h-8 rounded-lg text-xs font-medium transition cursor-pointer flex items-center justify-center ${
                                  newsCurrentPage === page
                                    ? 'bg-neutral-950 text-white font-semibold shadow-xs'
                                    : 'text-neutral-600 hover:bg-neutral-100 border border-transparent hover:border-neutral-200'
                                }`}
                              >
                                {page}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          onClick={() => {
                            setNewsCurrentPage(p => Math.min(totalNewsPages, p + 1));
                            window.scrollTo({ top: 350, behavior: 'smooth' });
                          }}
                          disabled={newsCurrentPage === totalNewsPages}
                          className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                        >
                          <span>ถัดไป</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

            </div>
          )}

          {/* ========================================================= */}
          {/* PAGE 5: ติดต่อเรา (CONTACT US - Apple Minimal)             */}
          {/* ========================================================= */}
          {currentPage === 'contact' && (() => {
            const mapQuery = (siteSettings?.school_map_query || siteSettings?.school_address || '').trim();
            const cleanWebsite = (siteSettings?.school_website || '').trim();
            const websiteHref = cleanWebsite
              ? (cleanWebsite.startsWith('http://') || cleanWebsite.startsWith('https://') ? cleanWebsite : `https://${cleanWebsite}`)
              : '';
            const websiteLabel = cleanWebsite.replace(/^https?:\/\//i, '').replace(/\/$/, '');
            const cleanPhone = (siteSettings?.school_phone || '').trim();
            const telHref = cleanPhone.replace(/[^0-9+]/g, '');
            const cleanEmail = (siteSettings?.school_email || '').trim();
            return (
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 animate-in fade-in duration-200">
              
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="text-xs font-medium uppercase tracking-widest text-neutral-400">
                  ติดต่อสอบถาม
                </span>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-950 mt-1.5">
                  ติดต่อ{siteSettings?.school_name || 'สถานศึกษา'}
                </h2>
                <p className="text-xs sm:text-sm text-neutral-500 mt-2">
                  ยินดีต้อนรับและพร้อมอำนวยความสะดวกแก่นักเรียน ผู้ปกครอง และประชาชน
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Contact Card */}
                <div className="bg-white p-8 rounded-3xl border border-neutral-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
                  <div>
                    <h4 className="font-semibold text-base text-neutral-950">
                      ข้อมูลที่ตั้งและการติดต่อ
                    </h4>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      สำนักงานกลุ่มอำนวยการ {siteSettings?.school_name || 'สถานศึกษา'}
                    </p>
                  </div>

                  <div className="space-y-4 text-sm text-neutral-600">
                    {siteSettings?.school_address && (
                      <div className="flex items-start gap-3.5">
                        <div className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center shrink-0 border border-neutral-200/60">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div>
                          <strong className="block text-neutral-900 text-xs font-semibold uppercase tracking-wider">
                            ที่ตั้งสถานศึกษา
                          </strong>
                          <span className="text-xs sm:text-sm mt-0.5 block leading-relaxed text-neutral-600">
                            {siteSettings.school_address}
                          </span>
                          {siteSettings?.school_address_note && (
                            <span className="text-xs text-neutral-400 mt-0.5 block">
                              {siteSettings.school_address_note}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {cleanPhone && (
                      <div className="flex items-start gap-3.5">
                        <div className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center shrink-0 border border-neutral-200/60">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <strong className="block text-neutral-900 text-xs font-semibold uppercase tracking-wider">
                            หมายเลขโทรศัพท์
                          </strong>
                          <a href={`tel:${telHref}`} className="text-xs sm:text-sm text-neutral-950 hover:underline font-medium">
                            {cleanPhone}
                          </a>
                        </div>
                      </div>
                    )}

                    {cleanEmail && (
                      <div className="flex items-start gap-3.5">
                        <div className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center shrink-0 border border-neutral-200/60">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <strong className="block text-neutral-900 text-xs font-semibold uppercase tracking-wider">
                            ไปรษณีย์อิเล็กทรอนิกส์ (อีเมล)
                          </strong>
                          <a href={`mailto:${cleanEmail}`} className="text-xs sm:text-sm text-neutral-950 hover:underline font-medium">
                            {cleanEmail}
                          </a>
                        </div>
                      </div>
                    )}

                    {siteSettings?.school_office_hours && (
                      <div className="flex items-start gap-3.5">
                        <div className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center shrink-0 border border-neutral-200/60">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div>
                          <strong className="block text-neutral-900 text-xs font-semibold uppercase tracking-wider">
                            เวลาทำการ
                          </strong>
                          <span className="text-xs sm:text-sm text-neutral-600 block">
                            {siteSettings.school_office_hours}
                          </span>
                          <span className="text-xs text-neutral-400 block mt-0.5">
                            (เว้นวันหยุดราชการและวันหยุดนักขัตฤกษ์)
                          </span>
                        </div>
                      </div>
                    )}

                    {!siteSettings?.school_address && !cleanPhone && !cleanEmail && (
                      <p className="text-xs text-neutral-400">
                        ยังไม่ได้ระบุข้อมูลการติดต่อ สามารถเพิ่มได้จากหน้าตั้งค่าระบบหลังบ้าน
                      </p>
                    )}

                    {socialLinks.length > 0 && (
                      <div className="pt-3 border-t border-neutral-100 flex flex-wrap gap-2">
                        {socialLinks.map((sl, idx) => (
                          <a
                            key={idx}
                            href={sl.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-full bg-neutral-100 hover:bg-emerald-50 text-neutral-700 hover:text-emerald-700 text-xs font-medium inline-flex items-center gap-1 transition"
                          >
                            <span>{sl.label || sl.platform}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Map & Directions Card */}
                <div className="bg-white p-8 rounded-3xl border border-neutral-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col justify-between space-y-6">
                  <div>
                    <h4 className="font-semibold text-base text-neutral-950">
                      การเดินทางและพิกัดที่ตั้ง
                    </h4>
                    {siteSettings?.school_subtitle && (
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {siteSettings.school_subtitle}
                      </p>
                    )}

                    {mapQuery ? (
                      <div className="mt-4 rounded-2xl overflow-hidden border border-neutral-200/80 shadow-xs aspect-16/10 bg-neutral-100">
                        <iframe
                          title={`แผนที่${siteSettings?.school_name || 'สถานศึกษา'}`}
                          src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                          className="w-full h-full border-0"
                          loading="lazy"
                          allowFullScreen
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>
                    ) : (
                      <div className="mt-4 rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 aspect-16/10 flex flex-col items-center justify-center text-neutral-400 text-xs p-6 text-center">
                        <MapPin className="w-8 h-8 mb-2 opacity-50" />
                        <span>ยังไม่ได้ตั้งค่าพิกัดแผนที่</span>
                      </div>
                    )}

                    {(siteSettings?.school_directions || websiteHref) && (
                      <div className="mt-4 p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70 text-xs text-neutral-600 leading-relaxed space-y-2">
                        {siteSettings?.school_directions && (
                          <p>
                            <strong>เส้นทาง:</strong> {siteSettings.school_directions}
                          </p>
                        )}
                        {websiteHref && (
                          <p>
                            <strong>เว็บไซต์ทางการ:</strong>{' '}
                            <a href={websiteHref} target="_blank" rel="noopener noreferrer" className="text-neutral-950 underline font-medium">
                              {websiteLabel}
                            </a>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {mapQuery && (
                    <div className="space-y-3">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white font-medium text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                      >
                        <MapPin className="w-4 h-4" />
                        เปิดพิกัดนำทางบน Google Maps
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

              </div>
            </div>
            );
          })()}

          {/* ========================================================= */}
          {/* PAGE 6: DYNAMIC PAGE (FULL SITE EDITING / GUTENBERG BLOCKS) */}
          {/* ========================================================= */}
          {currentPage === 'dynamic_page' && (
            <div className="min-h-[60vh] py-12 animate-in fade-in duration-200">
              {loadingDynamicPage ? (
                <DynamicPageSkeleton />
              ) : activeDynamicPage ? (
                <div>
                  {/* Page Breadcrumbs & Meta header */}
                  <div className="max-w-6xl mx-auto px-4 sm:px-6 mb-8">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-500 pb-4 border-b border-neutral-200/60">
                      <div className="flex items-center gap-2">
                        <button onClick={() => navigateTo('home')} className="hover:text-neutral-950 cursor-pointer font-medium">หน้าแรก</button>
                        <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                        <span className="text-neutral-900 font-medium">{activeDynamicPage.title}</span>
                      </div>
                    </div>
                  </div>

                  {/* Render Gutenberg Blocks if available */}
                  {activeDynamicPage.layout_type === 'blocks' && activeDynamicPage.layout_data ? (
                    <BlockRenderer
                      blocks={activeDynamicPage.layout_data}
                      pageId={activeDynamicPage.id}
                      siteSettings={siteSettings}
                      onPageUpdated={() => loadDynamicPage(activeDynamicPage.slug)}
                    />
                  ) : (
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 bg-white rounded-3xl border border-neutral-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                      <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-950 mb-6 pb-4 border-b border-neutral-100">
                        {activeDynamicPage.title}
                      </h1>
                      <div className="prose prose-neutral max-w-none text-neutral-600 whitespace-pre-line leading-relaxed text-sm sm:text-base font-normal">
                        {activeDynamicPage.content}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="max-w-xl mx-auto px-4 py-20 text-center bg-white rounded-3xl border border-neutral-200/80 shadow-xs my-10">
                  <FileText className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-neutral-900 mb-2">ไม่พบหน้าที่คุณต้องการ</h3>
                  <p className="text-xs text-neutral-500 mb-6">หน้าเพจนี้อาจยังไม่ได้รับการเผยแพร่ หรือถูกย้ายไปแล้ว</p>
                  <button 
                    onClick={() => navigateTo('home')}
                    className="px-6 py-2.5 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium transition cursor-pointer"
                  >
                    กลับสู่หน้าแรก
                  </button>
                </div>
              )}
            </div>
          )}

        </main>

      {/* 6. Post Reader Modal (Adaptive: Full-width Bottom Sheet on Mobile, Centered Modal on Desktop) */}
      {(readingPost || loadingPost) && (
        <div 
          className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex overflow-y-auto ${
            isMobile && !isForcedDesktop
              ? 'items-end justify-center p-0'
              : 'items-center justify-center p-3 sm:p-6 md:p-8'
          }`}
          onClick={handleClosePost}
        >
          <div 
            className={`bg-white shadow-2xl border border-neutral-200 relative animate-in fade-in duration-200 overflow-y-auto ${
              isMobile && !isForcedDesktop
                ? 'w-full rounded-t-3xl rounded-b-none max-h-[92vh] pb-8'
                : 'rounded-3xl max-w-2xl md:max-w-3xl w-full max-h-[90vh] my-auto'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Sheet Drag Indicator */}
            {isMobile && !isForcedDesktop && (
              <div className="sticky top-0 bg-white/95 backdrop-blur-md pt-3 pb-2 z-20 flex justify-center border-b border-neutral-100">
                <div className="w-12 h-1.5 rounded-full bg-neutral-300" />
              </div>
            )}

            <button 
              onClick={handleClosePost}
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-neutral-900/70 hover:bg-neutral-900 text-white flex items-center justify-center backdrop-blur-sm shadow-md transition cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            {loadingPost && (!readingPost || !readingPost.content) ? (
              <PostDetailSkeleton />
            ) : readingPost ? (
              <>
                {readingPost.image_url && (
                  <div className="relative w-full max-h-[440px] sm:max-h-[540px] overflow-hidden bg-neutral-100 flex items-center justify-center">
                    <img
                      src={readingPost.image_url}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-35 pointer-events-none select-none"
                    />
                    <OptimizedImage 
                      src={readingPost.image_url} 
                      alt={readingPost.title} 
                      width={1200}
                      quality={85}
                      priority={true}
                      responsive={true}
                      className="relative z-10 w-full max-h-[440px] sm:max-h-[540px] object-contain"
                    />
                  </div>
                )}

                <div className="p-6 sm:p-10 md:p-12 space-y-6 sm:space-y-8">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      <span className="text-neutral-900 font-semibold bg-neutral-100 px-3 py-1 rounded-full border border-neutral-200/60">
                        {readingPost.category}
                      </span>
                      <span>•</span>
                      <span>{formatThaiDate(readingPost.created_at)}</span>
                      <span>•</span>
                      <span>ผู้เขียน: {readingPost.author || siteSettings?.school_name || 'งานประชาสัมพันธ์'}</span>
                    </div>

                    <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-neutral-950 leading-snug tracking-tight">
                      {readingPost.title}
                    </h3>
                  </div>

                  {readingPost.summary && (
                    <div className="p-5 sm:p-6 rounded-2xl bg-neutral-50 border-l-4 border-amber-500 text-neutral-800 text-sm sm:text-base leading-relaxed">
                      {readingPost.summary}
                    </div>
                  )}

                  {readingPost.layout_type === 'blocks' && readingPost.layout_data ? (
                    <BlockRenderer
                      blocks={readingPost.layout_data}
                      siteSettings={siteSettings}
                    />
                  ) : (
                    <PostContent content={readingPost.content} />
                  )}

                  <div className="pt-6 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-neutral-400">
                    <span>ยอดเข้าชม {readingPost.views || 0} ครั้ง</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <PostShareButtons post={readingPost} />
                      <button 
                        onClick={handleClosePost}
                        className="px-6 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-full font-medium transition cursor-pointer text-xs sm:text-sm"
                      >
                        ปิด (ESC)
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* 7. Footer (Dynamic Theme Gradient with Colorful Top Accent) */}
      <footer className={`relative bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 py-14 px-4 sm:px-6 text-emerald-50/80 text-xs mt-auto ${isMobile && !isForcedDesktop ? 'pb-24' : ''}`}>
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-400 via-sky-400 to-amber-400" />
        <div className={`max-w-6xl mx-auto space-y-10 ${isForcedDesktop ? 'w-[1200px] min-w-[1200px]' : ''}`}>
          
          <div className="flex flex-col sm:flex-row items-start justify-between gap-8">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white p-1 flex items-center justify-center shrink-0 shadow-md overflow-hidden">
                <img 
                  src={siteSettings?.logo_url || '/images/placeholder-logo.svg'} 
                  alt={siteSettings?.school_name || 'School CMS'} 
                  className="w-full h-full object-contain" 
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = '/images/placeholder-logo.svg';
                  }}
                />
              </div>
              <div>
                <p className="text-white font-bold text-base">
                  {siteSettings?.school_name || 'School CMS'}
                </p>
                {siteSettings?.school_subtitle && (
                  <p className="text-emerald-200 text-xs mt-0.5">
                    {siteSettings.school_subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-emerald-50/80 font-medium">
              <button onClick={() => navigateTo('home')} className="hover:text-[#34D399] transition cursor-pointer">หน้าแรก</button>
              <button onClick={() => navigateTo('/page/history')} className="hover:text-[#34D399] transition cursor-pointer">ประวัติและวิสัยทัศน์</button>
              <button onClick={() => navigateTo('/page/basic-info')} className="hover:text-[#34D399] transition cursor-pointer">ข้อมูลพื้นฐาน</button>
              <button onClick={() => navigateTo('/page/personnel')} className="hover:text-[#34D399] transition cursor-pointer">โครงสร้างและบุคลากร</button>
              <button onClick={() => navigateTo('eservice')} className="hover:text-[#34D399] transition cursor-pointer">ระบบ E-Service</button>
              <button onClick={() => navigateTo('news')} className="hover:text-[#34D399] transition cursor-pointer">บทความ & ข่าวสาร</button>
              <button onClick={() => navigateTo('contact')} className="hover:text-[#34D399] transition cursor-pointer">ติดต่อเรา</button>
              <button 
                onClick={() => navigateTo('admin')} 
                className="hover:text-[#34D399] text-emerald-400 font-semibold transition cursor-pointer flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-900/60 border border-emerald-700/50"
              >
                <Lock className="w-3 h-3" />
                <span>{isAdminLoggedIn ? 'ระบบหลังบ้าน (Admin)' : 'เข้าสู่ระบบแอดมิน'}</span>
              </button>
            </div>
          </div>

          {/* Footer Plugin Slot (Visitor Counter) */}
          <div className="flex justify-center sm:justify-start">
            <PluginHost extensions={publicExtensions} slot="footer" />
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-emerald-50/50 gap-4 text-xs">
            <p>
              Copyright © {new Date().getFullYear()} {siteSettings?.school_name || 'School CMS'}
              {siteSettings?.school_short_name ? ` (${siteSettings.school_short_name})` : ''}
            </p>
            <div className="flex items-center gap-4">
              <span>Powered by School CMS</span>
              {siteSettings?.school_website && (
                <>
                  <span>•</span>
                  <a
                    href={siteSettings.school_website.startsWith('http') ? siteSettings.school_website : `https://${siteSettings.school_website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-300 hover:underline font-medium"
                  >
                    {siteSettings.school_website.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                  </a>
                </>
              )}
            </div>
          </div>

        </div>
      </footer>

      {/* Admin Login Modal (Triggered anywhere via showAdminLoginModal) */}
      {showAdminLoginModal && (
        <AdminLogin
          onClose={() => setShowAdminLoginModal(false)}
          onLoginSuccess={handleAdminLoginSuccess}
          schoolInfo={siteSettings}
        />
      )}

      {/* Adaptive Mobile Bottom Navigation Bar (Thumb Zone) */}
      <AdaptiveBottomNav
        menuItems={menuItems}
        currentPage={currentPage}
        activeDynamicPage={activeDynamicPage}
        onNavigate={navigateTo}
        isAdminLoggedIn={isAdminLoggedIn}
        newsCount={posts?.length || 0}
      />

      {/* macOS-Style Floating Dock (Desktop) */}
      {!isForcedMobile && (
        <FloatingDock
          currentPage={currentPage}
          onNavigate={navigateTo}
          onOpenSearch={() => setShowCommandPalette(true)}
        />
      )}

      {/* Instant Omnisearch Command Palette (Ctrl+K / Cmd+K) */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        schoolName={siteSettings?.school_name || 'สถานศึกษา'}
        posts={posts}
        eServices={eServices}
        teachers={teachers}
        menuItems={visibleMenuItems}
        onOpenPost={handleOpenPost}
        onNavigate={navigateTo}
      />

      {/* Global Plugin Slot (Popup Banner, Corner Ribbon, Floating Chat) */}
      <PluginHost
        extensions={publicExtensions}
        slot="global"
        isHome={currentPage === 'home'}
        isAdmin={currentPage === 'admin'}
      />

    </div>
  );

  if (isForcedMobile) {
    return (
      <div className="min-h-screen bg-slate-900/10 py-6 px-3 flex flex-col items-center justify-start overflow-y-auto selection:bg-emerald-100 selection:text-emerald-800">
        {/* Mobile Viewport Simulation Top Bar */}
        <div className="w-full max-w-[430px] mb-3 bg-emerald-950 text-emerald-100 text-xs py-2 px-4 rounded-2xl flex items-center justify-between shadow-md border border-emerald-800/80">
          <div className="flex items-center gap-2">
            <span>📱</span>
            <span className="font-semibold">จำลอง "มุมมองมือถือ (Mobile View)"</span>
          </div>
          <button
            onClick={() => setMode('auto')}
            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold transition cursor-pointer border border-emerald-500/50"
          >
            กลับสู่โหมดอัตโนมัติ
          </button>
        </div>

        <div className="w-full max-w-[430px] min-h-[90vh] bg-[var(--school-cream,#F4F8F5)] text-[#334155] rounded-3xl shadow-2xl border border-slate-300/80 overflow-hidden relative flex flex-col">
          {appContent}
        </div>

        <AdaptiveModeSwitcher />
      </div>
    );
  }

  if (isForcedDesktop) {
    return (
      <div className="min-h-screen bg-slate-900/5 overflow-x-auto selection:bg-emerald-100 selection:text-emerald-800">
        <div className="w-[1200px] min-w-[1200px] mx-auto min-h-screen bg-[var(--school-cream,#F4F8F5)] text-[#334155] flex flex-col shadow-xl">
          {appContent}
        </div>
        <AdaptiveModeSwitcher />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--school-cream,#F4F8F5)] text-[#334155] flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-800">
      {appContent}
      <AdaptiveModeSwitcher />
    </div>
  );
}
