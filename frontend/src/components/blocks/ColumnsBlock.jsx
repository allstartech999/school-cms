import React from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';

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

const CHILD_BLOCK_DEFAULTS = {
  rich_text: { label: 'ข้อความ/บทความ', props: { heading: '', content: 'คลิกเพื่อพิมพ์เนื้อหา...', container: 'normal' } },
  callout_banner: { label: 'แบนเนอร์ประกาศ', props: { heading: 'ประกาศสำคัญ', description: 'รายละเอียด...', tone: 'emerald' } },
  stats_bar: { label: 'แถบตัวเลขสถิติ', props: { title: '', items: [{ value: '100+', label: 'นักเรียน' }] } },
  spacer_divider: { label: 'เส้นคั่น/เว้นระยะ', props: { size: 'sm', style: 'solid' } },
};

export default function ColumnsBlock({
  layout = '2-equal',
  gap = 'md',
  align = 'top',
  columns = [],
  renderNestedBlocks,
  editable = false,
  onPatchProps,
}) {
  const [gridCls, spanList] = LAYOUT_CLASSES[layout] || LAYOUT_CLASSES['2-equal'];
  const gapCls = GAP_CLASSES[gap] || GAP_CLASSES.md;
  const alignCls = ALIGN_CLASSES[align] || ALIGN_CLASSES.top;
  const cols = Array.isArray(columns) ? columns : [];

  const setColBlocks = (colIdx, nextList) => {
    const nextCols = spanList.map((_, i) => (Array.isArray(cols[i]) ? [...cols[i]] : []));
    nextCols[colIdx] = nextList;
    onPatchProps?.({ columns: nextCols });
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
      <div className={`grid ${gridCls} ${gapCls} ${alignCls}`}>
        {spanList.map((spanCls, colIdx) => {
          const childBlocks = Array.isArray(cols[colIdx]) ? cols[colIdx] : [];
          return (
            <div
              key={colIdx}
              className={`${spanCls} min-w-0 space-y-4 ${
                editable ? 'p-2 rounded-2xl border border-dashed border-neutral-200/80 hover:border-emerald-300 transition-colors' : ''
              }`}
            >
              {childBlocks.length > 0 && renderNestedBlocks ? (
                renderNestedBlocks(childBlocks, {
                  onPatchChild: (childIdx, patch) => {
                    const nextList = childBlocks.map((it, i) =>
                      i === childIdx ? { ...it, props: { ...(it.props || {}), ...patch } } : it
                    );
                    setColBlocks(colIdx, nextList);
                  },
                })
              ) : (
                <div className="p-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-xs text-slate-400">
                  คอลัมน์ที่ {colIdx + 1} (ว่าง)
                </div>
              )}

              {editable && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {childBlocks.length > 0 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setColBlocks(colIdx, childBlocks.slice(0, -1));
                        }}
                        title="ลบบล็อกสุดท้ายในคอลัมน์นี้"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-neutral-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>ลบบล็อกท้าย</span>
                      </button>
                    </div>
                  )}
                  <select
                    value=""
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const type = e.target.value;
                      if (!type || !CHILD_BLOCK_DEFAULTS[type]) return;
                      setColBlocks(colIdx, [
                        ...childBlocks,
                        { type, props: JSON.parse(JSON.stringify(CHILD_BLOCK_DEFAULTS[type].props)) },
                      ]);
                    }}
                    className="ml-auto py-1 px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold outline-none cursor-pointer"
                  >
                    <option value="">+ เพิ่มในคอลัมน์ {colIdx + 1}</option>
                    {Object.entries(CHILD_BLOCK_DEFAULTS).map(([type, meta]) => (
                      <option key={type} value={type}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
