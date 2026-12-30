import React from 'react';
import { Megaphone, ArrowRight } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';

const TONE_MAP = {
  emerald: {
    bar: 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-emerald-50 border-emerald-700/40',
    badge: 'bg-amber-400 text-amber-950',
    dot: 'bg-amber-900',
    link: 'text-emerald-200 hover:text-white',
    text: 'text-emerald-50/95',
  },
  amber: {
    bar: 'bg-gradient-to-r from-amber-900 via-amber-800 to-amber-700 text-amber-50 border-amber-600/40',
    badge: 'bg-white text-amber-900',
    dot: 'bg-amber-700',
    link: 'text-amber-100 hover:text-white',
    text: 'text-amber-50/95',
  },
  slate: {
    bar: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 text-slate-50 border-slate-600/40',
    badge: 'bg-emerald-400 text-emerald-950',
    dot: 'bg-emerald-900',
    link: 'text-slate-200 hover:text-white',
    text: 'text-slate-50/95',
  },
  rose: {
    bar: 'bg-gradient-to-r from-rose-950 via-rose-900 to-rose-800 text-rose-50 border-rose-700/40',
    badge: 'bg-white text-rose-900',
    dot: 'bg-rose-700',
    link: 'text-rose-100 hover:text-white',
    text: 'text-rose-50/95',
  },
};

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

export default function AnnouncementTickerBlock({
  badge = 'ประกาศด่วน',
  text = '',
  linkText = 'ดูประกาศทั้งหมด',
  linkUrl = '/news',
  tone = 'emerald',
  fullBleed = false,
  editable = false,
  onPatchProps,
}) {
  const cleanText = String(text || '').trim();
  if (!editable && !cleanText) return null;

  const palette = TONE_MAP[tone] || TONE_MAP.emerald;
  const href = sanitizeUrl(linkUrl);
  const isExternal = /^https?:\/\//i.test(href);
  const showLink = Boolean((linkText && String(linkText).trim()) || editable);

  const containerCls = fullBleed
    ? `${palette.bar} border-b w-full`
    : `${palette.bar} border rounded-2xl max-w-6xl mx-auto overflow-hidden shadow-xs`;

  return (
    <div data-testid="announcement-ticker" className={containerCls}>
      <div className={`${fullBleed ? 'max-w-6xl mx-auto' : ''} px-4 sm:px-6 min-h-10 py-1.5 flex items-center gap-3 overflow-hidden`}>
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 shadow-xs ${palette.badge}`}>
          <span className="relative flex h-2 w-2 shrink-0">
            {!editable && (
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-50 ${palette.dot}`} />
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${palette.dot}`} />
          </span>
          <Megaphone className="w-3 h-3 shrink-0" />
          <InlineText
            editable={editable}
            value={badge}
            onChange={(val) => onPatchProps?.({ badge: val })}
            placeholder="ประกาศด่วน"
          />
        </span>

        {editable ? (
          <div className={`flex-1 min-w-0 text-xs sm:text-sm font-medium ${palette.text}`}>
            <InlineText
              editable={true}
              value={text}
              onChange={(val) => onPatchProps?.({ text: val })}
              placeholder="คลิกเพื่อพิมพ์ข้อความประกาศด่วน..."
              className="w-full"
            />
          </div>
        ) : (
          <div className="flex-1 overflow-hidden relative min-w-0">
            <div className={`animate-ppk-marquee text-xs font-medium ${palette.text}`}>
              <span className="pr-16">{cleanText}</span>
              <span className="pr-16" aria-hidden="true">{cleanText}</span>
            </div>
          </div>
        )}

        {showLink && (
          href && !editable ? (
            <a
              href={href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              onClick={isExternal ? undefined : (e) => navigateInternal(e, href)}
              className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 transition cursor-pointer ${palette.link}`}
            >
              <span>{linkText}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </a>
          ) : (
            <span className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${palette.link}`}>
              <InlineText
                editable={editable}
                value={linkText}
                onChange={(val) => onPatchProps?.({ linkText: val })}
                placeholder="ข้อความลิงก์"
              />
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </span>
          )
        )}
      </div>
    </div>
  );
}
