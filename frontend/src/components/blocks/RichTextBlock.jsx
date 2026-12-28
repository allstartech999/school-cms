import React from 'react';
import PostContent from '../PostContent';
import InlineText from '../admin/inline/InlineText';
import InlineRichTextLazy from '../admin/inline/InlineRichTextLazy';

export default function RichTextBlock({
  heading,
  content,
  container = 'normal',
  editable = false,
  onPatchProps,
  editorContext,
}) {
  if (!editable && !content && !heading) return null;

  const maxWidthClass = container === 'narrow' ? 'max-w-3xl' : 'max-w-4xl';

  return (
    <section className="py-6 bg-white">
      <div className={`${maxWidthClass} mx-auto px-4 sm:px-6`}>
        {(heading || editable) && (
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-5 pb-3 border-b border-slate-100 flex items-center gap-3">
            <span className="w-2 h-7 bg-emerald-600 rounded-full inline-block shrink-0" />
            <InlineText
              editable={editable}
              value={heading || ''}
              onChange={(val) => onPatchProps?.({ heading: val })}
              placeholder="คลิกเพื่อเพิ่มหัวข้อส่วนนี้ (ไม่บังคับ)"
              className="flex-1 min-w-0"
            />
          </h2>
        )}
        <div className="max-w-none">
          {editable ? (
            <InlineRichTextLazy
              value={content || ''}
              onChange={(val) => onPatchProps?.({ content: val })}
              editorContext={editorContext}
              placeholder="เริ่มพิมพ์เนื้อหาที่นี่... (ลากวางรูปภาพหรือ PDF ได้เลย)"
            />
          ) : (
            <PostContent content={content} />
          )}
        </div>
      </div>
    </section>
  );
}
