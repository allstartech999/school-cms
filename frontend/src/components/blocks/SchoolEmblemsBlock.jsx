import React, { useState } from 'react';
import { Flame, X, ZoomIn } from 'lucide-react';
import { buildDefaultEmblems, parseSchoolProfile } from './schoolProfileUtils';
import InlineText from '../admin/inline/InlineText';
import InlineImage from '../admin/inline/InlineImage';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

export default function SchoolEmblemsBlock(props) {
  const { siteSettings, editable = false, onPatchProps, editorContext } = props;
  const profile = parseSchoolProfile(siteSettings);

  const schoolFullName =
    props.schoolFullName || profile.schoolFullName || siteSettings?.school_name || 'สถานศึกษา';
  const title = props.title !== undefined ? props.title : 'ตราสัญลักษณ์โรงเรียน';
  const subtitle =
    props.subtitle !== undefined ? props.subtitle : `เครื่องหมายประจำ${schoolFullName}`;
  const captionTitle = props.captionTitle || `ตราสัญลักษณ์${schoolFullName}`;
  const captionSubtitle =
    props.captionSubtitle !== undefined
      ? props.captionSubtitle
      : profile.paliMotto?.pali || '';

  const rawItems = Array.isArray(props.items)
    ? props.items.filter((item) => item && (editable || item.url || item.caption))
    : buildDefaultEmblems(props, siteSettings);

  const [lightboxItem, setLightboxItem] = useState(null);

  if (!editable && rawItems.length === 0) return null;

  const updateItem = (idx, patch) => {
    const next = rawItems.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onPatchProps?.({ items: next });
  };

  const gridColsCls =
    rawItems.length === 1
      ? 'max-w-sm mx-auto grid-cols-1'
      : rawItems.length === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2">
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        {(title || subtitle || editable) && (
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0">
              {(title || editable) && (
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  <InlineText
                    editable={editable}
                    value={title}
                    onChange={(val) => onPatchProps?.({ title: val })}
                    placeholder="ตราสัญลักษณ์โรงเรียน"
                  />
                </h2>
              )}
              {(subtitle || editable) && (
                <p className="text-xs text-slate-500 mt-0.5">
                  <InlineText
                    editable={editable}
                    value={subtitle}
                    onChange={(val) => onPatchProps?.({ subtitle: val })}
                    placeholder="คำอธิบายย่อย..."
                  />
                </p>
              )}
            </div>
          </div>
        )}

        <div className={`grid ${gridColsCls} gap-6 items-stretch`}>
          {rawItems.map((item, idx) => {
            const imgSrc = item.url || '';
            const altText = item.alt || item.caption || `ตราสัญลักษณ์${schoolFullName}`;
            return (
              <div
                key={idx}
                className="relative group/item bg-slate-50/70 rounded-2xl p-6 border border-slate-200/70 flex flex-col items-center justify-between text-center hover:border-emerald-300 transition-all"
              >
                {editable && (
                  <div className="absolute top-2 right-2 z-30">
                    <InlineItemToolbar
                      index={idx}
                      total={rawItems.length}
                      onMoveUp={(i) => onPatchProps?.({ items: moveArrayItem(rawItems, i, -1) })}
                      onMoveDown={(i) => onPatchProps?.({ items: moveArrayItem(rawItems, i, 1) })}
                      onDelete={(i) => onPatchProps?.({ items: rawItems.filter((_, j) => j !== i) })}
                    />
                  </div>
                )}
                <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center p-2">
                  {editable ? (
                    <InlineImage
                      editable={true}
                      src={imgSrc}
                      alt={altText}
                      onChange={(url) => updateItem(idx, { url })}
                      editorContext={editorContext}
                      placeholderLabel="เพิ่มรูปตรา"
                      className="w-full h-full object-contain rounded-xl"
                      emptyClassName="w-full h-full"
                    />
                  ) : (
                    <>
                      <img
                        src={imgSrc || '/images/placeholder-logo.svg'}
                        alt={altText}
                        className="max-w-full max-h-full object-contain filter drop-shadow-md group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                        onClick={() => setLightboxItem({ url: imgSrc || '/images/placeholder-logo.svg', caption: item.caption || captionTitle })}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = '/images/placeholder-logo.svg';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setLightboxItem({ url: imgSrc || '/images/placeholder-logo.svg', caption: item.caption || captionTitle })}
                        className="absolute bottom-2 right-2 p-2 rounded-xl bg-white/90 shadow-xs border border-slate-200 text-slate-600 hover:text-emerald-600 transition cursor-pointer"
                        title="ขยายภาพ"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
                {(item.caption || editable) && (
                  <span className="text-xs font-semibold text-slate-600 mt-3 w-full">
                    <InlineText
                      editable={editable}
                      value={item.caption || ''}
                      onChange={(val) => updateItem(idx, { caption: val })}
                      placeholder="คำบรรยายใต้ภาพ..."
                    />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {editable && (
          <div className="flex justify-center pt-1">
            <InlineAddButton
              label="เพิ่มตราสัญลักษณ์"
              onClick={() =>
                onPatchProps?.({
                  items: [...rawItems, { url: '', alt: '', caption: 'ตราสัญลักษณ์ใหม่' }],
                })
              }
            />
          </div>
        )}
      </section>

      {!editable && lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-xl max-h-[85vh] bg-white rounded-3xl p-6 flex flex-col items-center justify-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxItem.url}
              alt={lightboxItem.caption || 'ตราสัญลักษณ์ขยายใหญ่'}
              className="max-w-full max-h-[65vh] object-contain filter drop-shadow-xl"
            />
            <div className="mt-4 text-center">
              <h3 className="font-bold text-sm text-slate-900">{lightboxItem.caption || captionTitle}</h3>
              {captionSubtitle && (
                <p className="text-xs text-slate-500 mt-0.5">{captionSubtitle}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
