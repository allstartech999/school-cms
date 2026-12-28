import React from 'react';
import { Calendar } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

export default function TimelineBlock({
  title = '',
  subtitle = '',
  items = [],
  editable = false,
  onPatchProps,
}) {
  const safeItems = Array.isArray(items) ? items : [];
  if (!editable && safeItems.length === 0) return null;

  const updateItem = (idx, patch) => {
    onPatchProps?.({
      items: safeItems.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    });
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle || editable) && (
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              <InlineText
                editable={editable}
                value={title}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อไทม์ไลน์ / กำหนดการ..."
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

      <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2.5 sm:before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-200">
        {safeItems.map((item, idx) => (
          <div key={idx} className="relative group/item">
            <span className="absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-emerald-600 border-4 border-white shadow-sm flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
            </span>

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

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition">
              {(item.date || editable) && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70 text-[11px] font-bold mb-2">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <InlineText
                    editable={editable}
                    value={item.date || ''}
                    onChange={(val) => updateItem(idx, { date: val })}
                    placeholder="วันที่ / พ.ศ."
                  />
                </div>
              )}
              {(item.title || editable) && (
                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  <InlineText
                    editable={editable}
                    value={item.title || ''}
                    onChange={(val) => updateItem(idx, { title: val })}
                    placeholder="หัวข้อเหตุการณ์"
                  />
                </h3>
              )}
              {(item.description || editable) && (
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  <InlineText
                    editable={editable}
                    value={item.description || ''}
                    onChange={(val) => updateItem(idx, { description: val })}
                    placeholder="รายละเอียด..."
                    multiline={true}
                    className="block"
                  />
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {editable && (
        <div className="mt-5 flex justify-center">
          <InlineAddButton
            label="เพิ่มเหตุการณ์ในไทม์ไลน์"
            onClick={() =>
              onPatchProps?.({
                items: [...safeItems, { date: 'วันที่', title: 'เหตุการณ์ใหม่', description: 'รายละเอียด' }],
              })
            }
          />
        </div>
      )}
    </section>
  );
}
