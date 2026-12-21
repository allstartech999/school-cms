import React, { useState } from 'react';

export default function TabsSectionBlock({
  title = '',
  subtitle = '',
  tabs = [],
}) {
  const [activeIdx, setActiveIdx] = useState(0);

  if (!Array.isArray(tabs) || tabs.length === 0) return null;

  const safeIdx = activeIdx >= tabs.length ? 0 : activeIdx;
  const activeTab = tabs[safeIdx] || {};

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle) && (
        <div className="text-center max-w-2xl mx-auto mb-6 space-y-2">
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

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 border-b border-slate-200/80">
          {tabs.map((tab, idx) => {
            const isActive = idx === safeIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white hover:text-emerald-700'
                }`}
              >
                {tab.label || `แท็บ ${idx + 1}`}
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-7 space-y-3">
          {activeTab.heading && (
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              {activeTab.heading}
            </h3>
          )}
          {activeTab.content && (
            <div className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {activeTab.content}
            </div>
          )}
          {!activeTab.heading && !activeTab.content && (
            <p className="text-xs text-slate-400">ยังไม่มีเนื้อหาในแท็บนี้</p>
          )}
        </div>
      </div>
    </section>
  );
}
