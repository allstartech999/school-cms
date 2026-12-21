import React from 'react';

const LAYOUT_CLASSES = {
  '1': ['grid-cols-1', ['col-span-1']],
  '2-equal': ['grid-cols-1 md:grid-cols-2', ['col-span-1', 'col-span-1']],
  '2-left-wide': ['grid-cols-1 md:grid-cols-12', ['md:col-span-8', 'md:col-span-4']],
  '2-right-wide': ['grid-cols-1 md:grid-cols-12', ['md:col-span-4', 'md:col-span-8']],
  '3-equal': ['grid-cols-1 md:grid-cols-3', ['col-span-1', 'col-span-1', 'col-span-1']],
  '4-equal': ['grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', ['col-span-1', 'col-span-1', 'col-span-1', 'col-span-1']],
};

const GAP_CLASSES = {
  sm: 'gap-3',
  md: 'gap-6',
  lg: 'gap-10',
};

const ALIGN_CLASSES = {
  top: 'items-start',
  center: 'items-center',
  stretch: 'items-stretch',
};

export default function ColumnsBlock({
  layout = '2-equal',
  gap = 'md',
  align = 'top',
  columns = [],
  renderNestedBlocks,
}) {
  const [gridCls, spanList] = LAYOUT_CLASSES[layout] || LAYOUT_CLASSES['2-equal'];
  const gapCls = GAP_CLASSES[gap] || GAP_CLASSES.md;
  const alignCls = ALIGN_CLASSES[align] || ALIGN_CLASSES.top;
  const cols = Array.isArray(columns) ? columns : [];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
      <div className={`grid ${gridCls} ${gapCls} ${alignCls}`}>
        {spanList.map((spanCls, colIdx) => {
          const childBlocks = Array.isArray(cols[colIdx]) ? cols[colIdx] : [];
          return (
            <div key={colIdx} className={`${spanCls} min-w-0 space-y-4`}>
              {childBlocks.length > 0 && renderNestedBlocks ? (
                renderNestedBlocks(childBlocks)
              ) : (
                <div className="p-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-xs text-slate-400">
                  คอลัมน์ที่ {colIdx + 1} (ว่าง)
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
