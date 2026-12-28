import React from 'react';
import InlineText from '../admin/inline/InlineText';
import InlineImage from '../admin/inline/InlineImage';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

export default function ImageGalleryBlock({
  title,
  subtitle,
  columns = 3,
  images = [],
  editable = false,
  onPatchProps,
  editorContext,
}) {
  const safeImages = Array.isArray(images) ? images : [];
  if (!editable && safeImages.length === 0) return null;

  const updateImage = (idx, patch) => {
    onPatchProps?.({
      images: safeImages.map((im, i) => (i === idx ? { ...im, ...patch } : im)),
    });
  };

  const colClasses = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  }[columns] || 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="py-8 bg-slate-50/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {(title || editable) && (
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              <InlineText
                editable={editable}
                value={title || ''}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อแกลเลอรีรูปภาพ..."
              />
            </h2>
            {(subtitle || editable) && (
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                <InlineText
                  editable={editable}
                  value={subtitle || ''}
                  onChange={(val) => onPatchProps?.({ subtitle: val })}
                  placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
                />
              </p>
            )}
            <div className="w-12 h-1 bg-emerald-600 mx-auto mt-4 rounded-full" />
          </div>
        )}

        <div className={`grid ${colClasses} gap-5`}>
          {safeImages.map((item, idx) => (
            <div
              key={idx}
              className="relative group/item bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-lg transition duration-300"
            >
              {editable && (
                <div className="absolute top-2 right-2 z-30">
                  <InlineItemToolbar
                    index={idx}
                    total={safeImages.length}
                    onMoveUp={(i) => onPatchProps?.({ images: moveArrayItem(safeImages, i, -1) })}
                    onMoveDown={(i) => onPatchProps?.({ images: moveArrayItem(safeImages, i, 1) })}
                    onDelete={(i) => onPatchProps?.({ images: safeImages.filter((_, j) => j !== i) })}
                  />
                </div>
              )}
              <div className="aspect-4/3 overflow-hidden bg-slate-100 relative">
                <InlineImage
                  editable={editable}
                  src={item.url || ''}
                  alt={item.alt || item.caption || `ภาพที่ ${idx + 1}`}
                  onChange={(url) => updateImage(idx, { url })}
                  editorContext={editorContext}
                  placeholderLabel="เพิ่มรูปภาพ"
                  className="w-full h-full object-cover"
                  emptyClassName="w-full h-full"
                  imgProps={{
                    onError: (e) => {
                      e.target.onerror = null;
                      e.target.src = '/images/placeholder-gallery.svg';
                    },
                  }}
                />
              </div>
              {(item.caption || editable) && (
                <div className="p-3 text-xs sm:text-sm font-medium text-slate-700 bg-white">
                  <InlineText
                    editable={editable}
                    value={item.caption || ''}
                    onChange={(val) => updateImage(idx, { caption: val })}
                    placeholder="คำบรรยายใต้ภาพ..."
                    className="block"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {editable && (
          <div className="mt-5 flex justify-center">
            <InlineAddButton
              label="เพิ่มรูปภาพในแกลเลอรี"
              onClick={() =>
                onPatchProps?.({
                  images: [...safeImages, { url: '', alt: '', caption: '' }],
                })
              }
            />
          </div>
        )}
      </div>
    </section>
  );
}
