import React from 'react';
import { parseSchoolProfile } from './schoolProfileUtils';

export default function SchoolIdentityHeaderBlock(props) {
  const { siteSettings } = props;
  const profile = parseSchoolProfile(siteSettings);

  const badge = props.badge !== undefined ? props.badge : 'ข้อมูลสถานศึกษา';
  const title = props.title || 'ข้อมูลพื้นฐานโรงเรียน';
  const schoolFullName =
    props.schoolFullName || profile.schoolFullName || siteSettings?.school_name || 'สถานศึกษา';
  const subtitle =
    props.subtitle !== undefined && props.subtitle !== ''
      ? props.subtitle
      : profile.subtitle || siteSettings?.school_subtitle || schoolFullName;
  const align = props.align === 'left' ? 'left' : 'center';

  const alignCls = align === 'left' ? 'text-left' : 'text-center';
  const subAlignCls = align === 'left' ? 'max-w-2xl' : 'max-w-xl mx-auto';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-2">
      <div className={`${alignCls} space-y-2.5 pb-6 border-b border-slate-200/80`}>
        {badge && (
          <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-xs font-semibold tracking-wide">
            {badge}
          </span>
        )}
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className={`text-sm sm:text-base text-slate-600 font-medium ${subAlignCls}`}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
