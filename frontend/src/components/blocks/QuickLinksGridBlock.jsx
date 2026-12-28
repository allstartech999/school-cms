import React from 'react';
import {
  Globe,
  GraduationCap,
  FileText,
  Users,
  BookOpen,
  Shield,
  Calendar,
  Phone,
  Sparkles,
  ExternalLink,
  Award,
  Building2,
} from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

const ICON_MAP = {
  Globe,
  GraduationCap,
  FileText,
  Users,
  BookOpen,
  Shield,
  Calendar,
  Phone,
  Sparkles,
  Award,
  Building2,
};

const COLOR_MAP = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 group-hover:bg-emerald-600 group-hover:text-white',
  blue: 'bg-sky-50 text-sky-700 border-sky-200/80 group-hover:bg-sky-600 group-hover:text-white',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/80 group-hover:bg-amber-600 group-hover:text-white',
  purple: 'bg-purple-50 text-purple-700 border-purple-200/80 group-hover:bg-purple-600 group-hover:text-white',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/80 group-hover:bg-rose-600 group-hover:text-white',
  slate: 'bg-slate-100 text-slate-700 border-slate-200 group-hover:bg-slate-800 group-hover:text-white',
};

function sanitizeUrl(url) {
  if (!url) return '#';
  const trimmed = String(url).trim();
  return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(trimmed) ? trimmed : '#';
}

export default function QuickLinksGridBlock({
  title = '',
  subtitle = '',
  columns = 3,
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

  const gridClass =
    {
      2: 'grid-cols-1 sm:grid-cols-2',
      3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
      4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    }[Number(columns)] || 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle || editable) && (
        <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              <InlineText
                editable={editable}
                value={title}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อลิงก์บริการด่วน..."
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

      <div className={`grid ${gridClass} gap-4`}>
        {safeItems.map((item, idx) => {
          const Icon = ICON_MAP[item.icon] || Globe;
          const colorCls = COLOR_MAP[item.color] || COLOR_MAP.emerald;
          const href = sanitizeUrl(item.url);
          const isExternal = /^https?:\/\//i.test(href);
          return (
            <a
              key={idx}
              href={href}
              target={isExternal && !editable ? '_blank' : undefined}
              rel={isExternal && !editable ? 'noopener noreferrer' : undefined}
              onClick={editable ? (e) => e.preventDefault() : undefined}
              className="relative group/item group bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-lg hover:border-emerald-300 transition duration-200 flex items-start gap-4"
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
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 transition-colors ${colorCls}`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base transition min-w-0 flex-1">
                    <InlineText
                      editable={editable}
                      value={item.title || ''}
                      onChange={(val) => updateItem(idx, { title: val })}
                      placeholder="ชื่อลิงก์บริการ"
                    />
                  </h3>
                  {isExternal && (
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                </div>
                {(item.description || editable) && (
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed line-clamp-2">
                    <InlineText
                      editable={editable}
                      value={item.description || ''}
                      onChange={(val) => updateItem(idx, { description: val })}
                      placeholder="คำอธิบายสั้นๆ"
                    />
                  </p>
                )}
              </div>
            </a>
          );
        })}
      </div>

      {editable && (
        <div className="mt-5 flex justify-center">
          <InlineAddButton
            label="เพิ่มลิงก์บริการ"
            onClick={() =>
              onPatchProps?.({
                items: [
                  ...safeItems,
                  { icon: 'Globe', color: 'emerald', title: 'ลิงก์ใหม่', description: 'คำอธิบาย', url: '#' },
                ],
              })
            }
          />
        </div>
      )}
    </section>
  );
}
