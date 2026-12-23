import React, { useState } from 'react';
import { Flame, X, ZoomIn } from 'lucide-react';
import { buildDefaultEmblems, parseSchoolProfile } from './schoolProfileUtils';

export default function SchoolEmblemsBlock(props) {
  const { siteSettings } = props;
  const profile = parseSchoolProfile(siteSettings);

  const schoolFullName =
    props.schoolFullName || profile.schoolFullName || siteSettings?.school_name || 'สถานศึกษา';
  const title = props.title !== undefined ? props.title : 'ตราสัญลักษณ์โรงเรียน';
  const subtitle =
    props.subtitle !== undefined ? props.subtitle : `เครื่องหมายประจำ${schoolFullName}`;
  const captionTitle = props.captionTitle || `ตราสัญลักษณ์${schoolFullName}`;
  const captionSubtitle =
    props.captionSubtitle !== undefined
      ? props.captionSubtitle
      : profile.paliMotto?.pali || '';

  const rawItems = Array.isArray(props.items)
    ? props.items.filter((item) => item && (item.url || item.caption))
    : buildDefaultEmblems(props, siteSettings);

  const [lightboxItem, setLightboxItem] = useState(null);

  if (rawItems.length === 0) return null;

  const gridColsCls =
    rawItems.length === 1
      ? 'max-w-sm mx-auto grid-cols-1'
      : rawItems.length === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2">
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        {(title || subtitle) && (
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              {title && (
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
        )}

        <div className={`grid ${gridColsCls} gap-6 items-stretch`}>
          {rawItems.map((item, idx) => {
            const imgSrc = item.url || '/images/placeholder-logo.svg';
            const altText = item.alt || item.caption || `ตราสัญลักษณ์${schoolFullName}`;
            return (
              <div
                key={idx}
                className="bg-slate-50/70 rounded-2xl p-6 border border-slate-200/70 flex flex-col items-center justify-between text-center group hover:border-emerald-300 transition-all"
              >
                <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center p-2">
                  <img
                    src={imgSrc}
                    alt={altText}
                    className="max-w-full max-h-full object-contain filter drop-shadow-md group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                    onClick={() => setLightboxItem({ url: imgSrc, caption: item.caption || captionTitle })}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/images/placeholder-logo.svg';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxItem({ url: imgSrc, caption: item.caption || captionTitle })}
                    className="absolute bottom-2 right-2 p-2 rounded-xl bg-white/90 shadow-xs border border-slate-200 text-slate-600 hover:text-emerald-600 transition cursor-pointer"
                    title="ขยายภาพ"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
                {item.caption && (
                  <span className="text-xs font-semibold text-slate-600 mt-3">
                    {item.caption}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-xl max-h-[85vh] bg-white rounded-3xl p-6 flex flex-col items-center justify-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxItem.url}
              alt={lightboxItem.caption || 'ตราสัญลักษณ์ขยายใหญ่'}
              className="max-w-full max-h-[65vh] object-contain filter drop-shadow-xl"
            />
            <div className="mt-4 text-center">
              <h3 className="font-bold text-sm text-slate-900">{lightboxItem.caption || captionTitle}</h3>
              {captionSubtitle && (
                <p className="text-xs text-slate-500 mt-0.5">{captionSubtitle}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
