import React from 'react';
import { User } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import InlineImage from '../admin/inline/InlineImage';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

export default function PersonCardsBlock({
  title,
  subtitle,
  members = [],
  editable = false,
  onPatchProps,
  editorContext,
}) {
  const safeMembers = Array.isArray(members) ? members : [];
  if (!editable && safeMembers.length === 0) return null;

  const updateMember = (idx, patch) => {
    onPatchProps?.({
      members: safeMembers.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    });
  };

  return (
    <section className="py-8 bg-white border-y border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {(title || editable) && (
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              <InlineText
                editable={editable}
                value={title || ''}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อบุคลากร / ทีมงาน..."
              />
            </h2>
            {(subtitle || editable) && (
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                <InlineText
                  editable={editable}
                  value={subtitle || ''}
                  onChange={(val) => onPatchProps?.({ subtitle: val })}
                  placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
                />
              </p>
            )}
            <div className="w-12 h-1 bg-emerald-600 mx-auto mt-4 rounded-full" />
          </div>
        )}

        <div
          className={`grid gap-6 ${
            safeMembers.length === 1
              ? 'grid-cols-1 max-w-2xl mx-auto'
              : safeMembers.length === 2
              ? 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto'
              : safeMembers.length === 3
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {safeMembers.map((person, idx) => (
            <div
              key={idx}
              className={`relative group/item bg-slate-50/70 hover:bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-emerald-500/50 hover:shadow-xl transition duration-300 flex ${
                safeMembers.length === 1
                  ? 'flex-col sm:flex-row items-center gap-6 sm:gap-8 text-center sm:text-left p-6 sm:p-8 rounded-3xl'
                  : 'flex-col items-center text-center'
              }`}
            >
              {editable && (
                <div className="absolute -top-3 right-3">
                  <InlineItemToolbar
                    index={idx}
                    total={safeMembers.length}
                    onMoveUp={(i) => onPatchProps?.({ members: moveArrayItem(safeMembers, i, -1) })}
                    onMoveDown={(i) => onPatchProps?.({ members: moveArrayItem(safeMembers, i, 1) })}
                    onDelete={(i) => onPatchProps?.({ members: safeMembers.filter((_, j) => j !== i) })}
                  />
                </div>
              )}
              <div
                className={`${
                  safeMembers.length === 1 ? 'w-36 h-44 sm:w-40 sm:h-52' : 'w-28 h-36 mb-4'
                } rounded-2xl overflow-hidden bg-emerald-100 border-2 border-emerald-500/20 shadow-sm shrink-0 flex items-center justify-center`}
              >
                {person.photo || editable ? (
                  <InlineImage
                    editable={editable}
                    src={person.photo || ''}
                    alt={person.name || ''}
                    onChange={(url) => updateMember(idx, { photo: url })}
                    editorContext={editorContext}
                    placeholderLabel="รูปภาพ"
                    className="w-full h-full object-cover object-top"
                    emptyClassName="w-full h-full"
                    imgProps={{
                      onError: (e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/placeholder-logo.svg';
                      },
                    }}
                  />
                ) : (
                  <User className="w-12 h-12 text-emerald-600" />
                )}
              </div>

              <div className={`flex-1 min-w-0 flex flex-col ${safeMembers.length === 1 ? 'items-center sm:items-start' : 'items-center'}`}>
                {(person.group || editable) && (
                  <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full mb-2">
                    <InlineText
                      editable={editable}
                      value={person.group || ''}
                      onChange={(val) => updateMember(idx, { group: val })}
                      placeholder="กลุ่มงาน"
                    />
                  </span>
                )}

                <h3 className={`font-bold text-slate-900 leading-tight mb-1.5 ${safeMembers.length === 1 ? 'text-xl sm:text-2xl font-extrabold' : 'text-base'}`}>
                  <InlineText
                    editable={editable}
                    value={person.name || ''}
                    onChange={(val) => updateMember(idx, { name: val })}
                    placeholder="ชื่อ-นามสกุล"
                  />
                </h3>

                {(person.role || editable) && (
                  <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/60 mb-1.5 leading-snug">
                    <InlineText
                      editable={editable}
                      value={person.role || ''}
                      onChange={(val) => updateMember(idx, { role: val })}
                      placeholder="ตำแหน่ง"
                    />
                  </div>
                )}

                {(person.position || editable) && (
                  <p className="text-xs text-slate-500 mb-2">
                    <InlineText
                      editable={editable}
                      value={person.position || ''}
                      onChange={(val) => updateMember(idx, { position: val })}
                      placeholder="วิทยฐานะ/รายละเอียด"
                    />
                  </p>
                )}

                {(person.quote || editable) && (
                  <p className="text-xs italic text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100 mt-auto w-full">
                    <InlineText
                      editable={editable}
                      value={person.quote || ''}
                      onChange={(val) => updateMember(idx, { quote: val })}
                      placeholder="คติพจน์ / ข้อความ..."
                      multiline={true}
                    />
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {editable && (
          <div className="mt-5 flex justify-center">
            <InlineAddButton
              label="เพิ่มการ์ดบุคลากร"
              onClick={() =>
                onPatchProps?.({
                  members: [
                    ...safeMembers,
                    { name: 'ชื่อ-นามสกุล', role: 'ตำแหน่ง', position: '', group: '', photo: '', quote: '' },
                  ],
                })
              }
            />
          </div>
        )}
      </div>
    </section>
  );
}
