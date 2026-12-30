import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  LayoutDashboard,
  Lock,
  Mail,
  Menu,
  Phone,
  Search,
  X,
} from 'lucide-react';

export default function SiteHeader({
  variant = 'vibrant',
  siteSettings = {},
  visibleMenuItems = [],
  currentPage = 'home',
  activeDynamicPage = null,
  navigateTo,
  isAdminLoggedIn = false,
  isForcedDesktop = false,
  showMobileNav = false,
  mobileMenuOpen = false,
  setMobileMenuOpen,
  onOpenSearch,
  hideUtilityBar = false,
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (variant !== 'overlay') return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [variant]);

  const isOverlayActive = variant === 'overlay' && currentPage === 'home' && !scrolled && !mobileMenuOpen;
  const stickyTopClass = isAdminLoggedIn ? 'top-[37px]' : 'top-0';
  const desktopInnerWidth = isForcedDesktop ? 'w-[1200px] min-w-[1200px]' : '';

  const schoolName = siteSettings?.school_name || 'School CMS';
  const schoolSubtitle = siteSettings?.school_subtitle_short || siteSettings?.school_subtitle || '';
  const logoUrl = siteSettings?.logo_url || '/images/placeholder-logo.svg';

  const headerShellClass = (() => {
    if (isOverlayActive) {
      return `fixed left-0 right-0 ${stickyTopClass} z-50 bg-gradient-to-b from-slate-950/80 via-slate-950/45 to-transparent border-b border-white/15 transition-all duration-300`;
    }
    if (variant === 'double-bar') {
      return `sticky ${stickyTopClass} z-50 bg-white border-b border-slate-200 shadow-xs transition-all`;
    }
    if (variant === 'single-clean') {
      return `sticky ${stickyTopClass} z-50 bg-white/95 backdrop-blur-sm border-b border-slate-200/90 transition-all`;
    }
    if (variant === 'overlay') {
      return `${currentPage === 'home' ? 'fixed left-0 right-0' : 'sticky'} ${stickyTopClass} z-50 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-xs transition-all duration-300`;
    }
    return `bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] sticky ${stickyTopClass} z-50 transition-all shadow-2xs`;
  })();

  const isItemActive = (item) =>
    currentPage === item.path ||
    (currentPage === 'dynamic_page' && activeDynamicPage?.slug === item.path?.replace(/^\/?page\//, '')) ||
    (item.children &&
      item.children.some(
        (child) =>
          currentPage === child.path ||
          (currentPage === 'dynamic_page' && activeDynamicPage?.slug === child.path?.replace(/^\/?page\//, ''))
      ));

  const navBtnClass = (active) => {
    if (isOverlayActive) {
      return active
        ? 'px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer text-white border-b-2 border-white'
        : 'px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer text-white/90 hover:text-white';
    }
    if (variant === 'single-clean') {
      return active
        ? 'px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer text-emerald-700 border-b-2 border-emerald-600'
        : 'px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer text-slate-600 hover:text-emerald-700 border-b-2 border-transparent';
    }
    if (variant === 'double-bar') {
      return active
        ? 'px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-semibold whitespace-nowrap rounded-md transition-colors flex items-center gap-1 cursor-pointer text-emerald-900 bg-emerald-50 border border-emerald-200/80'
        : 'px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-semibold whitespace-nowrap rounded-md transition-colors flex items-center gap-1 cursor-pointer text-slate-700 hover:text-emerald-800 hover:bg-slate-50';
    }
    return active
      ? 'px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-semibold whitespace-nowrap rounded-xl transition-colors flex items-center gap-1 cursor-pointer text-emerald-800 bg-emerald-50 border border-emerald-200/70'
      : 'px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-semibold whitespace-nowrap rounded-xl transition-colors flex items-center gap-1 cursor-pointer text-[#334155] hover:text-[#059669] hover:bg-emerald-50/70';
  };

  const hasUtilityInfo =
    Boolean(siteSettings?.school_phone) ||
    Boolean(siteSettings?.school_email) ||
    Boolean(siteSettings?.school_office_hours);

  return (
    <header className={headerShellClass}>
      {/* Vibrant top gradient accent strip */}
      {variant === 'vibrant' && (
        <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-400 via-sky-400 to-amber-400" />
      )}

      {/* Double-bar top utility strip for Classic Prestige */}
      {variant === 'double-bar' && !hideUtilityBar && (
        <div className="bg-emerald-900 text-emerald-50/90 text-xs border-b border-emerald-950/30">
          <div className={`max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 h-8 flex items-center justify-between gap-3 ${desktopInnerWidth}`}>
            <div className="flex items-center gap-4 min-w-0 truncate">
              {siteSettings?.school_phone && (
                <a
                  href={`tel:${siteSettings.school_phone}`}
                  className="inline-flex items-center gap-1.5 hover:text-white transition truncate shrink-0"
                >
                  <Phone className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span>{siteSettings.school_phone}</span>
                </a>
              )}
              {siteSettings?.school_email && (
                <a
                  href={`mailto:${siteSettings.school_email}`}
                  className="hidden sm:inline-flex items-center gap-1.5 hover:text-white transition truncate"
                >
                  <Mail className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span>{siteSettings.school_email}</span>
                </a>
              )}
              {!hasUtilityInfo && (
                <span className="truncate">{schoolSubtitle || schoolName}</span>
              )}
            </div>
            <div className="hidden md:flex items-center gap-3 shrink-0 text-emerald-100/80">
              {siteSettings?.school_office_hours && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span>{siteSettings.school_office_hours}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Nav Row */}
      <div
        className={`max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 ${
          variant === 'single-clean' || variant === 'double-bar' ? 'h-16 sm:h-[70px]' : 'h-20'
        } flex items-center justify-between gap-3 lg:gap-4 ${desktopInnerWidth}`}
      >
        {/* Logo & School Name */}
        <div
          className="flex items-center gap-2.5 sm:gap-3 cursor-pointer select-none group shrink-0"
          onClick={() => navigateTo('home')}
        >
          <div
            className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center p-1 shrink-0 overflow-hidden transition ${
              isOverlayActive
                ? 'rounded-sm bg-white/95 border border-white/40 shadow-sm'
                : variant === 'vibrant'
                  ? 'rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50 to-sky-50 border border-emerald-200/80 shadow-xs group-hover:scale-105'
                  : 'rounded-[var(--tpl-radius-btn)] bg-white border border-slate-200/90'
            }`}
          >
            <img
              src={logoUrl}
              alt={`ตราสัญลักษณ์${schoolName}`}
              className="w-full h-full object-contain"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/images/placeholder-logo.svg';
              }}
            />
          </div>
          <div>
            <span
              className={`font-bold text-sm sm:text-base leading-tight tracking-tight transition whitespace-nowrap block ${
                isOverlayActive
                  ? 'text-white drop-shadow-xs'
                  : 'text-[#0F172A] group-hover:text-emerald-600'
              }`}
            >
              {schoolName}
            </span>
            {schoolSubtitle && (
              <p
                className={`text-[11px] font-medium whitespace-nowrap ${
                  isOverlayActive ? 'text-white/80' : 'text-[#64748B]'
                }`}
              >
                {schoolSubtitle}
              </p>
            )}
          </div>
        </div>

        {/* Desktop Navigation Links & Action Button Group */}
        <div className={`${showMobileNav ? 'hidden' : 'flex'} items-center justify-end gap-2 xl:gap-3 min-w-0 flex-1`}>
          <nav className="flex items-center gap-0.5 xl:gap-1 min-w-0">
            {visibleMenuItems.map((item) => {
              const active = isItemActive(item);

              if (item.children && item.children.length > 0) {
                return (
                  <div className="relative group" key={item.id || item.path}>
                    <button
                      onClick={() => navigateTo(item.path)}
                      className={navBtnClass(active)}
                    >
                      <span>{item.title}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition ${
                          isOverlayActive
                            ? 'text-white/80 group-hover:text-white'
                            : 'text-[#64748B] group-hover:text-emerald-600'
                        }`}
                      />
                    </button>
                    {/* Dropdown Menu */}
                    <div className="absolute left-0 top-full pt-2 hidden group-hover:block z-50 min-w-[220px] animate-in fade-in duration-100">
                      <div className="bg-white rounded-[var(--tpl-radius-card)] shadow-xl border border-[#E2E8F0] p-2 space-y-1">
                        {item.children.map((child) => {
                          const childActive =
                            currentPage === child.path ||
                            (currentPage === 'dynamic_page' &&
                              activeDynamicPage?.slug === child.path?.replace(/^\/?page\//, ''));
                          return (
                            <button
                              key={child.id || child.path}
                              onClick={() => navigateTo(child.path)}
                              className={`w-full text-left px-3 py-2 text-xs rounded-[var(--tpl-radius-btn)] flex items-center gap-2 transition cursor-pointer font-semibold ${
                                childActive
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'text-[#334155] hover:bg-emerald-50 hover:text-emerald-800'
                              }`}
                            >
                              <ChevronRight
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  childActive ? 'text-emerald-600' : 'text-[#94A3B8]'
                                }`}
                              />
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
                  className={navBtnClass(active)}
                >
                  {item.title}
                </button>
              );
            })}
          </nav>

          {/* Divider between nav links and utility actions */}
          <div
            className={`h-5 w-px mx-0.5 shrink-0 ${isOverlayActive ? 'bg-white/25' : 'bg-slate-200/90'}`}
            aria-hidden="true"
          />

          {/* Instant Omnisearch Trigger (Ctrl+K) */}
          <button
            type="button"
            onClick={onOpenSearch}
            className={`group h-9 w-9 xl:w-auto xl:px-3 rounded-[var(--tpl-radius-btn)] text-[13px] font-medium transition-all duration-150 cursor-pointer inline-flex items-center justify-center xl:justify-start gap-2 shrink-0 ${
              isOverlayActive
                ? 'bg-white/15 hover:bg-white/25 text-white border border-white/25'
                : 'bg-slate-50 hover:bg-white text-slate-600 hover:text-emerald-700 border border-slate-200/90 hover:border-emerald-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
            }`}
            aria-label="ค้นหาด่วน"
            title="ค้นหาด่วน (Ctrl+K หรือ ⌘K)"
          >
            <Search
              className={`w-4 h-4 transition-colors shrink-0 ${
                isOverlayActive ? 'text-white/90' : 'text-slate-400 group-hover:text-emerald-600'
              }`}
            />
            <span
              className={`hidden xl:inline transition-colors whitespace-nowrap ${
                isOverlayActive ? 'text-white/90' : 'text-slate-400 group-hover:text-slate-600'
              }`}
            >
              ค้นหา
            </span>
            <kbd
              className={`hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold leading-none rounded border ml-1 ${
                isOverlayActive
                  ? 'text-white/80 bg-white/10 border-white/25'
                  : 'text-slate-400 bg-white border-slate-200/90'
              }`}
            >
              ⌘K
            </kbd>
          </button>

          {/* Right Action Button (Login / Admin Portal) */}
          <button
            type="button"
            onClick={() => navigateTo('admin')}
            className={`h-9 px-3.5 rounded-[var(--tpl-radius-btn)] text-[13px] xl:text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer inline-flex items-center gap-1.5 ${
              isOverlayActive
                ? 'bg-white text-slate-900 hover:bg-emerald-50 shadow-sm'
                : isAdminLoggedIn
                  ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-xs hover:shadow-sm'
                  : 'bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 hover:border-emerald-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
            }`}
          >
            {isAdminLoggedIn ? (
              <LayoutDashboard className="w-4 h-4 shrink-0" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{isAdminLoggedIn ? 'ระบบหลังบ้าน' : 'เข้าสู่ระบบ'}</span>
          </button>
        </div>

        {/* Mobile Menu Button */}
        <div className={showMobileNav ? 'block' : 'hidden'}>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`p-2 transition cursor-pointer rounded-xl min-w-[44px] min-h-[44px] flex items-center justify-center ${
              isOverlayActive
                ? 'text-white hover:bg-white/15'
                : 'text-[#0F172A] hover:text-emerald-600 hover:bg-emerald-50/70'
            }`}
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
            const active = isItemActive(item);
            return (
              <div key={item.id || item.path} className="space-y-1">
                <button
                  onClick={() => navigateTo(item.path)}
                  className={`block w-full text-left py-2.5 px-3 rounded-[var(--tpl-radius-btn)] text-sm font-semibold flex items-center justify-between ${
                    active ? 'bg-emerald-50 text-emerald-800' : 'text-[#334155] hover:bg-emerald-50/70'
                  }`}
                >
                  <span>{item.title}</span>
                  {item.children && item.children.length > 0 && <ChevronDown className="w-4 h-4 text-[#64748B]" />}
                </button>
                {item.children && item.children.length > 0 && (
                  <div className="pl-4 space-y-1 border-l-2 border-emerald-500 ml-3 py-1">
                    {item.children.map((child) => {
                      const childActive =
                        currentPage === child.path ||
                        (currentPage === 'dynamic_page' &&
                          activeDynamicPage?.slug === child.path?.replace(/^\/?page\//, ''));
                      return (
                        <button
                          key={child.id || child.path}
                          onClick={() => navigateTo(child.path)}
                          className={`block w-full text-left py-2 px-2.5 text-xs font-semibold rounded-lg transition ${
                            childActive ? 'bg-emerald-50 text-emerald-800' : 'text-[#334155] hover:text-emerald-600'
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

          {/* Mobile Search & Action Buttons */}
          <div className="pt-3 pb-1 border-t border-slate-100 mt-2 space-y-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSearch?.();
              }}
              className="w-full h-11 px-4 rounded-[var(--tpl-radius-btn)] bg-slate-50 hover:bg-white text-slate-600 border border-slate-200 text-sm font-medium transition cursor-pointer flex items-center gap-2.5"
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <span>ค้นหาข่าวสารและเมนู...</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className={`w-full h-11 px-4 rounded-[var(--tpl-radius-btn)] text-sm font-semibold transition cursor-pointer flex items-center justify-center gap-2 ${
                isAdminLoggedIn
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                  : 'bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {isAdminLoggedIn ? (
                <LayoutDashboard className="w-4 h-4 shrink-0" />
              ) : (
                <Lock className="w-4 h-4 shrink-0" />
              )}
              <span>{isAdminLoggedIn ? 'ระบบหลังบ้าน' : 'เข้าสู่ระบบ'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
