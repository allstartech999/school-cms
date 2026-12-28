import React, { Suspense, lazy } from 'react';

const LazyInlineRichText = lazy(() => import('./InlineRichText'));

/**
 * Lazy-loaded wrapper for InlineRichText so TipTap is only loaded in Admin Edit mode
 * and never bloats the public school website bundle.
 */
export default function InlineRichTextLazy(props) {
  return (
    <Suspense
      fallback={
        <div className="py-4 px-3 rounded-xl border border-dashed border-neutral-200 text-xs text-neutral-400">
          กำลังโหลดตัวแก้ไขข้อความ...
        </div>
      }
    >
      <LazyInlineRichText {...props} />
    </Suspense>
  );
}
