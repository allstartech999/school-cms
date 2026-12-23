import React from 'react';
import {
  buildDefaultIdentityRows,
  normalizeColorSwatches,
  resolvePillarIcon,
} from './schoolProfileUtils';

export default function SchoolIdentityTableBlock(props) {
  const { siteSettings } = props;

  const title =
    props.title !== undefined ? props.title : 'ข้อมูลพื้นฐานและเอกลักษณ์สถานศึกษา';
  const rows = Array.isArray(props.rows)
    ? props.rows
    : buildDefaultIdentityRows(props, siteSettings);

  if (rows.length === 0) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2">
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        {title && (
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight pb-3 border-b border-slate-100">
            {title}
          </h2>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {rows.map((row, idx) => {
            const type = row?.type || 'text';
            const label = row?.label || '';

            if (type === 'abbreviation') {
              const abbr = row.abbreviation || '';
              const fullName = row.schoolFullName || row.value || '';
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
                >
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                    {label || (abbr ? 'ชื่อ อักษรย่อ' : 'ชื่อสถานศึกษา')}
                  </div>
                  <div className="sm:col-span-9 flex flex-wrap items-center gap-2.5">
                    {abbr && (
                      <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white font-black text-sm tracking-widest shadow-2xs">
                        {abbr}
                      </span>
                    )}
                    {fullName && (
                      <span className="text-xs sm:text-sm text-slate-700 font-medium">
                        {abbr ? `(${fullName})` : fullName}
                      </span>
                    )}
                  </div>
                </div>
              );
            }

            if (type === 'colors') {
              const swatches = normalizeColorSwatches(row.swatches, siteSettings);
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
                >
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                    {label || 'สีประจำโรงเรียน'}
                  </div>
                  <div className="sm:col-span-9 flex flex-wrap items-center gap-3">
                    {row.value && (
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        {row.value}
                      </span>
                    )}
                    {swatches.length > 0 && (
                      <div className="inline-flex rounded-xl overflow-hidden border border-slate-300 shadow-2xs h-7">
                        {swatches.map((hex, sIdx) => (
                          <div
                            key={sIdx}
                            className={`w-10 h-full ${sIdx > 0 ? 'border-l border-slate-200/80' : ''}`}
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            if (type === 'motto_pali') {
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
                >
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                    {label || 'คติพจน์'}
                  </div>
                  <div className="sm:col-span-9 text-xs sm:text-sm text-slate-900 font-medium leading-relaxed">
                    {row.pali && <strong className="text-emerald-800 font-bold">{row.pali}</strong>}
                    {row.meaning ? `${row.pali ? ' หมายถึง ' : ''}${row.meaning}` : ''}
                  </div>
                </div>
              );
            }

            if (type === 'motto') {
              const pillars = Array.isArray(row.pillars) ? row.pillars : [];
              const showPillars = row.showPillars !== false && pillars.length > 0;
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-start"
                >
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700 pt-1">
                    {label || 'คำขวัญ'}
                  </div>
                  <div className="sm:col-span-9 space-y-3">
                    {row.value && (
                      <div className="text-sm sm:text-base font-bold text-slate-900">
                        {row.value}
                      </div>
                    )}
                    {showPillars && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {pillars.map((pillar, pIdx) => {
                          const Icon = resolvePillarIcon(pillar.icon);
                          return (
                            <div
                              key={pIdx}
                              className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center gap-2.5"
                            >
                              <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <Icon className="w-4 h-4" />
                              </div>
                              <div>
                                {pillar.title && (
                                  <h4 className="text-xs font-bold text-slate-800">{pillar.title}</h4>
                                )}
                                {pillar.desc && (
                                  <p className="text-[11px] text-slate-500 leading-snug">{pillar.desc}</p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            if (type === 'vision') {
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
                >
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                    {label || 'วิสัยทัศน์'}
                  </div>
                  <div className="sm:col-span-9">
                    <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/70 text-emerald-950 font-bold text-xs sm:text-sm leading-relaxed">
                      {row.value}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
              >
                <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                  {label}
                </div>
                <div className="sm:col-span-9 text-xs sm:text-sm text-slate-800 leading-relaxed font-normal whitespace-pre-line">
                  {row.value}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
