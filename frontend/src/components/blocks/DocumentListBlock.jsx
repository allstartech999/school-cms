import React from 'react';
import { FileText, Download, ExternalLink, Calendar, Folder } from 'lucide-react';

function sanitizeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  return /^(https?:\/\/|\/)/i.test(trimmed) ? trimmed : '#';
}

export default function DocumentListBlock({
  title = '',
  subtitle = '',
  layout = 'list', // 'list' | 'grid'
  items = [],
}) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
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

      <div
        className={
          layout === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
            : 'divide-y divide-slate-200/80 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden'
        }
      >
        {items.map((doc, idx) => {
          const href = sanitizeUrl(doc.url);
          const isPdf = /\.pdf(\?.*)?$/i.test(href);
          return (
            <div
              key={idx}
              className={
                layout === 'grid'
                  ? 'bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition flex flex-col justify-between gap-4'
                  : 'p-4 sm:p-5 hover:bg-emerald-50/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4'
              }
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                    isPdf
                      ? 'bg-red-50 text-red-600 border-red-200/70'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                  }`}
                >
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                    {doc.title || `เอกสารที่ ${idx + 1}`}
                  </div>
                  {doc.description && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {doc.description}
                    </p>
                  )}
                  {(doc.category || doc.date) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-500">
                      {doc.category && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                          <Folder className="w-3 h-3" />
                          {doc.category}
                        </span>
                      )}
                      {doc.date && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {doc.date}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {href && href !== '#' && (
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>เปิดดู</span>
                  </a>
                  <a
                    href={href}
                    download
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ดาวน์โหลด</span>
                  </a>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
