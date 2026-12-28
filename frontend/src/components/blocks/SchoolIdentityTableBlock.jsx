import React from 'react';
import {
  buildDefaultIdentityRows,
  normalizeColorSwatches,
  resolvePillarIcon,
} from './schoolProfileUtils';
import InlineText from '../admin/inline/InlineText';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

export default function SchoolIdentityTableBlock(props) {
  const { siteSettings, editable = false, onPatchProps } = props;

  const title =
    props.title !== undefined ? props.title : 'ข้อมูลพื้นฐานและเอกลักษณ์สถานศึกษา';
  const rows = Array.isArray(props.rows)
    ? props.rows
    : buildDefaultIdentityRows(props, siteSettings);

  if (!editable && rows.length === 0) return null;

  const updateRow = (idx, patch) => {
    onPatchProps?.({
      rows: rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2">
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        {(title || editable) && (
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight pb-3 border-b border-slate-100">
            <InlineText
              editable={editable}
              value={title}
              onChange={(val) => onPatchProps?.({ title: val })}
              placeholder="หัวข้อตารางข้อมูลพื้นฐาน..."
            />
          </h2>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {rows.map((row, idx) => {
            const type = row?.type || 'text';
            const label = row?.label || '';

            const rowToolbar = editable ? (
              <div className="absolute top-1.5 right-2">
                <InlineItemToolbar
                  index={idx}
                  total={rows.length}
                  onMoveUp={(i) => onPatchProps?.({ rows: moveArrayItem(rows, i, -1) })}
                  onMoveDown={(i) => onPatchProps?.({ rows: moveArrayItem(rows, i, 1) })}
                  onDelete={(i) => onPatchProps?.({ rows: rows.filter((_, j) => j !== i) })}
                />
              </div>
            ) : null;

            if (type === 'abbreviation') {
              const abbr = row.abbreviation || '';
              const fullName = row.schoolFullName || row.value || '';
              return (
                <div
                  key={idx}
                  className="relative group/item grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
                >
                  {rowToolbar}
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                    <InlineText
                      editable={editable}
                      value={label || (abbr ? 'ชื่อ อักษรย่อ' : 'ชื่อสถานศึกษา')}
                      onChange={(val) => updateRow(idx, { label: val })}
                      placeholder="หัวข้อแถว"
                    />
                  </div>
                  <div className="sm:col-span-9 flex flex-wrap items-center gap-2.5">
                    {(abbr || editable) && (
                      <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white font-black text-sm tracking-widest shadow-2xs">
                        <InlineText
                          editable={editable}
                          value={abbr}
                          onChange={(val) => updateRow(idx, { abbreviation: val })}
                          placeholder="อักษรย่อ"
                          className="text-white"
                        />
                      </span>
                    )}
                    {(fullName || editable) && (
                      <span className="text-xs sm:text-sm text-slate-700 font-medium">
                        <InlineText
                          editable={editable}
                          value={fullName}
                          onChange={(val) => updateRow(idx, { schoolFullName: val, value: val })}
                          placeholder="ชื่อเต็มสถานศึกษา"
                        />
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
                  className="relative group/item grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
                >
                  {rowToolbar}
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                    <InlineText
                      editable={editable}
                      value={label || 'สีประจำโรงเรียน'}
                      onChange={(val) => updateRow(idx, { label: val })}
                      placeholder="หัวข้อแถว"
                    />
                  </div>
                  <div className="sm:col-span-9 flex flex-wrap items-center gap-3">
                    {(row.value || editable) && (
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        <InlineText
                          editable={editable}
                          value={row.value || ''}
                          onChange={(val) => updateRow(idx, { value: val })}
                          placeholder="ชื่อสีประจำโรงเรียน"
                        />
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
                  className="relative group/item grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
                >
                  {rowToolbar}
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                    <InlineText
                      editable={editable}
                      value={label || 'คติพจน์'}
                      onChange={(val) => updateRow(idx, { label: val })}
                      placeholder="หัวข้อแถว"
                    />
                  </div>
                  <div className="sm:col-span-9 text-xs sm:text-sm text-slate-900 font-medium leading-relaxed flex flex-wrap items-center gap-1.5">
                    <strong className="text-emerald-800 font-bold">
                      <InlineText
                        editable={editable}
                        value={row.pali || ''}
                        onChange={(val) => updateRow(idx, { pali: val })}
                        placeholder="คติพจน์"
                      />
                    </strong>
                    <InlineText
                      editable={editable}
                      value={row.meaning || ''}
                      onChange={(val) => updateRow(idx, { meaning: val })}
                      placeholder="คำแปล/ความหมาย"
                    />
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
                  className="relative group/item grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-start"
                >
                  {rowToolbar}
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700 pt-1">
                    <InlineText
                      editable={editable}
                      value={label || 'คำขวัญ'}
                      onChange={(val) => updateRow(idx, { label: val })}
                      placeholder="หัวข้อแถว"
                    />
                  </div>
                  <div className="sm:col-span-9 space-y-3">
                    {(row.value || editable) && (
                      <div className="text-sm sm:text-base font-bold text-slate-900">
                        <InlineText
                          editable={editable}
                          value={row.value || ''}
                          onChange={(val) => updateRow(idx, { value: val })}
                          placeholder="คำขวัญโรงเรียน"
                        />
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
                  className="relative group/item grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
                >
                  {rowToolbar}
                  <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                    <InlineText
                      editable={editable}
                      value={label || 'วิสัยทัศน์'}
                      onChange={(val) => updateRow(idx, { label: val })}
                      placeholder="หัวข้อแถว"
                    />
                  </div>
                  <div className="sm:col-span-9">
                    <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/70 text-emerald-950 font-bold text-xs sm:text-sm leading-relaxed">
                      <InlineText
                        editable={editable}
                        value={row.value || ''}
                        onChange={(val) => updateRow(idx, { value: val })}
                        placeholder="วิสัยทัศน์ของโรงเรียน..."
                        multiline={true}
                        className="block"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={idx}
                className="relative group/item grid grid-cols-1 sm:grid-cols-12 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors gap-2 sm:gap-4 items-center"
              >
                {rowToolbar}
                <div className="sm:col-span-3 text-xs sm:text-sm font-bold text-slate-700">
                  <InlineText
                    editable={editable}
                    value={label}
                    onChange={(val) => updateRow(idx, { label: val })}
                    placeholder="หัวข้อ"
                  />
                </div>
                <div className="sm:col-span-9 text-xs sm:text-sm text-slate-800 leading-relaxed font-normal whitespace-pre-line">
                  <InlineText
                    editable={editable}
                    value={row.value || ''}
                    onChange={(val) => updateRow(idx, { value: val })}
                    placeholder="ข้อมูล..."
                    multiline={true}
                    className="block"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {editable && (
          <div className="flex justify-center pt-1">
            <InlineAddButton
              label="เพิ่มแถวข้อมูล"
              onClick={() =>
                onPatchProps?.({
                  rows: [...rows, { type: 'text', label: 'หัวข้อใหม่', value: 'คลิกเพื่อแก้ไข' }],
                })
              }
            />
          </div>
        )}
      </section>
    </div>
  );
}
