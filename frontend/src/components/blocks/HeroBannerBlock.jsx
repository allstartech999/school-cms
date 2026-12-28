import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import InlineImage from '../admin/inline/InlineImage';

export default function HeroBannerBlock({
  variant = 'split',
  badge,
  heading,
  subheading,
  ctaText,
  ctaUrl = '#',
  imageUrl,
  editable = false,
  onPatchProps,
  editorContext,
}) {
  const isCentered = variant === 'centered';

  return (
    <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-emerald-800 via-emerald-700 to-teal-900 text-white shadow-xl my-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.15),transparent_50%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 py-12 sm:py-16 lg:py-20">
        <div className={`grid items-center gap-8 ${isCentered ? 'text-center max-w-3xl mx-auto' : 'lg:grid-cols-12'}`}>
          <div className={isCentered ? '' : 'lg:col-span-7 space-y-6'}>
            {(badge || editable) && (
              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/30 backdrop-blur-md border border-emerald-300/30 text-emerald-100 text-xs sm:text-sm font-semibold mb-4 ${isCentered ? 'mx-auto' : ''}`}>
                <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                <InlineText
                  editable={editable}
                  value={badge || ''}
                  onChange={(val) => onPatchProps?.({ badge: val })}
                  placeholder="ป้ายกำกับ"
                />
              </div>
            )}

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
              <InlineText
                editable={editable}
                value={heading || ''}
                onChange={(val) => onPatchProps?.({ heading: val })}
                placeholder="หัวข้อหลักของหน้า..."
                multiline={true}
                className="text-white"
              />
            </h1>

            {(subheading || editable) && (
              <p className="text-base sm:text-lg text-emerald-100/90 max-w-2xl leading-relaxed mt-3">
                <InlineText
                  editable={editable}
                  value={subheading || ''}
                  onChange={(val) => onPatchProps?.({ subheading: val })}
                  placeholder="คำอธิบายสั้นๆ เกี่ยวกับหน้านี้..."
                  multiline={true}
                  className="text-emerald-100/90"
                />
              </p>
            )}

            {(ctaText || editable) && (
              <div className={`pt-2 ${isCentered ? 'flex justify-center' : ''}`}>
                <a
                  href={ctaUrl}
                  onClick={editable ? (e) => e.preventDefault() : undefined}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-emerald-800 font-bold shadow-lg hover:bg-emerald-50 hover:shadow-xl transition-all duration-200 group"
                >
                  <InlineText
                    editable={editable}
                    value={ctaText || ''}
                    onChange={(val) => onPatchProps?.({ ctaText: val })}
                    placeholder="ข้อความปุ่ม CTA"
                  />
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                </a>
              </div>
            )}
          </div>

          {!isCentered && (imageUrl || editable) && (
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md aspect-4/3 rounded-2xl overflow-hidden shadow-2xl border-4 border-white/20">
                <InlineImage
                  editable={editable}
                  src={imageUrl || ''}
                  alt={heading || ''}
                  onChange={(url) => onPatchProps?.({ imageUrl: url })}
                  editorContext={editorContext}
                  placeholderLabel="เพิ่มรูปภาพแบนเนอร์"
                  className="w-full h-full object-cover"
                  emptyClassName="w-full h-full"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
