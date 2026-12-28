import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

export default function AccordionFaqBlock({
  title,
  subtitle,
  items = [],
  editable = false,
  onPatchProps,
}) {
  const [openIndices, setOpenIndices] = useState([0]);
  const safeItems = Array.isArray(items) ? items : [];

  if (!editable && safeItems.length === 0) return null;

  const toggle = (idx) => {
    if (openIndices.includes(idx)) {
      setOpenIndices(openIndices.filter((i) => i !== idx));
    } else {
      setOpenIndices([...openIndices, idx]);
    }
  };

  const updateItem = (idx, patch) => {
    onPatchProps?.({
      items: safeItems.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    });
  };

  return (
    <section className="my-12 py-8 max-w-4xl mx-auto">
      {(title || subtitle || editable) && (
        <div className="text-center mb-8 space-y-2">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              <InlineText
                editable={editable}
                value={title || ''}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="คำถามที่พบบ่อย (FAQ)"
              />
            </h2>
          )}
          {(subtitle || editable) && (
            <p className="text-sm sm:text-base text-slate-600">
              <InlineText
                editable={editable}
                value={subtitle || ''}
                onChange={(val) => onPatchProps?.({ subtitle: val })}
                placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
              />
            </p>
          )}
        </div>
      )}

      <div className="space-y-3">
        {safeItems.map((item, idx) => {
          const isOpen = editable ? true : openIndices.includes(idx);
          return (
            <div
              key={idx}
              className="relative group/item bg-white rounded-2xl border border-slate-200 overflow-visible shadow-2xs transition-colors"
            >
              {editable && (
                <div className="absolute -top-3 right-3">
                  <InlineItemToolbar
                    index={idx}
                    total={safeItems.length}
                    onMoveUp={(i) => onPatchProps?.({ items: moveArrayItem(safeItems, i, -1) })}
                    onMoveDown={(i) => onPatchProps?.({ items: moveArrayItem(safeItems, i, 1) })}
                    onDelete={(i) => onPatchProps?.({ items: safeItems.filter((_, j) => j !== i) })}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={editable ? undefined : () => toggle(idx)}
                className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4 font-bold text-slate-800 hover:text-emerald-700 transition-colors"
              >
                <span className="text-sm sm:text-base flex-1 min-w-0">
                  <InlineText
                    editable={editable}
                    value={item.q || ''}
                    onChange={(val) => updateItem(idx, { q: val })}
                    placeholder="พิมพ์คำถาม..."
                  />
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-emerald-600 transition-transform duration-300 shrink-0 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                  <InlineText
                    editable={editable}
                    value={item.a || ''}
                    onChange={(val) => updateItem(idx, { a: val })}
                    placeholder="พิมพ์คำตอบที่นี่..."
                    multiline={true}
                    className="block"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editable && (
        <div className="mt-4 flex justify-center">
          <InlineAddButton
            label="เพิ่มคำถาม FAQ"
            onClick={() =>
              onPatchProps?.({
                items: [...safeItems, { q: 'คำถามใหม่', a: 'คลิกเพื่อพิมพ์คำตอบ' }],
              })
            }
          />
        </div>
      )}
    </section>
  );
}
