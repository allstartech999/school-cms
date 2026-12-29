import React from 'react';
import { ArrowUpRight, Lock, Mail, MapPin, MessageSquareHeart, Phone } from 'lucide-react';
import PluginHost from '../plugins/PluginHost';

export default function SiteFooter({
  variant = 'vibrant',
  siteSettings = {},
  visibleMenuItems = [],
  publicExtensions = [],
  navigateTo,
  isAdminLoggedIn = false,
  isForcedDesktop = false,
}) {
  const flatMenuItems = visibleMenuItems.flatMap((item) => {
    const entries = [item];
    if (Array.isArray(item.children)) {
      entries.push(...item.children.filter((c) => c && c.show_in_menu !== false));
    }
    return entries;
  });

  const desktopInnerWidth = isForcedDesktop ? 'w-[1200px] min-w-[1200px]' : '';
  const schoolName = siteSettings?.school_name || 'School CMS';
  const logoUrl = siteSettings?.logo_url || '/images/placeholder-logo.svg';
  const websiteHref = siteSettings?.school_website
    ? siteSettings.school_website.startsWith('http')
      ? siteSettings.school_website
      : `https://${siteSettings.school_website}`
    : '';
  const websiteLabel = siteSettings?.school_website
    ? siteSettings.school_website.replace(/^https?:\/\//i, '').replace(/\/$/, '')
    : '';

  const openFeedback = () => window.KrufameFeedback?.open?.();

  if (variant === 'minimal-light') {
    return (
      <footer className="bg-slate-50 border-t border-slate-200 pt-12 pb-24 sm:pb-28 px-4 sm:px-6 text-slate-600 text-xs mt-auto">
        <div className={`max-w-6xl mx-auto space-y-8 ${desktopInnerWidth}`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={logoUrl}
                  alt={schoolName}
                  className="w-9 h-9 object-contain shrink-0"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = '/images/placeholder-logo.svg';
                  }}
                />
                <div>
                  <p className="font-bold text-slate-900 text-sm leading-snug">{schoolName}</p>
                  {siteSettings?.school_subtitle && (
                    <p className="text-slate-500 text-xs mt-0.5">{siteSettings.school_subtitle}</p>
                  )}
                </div>
              </div>
              {siteSettings?.school_address && (
                <p className="text-slate-500 leading-relaxed">{siteSettings.school_address}</p>
              )}
            </div>

            <div className="space-y-2.5">
              <p className="font-bold text-slate-900 text-xs tracking-wide">เมนูหลัก</p>
              <nav className="grid grid-cols-2 gap-x-4 gap-y-2">
                {flatMenuItems.slice(0, 8).map((item) => (
                  <button
                    key={item.id || item.path}
                    type="button"
                    onClick={() => navigateTo(item.path || item.id)}
                    className="text-left hover:text-emerald-700 transition cursor-pointer truncate"
                  >
                    {item.title}
                  </button>
                ))}
              </nav>
            </div>

            <div className="space-y-2.5">
              <p className="font-bold text-slate-900 text-xs tracking-wide">ติดต่อและระบบ</p>
              <div className="space-y-1.5 text-slate-500">
                {siteSettings?.school_phone && <p>โทร: {siteSettings.school_phone}</p>}
                {siteSettings?.school_email && <p>อีเมล: {siteSettings.school_email}</p>}
                {siteSettings?.school_office_hours && <p>{siteSettings.school_office_hours}</p>}
              </div>
            </div>
          </div>

          <div className="w-full">
            <PluginHost extensions={publicExtensions} slot="footer" />
          </div>

          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500">
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} {schoolName}
              {siteSettings?.school_short_name ? ` (${siteSettings.school_short_name})` : ''}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-krfb-open=""
                onClick={openFeedback}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--tpl-radius-btn)] border border-slate-300 bg-white hover:border-emerald-500 hover:text-emerald-700 text-slate-700 transition cursor-pointer"
              >
                <MessageSquareHeart className="w-3.5 h-3.5" />
                <span>ข้อเสนอแนะ</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--tpl-radius-btn)] border border-slate-300 bg-white hover:border-emerald-500 hover:text-emerald-700 text-slate-700 font-medium transition cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>{isAdminLoggedIn ? 'ระบบหลังบ้าน (Admin)' : 'เข้าสู่ระบบแอดมิน'}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  if (variant === 'formal-4col') {
    return (
      <footer className="bg-slate-900 text-slate-200 pt-14 pb-24 sm:pb-28 px-4 sm:px-6 text-xs mt-auto border-t-4 border-emerald-600">
        <div className={`max-w-6xl mx-auto space-y-8 ${desktopInnerWidth}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-white p-1 shrink-0 overflow-hidden">
                  <img
                    src={logoUrl}
                    alt={schoolName}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/images/placeholder-logo.svg';
                    }}
                  />
                </div>
                <div>
                  <p className="text-white font-bold text-sm leading-snug">{schoolName}</p>
                  {siteSettings?.school_subtitle && (
                    <p className="text-slate-400 text-[11px] mt-0.5">{siteSettings.school_subtitle}</p>
                  )}
                </div>
              </div>
              {siteSettings?.school_motto && (
                <p className="text-slate-400 text-xs leading-relaxed">“{siteSettings.school_motto}”</p>
              )}
            </div>

            <div className="space-y-2.5">
              <p className="text-white font-bold text-xs pb-1.5 border-b border-slate-700">ลิงก์สำคัญ</p>
              <nav className="flex flex-col gap-2 text-slate-300">
                {flatMenuItems.slice(0, 6).map((item) => (
                  <button
                    key={item.id || item.path}
                    type="button"
                    onClick={() => navigateTo(item.path || item.id)}
                    className="text-left hover:text-emerald-400 transition cursor-pointer"
                  >
                    {item.title}
                  </button>
                ))}
              </nav>
            </div>

            <div className="space-y-2.5">
              <p className="text-white font-bold text-xs pb-1.5 border-b border-slate-700">ข้อมูลติดต่อ</p>
              <div className="space-y-2 text-slate-300">
                {siteSettings?.school_address && (
                  <p className="flex items-start gap-2 leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{siteSettings.school_address}</span>
                  </p>
                )}
                {siteSettings?.school_phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{siteSettings.school_phone}</span>
                  </p>
                )}
                {siteSettings?.school_email && (
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="break-all">{siteSettings.school_email}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-white font-bold text-xs pb-1.5 border-b border-slate-700">บริการและระบบ</p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo('eservice')}
                  className="text-left text-slate-300 hover:text-emerald-400 transition cursor-pointer"
                >
                  ระบบบริการออนไลน์ (E-Service)
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('news')}
                  className="text-left text-slate-300 hover:text-emerald-400 transition cursor-pointer"
                >
                  ข่าวสารและประกาศทั้งหมด
                </button>
                <button
                  type="button"
                  data-krfb-open=""
                  onClick={openFeedback}
                  className="text-left text-slate-300 hover:text-emerald-400 transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <MessageSquareHeart className="w-3.5 h-3.5" />
                  <span>ส่งข้อเสนอแนะ</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('admin')}
                  className="text-left text-emerald-400 hover:text-emerald-300 font-semibold transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Lock className="w-3 h-3" />
                  <span>{isAdminLoggedIn ? 'ระบบหลังบ้าน (Admin)' : 'เข้าสู่ระบบแอดมิน'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="w-full">
            <PluginHost extensions={publicExtensions} slot="footer" />
          </div>

          <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-slate-400 gap-3">
            <p className="text-center sm:text-left">
              Copyright © {new Date().getFullYear()} {schoolName}
              {siteSettings?.school_short_name ? ` (${siteSettings.school_short_name})` : ''}
            </p>
            <div className="flex items-center gap-3">
              <span>Powered by School CMS</span>
              {websiteHref && (
                <>
                  <span>•</span>
                  <a href={websiteHref} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">
                    {websiteLabel}
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </footer>
    );
  }

  if (variant === 'editorial-dark') {
    return (
      <footer className="bg-stone-950 text-stone-300 pt-16 pb-24 sm:pb-28 px-4 sm:px-6 text-xs mt-auto">
        <div className={`max-w-6xl mx-auto space-y-10 ${desktopInnerWidth}`}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-white/10">
            <div className="space-y-4 max-w-lg">
              <div className="flex items-center gap-3">
                <img
                  src={logoUrl}
                  alt={schoolName}
                  className="w-10 h-10 object-contain bg-white p-1 shrink-0"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = '/images/placeholder-logo.svg';
                  }}
                />
                <p className="text-white font-bold text-lg tracking-tight">{schoolName}</p>
              </div>
              {(siteSettings?.school_vision || siteSettings?.school_subtitle) && (
                <p className="text-stone-400 text-sm leading-relaxed">
                  {siteSettings?.school_vision || siteSettings?.school_subtitle}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="px-5 py-2.5 bg-white text-stone-950 hover:bg-emerald-50 font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>ติดต่อ / เยี่ยมชมโรงเรียน</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('eservice')}
                className="px-5 py-2.5 border border-white/25 text-white hover:border-white font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>E-Service</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-stone-300 font-medium">
            {flatMenuItems.map((item) => (
              <button
                key={item.id || item.path}
                type="button"
                onClick={() => navigateTo(item.path || item.id)}
                className="hover:text-white transition cursor-pointer whitespace-nowrap"
              >
                {item.title}
              </button>
            ))}
          </div>

          <div className="w-full">
            <PluginHost extensions={publicExtensions} slot="footer" />
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-stone-500 gap-4">
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} {schoolName}
              {siteSettings?.school_short_name ? ` (${siteSettings.school_short_name})` : ''}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                data-krfb-open=""
                onClick={openFeedback}
                className="hover:text-white text-stone-300 transition cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 border border-white/15"
              >
                <MessageSquareHeart className="w-3.5 h-3.5" />
                <span>ข้อเสนอแนะ</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="hover:text-white text-emerald-400 font-semibold transition cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 border border-emerald-500/30"
              >
                <Lock className="w-3 h-3" />
                <span>{isAdminLoggedIn ? 'ระบบหลังบ้าน (Admin)' : 'เข้าสู่ระบบแอดมิน'}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  // Default: vibrant (modern-glass)
  return (
    <footer className="relative bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 pt-12 pb-24 sm:pb-28 px-4 sm:px-6 text-emerald-50/80 text-xs mt-auto">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-400 via-sky-400 to-amber-400" />
      <div className={`max-w-6xl mx-auto space-y-8 ${desktopInnerWidth}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-3.5 min-w-0 max-w-md">
            <div className="w-11 h-11 rounded-2xl bg-white p-1 flex items-center justify-center shrink-0 shadow-md overflow-hidden">
              <img
                src={logoUrl}
                alt={schoolName}
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/images/placeholder-logo.svg';
                }}
              />
            </div>
            <div className="min-w-0">
              <p className="text-white font-bold text-base leading-snug">{schoolName}</p>
              {siteSettings?.school_subtitle && (
                <p className="text-emerald-200 text-xs mt-0.5 leading-relaxed text-balance">
                  {siteSettings.school_subtitle}
                </p>
              )}
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-emerald-50/85 font-medium lg:justify-end">
            {flatMenuItems.map((item) => (
              <button
                key={item.id || item.path}
                type="button"
                onClick={() => navigateTo(item.path || item.id)}
                className="hover:text-[#34D399] transition cursor-pointer whitespace-nowrap"
              >
                {item.title}
              </button>
            ))}
          </nav>
        </div>

        {/* Footer Plugin Slot (Visitor Counter) */}
        <div className="w-full">
          <PluginHost extensions={publicExtensions} slot="footer" />
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-emerald-50/60 gap-4 text-xs">
          <p className="text-center sm:text-left">
            Copyright © {new Date().getFullYear()} {schoolName}
            {siteSettings?.school_short_name ? ` (${siteSettings.school_short_name})` : ''}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              data-krfb-open=""
              onClick={openFeedback}
              className="hover:text-[#34D399] text-emerald-100 font-medium transition cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15"
            >
              <MessageSquareHeart className="w-3.5 h-3.5" />
              <span>ข้อเสนอแนะ</span>
            </button>
            <button
              onClick={() => navigateTo('admin')}
              className="hover:text-[#34D399] text-emerald-300 font-semibold transition cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-900/60 border border-emerald-700/50"
            >
              <Lock className="w-3 h-3" />
              <span>{isAdminLoggedIn ? 'ระบบหลังบ้าน (Admin)' : 'เข้าสู่ระบบแอดมิน'}</span>
            </button>
            <span>•</span>
            <span>Powered by School CMS</span>
            {websiteHref && (
              <>
                <span>•</span>
                <a
                  href={websiteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-300 hover:underline font-medium"
                >
                  {websiteLabel}
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
