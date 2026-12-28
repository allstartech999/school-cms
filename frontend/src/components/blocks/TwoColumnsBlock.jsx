import React from 'react';
import PostContent from '../PostContent';
import InlineText from '../admin/inline/InlineText';
import InlineImage from '../admin/inline/InlineImage';
import InlineRichTextLazy from '../admin/inline/InlineRichTextLazy';

export default function TwoColumnsBlock({
  badge,
  heading,
  content,
  imageUrl,
  imagePosition = 'right',
  editable = false,
  onPatchProps,
  editorContext,
}) {
  const isImageLeft = imagePosition === 'left';

  return (
    <section className="my-12 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Content Side */}
        <div className={`space-y-5 ${isImageLeft ? 'lg:col-span-7 lg:order-2' : 'lg:col-span-7'}`}>
          {(badge || editable) && (
            <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold tracking-wide">
              <InlineText
                editable={editable}
                value={badge || ''}
                onChange={(val) => onPatchProps?.({ badge: val })}
                placeholder="ป้ายกำกับ"
              />
            </span>
          )}
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
            <InlineText
              editable={editable}
              value={heading || ''}
              onChange={(val) => onPatchProps?.({ heading: val })}
              placeholder="หัวข้อสองคอลัมน์..."
              multiline={true}
            />
          </h2>
          <div className="max-w-none">
            {editable ? (
              <InlineRichTextLazy
                value={content || ''}
                onChange={(val) => onPatchProps?.({ content: val })}
                editorContext={editorContext}
                compact={true}
                placeholder="คลิกเพื่อพิมพ์เนื้อหาประกอบภาพ..."
              />
            ) : (
              <PostContent content={content} />
            )}
          </div>
        </div>

        {/* Image Side */}
        {(imageUrl || editable) && (
          <div className={`flex justify-center ${isImageLeft ? 'lg:col-span-5 lg:order-1' : 'lg:col-span-5'}`}>
            <div className="relative w-full aspect-4/3 rounded-3xl overflow-hidden shadow-xl border border-slate-200">
              <InlineImage
                editable={editable}
                src={imageUrl || ''}
                alt={heading || ''}
                onChange={(url) => onPatchProps?.({ imageUrl: url })}
                editorContext={editorContext}
                placeholderLabel="เพิ่มรูปภาพประกอบ"
                className="w-full h-full object-cover"
                emptyClassName="w-full h-full"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
