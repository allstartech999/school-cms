import React from 'react';
import { Calendar } from 'lucide-react';

export default function TimelineBlock({
  title = '',
  subtitle = '',
  items = [],
}) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle) && (
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          {title && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-sm sm:text-base text-slate-600">{subtitle}</p>
          )}
        </div>
      )}

      <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2.5 sm:before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-200">
        {items.map((item, idx) => (
          <div key={idx} className="relative">
            <span className="absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-emerald-600 border-4 border-white shadow-sm flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
            </span>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition">
              {item.date && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70 text-[11px] font-bold mb-2">
                  <Calendar className="w-3 h-3" />
                  <span>{item.date}</span>
                </div>
              )}
              {item.title && (
                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {item.title}
                </h3>
              )}
              {item.description && (
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {item.description}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
