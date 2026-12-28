import React from 'react';
import InlineText from '../admin/inline/InlineText';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

export default function StatsBarBlock({
  title,
  items = [],
  editable = false,
  onPatchProps,
}) {
  const safeItems = Array.isArray(items) ? items : [];
  if (!editable && safeItems.length === 0) return null;

  const updateItem = (idx, patch) => {
    const next = safeItems.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onPatchProps?.({ items: next });
  };

  const gridCols =
    safeItems.length >= 4
      ? 'md:grid-cols-4'
      : safeItems.length === 3
      ? 'md:grid-cols-3'
      : 'md:grid-cols-2';

  return (
    <section className="my-8 py-6">
      {(title || editable) && (
        <h3 className="text-center text-sm font-bold tracking-widest text-emerald-800 uppercase mb-6">
          <InlineText
            editable={editable}
            value={title || ''}
            onChange={(val) => onPatchProps?.({ title: val })}
            placeholder="หัวข้อแถบสถิติ (ไม่บังคับ)"
          />
        </h3>
      )}
      <div className={`grid grid-cols-2 ${gridCols} gap-4 sm:gap-6`}>
        {safeItems.map((item, idx) => (
          <div
            key={idx}
            className="relative group/item bg-white rounded-3xl p-6 border border-emerald-100 shadow-sm hover:shadow-md transition-shadow text-center"
          >
            {editable && (
              <div className="absolute -top-3 right-2">
                <InlineItemToolbar
                  index={idx}
                  total={safeItems.length}
                  onMoveUp={(i) => onPatchProps?.({ items: moveArrayItem(safeItems, i, -1) })}
                  onMoveDown={(i) => onPatchProps?.({ items: moveArrayItem(safeItems, i, 1) })}
                  onDelete={(i) =>
                    onPatchProps?.({ items: safeItems.filter((_, j) => j !== i) })
                  }
                />
              </div>
            )}
            <div className="text-3xl sm:text-4xl lg:text-5xl font-black text-emerald-700 tracking-tight">
              <InlineText
                editable={editable}
                value={item.value || ''}
                onChange={(val) => updateItem(idx, { value: val })}
                placeholder="100+"
              />
            </div>
            <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-2">
              <InlineText
                editable={editable}
                value={item.label || ''}
                onChange={(val) => updateItem(idx, { label: val })}
                placeholder="คำอธิบาย"
              />
            </div>
          </div>
        ))}
      </div>
      {editable && (
        <div className="mt-4 flex justify-center">
          <InlineAddButton
            label="เพิ่มตัวเลขสถิติ"
            onClick={() =>
              onPatchProps?.({ items: [...safeItems, { value: '0', label: 'รายการใหม่' }] })
            }
          />
        </div>
      )}
    </section>
  );
}
