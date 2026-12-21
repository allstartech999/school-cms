import React from 'react';

export default function DataTableBlock({
  title = '',
  subtitle = '',
  headers = [],
  rows = [],
  striped = true,
  caption = '',
}) {
  if (!Array.isArray(headers) || headers.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle) && (
        <div className="mb-6">
          {title && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <span className="w-2 h-7 bg-emerald-600 rounded-full inline-block shrink-0" />
              <span>{title}</span>
            </h2>
          )}
          {subtitle && (
            <p className="mt-2 text-sm sm:text-base text-slate-600">{subtitle}</p>
          )}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-emerald-700 text-white">
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className="px-4 py-3.5 font-bold whitespace-nowrap first:pl-5 last:pr-5"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {(Array.isArray(rows) ? rows : []).map((row, rIdx) => {
                const cells = Array.isArray(row) ? row : [];
                return (
                  <tr
                    key={rIdx}
                    className={`transition-colors hover:bg-emerald-50/50 ${
                      striped && rIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                    }`}
                  >
                    {headers.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-4 py-3 text-slate-700 align-top first:pl-5 last:pr-5 first:font-semibold first:text-slate-900 whitespace-pre-line"
                      >
                        {cells[cIdx] ?? ''}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {(!rows || rows.length === 0) && (
                <tr>
                  <td
                    colSpan={headers.length}
                    className="px-4 py-8 text-center text-slate-400 text-xs"
                  >
                    ยังไม่มีข้อมูลในตาราง
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {caption && (
          <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
            {caption}
          </div>
        )}
      </div>
    </section>
  );
}
