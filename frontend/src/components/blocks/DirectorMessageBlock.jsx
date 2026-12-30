import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import InlineImage from '../admin/inline/InlineImage';

function extractDirectorFromSettings(siteSettings) {
  if (!siteSettings) return null;

  // Primary source: siteSettings.personnel_json managed by AdminPersonnelManager
  // Shape: { director: { name, role, position, photo, quote, badges }, administrators: [], teachers: [] }
  if (siteSettings.personnel_json) {
    try {
      const parsed = JSON.parse(siteSettings.personnel_json);
      const d = parsed?.director;
      if (d && typeof d === 'object' && String(d.name || '').trim()) {
        return {
          name: String(d.name || '').trim(),
          role: String(d.role || d.position || 'ผู้อำนวยการสถานศึกษา').trim(),
          position: String(d.position || '').trim(),
          photo: String(d.photo || d.image || d.avatar || '').trim(),
          quote: String(d.quote || d.message || siteSettings.school_motto || '').trim(),
          badges: Array.isArray(d.badges) ? d.badges.filter(Boolean) : [],
        };
      }
    } catch {
      // fall through to legacy key
    }
  }

  // Legacy fallback: siteSettings.school_personnel_json (array / executives / personnel)
  let list = [];
  if (siteSettings.school_personnel_json) {
    try {
      const parsed = JSON.parse(siteSettings.school_personnel_json);
      if (Array.isArray(parsed)) list = parsed;
      else if (Array.isArray(parsed?.executives)) list = parsed.executives;
      else if (Array.isArray(parsed?.personnel)) list = parsed.personnel;
    } catch {
      list = [];
    }
  }
  if (list.length === 0) return null;
  const director =
    list.find((p) => /ผู้อำนวยการ|director/i.test(`${p?.role || ''} ${p?.position || ''} ${p?.title || ''}`)) ||
    list[0];
  if (!director) return null;
  return {
    name: String(director.name || '').trim(),
    role: String(director.position || director.role || 'ผู้อำนวยการสถานศึกษา').trim(),
    position: String(director.position || '').trim(),
    photo: String(director.photo || director.image || director.avatar || '').trim(),
    quote: String(director.quote || director.message || siteSettings.school_motto || '').trim(),
    badges: Array.isArray(director.badges) ? director.badges.filter(Boolean) : [],
  };
}

function sanitizeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (/^(eservice|news|contact|about|home)$/i.test(trimmed)) return `/${trimmed}`;
  return '';
}

function navigateInternal(e, href) {
  if (!href) return;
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

export default function DirectorMessageBlock({
  badge = '',
  quote = '',
  name = '',
  role = '',
  photo = '',
  badges = null,
  ctaText = 'โครงสร้างและบุคลากร',
  ctaUrl = '/pages/personnel',
  syncFromSettings = true,
  siteSettings,
  editable = false,
  onPatchProps,
  editorContext,
}) {
  const fallback = useMemo(
    () => (syncFromSettings !== false ? extractDirectorFromSettings(siteSettings) : null),
    [siteSettings, syncFromSettings]
  );

  const effectiveName = String(name || '').trim() || fallback?.name || '';
  const effectiveQuote =
    String(quote || '').trim() ||
    fallback?.quote ||
    (syncFromSettings !== false ? String(siteSettings?.school_motto || '').trim() : '');
  const trimmedRole = String(role || '').trim();
  const effectiveRole =
    (trimmedRole && trimmedRole !== 'ผู้อำนวยการสถานศึกษา')
      ? trimmedRole
      : fallback?.role || trimmedRole || 'ผู้อำนวยการสถานศึกษา';
  const effectivePhoto =
    String(photo || '').trim() ||
    fallback?.photo ||
    (syncFromSettings !== false ? String(siteSettings?.logo_url || '').trim() : '');
  const effectiveBadges = useMemo(() => {
    if (Array.isArray(badges) && badges.length > 0) {
      return badges.map((b) => String(b || '').trim()).filter(Boolean);
    }
    return Array.isArray(fallback?.badges) ? fallback.badges : [];
  }, [badges, fallback?.badges]);

  if (!editable && !effectiveName && !effectiveQuote) return null;

  const href = sanitizeUrl(ctaUrl);
  const isExternal = /^https?:\/\//i.test(href);
  const showCta = Boolean((ctaText && String(ctaText).trim() && href) || editable);

  return (
    <section className="py-10 sm:py-16 max-w-5xl mx-auto px-4 sm:px-6">
      <div className="bg-white rounded-[var(--tpl-radius-card)] border border-emerald-100 shadow-(--tpl-card-shadow) p-6 sm:p-10 flex flex-col md:flex-row items-center gap-6 sm:gap-8">
        <div className="w-44 sm:w-52 rounded-[var(--tpl-radius-card)] overflow-hidden aspect-4/5 bg-gradient-to-br from-emerald-50 to-sky-50 shrink-0 shadow-md border border-emerald-100">
          {editable ? (
            <InlineImage
              editable={true}
              src={effectivePhoto}
              alt={effectiveName || 'ผู้บริหาร'}
              onChange={(url) => onPatchProps?.({ photo: url })}
              editorContext={editorContext}
              placeholderLabel="เพิ่มรูปผู้บริหาร"
              className="w-full h-full object-cover object-top"
              emptyClassName="w-full h-full"
            />
          ) : (
            <img
              src={effectivePhoto || '/images/placeholder-logo.svg'}
              alt={effectiveName || 'ผู้บริหาร'}
              className="w-full h-full object-cover object-top"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/images/placeholder-logo.svg';
              }}
            />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-4 text-center md:text-left">
          {badge ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-bold">
              <InlineText
                editable={editable}
                value={badge}
                onChange={(val) => onPatchProps?.({ badge: val })}
                placeholder="ป้ายกำกับ (ไม่บังคับ)"
              />
            </span>
          ) : null}

          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
              <InlineText
                editable={editable}
                value={name || (editable ? '' : effectiveName)}
                onChange={(val) => onPatchProps?.({ name: val })}
                placeholder={fallback?.name || 'ชื่อ-นามสกุลผู้บริหาร'}
              />
            </h3>
            <p className="text-sm text-emerald-600 font-semibold mt-0.5">
              <InlineText
                editable={editable}
                value={editable ? (trimmedRole === 'ผู้อำนวยการสถานศึกษา' ? '' : role) : effectiveRole}
                onChange={(val) => onPatchProps?.({ role: val })}
                placeholder={fallback?.role || 'ผู้อำนวยการสถานศึกษา'}
              />
            </p>
          </div>

          {(effectiveQuote || editable) && (
            <p className="text-sm sm:text-base text-[#475569] font-medium leading-relaxed">
              {editable ? (
                <InlineText
                  editable={true}
                  value={quote}
                  onChange={(val) => onPatchProps?.({ quote: val })}
                  placeholder={fallback?.quote || 'คลิกเพื่อพิมพ์สารจากผู้บริหาร หรือคำขวัญโรงเรียน...'}
                  multiline={true}
                />
              ) : (
                <>
                  “<span>{effectiveQuote}</span>”
                </>
              )}
            </p>
          )}

          {effectiveBadges.length > 0 && (
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              {effectiveBadges.map((b, i) => (
                <span
                  key={i}
                  className="px-3.5 py-1 rounded-[var(--tpl-radius-badge)] bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold"
                >
                  {b}
                </span>
              ))}
            </div>
          )}

          {showCta && (
            <div className="pt-1">
              <a
                href={href || '#'}
                target={isExternal && !editable ? '_blank' : undefined}
                rel={isExternal && !editable ? 'noopener noreferrer' : undefined}
                onClick={
                  editable
                    ? (e) => e.preventDefault()
                    : isExternal
                    ? undefined
                    : (e) => navigateInternal(e, href)
                }
                className="px-5 py-2.5 rounded-[var(--tpl-radius-btn)] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <InlineText
                  editable={editable}
                  value={ctaText}
                  onChange={(val) => onPatchProps?.({ ctaText: val })}
                  placeholder="ข้อความปุ่มลิงก์"
                />
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
