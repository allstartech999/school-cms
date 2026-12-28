import React from 'react';
import { FileText, Download, ExternalLink, Calendar, Folder } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

function sanitizeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  return /^(https?:\/\/|\/)/i.test(trimmed) ? trimmed : '#';
}

export default function DocumentListBlock({
  title = '',
  subtitle = '',
  layout = 'list', // 'list' | 'grid'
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
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle || editable) && (
        <div className="mb-6">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <span className="w-2 h-7 bg-emerald-600 rounded-full inline-block shrink-0" />
              <InlineText
                editable={editable}
                value={title}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อรายการเอกสาร..."
              />
            </h2>
          )}
          {(subtitle || editable) && (
            <p className="mt-2 text-sm sm:text-base text-slate-600">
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

      <div
        className={
          layout === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
            : 'divide-y divide-slate-200/80 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden'
        }
      >
        {safeItems.map((doc, idx) => {
          const href = sanitizeUrl(doc.url);
          const isPdf = /\.pdf(\?.*)?$/i.test(href);
          return (
            <div
              key={idx}
              className={`relative group/item ${
                layout === 'grid'
                  ? 'bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition flex flex-col justify-between gap-4'
                  : 'p-4 sm:p-5 hover:bg-emerald-50/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4'
              }`}
            >
              {editable && (
                <div className="absolute top-2 right-2">
                  <InlineItemToolbar
                    index={idx}
                    total={safeItems.length}
                    onMoveUp={(i) => onPatchProps?.({ items: moveArrayItem(safeItems, i, -1) })}
                    onMoveDown={(i) => onPatchProps?.({ items: moveArrayItem(safeItems, i, 1) })}
                    onDelete={(i) => onPatchProps?.({ items: safeItems.filter((_, j) => j !== i) })}
                  />
                </div>
              )}
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                    isPdf
                      ? 'bg-red-50 text-red-600 border-red-200/70'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                  }`}
                >
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1 flex-1">
                  <div className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                    <InlineText
                      editable={editable}
                      value={doc.title || ''}
                      onChange={(val) => updateItem(idx, { title: val })}
                      placeholder={`ชื่อเอกสารที่ ${idx + 1}`}
                    />
                  </div>
                  {(doc.description || editable) && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <InlineText
                        editable={editable}
                        value={doc.description || ''}
                        onChange={(val) => updateItem(idx, { description: val })}
                        placeholder="คำอธิบายเอกสาร (ไม่บังคับ)"
                        multiline={true}
                      />
                    </p>
                  )}
                  {(doc.category || doc.date || editable) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-500">
                      {(doc.category || editable) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                          <Folder className="w-3 h-3 shrink-0" />
                          <InlineText
                            editable={editable}
                            value={doc.category || ''}
                            onChange={(val) => updateItem(idx, { category: val })}
                            placeholder="หมวด"
                          />
                        </span>
                      )}
                      {(doc.date || editable) && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <InlineText
                            editable={editable}
                            value={doc.date || ''}
                            onChange={(val) => updateItem(idx, { date: val })}
                            placeholder="วันที่"
                          />
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {href && href !== '#' && (
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={editable ? (e) => e.preventDefault() : undefined}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>เปิดดู</span>
                  </a>
                  <a
                    href={href}
                    download
                    onClick={editable ? (e) => e.preventDefault() : undefined}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ดาวน์โหลด</span>
                  </a>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editable && (
        <div className="mt-4 flex justify-center">
          <InlineAddButton
            label="เพิ่มรายการเอกสาร"
            onClick={() =>
              onPatchProps?.({
                items: [
                  ...safeItems,
                  { title: 'เอกสารใหม่', description: '', category: '', date: '', url: '' },
                ],
              })
            }
          />
        </div>
      )}
    </section>
  );
}
