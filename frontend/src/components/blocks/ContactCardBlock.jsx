import React from 'react';
import { MapPin, Phone, Mail, Clock, ExternalLink } from 'lucide-react';

function sanitizeEmbedUrl(raw = '') {
  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  // Allow extracting src if user pasted a full <iframe> snippet
  const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  const url = srcMatch ? srcMatch[1] : trimmed;
  return /^https:\/\//i.test(url) ? url : '';
}

export default function ContactCardBlock({
  title = 'ติดต่อโรงเรียน',
  subtitle = '',
  address = '',
  phone = '',
  email = '',
  officeHours = '',
  mapEmbedUrl = '',
  externalMapUrl = '',
  siteSettings,
}) {
  const displayAddress = address || siteSettings?.school_address || '';
  const displayPhone = phone || siteSettings?.school_phone || '';
  const displayEmail = email || siteSettings?.school_email || '';
  const safeEmbed = sanitizeEmbedUrl(mapEmbedUrl);
  const safeExternal = /^https?:\/\//i.test(String(externalMapUrl).trim())
    ? String(externalMapUrl).trim()
    : '';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle) && (
        <div className="mb-6">
          {title && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <span className="w-2 h-7 bg-emerald-600 rounded-full inline-block shrink-0" />
              <span>{title}</span>
            </h2>
          )}
          {subtitle && (
            <p className="mt-2 text-sm sm:text-base text-slate-600">{subtitle}</p>
          )}
        </div>
      )}

      <div className={`grid grid-cols-1 ${safeEmbed ? 'lg:grid-cols-12' : ''} gap-6`}>
        <div
          className={`${
            safeEmbed ? 'lg:col-span-5' : ''
          } bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-5`}
        >
          {displayAddress && (
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  ที่อยู่
                </div>
                <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line mt-0.5">
                  {displayAddress}
                </div>
              </div>
            </div>
          )}

          {displayPhone && (
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  โทรศัพท์
                </div>
                <a
                  href={`tel:${displayPhone.replace(/[^\d+]/g, '')}`}
                  className="text-sm font-semibold text-slate-800 hover:text-emerald-700 mt-0.5 inline-block"
                >
                  {displayPhone}
                </a>
              </div>
            </div>
          )}

          {displayEmail && (
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  อีเมล
                </div>
                <a
                  href={`mailto:${displayEmail}`}
                  className="text-sm font-semibold text-slate-800 hover:text-emerald-700 mt-0.5 inline-block break-all"
                >
                  {displayEmail}
                </a>
              </div>
            </div>
          )}

          {officeHours && (
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  เวลาทำการ
                </div>
                <div className="text-sm text-slate-800 mt-0.5 whitespace-pre-line">
                  {officeHours}
                </div>
              </div>
            </div>
          )}

          {safeExternal && (
            <a
              href={safeExternal}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>เปิดนำทางด้วย Google Maps</span>
            </a>
          )}
        </div>

        {safeEmbed && (
          <div className="lg:col-span-7 bg-slate-100 rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden min-h-[300px]">
            <iframe
              src={safeEmbed}
              title={title || 'Google Maps'}
              className="w-full h-full min-h-[300px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}
      </div>
    </section>
  );
}
