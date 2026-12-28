import React from 'react';
import {
  Brain,
  Sparkles,
  Rocket,
  Trophy,
  Book,
  Cpu,
  Shield,
  Users,
  GraduationCap,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

const ICON_MAP = {
  Brain,
  Sparkles,
  Rocket,
  Trophy,
  Book,
  Cpu,
  Shield,
  Users,
  GraduationCap,
  CheckCircle,
};

export default function FeatureGridBlock({
  title,
  subtitle,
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

  const colClasses = {
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
    4: 'sm:grid-cols-2 lg:grid-cols-4',
  }[columns] || 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="my-12">
      {(title || subtitle || editable) && (
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              <InlineText
                editable={editable}
                value={title || ''}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อจุดเด่น / คุณสมบัติ..."
              />
            </h2>
          )}
          {(subtitle || editable) && (
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              <InlineText
                editable={editable}
                value={subtitle || ''}
                onChange={(val) => onPatchProps?.({ subtitle: val })}
                placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
                multiline={true}
              />
            </p>
          )}
        </div>
      )}

      <div className={`grid grid-cols-1 ${colClasses} gap-6`}>
        {safeItems.map((item, idx) => {
          const IconComponent = ICON_MAP[item.icon] || HelpCircle;
          return (
            <div
              key={idx}
              className="relative group/item bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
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
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-5">
                  <IconComponent className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">
                  <InlineText
                    editable={editable}
                    value={item.title || ''}
                    onChange={(val) => updateItem(idx, { title: val })}
                    placeholder="หัวข้อรายการ"
                  />
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  <InlineText
                    editable={editable}
                    value={item.desc || ''}
                    onChange={(val) => updateItem(idx, { desc: val })}
                    placeholder="คำอธิบายรายการ..."
                    multiline={true}
                  />
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {editable && (
        <div className="mt-5 flex justify-center">
          <InlineAddButton
            label="เพิ่มการ์ดคุณสมบัติ"
            onClick={() =>
              onPatchProps?.({
                items: [
                  ...safeItems,
                  { icon: 'Sparkles', title: 'รายการใหม่', desc: 'คลิกเพื่อแก้ไขคำอธิบาย' },
                ],
              })
            }
          />
        </div>
      )}
    </section>
  );
}
