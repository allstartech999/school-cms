import React from 'react';
import { Trash2 } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import { InlineAddButton } from '../admin/inline/InlineListControls';

export default function DataTableBlock({
  title = '',
  subtitle = '',
  headers = [],
  rows = [],
  striped = true,
  caption = '',
  editable = false,
  onPatchProps,
}) {
  const safeHeaders = Array.isArray(headers) ? headers : [];
  const safeRows = Array.isArray(rows) ? rows : [];
  if (!editable && safeHeaders.length === 0) return null;

  const updateHeader = (colIdx, val) => {
    onPatchProps?.({
      headers: safeHeaders.map((h, i) => (i === colIdx ? val : h)),
    });
  };

  const updateCell = (rowIdx, colIdx, val) => {
    onPatchProps?.({
      rows: safeRows.map((row, r) => {
        if (r !== rowIdx) return row;
        const cells = Array.isArray(row) ? [...row] : [];
        while (cells.length < safeHeaders.length) cells.push('');
        cells[colIdx] = val;
        return cells;
      }),
    });
  };

  const addRow = () => {
    onPatchProps?.({
      rows: [...safeRows, safeHeaders.map(() => '')],
    });
  };

  const deleteRow = (rowIdx) => {
    onPatchProps?.({
      rows: safeRows.filter((_, r) => r !== rowIdx),
    });
  };

  const addColumn = () => {
    const nextHeaders = [...safeHeaders, `คอลัมน์ ${safeHeaders.length + 1}`];
    const nextRows = safeRows.map((r) => [...(Array.isArray(r) ? r : []), '']);
    onPatchProps?.({ headers: nextHeaders, rows: nextRows });
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle || editable) && (
        <div className="mb-6">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <span className="w-2 h-7 bg-emerald-600 rounded-full inline-block shrink-0" />
              <InlineText
                editable={editable}
                value={title}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อตารางข้อมูล..."
              />
            </h2>
          )}
          {(subtitle || editable) && (
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              <InlineText
                editable={editable}
                value={subtitle}
                onChange={(val) => onPatchProps?.({ subtitle: val })}
                placeholder="คำอธิบายตาราง (ไม่บังคับ)"
              />
            </p>
          )}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-emerald-700 text-white">
                {safeHeaders.map((h, i) => (
                  <th
                    key={i}
                    className="px-4 py-3.5 font-bold whitespace-nowrap first:pl-5 last:pr-5"
                  >
                    <InlineText
                      editable={editable}
                      value={h ?? ''}
                      onChange={(val) => updateHeader(i, val)}
                      placeholder={`หัวข้อ ${i + 1}`}
                      className="text-white"
                    />
                  </th>
                ))}
                {editable && <th className="w-10 px-2 py-3.5" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {safeRows.map((row, rIdx) => {
                const cells = Array.isArray(row) ? row : [];
                return (
                  <tr
                    key={rIdx}
                    className={`transition-colors hover:bg-emerald-50/50 ${
                      striped && rIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                    }`}
                  >
                    {safeHeaders.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-4 py-3 text-slate-700 align-top first:pl-5 last:pr-5 first:font-semibold first:text-slate-900 whitespace-pre-line"
                      >
                        <InlineText
                          editable={editable}
                          value={cells[cIdx] ?? ''}
                          onChange={(val) => updateCell(rIdx, cIdx, val)}
                          placeholder="..."
                          multiline={true}
                          className="block"
                        />
                      </td>
                    ))}
                    {editable && (
                      <td className="px-2 py-3 text-center align-top">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteRow(rIdx);
                          }}
                          title="ลบแถวนี้"
                          className="p-1 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {safeRows.length === 0 && (
                <tr>
                  <td
                    colSpan={safeHeaders.length + (editable ? 1 : 0)}
                    className="px-4 py-8 text-center text-slate-400 text-xs"
                  >
                    ยังไม่มีข้อมูลในตาราง
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {editable && (
          <div className="px-4 py-3 bg-slate-50/80 border-t border-slate-100 flex flex-wrap gap-2">
            <InlineAddButton label="เพิ่มแถว" onClick={addRow} className="py-1.5" />
            <InlineAddButton label="เพิ่มคอลัมน์" onClick={addColumn} className="py-1.5" />
          </div>
        )}
        {(caption || editable) && (
          <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
            <InlineText
              editable={editable}
              value={caption}
              onChange={(val) => onPatchProps?.({ caption: val })}
              placeholder="หมายเหตุท้ายตาราง (ไม่บังคับ)"
            />
          </div>
        )}
      </div>
    </section>
  );
}
