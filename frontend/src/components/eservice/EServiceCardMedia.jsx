import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  FileText,
  Globe,
  GraduationCap,
  Laptop,
  ShieldCheck,
  Users,
} from 'lucide-react';

const ICON_MATCHERS = [
  { match: /ศิษย์เก่า|alumni|ชุมชน/i, Icon: Users },
  { match: /sgs|คะแนน|ประเมิน|ผลการเรียน|เกรด/i, Icon: Award },
  { match: /ita|ร้องเรียน|เสมารักษ์|โปร่งใส|คุณธรรม/i, Icon: ShieldCheck },
  { match: /ปพ\.?\s*1|ปพ\.?\s*5|ทะเบียน|เอกสาร|วัดผล/i, Icon: FileText },
  { match: /pisa|วิชาการ|สมรรถนะ|เรียน/i, Icon: GraduationCap },
  { match: /คู่มือ|ห้องสมุด|book/i, Icon: BookOpen },
  { match: /แผน|นำทาง|campus/i, Icon: Compass },
];

const DEFAULT_ICONS = [GraduationCap, Award, ShieldCheck, FileText, Compass, Laptop, Globe];

// Subtle, theme-coherent surface variations using only emerald-* / teal-* tokens
const COVER_VARIANTS = [
  'bg-gradient-to-br from-emerald-50 via-white to-teal-50/90',
  'bg-gradient-to-tr from-teal-50 via-emerald-50/60 to-white',
  'bg-gradient-to-bl from-emerald-100/60 via-white to-emerald-50/80',
  'bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-emerald-100/50',
  'bg-gradient-to-br from-teal-100/50 via-white to-emerald-50/90',
  'bg-gradient-to-tl from-emerald-50 via-white to-teal-100/60',
];

function extractShortCode(title = '') {
  const text = String(title || '');
  const paren = text.match(/\(([^)]{2,18})\)/);
  if (paren) {
    const token = paren[1].trim().split(/\s+/)[0];
    if (/^[A-Za-z0-9.-]{2,6}$/.test(token)) return token.toUpperCase();
  }
  const ppMatch = text.match(/ปพ\.?\s*\d/);
  if (ppMatch) return ppMatch[0].replace(/\s+/g, '');
  const upperMatch = text.match(/\b[A-Z]{2,5}\b/);
  if (upperMatch) return upperMatch[0];
  return '';
}

function pickIcon(item, index) {
  const hay = `${item?.title || ''} ${item?.category || ''} ${item?.badge || ''}`;
  const found = ICON_MATCHERS.find((m) => m.match.test(hay));
  if (found) return found.Icon;
  return DEFAULT_ICONS[index % DEFAULT_ICONS.length];
}

function CoverPattern({ variant }) {
  const idx = variant % 4;
  if (idx === 0) {
    return (
      <svg
        className="absolute inset-0 w-full h-full text-emerald-600/[0.08] pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="esrv-dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.25" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#esrv-dots)" />
      </svg>
    );
  }
  if (idx === 1) {
    return (
      <svg
        className="absolute inset-0 w-full h-full text-teal-600/[0.07] pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="esrv-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#esrv-grid)" />
      </svg>
    );
  }
  if (idx === 2) {
    return (
      <>
        <div className="absolute -right-8 -top-10 w-32 h-32 rounded-full border-[14px] border-emerald-500/[0.08] pointer-events-none" />
        <div className="absolute -left-6 -bottom-8 w-24 h-24 rounded-full bg-teal-500/[0.07] pointer-events-none" />
      </>
    );
  }
  return (
    <svg
      className="absolute inset-0 w-full h-full text-emerald-600/[0.06] pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="esrv-diag"
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <line x1="0" y1="0" x2="0" y2="20" stroke="currentColor" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#esrv-diag)" />
    </svg>
  );
}

/**
 * Displays an E-Service app banner image when provided, or a clean,
 * distinct theme-matched default cover when empty or failing to load.
 */
export default function EServiceCardMedia({
  item,
  index = 0,
  badge = null,
  className = 'aspect-[16/7]',
  showImage = true,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const src = showImage && item?.image ? String(item.image).trim() : '';
  const hasValidImage = Boolean(src && failedSrc !== src);

  const IconComp = useMemo(() => pickIcon(item, index), [item, index]);
  const shortCode = useMemo(() => extractShortCode(item?.title), [item?.title]);
  const surfaceClass = COVER_VARIANTS[index % COVER_VARIANTS.length];

  return (
    <div
      className={`relative w-full overflow-hidden border-b border-emerald-100/80 bg-emerald-50/50 ${className}`}
    >
      {hasValidImage ? (
        <img
          src={src}
          alt={item?.title || 'E-Service'}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="w-full h-full object-cover transition duration-300 group-hover:scale-105 group-hover/item:scale-105"
        />
      ) : (
        <div
          className={`relative w-full h-full flex items-center justify-center ${surfaceClass}`}
        >
          <CoverPattern variant={index} />

          {/* Subtle background watermark acronym for instant visual scanning */}
          {shortCode && (
            <span
              className="absolute right-3 bottom-1.5 text-2xl sm:text-3xl font-black tracking-tight text-emerald-700/[0.09] select-none pointer-events-none leading-none"
              aria-hidden="true"
            >
              {shortCode}
            </span>
          )}

          {/* Centered emblem */}
          <div className="relative flex items-center gap-2.5 px-4">
            <div className="w-11 h-11 rounded-2xl bg-white/95 border border-emerald-200/80 shadow-xs flex items-center justify-center text-emerald-600 transition duration-300 group-hover:scale-105 group-hover/item:scale-105 group-hover:border-emerald-300 group-hover/item:border-emerald-300">
              <IconComp className="w-5 h-5" />
            </div>
            {shortCode && (
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-extrabold tracking-wide text-emerald-900/85">
                  {shortCode}
                </span>
                <span className="text-[10px] font-medium text-emerald-700/70 uppercase tracking-wider">
                  Online Service
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {badge && (
        <div className="absolute top-2.5 left-2.5 max-w-[calc(100%-1.25rem)] z-10">
          {badge}
        </div>
      )}
    </div>
  );
}
