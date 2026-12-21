import React from 'react';
import {
  Megaphone,
  AlertTriangle,
  Info,
  CheckCircle2,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

const TONES = {
  emerald: {
    wrap: 'bg-linear-to-r from-emerald-700 via-emerald-600 to-teal-700 text-white border-emerald-600/30',
    iconBg: 'bg-white/15 text-emerald-100',
    badge: 'bg-white/20 text-white',
    sub: 'text-emerald-50/90',
    btn: 'bg-white text-emerald-800 hover:bg-emerald-50',
  },
  amber: {
    wrap: 'bg-amber-50 text-amber-950 border-amber-200',
    iconBg: 'bg-amber-100 text-amber-700',
    badge: 'bg-amber-200/70 text-amber-900',
    sub: 'text-amber-800/90',
    btn: 'bg-amber-600 text-white hover:bg-amber-700',
  },
  blue: {
    wrap: 'bg-sky-50 text-sky-950 border-sky-200',
    iconBg: 'bg-sky-100 text-sky-700',
    badge: 'bg-sky-200/70 text-sky-900',
    sub: 'text-sky-800/90',
    btn: 'bg-sky-600 text-white hover:bg-sky-700',
  },
  red: {
    wrap: 'bg-red-50 text-red-950 border-red-200',
    iconBg: 'bg-red-100 text-red-700',
    badge: 'bg-red-200/70 text-red-900',
    sub: 'text-red-800/90',
    btn: 'bg-red-600 text-white hover:bg-red-700',
  },
  dark: {
    wrap: 'bg-slate-900 text-white border-slate-800',
    iconBg: 'bg-white/10 text-emerald-300',
    badge: 'bg-emerald-500/20 text-emerald-200',
    sub: 'text-slate-300',
    btn: 'bg-emerald-500 text-white hover:bg-emerald-600',
  },
};

const ICONS = {
  Megaphone,
  AlertTriangle,
  Info,
  CheckCircle2,
  Sparkles,
};

function sanitizeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(trimmed) ? trimmed : '#';
}

export default function CalloutBannerBlock({
  badge = '',
  heading = '',
  description = '',
  tone = 'emerald',
  icon = 'Megaphone',
  ctaText = '',
  ctaUrl = '',
}) {
  const theme = TONES[tone] || TONES.emerald;
  const Icon = ICONS[icon] || Megaphone;
  const safeHref = sanitizeUrl(ctaUrl);
  const isExternal = /^https?:\/\//i.test(safeHref);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
      <div
        className={`rounded-3xl border p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 ${theme.wrap}`}
      >
        <div className="flex items-start gap-4 min-w-0">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${theme.iconBg}`}
          >
            <Icon className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 min-w-0">
            {badge && (
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${theme.badge}`}
              >
                {badge}
              </span>
            )}
            {heading && (
              <h3 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-snug">
                {heading}
              </h3>
            )}
            {description && (
              <p className={`text-sm leading-relaxed whitespace-pre-line ${theme.sub}`}>
                {description}
              </p>
            )}
          </div>
        </div>

        {ctaText && safeHref && (
          <a
            href={safeHref}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition shadow-xs shrink-0 ${theme.btn}`}
          >
            <span>{ctaText}</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        )}
      </div>
    </section>
  );
}
