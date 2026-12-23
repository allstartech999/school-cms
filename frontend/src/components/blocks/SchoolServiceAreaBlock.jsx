import React from 'react';
import { MapPin, School } from 'lucide-react';
import { parseSchoolProfile } from './schoolProfileUtils';

export default function SchoolServiceAreaBlock(props) {
  const { siteSettings } = props;
  const profile = parseSchoolProfile(siteSettings);

  const schoolFullName =
    props.schoolFullName || profile.schoolFullName || siteSettings?.school_name || 'สถานศึกษา';
  const title = props.title !== undefined ? props.title : 'โรงเรียนในเขตพื้นที่บริการ';
  const subtitle =
    props.subtitle !== undefined
      ? props.subtitle
      : `โรงเรียนเครือข่ายในเขตพื้นที่บริการของ${schoolFullName}`;
  const showCount = props.showCount !== false;
  const location =
    props.location !== undefined && props.location !== ''
      ? props.location
      : props.serviceLocation || profile.serviceLocation || siteSettings?.school_address || '';

  const schools = Array.isArray(props.schools)
    ? props.schools.filter((s) => (typeof s === 'string' ? s.trim() : s?.name?.trim()))
    : Array.isArray(props.serviceSchools)
    ? props.serviceSchools
    : Array.isArray(profile.serviceSchools)
    ? profile.serviceSchools
    : [];

  if (schools.length === 0) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2">
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <School className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              {title && (
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          {showCount && (
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200/80">
              {schools.length} แห่ง
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {schools.map((entry, idx) => {
            const name = typeof entry === 'string' ? entry : entry?.name || '';
            const itemLocation = typeof entry === 'object' && entry?.location ? entry.location : location;
            return (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-emerald-300 hover:shadow-xs transition-all flex items-center gap-3.5"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </div>
                <div className="space-y-0.5">
                  <h3 className="font-bold text-sm text-slate-900">{name}</h3>
                  {itemLocation && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{itemLocation}</span>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
