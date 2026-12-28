import React, { useRef } from 'react';
import { ArrowUp, ArrowDown, Trash2, Plus } from 'lucide-react';

/**
 * Small floating hover toolbar for array items rendered directly on the visual canvas.
 */
export function InlineItemToolbar({
  index,
  total,
  onMoveUp,
  onMoveDown,
  onDelete,
  className = '',
  alwaysVisible = false,
}) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center gap-0.5 bg-white/95 backdrop-blur-xs border border-neutral-200 rounded-full px-1 py-0.5 shadow-sm z-20 ${
        alwaysVisible
          ? 'opacity-100'
          : 'opacity-0 group-hover/item:opacity-100 focus-within:opacity-100 transition-opacity'
      } ${className}`}
    >
      {onMoveUp && (
        <button
          type="button"
          disabled={index <= 0}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onMoveUp(index);
          }}
          title="เลื่อนขึ้น/ซ้าย"
          className="p-1 rounded-full text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
        >
          <ArrowUp className="w-3 h-3" />
        </button>
      )}
      {onMoveDown && (
        <button
          type="button"
          disabled={index >= total - 1}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onMoveDown(index);
          }}
          title="เลื่อนลง/ขวา"
          className="p-1 rounded-full text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
        >
          <ArrowDown className="w-3 h-3" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete(index);
          }}
          title="ลบรายการนี้"
          className="p-1 rounded-full text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

/**
 * Clean inline dashed button to append a new item directly inside a block on the canvas.
 */
export function InlineAddButton({ label = 'เพิ่มรายการ', onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-emerald-400/80 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-700 text-xs font-semibold transition cursor-pointer ${className}`}
    >
      <Plus className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );
}

/**
 * Utility helper to immutably move an array item by delta (-1 or +1).
 */
export function moveArrayItem(list, index, delta) {
  const arr = Array.isArray(list) ? [...list] : [];
  const nextIdx = index + delta;
  if (nextIdx < 0 || nextIdx >= arr.length) return arr;
  const [moved] = arr.splice(index, 1);
  arr.splice(nextIdx, 0, moved);
  return arr;
}
