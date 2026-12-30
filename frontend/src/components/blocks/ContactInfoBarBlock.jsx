import React from 'react';
import { Clock, Mail, Phone } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';

const TONE_MAP = {
  emerald: {
    bar: 'bg-emerald-900 text-emerald-50/95 border-emerald-950/30',
    icon: 'text-emerald-300',
    link: 'hover:text-white',
    muted: 'text-emerald-100/80',
  },
  slate: {
    bar: 'bg-slate-900 text-slate-100 border-slate-700/50',
    icon: 'text-emerald-400',
    link: 'hover:text-white',
    muted: 'text-slate-300',
  },
  white: {
    bar: 'bg-white text-slate-700 border-slate-200',
    icon: 'text-emerald-600',
    link: 'hover:text-emerald-700',
    muted: 'text-slate-500',
  },
  amber: {
    bar: 'bg-amber-50 text-amber-950 border-amber-200/80',
    icon: 'text-amber-700',
    link: 'hover:text-amber-800',
    muted: 'text-amber-900/80',
  },
};

export default function ContactInfoBarBlock({
  phone = '',
  email = '',
  officeHours = '',
  showPhone = true,
  showEmail = true,
  showOfficeHours = true,
  tone = 'emerald',
  syncFromSettings = true,
  fullBleed = false,
  siteSettings,
  editable = false,
  onPatchProps,
}) {
  const fallbackPhone = syncFromSettings !== false ? String(siteSettings?.school_phone || '').trim() : '';
  const fallbackEmail = syncFromSettings !== false ? String(siteSettings?.school_email || '').trim() : '';
  const fallbackHours = syncFromSettings !== false ? String(siteSettings?.school_office_hours || '').trim() : '';

  const effectivePhone = String(phone || '').trim() || fallbackPhone;
  const effectiveEmail = String(email || '').trim() || fallbackEmail;
  const effectiveHours = String(officeHours || '').trim() || fallbackHours;

  const displayPhone = showPhone !== false && (effectivePhone || editable);
  const displayEmail = showEmail !== false && (effectiveEmail || editable);
  const displayHours = showOfficeHours !== false && (effectiveHours || editable);
  const hasAny = displayPhone || displayEmail || displayHours;

  if (!editable && !hasAny) return null;

  const palette = TONE_MAP[tone] || TONE_MAP.emerald;
  const containerCls = fullBleed
    ? `${palette.bar} border-b w-full text-xs`
    : `${palette.bar} border rounded-2xl max-w-6xl mx-auto text-xs shadow-xs`;

  return (
    <div data-testid="contact-info-bar" className={containerCls}>
      <div
        className={`${
          fullBleed ? 'max-w-7xl mx-auto px-3 sm:px-5 lg:px-6' : 'px-4 sm:px-6'
        } min-h-8 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1`}
      >
        {!hasAny && editable ? (
          <span className={`text-xs italic ${palette.muted}`}>
            ปิดการแสดงเบอร์โทร อีเมล และเวลาทำการอยู่ — เปิดได้ในแผงตั้งค่าบล็อกด้านขวา
          </span>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0">
              {displayPhone && (
                editable ? (
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Phone className={`w-3.5 h-3.5 shrink-0 ${palette.icon}`} />
                    <InlineText
                      editable={true}
                      value={phone || ''}
                      onChange={(val) => onPatchProps?.({ phone: val })}
                      placeholder={fallbackPhone || 'เพิ่มเบอร์โทรศัพท์'}
                    />
                  </span>
                ) : (
                  <a
                    href={`tel:${effectivePhone}`}
                    className={`inline-flex items-center gap-1.5 transition truncate shrink-0 ${palette.link}`}
                  >
                    <Phone className={`w-3.5 h-3.5 shrink-0 ${palette.icon}`} />
                    <span>{effectivePhone}</span>
                  </a>
                )
              )}

              {displayEmail && (
                editable ? (
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Mail className={`w-3.5 h-3.5 shrink-0 ${palette.icon}`} />
                    <InlineText
                      editable={true}
                      value={email || ''}
                      onChange={(val) => onPatchProps?.({ email: val })}
                      placeholder={fallbackEmail || 'เพิ่มอีเมลติดต่อ'}
                    />
                  </span>
                ) : (
                  <a
                    href={`mailto:${effectiveEmail}`}
                    className={`hidden sm:inline-flex items-center gap-1.5 transition truncate ${palette.link}`}
                  >
                    <Mail className={`w-3.5 h-3.5 shrink-0 ${palette.icon}`} />
                    <span>{effectiveEmail}</span>
                  </a>
                )
              )}
            </div>

            {displayHours && (
              <div className={`flex items-center gap-1.5 shrink-0 ${palette.muted}`}>
                <Clock className={`w-3.5 h-3.5 shrink-0 ${palette.icon}`} />
                {editable ? (
                  <InlineText
                    editable={true}
                    value={officeHours || ''}
                    onChange={(val) => onPatchProps?.({ officeHours: val })}
                    placeholder={fallbackHours || 'เช่น จันทร์ – ศุกร์: 08:30 – 16:30 น.'}
                  />
                ) : (
                  <span>{effectiveHours}</span>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
