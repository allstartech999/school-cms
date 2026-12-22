import React from 'react';

export const inputBaseClass =
  'w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm text-neutral-900 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition';

export default function FormField({ label, hint, required = false, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-semibold text-neutral-800 mb-1.5">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      {children}
      {hint && <p className="text-xs text-neutral-500 mt-1">{hint}</p>}
    </div>
  );
}
