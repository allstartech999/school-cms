import React from 'react';

const HEIGHT_CLASSES = {
  sm: 'py-3',
  md: 'py-6',
  lg: 'py-10',
  xl: 'py-16',
};

const LINE_CLASSES = {
  none: '',
  solid: 'border-t border-slate-200',
  dashed: 'border-t border-dashed border-slate-300',
  emerald: 'border-t-2 border-emerald-500/40',
};

export default function SpacerDividerBlock({
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  style = 'solid', // 'none' | 'solid' | 'dashed' | 'emerald'
  label = '',
}) {
  const padCls = HEIGHT_CLASSES[size] || HEIGHT_CLASSES.md;
  const lineCls = LINE_CLASSES[style] || LINE_CLASSES.solid;

  return (
    <div className={`max-w-5xl mx-auto px-4 sm:px-6 ${padCls}`}>
      {style === 'none' ? (
        <div />
      ) : label ? (
        <div className="flex items-center gap-4">
          <div className={`flex-1 ${lineCls}`} />
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0">
            {label}
          </span>
          <div className={`flex-1 ${lineCls}`} />
        </div>
      ) : (
        <div className={lineCls} />
      )}
    </div>
  );
}
