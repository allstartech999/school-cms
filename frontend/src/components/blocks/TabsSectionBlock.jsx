import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import { InlineAddButton } from '../admin/inline/InlineListControls';

export default function TabsSectionBlock({
  title = '',
  subtitle = '',
  tabs = [],
  editable = false,
  onPatchProps,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const safeTabs = Array.isArray(tabs) ? tabs : [];

  if (!editable && safeTabs.length === 0) return null;

  const safeIdx = activeIdx >= safeTabs.length ? 0 : activeIdx;
  const activeTab = safeTabs[safeIdx] || {};

  const updateTab = (idx, patch) => {
    onPatchProps?.({
      tabs: safeTabs.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
    });
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle || editable) && (
        <div className="text-center max-w-2xl mx-auto mb-6 space-y-2">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              <InlineText
                editable={editable}
                value={title}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อหมวดหมู่แบบแท็บ..."
              />
            </h2>
          )}
          {(subtitle || editable) && (
            <p className="text-sm sm:text-base text-slate-600">
              <InlineText
                editable={editable}
                value={subtitle}
                onChange={(val) => onPatchProps?.({ subtitle: val })}
                placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
              />
            </p>
          )}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-50 border-b border-slate-200/80">
          {safeTabs.map((tab, idx) => {
            const isActive = idx === safeIdx;
            return (
              <div
                key={idx}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white hover:text-emerald-700'
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIdx(idx);
                }}
              >
                <InlineText
                  editable={editable && isActive}
                  value={tab.label || `แท็บ ${idx + 1}`}
                  onChange={(val) => updateTab(idx, { label: val })}
                  placeholder={`แท็บ ${idx + 1}`}
                  stopClick={isActive}
                  className={isActive ? 'text-white' : ''}
                />
                {editable && safeTabs.length > 1 && isActive && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const next = safeTabs.filter((_, j) => j !== idx);
                      onPatchProps?.({ tabs: next });
                      setActiveIdx(0);
                    }}
                    title="ลบแท็บนี้"
                    className="ml-1 p-0.5 rounded hover:bg-white/20 text-white/80 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          {editable && (
            <InlineAddButton
              label="เพิ่มแท็บ"
              onClick={() => {
                const next = [
                  ...safeTabs,
                  { label: `แท็บ ${safeTabs.length + 1}`, heading: '', content: '' },
                ];
                onPatchProps?.({ tabs: next });
                setActiveIdx(next.length - 1);
              }}
              className="py-1 px-2.5 text-[11px]"
            />
          )}
        </div>

        <div className="p-5 sm:p-7 space-y-3">
          {(activeTab.heading || editable) && (
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              <InlineText
                editable={editable}
                value={activeTab.heading || ''}
                onChange={(val) => updateTab(safeIdx, { heading: val })}
                placeholder="หัวข้อในแท็บนี้ (ไม่บังคับ)"
              />
            </h3>
          )}
          {(activeTab.content || editable) ? (
            <div className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              <InlineText
                editable={editable}
                value={activeTab.content || ''}
                onChange={(val) => updateTab(safeIdx, { content: val })}
                placeholder="คลิกเพื่อพิมพ์เนื้อหาในแท็บนี้..."
                multiline={true}
                className="block min-h-[60px]"
              />
            </div>
          ) : (
            <p className="text-xs text-slate-400">ยังไม่มีเนื้อหาในแท็บนี้</p>
          )}
        </div>
      </div>
    </section>
  );
}
