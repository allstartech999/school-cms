import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Link2,
} from 'lucide-react';
import ColorPicker from './ColorPicker';

const DEFAULT_COLORS = [
  '#047857',
  '#0284c7',
  '#d97706',
  '#0d9488',
  '#be123c',
  '#4f46e5',
  '#7c3aed',
  '#0f766e',
];

function parseLinks(raw) {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      name: item?.name || '',
      short: item?.short || '',
      url: item?.url || '',
      logo_url: item?.logo_url || '',
      color: item?.color || '#047857',
    }));
  } catch {
    return [];
  }
}

function PartnerBadgePreview({ item }) {
  const [imgError, setImgError] = useState(false);
  const bgColor = item.color || '#047857';
  const shortText = (item.short || (item.name || '?').slice(0, 3)).trim();

  if (item.logo_url && !imgError) {
    return (
      <img
        src={item.logo_url}
        alt={item.name || 'logo'}
        onError={() => setImgError(true)}
        className="w-10 h-10 rounded-xl object-contain bg-white border border-neutral-200 p-1 shrink-0"
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: bgColor }}
      className="w-10 h-10 rounded-xl text-white font-bold text-[11px] flex items-center justify-center shrink-0 shadow-xs px-1 text-center leading-tight"
    >
      {shortText || '?'}
    </div>
  );
}

export default function PartnerLinksEditor({ value, onChange }) {
  const items = useMemo(() => parseLinks(value), [value]);
  const [expandedIndex, setExpandedIndex] = useState(null);

  const emitChange = (nextItems) => {
    onChange(JSON.stringify(nextItems));
  };

  const handleFieldChange = (index, field, fieldValue) => {
    const next = items.map((item, idx) =>
      idx === index ? { ...item, [field]: fieldValue } : item
    );
    emitChange(next);
  };

  const handleAdd = () => {
    const nextColor = DEFAULT_COLORS[items.length % DEFAULT_COLORS.length];
    const next = [
      ...items,
      {
        name: '',
        short: '',
        url: '',
        logo_url: '',
        color: nextColor,
      },
    ];
    emitChange(next);
    setExpandedIndex(next.length - 1);
  };

  const handleRemove = (index) => {
    const next = items.filter((_, idx) => idx !== index);
    emitChange(next);
    if (expandedIndex === index) {
      setExpandedIndex(null);
    } else if (expandedIndex !== null && expandedIndex > index) {
      setExpandedIndex(expandedIndex - 1);
    }
  };

  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const next = [...items];
    const temp = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = temp;
    emitChange(next);
    if (expandedIndex === index) {
      setExpandedIndex(targetIndex);
    } else if (expandedIndex === targetIndex) {
      setExpandedIndex(index);
    }
  };

  return (
    <div className="space-y-3">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-neutral-800">
            รายการหน่วยงาน
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 text-neutral-600">
            {items.length} แห่ง
          </span>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>เพิ่มหน่วยงาน</span>
        </button>
      </div>

      {/* Items List */}
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50/70 p-6 text-center space-y-2">
          <Link2 className="w-8 h-8 text-neutral-300 mx-auto" />
          <p className="text-sm font-medium text-neutral-700">
            ยังไม่มีรายการหน่วยงาน
          </p>
          <p className="text-xs text-neutral-500">
            กดปุ่ม &ldquo;เพิ่มหน่วยงาน&rdquo; เพื่อเริ่มเพิ่มลิงก์หน่วยงานราชการหรือเครือข่ายการศึกษา
          </p>
          <button
            type="button"
            onClick={handleAdd}
            className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มหน่วยงานแรก</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const isExpanded = expandedIndex === idx;
            const idPrefix = `partner-item-${idx}`;

            return (
              <div
                key={idx}
                className={`rounded-xl border transition-all bg-white ${
                  isExpanded
                    ? 'border-emerald-300 ring-2 ring-emerald-500/10 shadow-xs'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                {/* Compact Row Header */}
                <div className="flex items-center gap-3 p-3">
                  <button
                    type="button"
                    onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <PartnerBadgePreview key={item.logo_url} item={item} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-neutral-900 truncate">
                        {item.name || (
                          <span className="text-neutral-400 font-normal">
                            ยังไม่ได้ระบุชื่อหน่วยงาน
                          </span>
                        )}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 text-xs text-neutral-500 truncate">
                        {item.short && (
                          <span className="font-medium text-neutral-600 bg-neutral-100 px-1.5 py-0.5 rounded text-[11px] shrink-0">
                            {item.short}
                          </span>
                        )}
                        <span className="truncate">
                          {item.url || 'ยังไม่ได้ระบุลิงก์เว็บไซต์'}
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
                        isExpanded ? 'rotate-90 text-emerald-600' : ''
                      }`}
                    />
                  </button>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-0.5 shrink-0 border-l border-neutral-100 pl-2">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      title="เลื่อนขึ้น"
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === items.length - 1}
                      title="เลื่อนลง"
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      title="ลบหน่วยงานนี้"
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Expanded Edit Fields */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-neutral-100 bg-neutral-50/50 rounded-b-xl space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 space-y-1">
                        <label
                          htmlFor={`${idPrefix}-name`}
                          className="block text-sm font-medium text-neutral-700"
                        >
                          ชื่อหน่วยงาน <span className="text-red-500">*</span>
                        </label>
                        <input
                          id={`${idPrefix}-name`}
                          type="text"
                          value={item.name}
                          placeholder="เช่น กระทรวงศึกษาธิการ"
                          onChange={(e) =>
                            handleFieldChange(idx, 'name', e.target.value)
                          }
                          className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`${idPrefix}-short`}
                          className="block text-sm font-medium text-neutral-700"
                        >
                          ตัวย่อ
                        </label>
                        <input
                          id={`${idPrefix}-short`}
                          type="text"
                          value={item.short}
                          placeholder="เช่น MOE"
                          onChange={(e) =>
                            handleFieldChange(idx, 'short', e.target.value)
                          }
                          className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`${idPrefix}-url`}
                        className="block text-sm font-medium text-neutral-700"
                      >
                        ลิงก์เว็บไซต์ <span className="text-red-500">*</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id={`${idPrefix}-url`}
                          type="url"
                          value={item.url}
                          placeholder="https://www.moe.go.th/"
                          onChange={(e) =>
                            handleFieldChange(idx, 'url', e.target.value)
                          }
                          className="flex-1 py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 outline-none"
                        />
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="เปิดดูลิงก์"
                            className="p-2.5 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-500 hover:text-emerald-600 transition shrink-0"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div className="sm:col-span-2 space-y-1">
                        <label
                          htmlFor={`${idPrefix}-logo`}
                          className="block text-sm font-medium text-neutral-700"
                        >
                          ลิงก์รูปโลโก้ <span className="text-xs text-neutral-400 font-normal">(ไม่บังคับ)</span>
                        </label>
                        <input
                          id={`${idPrefix}-logo`}
                          type="url"
                          value={item.logo_url}
                          placeholder="เว้นว่างไว้เพื่อใช้ป้ายตัวย่อและสีพื้นหลัง"
                          onChange={(e) =>
                            handleFieldChange(idx, 'logo_url', e.target.value)
                          }
                          className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 outline-none"
                        />
                      </div>

                      <ColorPicker
                        id={`${idPrefix}-color`}
                        label="สีป้ายตัวย่อ"
                        value={item.color || '#047857'}
                        fallback="#047857"
                        onChange={(hex) =>
                          handleFieldChange(idx, 'color', hex)
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <button
          type="button"
          onClick={handleAdd}
          className="w-full py-2.5 rounded-xl border border-dashed border-neutral-300 hover:border-emerald-400 hover:bg-emerald-50/40 text-neutral-600 hover:text-emerald-700 text-sm font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มหน่วยงานอีกหนึ่งรายการ</span>
        </button>
      )}
    </div>
  );
}
