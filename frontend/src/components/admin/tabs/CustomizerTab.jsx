import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Ban,
  Check,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import AdminImagePickerField from '../AdminImagePickerField';
import IconPicker from '../ui/IconPicker';
import IntroAnimation, { INTRO_ANIMATION_STYLES, normalizeIntroAnimation } from '../../home/IntroAnimation';

const HERO_LAYOUTS = [
  {
    id: 'glass',
    title: 'การ์ดกระจกกลางจอ',
    desc: 'คลาสสิก มีการ์ดตรงกลางพร้อมป้ายลอยรอบข้าง',
  },
  {
    id: 'split',
    title: 'แบ่งซ้ายขวา',
    desc: 'ข้อความด้านซ้าย คู่กับรูปเด่นด้านขวา',
  },
  {
    id: 'slider',
    title: 'สไลด์ภาพเต็มจอ',
    desc: 'สลับแสดงหลายภาพและประกาศอัตโนมัติ',
  },
  {
    id: 'bento',
    title: 'การ์ดไฮไลท์แบบกริด',
    desc: 'ภาพหลักขนาดใหญ่คู่กับข่าวเด่น 2 การ์ดด้านข้าง',
  },
  {
    id: 'minimal',
    title: 'มินิมอลภาพเต็ม',
    desc: 'เน้นภาพบรรยากาศโรงเรียนเต็มพื้นที่ อ่านสบายตา',
  },
];

function HeroLayoutPreview({ layoutId, active }) {
  const bg = active ? 'bg-emerald-700' : 'bg-slate-600';
  const accent = active ? 'bg-emerald-300' : 'bg-slate-300';
  const bar = active ? 'bg-white' : 'bg-white/90';

  if (layoutId === 'split') {
    return (
      <div className={`w-full aspect-[16/9] rounded-lg ${bg} p-2 flex items-center gap-1.5 overflow-hidden`}>
        <div className="flex-1 space-y-1">
          <div className={`h-1 w-6 rounded-full ${accent}`} />
          <div className={`h-1.5 w-10 rounded-full ${bar}`} />
          <div className="h-1 w-8 rounded-full bg-white/50" />
          <div className="flex gap-1 pt-0.5">
            <div className={`h-2 w-5 rounded-full ${bar}`} />
            <div className="h-2 w-4 rounded-full bg-white/30" />
          </div>
        </div>
        <div className="w-[46%] h-full rounded-md bg-white/25 border border-white/30" />
      </div>
    );
  }

  if (layoutId === 'slider') {
    return (
      <div className={`relative w-full aspect-[16/9] rounded-lg ${bg} p-2 flex flex-col justify-end overflow-hidden`}>
        <div className="absolute left-1 top-1/2 -translate-y-1/2 w-1.5 h-3 rounded-full bg-white/40" />
        <div className="absolute right-1 top-1/2 -translate-y-1/2 w-1.5 h-3 rounded-full bg-white/40" />
        <div className="space-y-1 pl-1">
          <div className={`h-1.5 w-12 rounded-full ${bar}`} />
          <div className="h-1 w-8 rounded-full bg-white/50" />
        </div>
        <div className="flex items-center gap-1 mt-1.5 pl-1">
          <div className={`h-1 w-4 rounded-full ${bar}`} />
          <div className="h-1 w-1 rounded-full bg-white/45" />
          <div className="h-1 w-1 rounded-full bg-white/45" />
        </div>
      </div>
    );
  }

  if (layoutId === 'bento') {
    return (
      <div className={`w-full aspect-[16/9] rounded-lg ${bg} p-1.5 grid grid-cols-3 gap-1 overflow-hidden`}>
        <div className="col-span-2 rounded-md bg-white/20 p-1.5 flex flex-col justify-end gap-1">
          <div className={`h-1.5 w-9 rounded-full ${bar}`} />
          <div className="h-1 w-6 rounded-full bg-white/50" />
        </div>
        <div className="col-span-1 flex flex-col gap-1">
          <div className="flex-1 rounded-md bg-white/25 p-1 flex items-end">
            <div className={`h-1 w-5 rounded-full ${accent}`} />
          </div>
          <div className="flex-1 rounded-md bg-white/25 p-1 flex items-end">
            <div className={`h-1 w-4 rounded-full ${accent}`} />
          </div>
        </div>
      </div>
    );
  }

  if (layoutId === 'minimal') {
    return (
      <div className={`relative w-full aspect-[16/9] rounded-lg ${bg} p-2 flex flex-col justify-center overflow-hidden`}>
        <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-transparent" />
        <div className="relative space-y-1 max-w-[65%]">
          <div className={`h-0.5 w-4 rounded-full ${accent}`} />
          <div className={`h-2 w-12 rounded-full ${bar}`} />
          <div className="h-1 w-9 rounded-full bg-white/55" />
          <div className={`h-2 w-6 rounded-full ${accent} mt-1`} />
        </div>
      </div>
    );
  }

  // Default: glass
  return (
    <div className={`relative w-full aspect-[16/9] rounded-lg ${bg} flex items-center justify-center p-2 overflow-hidden`}>
      <div className={`absolute left-1.5 top-2 h-1.5 w-3 rounded-sm ${accent} opacity-70`} />
      <div className={`absolute right-1.5 bottom-2 h-1.5 w-3 rounded-sm ${accent} opacity-70`} />
      <div className="w-[62%] rounded-md bg-white/90 px-2 py-2 flex flex-col items-center gap-1 shadow-sm">
        <div className={`h-1.5 w-10 rounded-full ${active ? 'bg-emerald-700' : 'bg-slate-600'}`} />
        <div className="h-1 w-8 rounded-full bg-slate-300" />
        <div className="flex gap-1 pt-0.5">
          <div className={`h-1.5 w-4 rounded-full ${active ? 'bg-emerald-600' : 'bg-slate-500'}`} />
          <div className="h-1.5 w-4 rounded-full bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export default function CustomizerTab({
  homepageConfig,
  setHomepageConfigState,
  siteSettings,
  pages = [],
  savingHomepage,
  handleSaveHomepageConfig,
  isDirty = false,
  onReset,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
}) {
  const [previewIntroVariant, setPreviewIntroVariant] = useState(null);
  const [previewIntroRunId, setPreviewIntroRunId] = useState(0);

  const openIntroPreview = (variantId) => {
    setPreviewIntroVariant(variantId);
    setPreviewIntroRunId((n) => n + 1);
  };
  const quickLinkOptions = [
    { label: 'เลือกปลายทางด่วน...', value: '' },
    { label: 'บริการออนไลน์ (E-Service)', value: 'eservice' },
    { label: 'ข่าวสารและกิจกรรม', value: 'news' },
    { label: 'เลื่อนไปที่โซนข่าวสารหน้าแรก', value: '#news-section' },
    { label: 'เลื่อนไปที่โซนเอกสาร/ประกาศ', value: '#docs-section' },
    { label: 'หน้าติดต่อเรา', value: 'contact' },
    ...pages
      .filter((pg) => pg && pg.slug)
      .map((pg) => ({
        label: `หน้าเพจ: ${pg.title || pg.slug}`,
        value: `/pages/${pg.slug}`,
      })),
  ];

  const hero = homepageConfig?.hero || {};
  const activeLayout = hero.layout || 'glass';
  const slides = Array.isArray(hero.slides) ? hero.slides : [];

  const updateHero = (patch) => {
    setHomepageConfigState({
      ...homepageConfig,
      hero: { ...hero, ...patch },
    });
  };

  const addSlide = () => {
    const next = [
      ...slides,
      {
        image_url: '',
        badge: '',
        heading: '',
        subheading: '',
        cta_text: 'อ่านรายละเอียด',
        cta_url: '#news-section',
      },
    ];
    updateHero({ slides: next });
  };

  const updateSlide = (idx, patch) => {
    const next = slides.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    updateHero({ slides: next });
  };

  const removeSlide = (idx) => {
    const next = slides.filter((_, i) => i !== idx);
    updateHero({ slides: next });
  };

  const moveSlide = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    updateHero({ slides: next });
  };

  const showChipsOption = activeLayout === 'glass' || activeLayout === 'split' || activeLayout === 'minimal';
  const showSlidesOption = activeLayout === 'slider' || activeLayout === 'bento';

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs max-w-3xl w-full">
      <p className="text-sm text-neutral-500 mb-5">
        เลือกรูปแบบส่วนฮีโร่เซกชั่น แก้ไขข้อความ รูปภาพ ปุ่มทางลัด และเปิด/ปิดส่วนประกอบต่างๆ ของหน้าแรก
      </p>

      {homepageConfig ? (
        <form onSubmit={handleSaveHomepageConfig} className="space-y-4 sm:space-y-5 text-sm">
          {/* Hero Settings */}
          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-4">
            <div>
              <h4 className="font-bold text-neutral-900 text-sm">ส่วนฮีโร่เซกชั่น / แบนเนอร์หน้าแรก</h4>
              <p className="text-xs text-neutral-500 mt-0.5">เลือกรูปแบบการแสดงผลที่เหมาะกับภาพและข่าวของโรงเรียน</p>
            </div>

            {/* Visual Layout Picker */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {HERO_LAYOUTS.map((item) => {
                const isSelected = activeLayout === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateHero({ layout: item.id })}
                    className={`relative p-2 rounded-xl border text-left transition cursor-pointer flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'bg-white border-neutral-200 hover:border-emerald-300'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <HeroLayoutPreview layoutId={item.id} active={isSelected} />
                    <div>
                      <div className={`text-xs font-bold leading-tight ${isSelected ? 'text-emerald-900' : 'text-neutral-800'}`}>
                        {item.title}
                      </div>
                      <div className="text-[11px] text-neutral-500 leading-snug mt-0.5 hidden sm:block">
                        {item.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Main Hero Image */}
            <div className="pt-3 border-t border-neutral-200/70 space-y-3">
              <AdminImagePickerField
                label={activeLayout === 'split' ? 'รูปภาพเด่นด้านขวา' : 'รูปภาพพื้นหลังหลัก'}
                value={hero.image_url || ''}
                onChange={(url) => updateHero({ image_url: url })}
                placeholder="/images/placeholder-news.svg"
                token={token}
                mediaList={mediaList}
                onMediaUploaded={onMediaUploaded}
                showNotification={showNotification}
                previewShape="banner"
              />

              {activeLayout !== 'split' && (() => {
                const overlayPct =
                  hero.overlay_opacity !== undefined && hero.overlay_opacity !== null && hero.overlay_opacity !== ''
                    ? Math.min(100, Math.max(0, Number(hero.overlay_opacity)))
                    : 70;
                return (
                  <div className="p-3.5 rounded-xl bg-white border border-neutral-200/80 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="hero-overlay-opacity" className="text-sm font-semibold text-neutral-700">
                        ความเข้มสีทับรูปพื้นหลัง
                      </label>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold tabular-nums border border-emerald-200/70">
                        {overlayPct}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        id="hero-overlay-opacity"
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={overlayPct}
                        onChange={(e) => updateHero({ overlay_opacity: Number(e.target.value) })}
                        className="flex-1 accent-emerald-600 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => updateHero({ overlay_opacity: 70 })}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium text-neutral-600 hover:text-emerald-700 hover:bg-emerald-50 border border-neutral-200 transition cursor-pointer"
                      >
                        ค่าเริ่มต้น
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-xs text-neutral-500">
                      <span>0% เห็นรูปชัดเจนเต็มที่</span>
                      <span>100% สีเขียวทึบเต็มที่</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Main Hero Text */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="hero-badge" className="block font-semibold text-neutral-700">
                    ข้อความป้ายสั้นๆ ด้านบนหัวข้อ
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-neutral-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hero.show_badge !== false}
                      onChange={(e) => updateHero({ show_badge: e.target.checked })}
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span>แสดงป้ายนี้</span>
                  </label>
                </div>
                <input
                  id="hero-badge"
                  type="text"
                  value={hero.badge || ''}
                  onChange={(e) => updateHero({ badge: e.target.value })}
                  placeholder="เช่น ยินดีต้อนรับสู่เว็บไซต์สถานศึกษา"
                  className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </div>

              <div>
                <label htmlFor="hero-heading" className="block font-semibold text-neutral-700 mb-1">
                  หัวข้อหลัก
                </label>
                <input
                  id="hero-heading"
                  type="text"
                  value={hero.heading || ''}
                  onChange={(e) => updateHero({ heading: e.target.value })}
                  placeholder={siteSettings?.school_name || 'ชื่อโรงเรียน'}
                  className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </div>

              <div>
                <label htmlFor="hero-subheading" className="block font-semibold text-neutral-700 mb-1">
                  คำขวัญ / คำบรรยายใต้หัวข้อ
                </label>
                <textarea
                  id="hero-subheading"
                  rows="3"
                  value={hero.subheading || ''}
                  onChange={(e) => updateHero({ subheading: e.target.value })}
                  className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </div>
            </div>

            {/* Hero CTA Buttons */}
            <div className="pt-3 border-t border-neutral-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="hero-primary-cta" className="block font-semibold text-neutral-700 mb-1">
                  ข้อความปุ่มหลัก
                </label>
                <input
                  id="hero-primary-cta"
                  type="text"
                  placeholder="เข้าสู่ระบบ E-Service"
                  value={hero.primary_cta || ''}
                  onChange={(e) => updateHero({ primary_cta: e.target.value })}
                  className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </div>
              <div>
                <label htmlFor="hero-primary-url" className="block font-semibold text-neutral-700 mb-1">
                  ลิงก์ปลายทางของปุ่มหลัก
                </label>
                <div className="space-y-1.5">
                  <select
                    aria-label="เลือกปลายทางด่วนสำหรับปุ่มหลัก"
                    value={
                      quickLinkOptions.some((o) => o.value && o.value === hero.primary_url)
                        ? hero.primary_url
                        : ''
                    }
                    onChange={(e) => {
                      if (!e.target.value) return;
                      updateHero({ primary_url: e.target.value });
                    }}
                    className="w-full py-2 px-3 bg-neutral-100 rounded-xl border border-neutral-200 text-xs text-neutral-700 focus:bg-white focus:border-emerald-500 outline-none cursor-pointer"
                  >
                    {quickLinkOptions.map((opt) => (
                      <option key={`p-${opt.value}`} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="hero-primary-url"
                    type="text"
                    placeholder="หรือวางลิงก์เอง เช่น https://..."
                    value={hero.primary_url || ''}
                    onChange={(e) => updateHero({ primary_url: e.target.value })}
                    className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="hero-secondary-cta" className="block font-semibold text-neutral-700 mb-1">
                  ข้อความปุ่มรอง
                </label>
                <input
                  id="hero-secondary-cta"
                  type="text"
                  placeholder="ข่าวและประกาศล่าสุด"
                  value={hero.secondary_cta || ''}
                  onChange={(e) => updateHero({ secondary_cta: e.target.value })}
                  className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </div>
              <div>
                <label htmlFor="hero-secondary-url" className="block font-semibold text-neutral-700 mb-1">
                  ลิงก์ปลายทางของปุ่มรอง
                </label>
                <div className="space-y-1.5">
                  <select
                    aria-label="เลือกปลายทางด่วนสำหรับปุ่มรอง"
                    value={
                      quickLinkOptions.some((o) => o.value && o.value === hero.secondary_url)
                        ? hero.secondary_url
                        : ''
                    }
                    onChange={(e) => {
                      if (!e.target.value) return;
                      updateHero({ secondary_url: e.target.value });
                    }}
                    className="w-full py-2 px-3 bg-neutral-100 rounded-xl border border-neutral-200 text-xs text-neutral-700 focus:bg-white focus:border-emerald-500 outline-none cursor-pointer"
                  >
                    {quickLinkOptions.map((opt) => (
                      <option key={`s-${opt.value}`} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="hero-secondary-url"
                    type="text"
                    placeholder="หรือวางลิงก์เอง เช่น https://..."
                    value={hero.secondary_url || ''}
                    onChange={(e) => updateHero({ secondary_url: e.target.value })}
                    className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Slides Manager (for slider & bento layouts) */}
            {showSlidesOption && (
              <div className="pt-3 border-t border-neutral-200/70 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h5 className="font-bold text-neutral-900 text-sm">
                      {activeLayout === 'slider' ? 'รายการภาพสไลด์' : 'การ์ดไฮไลท์ด้านข้าง'}
                    </h5>
                    <p className="text-xs text-neutral-500">
                      {activeLayout === 'slider'
                        ? 'หากยังไม่ได้เพิ่ม ระบบจะดึงหัวข้อหลักและข่าวล่าสุดที่มีภาพมาแสดงให้อัตโนมัติ'
                        : 'รายการที่ 2 และ 3 จะแสดงเป็นการ์ดด้านขวา หากยังไม่ได้เพิ่มจะดึงจากข่าวล่าสุดอัตโนมัติ'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addSlide}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>เพิ่มรายการ</span>
                  </button>
                </div>

                {activeLayout === 'slider' && (
                  <div className="flex items-center gap-2.5">
                    <label htmlFor="hero-autoplay" className="text-xs font-semibold text-neutral-700">
                      เวลาสลับสไลด์อัตโนมัติ
                    </label>
                    <select
                      id="hero-autoplay"
                      value={hero.autoplay_ms || 5500}
                      onChange={(e) => updateHero({ autoplay_ms: Number(e.target.value) })}
                      className="py-1.5 px-2.5 rounded-lg border border-neutral-200 bg-white text-xs outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value={3500}>3.5 วินาที</option>
                      <option value={5500}>5.5 วินาที (แนะนำ)</option>
                      <option value={8000}>8 วินาที</option>
                      <option value={10000}>10 วินาที</option>
                    </select>
                  </div>
                )}

                {slides.length > 0 && (
                  <div className="space-y-3">
                    {slides.map((slide, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-white border border-neutral-200 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-emerald-800">
                            รายการที่ {idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveSlide(idx, -1)}
                              disabled={idx === 0}
                              aria-label={`เลื่อนรายการที่ ${idx + 1} ขึ้น`}
                              className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSlide(idx, 1)}
                              disabled={idx === slides.length - 1}
                              aria-label={`เลื่อนรายการที่ ${idx + 1} ลง`}
                              className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSlide(idx)}
                              aria-label={`ลบรายการที่ ${idx + 1}`}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <AdminImagePickerField
                          label="รูปภาพ"
                          value={slide.image_url || ''}
                          onChange={(url) => updateSlide(idx, { image_url: url })}
                          placeholder="/images/placeholder-news.svg"
                          token={token}
                          mediaList={mediaList}
                          onMediaUploaded={onMediaUploaded}
                          showNotification={showNotification}
                          previewShape="banner"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="ป้ายสั้นๆ (ไม่บังคับ)"
                            value={slide.badge || ''}
                            onChange={(e) => updateSlide(idx, { badge: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 outline-none"
                          />
                          <input
                            type="text"
                            placeholder="หัวข้อ"
                            value={slide.heading || ''}
                            onChange={(e) => updateSlide(idx, { heading: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 outline-none"
                          />
                          <input
                            type="text"
                            placeholder="คำบรรยายสั้นๆ (ไม่บังคับ)"
                            value={slide.subheading || ''}
                            onChange={(e) => updateSlide(idx, { subheading: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 outline-none sm:col-span-2"
                          />
                          <input
                            type="text"
                            placeholder="ข้อความปุ่ม เช่น อ่านรายละเอียด"
                            value={slide.cta_text || ''}
                            onChange={(e) => updateSlide(idx, { cta_text: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 outline-none"
                          />
                          <input
                            type="text"
                            placeholder="ลิงก์ปลายทาง เช่น /posts/1 หรือ https://..."
                            value={slide.cta_url || ''}
                            onChange={(e) => updateSlide(idx, { cta_url: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Hero Education Effects & Floating Chips */}
            {showChipsOption && (
              <div className="pt-3 border-t border-neutral-200/70 space-y-2.5">
                <label className="flex items-center gap-2.5 cursor-pointer py-0.5">
                  <input
                    type="checkbox"
                    checked={hero.show_edu_effects !== false}
                    onChange={(e) => updateHero({ show_edu_effects: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-neutral-700 font-medium">
                    แสดงลายพื้นหลังสูตรและไอคอนการเรียนรู้ในแบนเนอร์หลัก
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer py-0.5">
                  <input
                    type="checkbox"
                    checked={hero.show_chips !== false}
                    onChange={(e) => updateHero({ show_chips: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-neutral-700 font-medium">
                    {activeLayout === 'glass'
                      ? 'แสดงป้ายข้อความลอยรอบภาพด้านบน'
                      : 'แสดงป้ายจุดเด่นใต้ปุ่มกด'}
                  </span>
                </label>

                {hero.show_chips !== false && (() => {
                  const defaultChips = [
                    { emoji: 'school', label: siteSettings?.school_short_name || 'สถานศึกษาคุณภาพ', color: 'emerald' },
                    { emoji: 'book', label: 'Active Learning', color: 'amber' },
                    { emoji: 'flask', label: 'STEM & นวัตกรรม', color: 'violet' },
                    { emoji: 'laptop', label: 'ห้องเรียนดิจิทัล', color: 'rose' },
                    { emoji: 'grad', label: 'ทักษะศตวรรษที่ 21', color: 'emerald' },
                    { emoji: 'leaf', label: siteSettings?.school_campus_label || 'พื้นที่แห่งการเรียนรู้', color: 'sky' },
                  ];
                  const currentChips = Array.isArray(hero.chips) && hero.chips.length > 0
                    ? hero.chips
                    : defaultChips;
                  const updateChip = (idx, patch) => {
                    const next = Array.from({ length: 6 }, (_, i) => ({
                      ...(currentChips[i] || defaultChips[i]),
                    }));
                    next[idx] = { ...next[idx], ...patch };
                    updateHero({ chips: next });
                  };
                  return (
                    <div className="pt-2 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-neutral-600">
                          {activeLayout === 'glass'
                            ? 'ปรับแต่งป้ายลอย (สูงสุด 6 ป้าย — 3 ซ้าย / 3 ขวา)'
                            : 'ปรับแต่งป้ายจุดเด่น (แสดง 4 ป้ายแรก)'}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateHero({ chips: [] })}
                          className="text-xs text-emerald-700 hover:underline font-medium cursor-pointer"
                        >
                          รีเซ็ตค่าเริ่มต้น
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Array.from({ length: 6 }, (_, idx) => {
                          const chip = currentChips[idx] || defaultChips[idx];
                          return (
                            <div key={idx} className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-neutral-200">
                              <IconPicker
                                value={chip.emoji}
                                fallbackKey={defaultChips[idx].emoji}
                                onChange={(iconKey) => updateChip(idx, { emoji: iconKey })}
                                ariaLabel={`เลือกไอคอนป้าย ${idx + 1}`}
                              />
                              <input
                                type="text"
                                value={chip.label || ''}
                                onChange={(e) => updateChip(idx, { label: e.target.value })}
                                className="flex-1 min-w-0 py-1.5 px-2.5 rounded-lg border border-neutral-200 text-sm outline-none focus:border-emerald-500"
                                placeholder={`ป้ายที่ ${idx + 1}`}
                              />
                              <select
                                value={chip.color || 'emerald'}
                                onChange={(e) => updateChip(idx, { color: e.target.value })}
                                className="py-1.5 px-2 rounded-lg border border-neutral-200 text-xs bg-neutral-50 outline-none focus:border-emerald-500 cursor-pointer"
                                aria-label={`สีป้าย ${idx + 1}`}
                              >
                                <option value="emerald">เขียว</option>
                                <option value="amber">ส้ม</option>
                                <option value="violet">ม่วง</option>
                                <option value="rose">ชมพู</option>
                                <option value="sky">ฟ้า</option>
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Announcement Ticker */}
          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3">
            <h4 className="font-bold text-neutral-900 text-sm">แถบประกาศด่วน</h4>
            <div>
              <label htmlFor="homepage-announcement" className="block font-semibold text-neutral-700 mb-1">
                ข้อความประกาศวิ่ง
              </label>
              <input
                id="homepage-announcement"
                type="text"
                value={homepageConfig.announcement || ''}
                onChange={(e) =>
                  setHomepageConfigState({
                    ...homepageConfig,
                    announcement: e.target.value,
                  })
                }
                className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>
          </div>

          {/* Intro Animation Picker */}
          {(() => {
            const selectedIntro = normalizeIntroAnimation(homepageConfig.intro_animation);
            const showOnce = homepageConfig.intro_once_per_session !== false;
            return (
              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-neutral-900 text-sm flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>อนิเมชันเปิดตัวหน้าแรก</span>
                    </h4>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      เลือกเอฟเฟกต์ตอนเปิดเข้าเว็บไซต์ครั้งแรก ใช้สีธีมและโลโก้ของโรงเรียนอัตโนมัติ
                    </p>
                  </div>
                  {selectedIntro !== 'none' && (
                    <button
                      type="button"
                      onClick={() => openIntroPreview(selectedIntro)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>ทดลองเล่นตัวอย่าง</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {INTRO_ANIMATION_STYLES.map((style) => {
                    const isSelected = selectedIntro === style.id;
                    return (
                      <div
                        key={style.id}
                        className={`relative rounded-xl border p-2.5 transition flex flex-col gap-2 ${
                          isSelected
                            ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'bg-white border-neutral-200 hover:border-emerald-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setHomepageConfigState({
                              ...homepageConfig,
                              intro_animation: style.id,
                            })
                          }
                          className="text-left flex flex-col gap-2 cursor-pointer flex-1"
                        >
                          {isSelected && (
                            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                          {/* Mini Preview Thumbnail */}
                          <div className="w-full aspect-[16/8] rounded-lg overflow-hidden relative flex items-center justify-center border border-black/5">
                            {style.id === 'none' && (
                              <div className="w-full h-full bg-neutral-100 flex items-center justify-center gap-1.5 text-neutral-400">
                                <Ban className="w-4 h-4" />
                                <span className="text-xs font-medium">ไม่แสดงอนิเมชัน</span>
                              </div>
                            )}
                            {style.id === 'curtain' && (
                              <div className="w-full h-full flex relative">
                                <div className="w-1/2 h-full bg-gradient-to-r from-emerald-950 to-emerald-800 border-r border-amber-300" />
                                <div className="w-1/2 h-full bg-gradient-to-l from-emerald-950 to-emerald-800 border-l border-amber-300" />
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="w-6 h-6 rounded-full bg-white shadow-md ring-2 ring-amber-200/70" />
                                </div>
                              </div>
                            )}
                            {style.id === 'iris' && (
                              <div className="w-full h-full bg-[radial-gradient(circle,var(--color-emerald-700,#047857),var(--color-emerald-950,#022c22))] flex items-center justify-center relative">
                                <div className="w-14 h-14 rounded-full border border-emerald-300/35" />
                                <div className="w-10 h-10 rounded-full border border-dashed border-white/40 absolute" />
                                <div className="w-5 h-5 rounded-full bg-white shadow-md absolute" />
                              </div>
                            )}
                            {style.id === 'prism' && (
                              <div className="w-full h-full flex relative">
                                {[0, 1, 2, 3, 4, 5].map((i) => (
                                  <div
                                    key={i}
                                    className="flex-1 h-full border-r border-white/10 last:border-r-0"
                                    style={{
                                      background:
                                        i % 2 === 0
                                          ? 'linear-gradient(180deg, var(--color-emerald-950,#022c22), var(--color-emerald-700,#047857))'
                                          : 'linear-gradient(180deg, var(--color-emerald-950,#022c22), var(--color-teal-700,#0f766e))',
                                      transform: i % 2 === 0 ? 'translateY(-3px)' : 'translateY(3px)',
                                    }}
                                  />
                                ))}
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="w-5 h-5 rounded-full bg-white shadow-md" />
                                </div>
                              </div>
                            )}
                            {style.id === 'aurora' && (
                              <div className="w-full h-full bg-[#040d12] flex items-center justify-center relative overflow-hidden">
                                <div className="absolute -left-3 -top-3 w-14 h-14 rounded-full bg-emerald-500/70 blur-md" />
                                <div className="absolute -right-3 -bottom-3 w-14 h-14 rounded-full bg-teal-400/70 blur-md" />
                                <span className="absolute left-4 top-3 w-1 h-1 rounded-full bg-white" />
                                <span className="absolute right-5 top-4 w-1 h-1 rounded-full bg-white/80" />
                                <span className="absolute left-6 bottom-3 w-1 h-1 rounded-full bg-white/75" />
                                <div className="relative w-5 h-5 rounded-full bg-white shadow-lg" />
                              </div>
                            )}
                            {style.id === 'origami' && (
                              <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 flex items-center justify-center relative">
                                <div className="w-10 h-10 border border-white/25 rotate-45 bg-white/5 rounded-sm" />
                                <div className="absolute inset-2.5 rounded-md border border-emerald-300/60" />
                                <div className="absolute w-5 h-5 rounded-full bg-white shadow-md" />
                              </div>
                            )}
                            {style.id === 'kinetic' && (
                              <div className="w-full h-full bg-gradient-to-br from-[#071412] via-emerald-950 to-emerald-900 flex flex-col items-center justify-center gap-1.5 px-4">
                                <div className="w-4 h-4 rounded-md bg-white/95" />
                                <div className="h-1.5 w-16 rounded-full bg-white" />
                                <div className="h-0.5 w-12 rounded-full bg-gradient-to-r from-emerald-400 via-white to-teal-300" />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className={`text-xs font-bold leading-tight ${isSelected ? 'text-emerald-900' : 'text-neutral-800'}`}>
                              {style.title}
                            </div>
                            <div className="text-[11px] text-neutral-500 leading-snug mt-0.5">
                              {style.desc}
                            </div>
                          </div>
                        </button>
                        {style.id !== 'none' && (
                          <button
                            type="button"
                            onClick={() => openIntroPreview(style.id)}
                            className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-emerald-700 bg-white hover:bg-emerald-50 border border-emerald-200 transition cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>ดูตัวอย่าง</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {selectedIntro !== 'none' && (
                  <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={showOnce}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          intro_once_per_session: e.target.checked,
                        })
                      }
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <span className="text-neutral-700 font-medium text-xs sm:text-sm">
                      แสดงเฉพาะครั้งแรกที่เข้าชม (ต่อรอบการเปิดเบราว์เซอร์)
                    </span>
                  </label>
                )}
              </div>
            );
          })()}

          {/* Section Visibility Toggles */}
          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2.5">
            <h4 className="font-bold text-neutral-900 text-sm mb-2">เปิด/ปิด ส่วนประกอบหน้าแรก</h4>
            {[
              { key: 'show_ticker', label: 'แสดงแถบประกาศด่วน' },
              { key: 'show_slider', label: 'แสดงแบนเนอร์สไลด์ภาพกิจกรรม' },
              { key: 'show_eservices', label: 'แสดงระบบบริการออนไลน์' },
              { key: 'show_recent_news', label: 'แสดงข่าวสารและกิจกรรมล่าสุด' },
              { key: 'show_documents', label: 'แสดงโซนเอกสารและประกาศ / คำสั่งราชการ', defaultTrue: true },
              { key: 'show_pride', label: 'แสดงโซนผลงานและความภาคภูมิใจ', defaultTrue: true },
              { key: 'show_gallery', label: 'แสดงโซนภาพกิจกรรม', defaultTrue: true },
              { key: 'show_learning_areas', label: 'แสดงทางลัด 8 กลุ่มสาระการเรียนรู้', defaultTrue: true },
              { key: 'show_director', label: 'แสดงส่วนแนะนำผู้บริหารหน้าแรก', defaultTrue: true },
              { key: 'show_campus_explorer', label: 'แสดงแผนที่สำรวจพื้นที่โรงเรียน', defaultTrue: false },
              { key: 'show_trending', label: 'แสดงข่าวยอดนิยม' },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-2.5 cursor-pointer py-0.5">
                <input
                  type="checkbox"
                  checked={item.defaultTrue ? homepageConfig[item.key] !== false : !!homepageConfig[item.key]}
                  onChange={(e) =>
                    setHomepageConfigState({
                      ...homepageConfig,
                      [item.key]: e.target.checked,
                    })
                  }
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-neutral-700 font-medium">{item.label}</span>
              </label>
            ))}
          </div>

          <div
            className={`sticky bottom-3 z-20 -mx-1 px-3.5 py-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all ${
              isDirty
                ? 'bg-amber-50/95 backdrop-blur-sm border-amber-300 shadow-lg'
                : 'bg-white/95 backdrop-blur-sm border-neutral-200/80 shadow-xs'
            }`}
          >
            <span className={`text-xs sm:text-sm font-medium ${isDirty ? 'text-amber-900' : 'text-neutral-500'}`}>
              {isDirty ? 'มีการเปลี่ยนแปลงที่ยังไม่บันทึก' : 'ข้อมูลหน้าแรกเป็นปัจจุบันแล้ว'}
            </span>
            <div className="flex items-center gap-2 justify-end">
              {isDirty && onReset && (
                <button
                  type="button"
                  onClick={onReset}
                  disabled={savingHomepage}
                  className="px-3.5 py-2 bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-300 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ยกเลิก</span>
                </button>
              )}
              <button
                type="submit"
                disabled={savingHomepage}
                className="flex-1 sm:flex-none px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingHomepage ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าหน้าแรก'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="text-center py-8 text-neutral-400">กำลังโหลดข้อมูลหน้าแรก...</div>
      )}

      {previewIntroVariant && (
        <IntroAnimation
          key={`${previewIntroVariant}-${previewIntroRunId}`}
          variant={previewIntroVariant}
          siteSettings={siteSettings}
          previewMode={true}
          onFinish={() => setPreviewIntroVariant(null)}
        />
      )}
    </div>
  );
}
