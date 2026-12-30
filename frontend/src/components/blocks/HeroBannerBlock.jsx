import React from 'react';
import { ArrowRight, ImagePlus, Sparkles } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import InlineImage from '../admin/inline/InlineImage';

function resolveHeroUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (/^(eservice|news|contact|about|home)$/i.test(trimmed)) return `/${trimmed}`;
  return trimmed;
}

function handleHeroLinkClick(e, url, editable) {
  if (editable) {
    e.preventDefault();
    return;
  }
  const href = resolveHeroUrl(url);
  if (!href || href === '#') {
    e.preventDefault();
    return;
  }
  if (href.startsWith('#')) {
    e.preventDefault();
    const target = document.getElementById(href.slice(1));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  if (href.startsWith('/') && !href.startsWith('//')) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      window.location.href = href;
    }
  }
}

export default function HeroBannerBlock({
  variant = 'split',
  badge,
  heading,
  subheading,
  ctaText,
  ctaUrl = '#',
  secondaryCtaText = '',
  secondaryCtaUrl = '',
  imageUrl,
  overlayOpacity = 70,
  fullBleed = false,
  siteSettings,
  editable = false,
  onPatchProps,
  editorContext,
}) {
  const isCentered = variant === 'centered';
  const isFullscreen = variant === 'fullscreen';
  const effectiveHeading =
    heading !== undefined && heading !== null && String(heading).trim() !== ''
      ? heading
      : editable
      ? ''
      : siteSettings?.school_name || '';
  const effectiveSubheading =
    subheading !== undefined && subheading !== null && String(subheading).trim() !== ''
      ? subheading
      : editable
      ? ''
      : siteSettings?.school_vision || siteSettings?.school_motto || '';
  const clampedOpacity = Math.min(100, Math.max(0, Number(overlayOpacity ?? 70)));
  const primaryHref = resolveHeroUrl(ctaUrl) || '#';
  const secondaryHref = resolveHeroUrl(secondaryCtaUrl) || '#';
  const isPrimaryExternal = /^https?:\/\//i.test(primaryHref);
  const isSecondaryExternal = /^https?:\/\//i.test(secondaryHref);

  if (isFullscreen) {
    const bgSrc = imageUrl || '/images/placeholder-news.svg';
    const hasRealBgImage = Boolean(bgSrc && bgSrc !== '/images/placeholder-news.svg');
    const sectionRadius = fullBleed ? '' : 'rounded-3xl my-6 shadow-xl';
    const paddingTop = fullBleed ? 'pt-24 sm:pt-28 pb-14 sm:pb-20' : 'py-16 sm:py-24';

    return (
      <section className={`relative overflow-hidden bg-emerald-950 text-white ${sectionRadius}`}>
        {hasRealBgImage && (
          <img
            src={bgSrc}
            alt={effectiveHeading || 'แบนเนอร์หน้าแรก'}
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 pointer-events-none"
          style={{ opacity: hasRealBgImage ? clampedOpacity / 100 : 1 }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_55%)] pointer-events-none" />

        {editable && (
          <div className="absolute bottom-3 right-3 z-20">
            <button
              type="button"
              onClick={() =>
                editorContext?.openMediaPicker?.((url) => onPatchProps?.({ imageUrl: url }))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/55 hover:bg-black/75 backdrop-blur-sm text-white text-xs font-semibold border border-white/25 transition cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>เปลี่ยนรูปพื้นหลัง</span>
            </button>
          </div>
        )}

        <div className={`relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 ${paddingTop}`}>
          <div className="max-w-3xl space-y-5">
            {(badge || editable) && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-emerald-50 text-xs sm:text-sm font-semibold">
                <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                <InlineText
                  editable={editable}
                  value={badge || ''}
                  onChange={(val) => onPatchProps?.({ badge: val })}
                  placeholder="ป้ายกำกับด้านบน"
                />
              </div>
            )}

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white drop-shadow-sm">
              <InlineText
                editable={editable}
                value={heading || ''}
                onChange={(val) => onPatchProps?.({ heading: val })}
                placeholder={siteSettings?.school_name || 'หัวข้อหลักหน้าแรก...'}
                multiline={true}
                className="text-white"
              />
            </h1>

            {(effectiveSubheading || editable) && (
              <p className="text-base sm:text-lg text-emerald-50/90 max-w-2xl leading-relaxed">
                <InlineText
                  editable={editable}
                  value={subheading || ''}
                  onChange={(val) => onPatchProps?.({ subheading: val })}
                  placeholder={siteSettings?.school_vision || 'คำขวัญหรือคำบรรยายใต้หัวข้อ...'}
                  multiline={true}
                  className="text-emerald-50/90"
                />
              </p>
            )}

            {(ctaText || secondaryCtaText || editable) && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                {(ctaText || editable) && (
                  <a
                    href={primaryHref}
                    target={isPrimaryExternal && !editable ? '_blank' : undefined}
                    rel={isPrimaryExternal && !editable ? 'noopener noreferrer' : undefined}
                    onClick={(e) => handleHeroLinkClick(e, ctaUrl, editable)}
                    className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl bg-white text-emerald-900 font-bold shadow-lg hover:bg-emerald-50 hover:shadow-xl transition-all duration-200 group text-sm sm:text-base"
                  >
                    <InlineText
                      editable={editable}
                      value={ctaText || ''}
                      onChange={(val) => onPatchProps?.({ ctaText: val })}
                      placeholder="ข้อความปุ่มหลัก"
                    />
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                  </a>
                )}

                {(secondaryCtaText || editable) && (
                  <a
                    href={secondaryHref}
                    target={isSecondaryExternal && !editable ? '_blank' : undefined}
                    rel={isSecondaryExternal && !editable ? 'noopener noreferrer' : undefined}
                    onClick={(e) => handleHeroLinkClick(e, secondaryCtaUrl, editable)}
                    className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white font-semibold border border-white/30 transition-all duration-200 text-sm sm:text-base"
                  >
                    <InlineText
                      editable={editable}
                      value={secondaryCtaText || ''}
                      onChange={(val) => onPatchProps?.({ secondaryCtaText: val })}
                      placeholder="ปุ่มรอง (ไม่บังคับ)"
                    />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`relative overflow-hidden bg-linear-to-br from-emerald-800 via-emerald-700 to-teal-900 text-white ${
        fullBleed ? '' : 'rounded-3xl shadow-xl my-6'
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.15),transparent_50%)] pointer-events-none" />

      <div className={`max-w-7xl mx-auto px-6 ${fullBleed ? 'pt-20 sm:pt-24 pb-12 sm:pb-16' : 'py-12 sm:py-16 lg:py-20'}`}>
        <div className={`grid items-center gap-8 ${isCentered ? 'text-center max-w-3xl mx-auto' : 'lg:grid-cols-12'}`}>
          <div className={isCentered ? '' : 'lg:col-span-7 space-y-6'}>
            {(badge || editable) && (
              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/30 backdrop-blur-md border border-emerald-300/30 text-emerald-100 text-xs sm:text-sm font-semibold mb-4 ${isCentered ? 'mx-auto' : ''}`}>
                <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                <InlineText
                  editable={editable}
                  value={badge || ''}
                  onChange={(val) => onPatchProps?.({ badge: val })}
                  placeholder="ป้ายกำกับ"
                />
              </div>
            )}

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
              <InlineText
                editable={editable}
                value={heading || ''}
                onChange={(val) => onPatchProps?.({ heading: val })}
                placeholder="หัวข้อหลักของหน้า..."
                multiline={true}
                className="text-white"
              />
            </h1>

            {(subheading || editable) && (
              <p className="text-base sm:text-lg text-emerald-100/90 max-w-2xl leading-relaxed mt-3">
                <InlineText
                  editable={editable}
                  value={subheading || ''}
                  onChange={(val) => onPatchProps?.({ subheading: val })}
                  placeholder="คำอธิบายสั้นๆ เกี่ยวกับหน้านี้..."
                  multiline={true}
                  className="text-emerald-100/90"
                />
              </p>
            )}

            {(ctaText || secondaryCtaText || editable) && (
              <div className={`pt-2 flex flex-wrap items-center gap-3 ${isCentered ? 'justify-center' : ''}`}>
                {(ctaText || editable) && (
                  <a
                    href={primaryHref}
                    target={isPrimaryExternal && !editable ? '_blank' : undefined}
                    rel={isPrimaryExternal && !editable ? 'noopener noreferrer' : undefined}
                    onClick={(e) => handleHeroLinkClick(e, ctaUrl, editable)}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-emerald-800 font-bold shadow-lg hover:bg-emerald-50 hover:shadow-xl transition-all duration-200 group"
                  >
                    <InlineText
                      editable={editable}
                      value={ctaText || ''}
                      onChange={(val) => onPatchProps?.({ ctaText: val })}
                      placeholder="ข้อความปุ่ม CTA"
                    />
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                  </a>
                )}

                {(secondaryCtaText || editable) && (
                  <a
                    href={secondaryHref}
                    target={isSecondaryExternal && !editable ? '_blank' : undefined}
                    rel={isSecondaryExternal && !editable ? 'noopener noreferrer' : undefined}
                    onClick={(e) => handleHeroLinkClick(e, secondaryCtaUrl, editable)}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white font-semibold border border-white/30 transition-all duration-200"
                  >
                    <InlineText
                      editable={editable}
                      value={secondaryCtaText || ''}
                      onChange={(val) => onPatchProps?.({ secondaryCtaText: val })}
                      placeholder="ปุ่มรอง (ไม่บังคับ)"
                    />
                  </a>
                )}
              </div>
            )}
          </div>

          {!isCentered && (imageUrl || editable) && (
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md aspect-4/3 rounded-2xl overflow-hidden shadow-2xl border-4 border-white/20">
                <InlineImage
                  editable={editable}
                  src={imageUrl || ''}
                  alt={heading || ''}
                  onChange={(url) => onPatchProps?.({ imageUrl: url })}
                  editorContext={editorContext}
                  placeholderLabel="เพิ่มรูปภาพแบนเนอร์"
                  className="w-full h-full object-cover"
                  emptyClassName="w-full h-full"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
