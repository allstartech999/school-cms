import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import ParticleHeroCanvas from './ParticleHeroCanvas';
import { TiltCard, MagneticButton } from './MagneticTilt';
import { getHeroChipIcon } from './heroChipIcons';

const CHIP_COLOR_CLASS = {
  emerald: 'glass-chip-emerald',
  amber: 'glass-chip-amber',
  violet: 'glass-chip-violet',
  rose: 'glass-chip-rose',
  sky: 'glass-chip-sky',
};

const CHIP_PILL_CLASS = {
  emerald: 'bg-emerald-500/20 border-emerald-300/40 text-emerald-50',
  amber: 'bg-amber-500/20 border-amber-300/40 text-amber-50',
  violet: 'bg-violet-500/20 border-violet-300/40 text-violet-50',
  rose: 'bg-rose-500/20 border-rose-300/40 text-rose-50',
  sky: 'bg-sky-500/20 border-sky-300/40 text-sky-50',
};

const CHIP_POSITIONS = [
  'left-[3%] xl:left-[6%] top-[17%] inline-flex text-xs lg:text-sm',
  'left-[2%] xl:left-[4%] top-[44%] hidden lg:inline-flex text-xs',
  'left-[4%] xl:left-[7%] bottom-[28%] inline-flex text-xs lg:text-sm',
  'right-[3%] xl:right-[6%] top-[18%] inline-flex text-xs lg:text-sm',
  'right-[2%] xl:right-[4%] top-[45%] hidden lg:inline-flex text-xs',
  'right-[4%] xl:right-[7%] bottom-[28%] inline-flex text-xs lg:text-sm',
];

function isDirectHref(url) {
  return /^https?:\/\//i.test(url) || url.startsWith('#');
}

function HeroCtaButton({ label, url, onNavigate, variant = 'primary', icon = 'arrow', className = '' }) {
  if (!label) return null;
  const trimmedUrl = (url || '').trim() || '#';
  const direct = isDirectHref(trimmedUrl);
  const IconComp = icon === 'down' ? ChevronDown : ArrowUpRight;

  const baseStyles =
    variant === 'primary'
      ? 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white shadow-lg shadow-emerald-900/25'
      : variant === 'light'
        ? 'bg-white hover:bg-emerald-50 text-emerald-900 shadow-lg'
        : variant === 'ghost-light'
          ? 'bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md shadow-md'
          : 'bg-white/95 hover:bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-md';

  const iconClass =
    variant === 'secondary' && icon === 'down' ? 'w-4 h-4 text-emerald-600' : 'w-4 h-4 text-current';

  const content = (
    <>
      <span>{label}</span>
      <IconComp className={iconClass} />
    </>
  );

  const classes = `inline-flex h-12 px-6 rounded-[var(--tpl-radius-btn)] items-center gap-2 text-xs sm:text-sm font-bold transition cursor-pointer ${baseStyles} ${className}`;

  if (direct) {
    return (
      <MagneticButton
        href={trimmedUrl}
        target={/^https?:\/\//i.test(trimmedUrl) ? '_blank' : undefined}
        rel={/^https?:\/\//i.test(trimmedUrl) ? 'noopener noreferrer' : undefined}
        className={classes}
      >
        {content}
      </MagneticButton>
    );
  }

  return (
    <MagneticButton onClick={() => onNavigate?.(trimmedUrl)} className={classes}>
      {content}
    </MagneticButton>
  );
}

export default function HeroSection({
  hero = {},
  siteSettings = {},
  siteTemplate = 'modern-glass',
  posts = [],
  onNavigate,
  onOpenPost,
}) {
  const configuredLayout = hero.layout || 'glass';
  const layout =
    siteTemplate === 'storytelling' && (!hero.layout || hero.layout === 'glass')
      ? 'editorial'
      : configuredLayout;
  const heading = hero.heading || siteSettings?.school_name || 'School CMS';
  const subheading =
    hero.subheading ||
    siteSettings?.school_vision ||
    siteSettings?.school_motto ||
    siteSettings?.school_subtitle ||
    '';
  const badge = hero.badge?.trim() || '';
  const showBadge = hero.show_badge !== false && Boolean(badge);
  const showEduEffects = hero.show_edu_effects !== false;
  const showChips = hero.show_chips !== false;
  const imageUrl = hero.image_url?.trim() || '';
  const hasRealImage = Boolean(imageUrl && imageUrl !== '/images/placeholder-news.svg');
  const rawOverlayOpacity =
    hero.overlay_opacity !== undefined && hero.overlay_opacity !== null && hero.overlay_opacity !== ''
      ? Number(hero.overlay_opacity)
      : 70;
  const overlayOpacity = Number.isFinite(rawOverlayOpacity)
    ? Math.min(100, Math.max(0, rawOverlayOpacity)) / 100
    : 0.7;

  const primaryLabel = hero.primary_cta?.trim() || 'เข้าสู่ระบบ E-Service';
  const primaryUrl = hero.primary_url?.trim() || 'eservice';
  const secondaryLabel = hero.secondary_cta?.trim() || 'ข่าวและประกาศล่าสุด';
  const secondaryUrl = hero.secondary_url?.trim() || '#news-section';

  const heroChips = useMemo(() => {
    const defaultHeroChips = [
      { emoji: 'school', label: siteSettings?.school_short_name || 'สถานศึกษาคุณภาพ', color: 'emerald' },
      { emoji: 'book', label: 'Active Learning', color: 'amber' },
      { emoji: 'flask', label: 'STEM & นวัตกรรม', color: 'violet' },
      { emoji: 'laptop', label: 'ห้องเรียนดิจิทัล', color: 'rose' },
      { emoji: 'grad', label: 'ทักษะศตวรรษที่ 21', color: 'emerald' },
      { emoji: 'leaf', label: siteSettings?.school_campus_label || 'พื้นที่แห่งการเรียนรู้', color: 'sky' },
    ];
    const configured = Array.isArray(hero.chips)
      ? hero.chips.filter((c) => c && (c.label || '').trim() !== '')
      : [];
    return (configured.length > 0 ? configured : defaultHeroChips).slice(0, 6);
  }, [hero.chips, siteSettings?.school_short_name, siteSettings?.school_campus_label]);

  const slides = useMemo(() => {
    const configured = Array.isArray(hero.slides)
      ? hero.slides.filter(
          (s) => s && ((s.image_url || '').trim() || (s.heading || '').trim())
        )
      : [];
    if (configured.length > 0) return configured;

    const fallbackSlides = [
      {
        image_url: imageUrl,
        badge,
        heading,
        subheading,
        cta_text: primaryLabel,
        cta_url: primaryUrl,
      },
    ];
    const recentWithImages = (Array.isArray(posts) ? posts : [])
      .filter((p) => p && p.id && p.cover_image)
      .slice(0, 3);
    recentWithImages.forEach((p) => {
      fallbackSlides.push({
        image_url: p.cover_image,
        badge: p.category?.name || 'ข่าวสารล่าสุด',
        heading: p.title,
        subheading: (p.excerpt || '').slice(0, 140),
        cta_text: 'อ่านรายละเอียด',
        cta_url: `/posts/${p.id}`,
        _post: p,
      });
    });
    return fallbackSlides;
  }, [hero.slides, imageUrl, badge, heading, subheading, primaryLabel, primaryUrl, posts]);

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const safeActiveSlide = slides.length > 0 ? activeSlide % slides.length : 0;

  useEffect(() => {
    if (layout !== 'slider' || slides.length <= 1 || isPaused) return;
    const intervalMs = Math.max(2500, Number(hero.autoplay_ms) || 5500);
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [layout, slides.length, isPaused, hero.autoplay_ms]);

  const handleSlideCta = (slide) => {
    if (slide._post && onOpenPost) {
      onOpenPost(slide._post);
      return;
    }
    const target = (slide.cta_url || '').trim();
    if (!target) return;
    if (isDirectHref(target)) {
      if (/^https?:\/\//i.test(target)) {
        window.open(target, '_blank', 'noopener,noreferrer');
      } else {
        document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    onNavigate?.(target);
  };

  const isOverlayTemplate = siteTemplate === 'storytelling';
  const sliderTopPad = isOverlayTemplate ? 'pt-28 sm:pt-32' : 'pt-12';
  const splitTopPad = isOverlayTemplate ? 'pt-28 sm:pt-32' : 'pt-12 sm:pt-16';
  const bentoTopPad = isOverlayTemplate ? 'pt-28 sm:pt-32' : 'pt-10 sm:pt-12';
  const minimalTopPad = isOverlayTemplate ? 'pt-28 sm:pt-32' : 'pt-16';
  const glassTopPad = isOverlayTemplate ? 'pt-28 sm:pt-32' : 'pt-16';

  // =========================================================================
  // 0) LAYOUT: EDITORIAL (Full-bleed cinematic hero for storytelling template)
  // =========================================================================
  if (layout === 'editorial') {
    const heroSlideImg = hasRealImage ? imageUrl : slides[0]?.image_url || '';
    const showBgImg = Boolean(heroSlideImg && heroSlideImg !== '/images/placeholder-news.svg');
    return (
      <section
        className="relative min-h-[78dvh] sm:min-h-[84dvh] flex items-end pt-28 pb-20 sm:pb-24 overflow-hidden bg-stone-950"
        aria-label="หน้าปกโรงเรียน"
      >
        {showBgImg ? (
          <img
            src={heroSlideImg}
            alt={heading}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-stone-900 to-stone-950" />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/35 to-stone-950/30"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl space-y-5">
            {showBadge && (
              <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-wider uppercase text-emerald-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{badge}</span>
              </p>
            )}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.15] tracking-tight">
              {heading}
            </h1>
            {subheading && (
              <p className="text-sm sm:text-lg text-stone-200 leading-relaxed max-w-2xl">
                {subheading}
              </p>
            )}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <HeroCtaButton
                label={primaryLabel}
                url={primaryUrl}
                onNavigate={onNavigate}
                variant="primary"
                className="rounded-none px-7"
              />
              {secondaryLabel && (
                <HeroCtaButton
                  label={secondaryLabel}
                  url={secondaryUrl}
                  onNavigate={onNavigate}
                  variant="light"
                  icon="down"
                  className="rounded-none px-7"
                />
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 1) LAYOUT: SLIDER (Full-Width Photo Carousel)
  // =========================================================================
  if (layout === 'slider') {
    const current = slides[safeActiveSlide] || {};
    return (
      <section
        className={`relative min-h-[540px] sm:min-h-[600px] pb-28 ${sliderTopPad} flex items-end overflow-hidden bg-emerald-950`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        aria-label="แบนเนอร์สไลด์หน้าแรก"
      >
        {/* Background Slides */}
        {slides.map((slide, idx) => {
          const isActive = idx === safeActiveSlide;
          return (
            <div
              key={`${slide.heading || 'slide'}-${idx}`}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                isActive ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none z-0'
              }`}
              aria-hidden={!isActive}
            >
              {slide.image_url ? (
                <img
                  src={slide.image_url}
                  alt={slide.heading || heading}
                  className={`w-full h-full object-cover transition-transform duration-[6000ms] ease-out ${
                    isActive ? 'scale-105' : 'scale-100'
                  }`}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-700" />
              )}
              <div
                className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-emerald-950/60 to-slate-900/25 transition-opacity duration-200"
                style={{ opacity: slide.image_url ? overlayOpacity : 1 }}
              />
            </div>
          );
        })}

        {/* Prev / Next Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)}
              aria-label="สไลด์ก่อนหน้า"
              className="hidden sm:flex absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/25 text-white items-center justify-center transition cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
              aria-label="สไลด์ถัดไป"
              className="hidden sm:flex absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/25 text-white items-center justify-center transition cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Active Slide Content */}
        <div className="relative z-10 max-w-6xl mx-auto w-full px-5 sm:px-8">
          <div className="max-w-2xl text-left">
            {current.badge && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-emerald-100 text-xs sm:text-sm font-semibold mb-4">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                <span>{current.badge}</span>
              </div>
            )}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight drop-shadow-sm">
              {current.heading || heading}
            </h1>
            {(current.subheading || subheading) && (
              <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed max-w-xl whitespace-pre-line">
                {current.subheading || subheading}
              </p>
            )}
            <div className="mt-7 flex items-center gap-3 flex-wrap">
              {(current.cta_text || primaryLabel) && (
                <button
                  type="button"
                  onClick={() =>
                    current.cta_text || current.cta_url
                      ? handleSlideCta(current)
                      : onNavigate?.(primaryUrl)
                  }
                  className="inline-flex h-12 px-6 rounded-full bg-white hover:bg-emerald-50 text-emerald-900 items-center gap-2 text-xs sm:text-sm font-bold shadow-lg transition cursor-pointer"
                >
                  <span>{current.cta_text || primaryLabel}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
              {secondaryLabel && (
                <HeroCtaButton
                  label={secondaryLabel}
                  url={secondaryUrl}
                  onNavigate={onNavigate}
                  variant="secondary"
                  icon="down"
                  className="!bg-white/15 hover:!bg-white/25 !text-white !border-white/30 backdrop-blur-md"
                />
              )}
            </div>
          </div>

          {/* Slide Dots */}
          {slides.length > 1 && (
            <div className="mt-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`ไปยังสไลด์ที่ ${idx + 1}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === safeActiveSlide
                        ? 'w-8 bg-white'
                        : 'w-2 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-white/75 tabular-nums">
                {safeActiveSlide + 1} / {slides.length}
              </span>
            </div>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // 2) LAYOUT: SPLIT (Modern 2-Column Editorial)
  // =========================================================================
  if (layout === 'split') {
    return (
      <section className={`relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-800 text-white ${splitTopPad} pb-28 sm:pb-32`}>
        <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-teal-400/15 blur-3xl pointer-events-none" />
        {showEduEffects && <ParticleHeroCanvas showEduEffects />}

        <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 text-left">
              {showBadge && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-emerald-100 text-xs sm:text-sm font-semibold mb-4">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{badge}</span>
                </div>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-white">
                {heading}
              </h1>

              {subheading && (
                <p className="mt-4 text-sm sm:text-base text-emerald-50/90 leading-relaxed max-w-xl whitespace-pre-line">
                  {subheading}
                </p>
              )}

              <div className="mt-7 flex items-center gap-3 flex-wrap">
                <HeroCtaButton
                  label={primaryLabel}
                  url={primaryUrl}
                  onNavigate={onNavigate}
                  variant="light"
                />
                <HeroCtaButton
                  label={secondaryLabel}
                  url={secondaryUrl}
                  onNavigate={onNavigate}
                  variant="ghost-light"
                  icon="down"
                />
              </div>

              {showChips && heroChips.length > 0 && (
                <div className="mt-7 flex flex-wrap gap-2">
                  {heroChips.slice(0, 4).map((chip, idx) => {
                    const ChipIcon = getHeroChipIcon(chip.emoji);
                    return (
                      <span
                        key={idx}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border backdrop-blur-sm text-xs font-semibold ${
                          CHIP_PILL_CLASS[chip.color] || CHIP_PILL_CLASS.emerald
                        }`}
                      >
                        <ChipIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{chip.label}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative">
                <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-emerald-400/30 via-teal-300/20 to-sky-300/25 blur-xl pointer-events-none" />
                <div className="relative aspect-[4/3] w-full rounded-[28px] overflow-hidden border border-white/25 shadow-2xl bg-emerald-950/50">
                  {hasRealImage ? (
                    <img
                      src={imageUrl}
                      alt={heading}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-emerald-700/80 to-teal-900/90">
                      <Sparkles className="w-12 h-12 text-emerald-200/80 mb-3" />
                      <p className="text-lg font-bold text-white">{siteSettings?.school_name || heading}</p>
                      {siteSettings?.school_motto && (
                        <p className="text-sm text-emerald-100/80 mt-1">{siteSettings.school_motto}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 3) LAYOUT: BENTO (Main Hero Card + 2 Highlight Cards)
  // =========================================================================
  if (layout === 'bento') {
    const sideCards = slides.length > 1
      ? slides.slice(1, 3)
      : (Array.isArray(posts) ? posts : [])
          .filter((p) => p && p.id)
          .slice(0, 2)
          .map((p) => ({
            image_url: p.cover_image,
            badge: p.category?.name || 'ข่าวสาร',
            heading: p.title,
            cta_url: `/posts/${p.id}`,
            _post: p,
          }));

    return (
      <section className={`relative overflow-hidden bg-gradient-to-b from-emerald-900 via-emerald-800 to-teal-900 ${bentoTopPad} pb-28 sm:pb-32`}>
        <div className="absolute -top-24 right-0 w-96 h-96 rounded-full bg-teal-400/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Main Large Card */}
            <div className={`relative rounded-[28px] overflow-hidden shadow-2xl border border-white/15 min-h-[380px] sm:min-h-[430px] flex items-end ${sideCards.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={heading}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-700 to-teal-900" />
              )}
              <div
                className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-emerald-950/60 to-transparent transition-opacity duration-200"
                style={{ opacity: imageUrl ? overlayOpacity : 1 }}
              />
              <div className="relative z-10 p-6 sm:p-9 max-w-2xl">
                {showBadge && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-emerald-100 text-xs font-semibold mb-3">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>{badge}</span>
                  </div>
                )}
                <h1 className="text-2xl sm:text-4xl font-bold text-white leading-tight tracking-tight">
                  {heading}
                </h1>
                {subheading && (
                  <p className="mt-2.5 text-sm text-white/85 leading-relaxed line-clamp-3 whitespace-pre-line">
                    {subheading}
                  </p>
                )}
                <div className="mt-6 flex items-center gap-2.5 flex-wrap">
                  <HeroCtaButton
                    label={primaryLabel}
                    url={primaryUrl}
                    onNavigate={onNavigate}
                    variant="light"
                    className="!h-11 !px-5"
                  />
                  <HeroCtaButton
                    label={secondaryLabel}
                    url={secondaryUrl}
                    onNavigate={onNavigate}
                    variant="ghost-light"
                    icon="down"
                    className="!h-11 !px-5"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: 2 Stacked Highlight Cards */}
            {sideCards.length > 0 && (
              <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 sm:gap-5">
                {sideCards.map((card, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSlideCta(card)}
                    className="group relative rounded-[24px] overflow-hidden shadow-xl border border-white/15 min-h-[195px] flex items-end text-left cursor-pointer bg-emerald-950"
                  >
                    {card.image_url ? (
                      <img
                        src={card.image_url}
                        alt={card.heading || 'ไฮไลท์'}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-teal-700 to-emerald-900" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-transparent" />
                    <div className="relative z-10 p-5 w-full">
                      {card.badge && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/80 text-white text-[11px] font-semibold mb-2">
                          {card.badge}
                        </span>
                      )}
                      <div className="flex items-end justify-between gap-2">
                        <p className="text-sm sm:text-base font-bold text-white leading-snug line-clamp-2">
                          {card.heading}
                        </p>
                        <ArrowUpRight className="w-4 h-4 text-emerald-300 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 4) LAYOUT: MINIMAL (Clean Full-Bleed Atmospheric)
  // =========================================================================
  if (layout === 'minimal') {
    return (
      <section className={`relative min-h-[520px] sm:min-h-[580px] ${minimalTopPad} pb-32 flex items-center overflow-hidden bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 text-white`}>
        <div className="absolute inset-0 z-0">
          {imageUrl && (
            <img
              src={imageUrl}
              alt={`บรรยากาศการเรียนรู้${siteSettings?.school_name || ''}`}
              className="w-full h-full object-cover"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-r from-slate-950 via-emerald-950/85 to-emerald-950/50 transition-opacity duration-200"
            style={{ opacity: imageUrl ? overlayOpacity : 1 }}
          />
        </div>
        {showEduEffects && <ParticleHeroCanvas showEduEffects />}

        <div className="relative z-10 max-w-6xl mx-auto w-full px-5 sm:px-8">
          <div className="max-w-2xl text-left">
            {showBadge && (
              <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-300 tracking-wide mb-3">
                <span className="w-6 h-0.5 bg-emerald-400 rounded-full" />
                <span>{badge}</span>
              </p>
            )}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.15] text-white">
              {heading}
            </h1>
            {subheading && (
              <p className="mt-4 text-sm sm:text-lg text-white/80 leading-relaxed max-w-xl whitespace-pre-line">
                {subheading}
              </p>
            )}
            <div className="mt-8 flex items-center gap-3 flex-wrap">
              <HeroCtaButton
                label={primaryLabel}
                url={primaryUrl}
                onNavigate={onNavigate}
                variant="primary"
              />
              <HeroCtaButton
                label={secondaryLabel}
                url={secondaryUrl}
                onNavigate={onNavigate}
                variant="ghost-light"
                icon="down"
              />
            </div>
            {showChips && heroChips.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {heroChips.slice(0, 4).map((chip, idx) => {
                  const ChipIcon = getHeroChipIcon(chip.emoji);
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white/85 backdrop-blur-sm"
                    >
                      <ChipIcon className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
                      <span>{chip.label}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 5) DEFAULT LAYOUT: GLASS (Signature 3D Tilt Glass Card + Floating Chips)
  // =========================================================================
  return (
    <section className={`relative min-h-[580px] pb-32 ${glassTopPad} flex items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-700 text-center`}>
      {/* Background Photo with Fresh Theme Gradient & Ambient Orbs */}
      <div className="absolute inset-0 z-0">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={`บรรยากาศการเรียนรู้${siteSettings?.school_name || ''}`}
            className="w-full h-full object-cover scale-105"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-emerald-950 via-emerald-700 to-teal-700 transition-opacity duration-200"
          style={{ opacity: imageUrl ? overlayOpacity : 1 }}
        />
        <div
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/25 blur-3xl pointer-events-none transition-opacity duration-200"
          style={{ opacity: imageUrl ? overlayOpacity : 1 }}
        />
        <div
          className="absolute top-1/4 -right-20 w-80 h-80 rounded-full bg-sky-400/20 blur-3xl pointer-events-none transition-opacity duration-200"
          style={{ opacity: imageUrl ? overlayOpacity : 1 }}
        />
      </div>

      {/* Interactive Particle & Education Glyphs Canvas */}
      <ParticleHeroCanvas showEduEffects={showEduEffects} />

      {/* Floating Education & Identity Glass Chips */}
      {showChips && (
        <div className="absolute inset-0 z-1 pointer-events-none hidden md:block">
          {heroChips.map((chip, idx) => {
            const ChipIcon = getHeroChipIcon(chip.emoji);
            return (
              <span
                key={idx}
                className={`${CHIP_COLOR_CLASS[chip.color] || 'glass-chip-emerald'} ${CHIP_POSITIONS[idx]} items-center gap-1.5 px-3.5 py-2 rounded-2xl font-bold absolute shadow-lg`}
              >
                <ChipIcon className="w-4 h-4 shrink-0" />
                <span>{chip.label}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* Center 3D Tilt Glass Card */}
      <TiltCard
        maxTilt={4}
        className="relative z-10 max-w-4xl mx-4 glass-hero-card rounded-[32px] p-8 sm:p-12 text-center shadow-2xl"
      >
        {showBadge && (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs sm:text-sm font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            <span>{badge}</span>
          </div>
        )}

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold site-emerald tracking-tight leading-tight mb-3">
          {heading}
        </h1>

        {subheading && (
          <p className="text-xs sm:text-sm text-[#475569] max-w-lg mx-auto font-medium leading-relaxed whitespace-pre-line">
            {subheading}
          </p>
        )}

        <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
          <HeroCtaButton
            label={primaryLabel}
            url={primaryUrl}
            onNavigate={onNavigate}
            variant="primary"
          />
          <HeroCtaButton
            label={secondaryLabel}
            url={secondaryUrl}
            onNavigate={onNavigate}
            variant="secondary"
            icon="down"
          />
        </div>
      </TiltCard>
    </section>
  );
}
