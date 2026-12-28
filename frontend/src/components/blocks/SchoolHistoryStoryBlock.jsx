import React from 'react';
import { Building2, MapPin, Calendar, Award, Star } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import {
  InlineItemToolbar,
  InlineAddButton,
  moveArrayItem,
} from '../admin/inline/InlineListControls';
import { parseSchoolProfile } from './schoolProfileUtils';

export default function SchoolHistoryStoryBlock(props) {
  const { siteSettings, editable = false, onPatchProps } = props;
  const profile = parseSchoolProfile(siteSettings);
  const schoolName = siteSettings?.school_name || profile.schoolFullName || 'สถานศึกษา';

  const heading = props.heading ?? 'ประวัติการก่อตั้งสถานศึกษา';
  const subtitle =
    props.subtitle ??
    profile.historyOriginSubtitle ??
    `จุดเริ่มต้นและวิวัฒนาการของ${schoolName}`;

  const paragraphs = Array.isArray(props.paragraphs)
    ? props.paragraphs
    : Array.isArray(props.historyParagraphs)
    ? props.historyParagraphs
    : Array.isArray(profile.historyParagraphs)
    ? profile.historyParagraphs
    : [
        `${schoolName} มุ่งมั่นจัดการศึกษาที่มีคุณภาพ พัฒนาผู้เรียนให้มีสมรรถนะตามมาตรฐานการศึกษาขั้นพื้นฐาน ควบคู่คุณธรรมจริยธรรมและทักษะในศตวรรษที่ 21`,
      ];

  const milestones = Array.isArray(props.milestones)
    ? props.milestones
    : Array.isArray(profile.milestones)
    ? profile.milestones
    : [];

  const summaryBadges = Array.isArray(props.summaryBadges)
    ? props.summaryBadges
    : Array.isArray(profile.summaryBadges)
    ? profile.summaryBadges
    : [];

  const updateParagraph = (idx, val) => {
    const next = [...paragraphs];
    next[idx] = val;
    onPatchProps?.({ paragraphs: next });
  };

  const updateMilestone = (idx, patch) => {
    const next = milestones.map((m, i) => (i === idx ? { ...m, ...patch } : m));
    onPatchProps?.({ milestones: next });
  };

  const updateBadge = (idx, val) => {
    const next = [...summaryBadges];
    next[idx] = val;
    onPatchProps?.({ summaryBadges: next });
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-4">
      <div className="akat-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-[#0F172A]">
              <InlineText
                editable={editable}
                value={heading}
                onChange={(val) => onPatchProps?.({ heading: val })}
                placeholder="ประวัติการก่อตั้งสถานศึกษา"
              />
            </h2>
            {(subtitle || editable) && (
              <p className="text-xs text-[#64748B] mt-0.5">
                <InlineText
                  editable={editable}
                  value={subtitle}
                  onChange={(val) => onPatchProps?.({ subtitle: val })}
                  placeholder="คำอธิบายย่อย..."
                />
              </p>
            )}
          </div>
        </div>

        {/* History Paragraphs */}
        <div className="space-y-4 text-sm text-[#334155] leading-relaxed">
          {paragraphs.map((para, idx) => (
            <div key={idx} className="relative group/item pr-2">
              {editable && (
                <div className="absolute -top-3 right-0">
                  <InlineItemToolbar
                    index={idx}
                    total={paragraphs.length}
                    onMoveUp={(i) =>
                      onPatchProps?.({ paragraphs: moveArrayItem(paragraphs, i, -1) })
                    }
                    onMoveDown={(i) =>
                      onPatchProps?.({ paragraphs: moveArrayItem(paragraphs, i, 1) })
                    }
                    onDelete={(i) =>
                      onPatchProps?.({ paragraphs: paragraphs.filter((_, j) => j !== i) })
                    }
                  />
                </div>
              )}
              <p>
                <InlineText
                  editable={editable}
                  value={para}
                  onChange={(val) => updateParagraph(idx, val)}
                  placeholder="พิมพ์ย่อหน้าประวัติความเป็นมา..."
                  multiline={true}
                  className="block w-full"
                />
              </p>
            </div>
          ))}
          {editable && (
            <InlineAddButton
              label="เพิ่มย่อหน้าประวัติ"
              onClick={() => onPatchProps?.({ paragraphs: [...paragraphs, ''] })}
            />
          )}
        </div>

        {/* Milestones */}
        {(milestones.length > 0 || editable) && (
          <div className="pt-4 border-t border-[#F1F5F9] space-y-3">
            <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
              หมุดหมายสำคัญ (Milestones)
            </h3>
            {milestones.length === 0 && editable ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500 text-center">
                ยังไม่มีหมุดหมายสำคัญ — กดปุ่มด้านล่างเพื่อเพิ่มปีและเหตุการณ์สำคัญ
              </div>
            ) : (
              <div className="space-y-2.5">
                {milestones.map((m, idx) => (
                  <div
                    key={idx}
                    className={`relative group/item flex items-start gap-3 p-3 rounded-xl border ${
                      m.highlight
                        ? 'bg-emerald-50/60 border-emerald-200/70'
                        : 'bg-slate-50 border-slate-200/70'
                    }`}
                  >
                    {editable && (
                      <div className="absolute -top-2.5 right-2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateMilestone(idx, { highlight: !m.highlight });
                          }}
                          title="เน้นไฮไลต์เหตุการณ์นี้"
                          className={`p-1 rounded-full border shadow-sm cursor-pointer transition opacity-0 group-hover/item:opacity-100 ${
                            m.highlight
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-400 hover:text-emerald-600 border-slate-200'
                          }`}
                        >
                          <Star className="w-3 h-3" />
                        </button>
                        <InlineItemToolbar
                          index={idx}
                          total={milestones.length}
                          onMoveUp={(i) =>
                            onPatchProps?.({ milestones: moveArrayItem(milestones, i, -1) })
                          }
                          onMoveDown={(i) =>
                            onPatchProps?.({ milestones: moveArrayItem(milestones, i, 1) })
                          }
                          onDelete={(i) =>
                            onPatchProps?.({ milestones: milestones.filter((_, j) => j !== i) })
                          }
                        />
                      </div>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-md font-bold text-xs shrink-0 mt-0.5 ${
                        m.highlight
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      <InlineText
                        editable={editable}
                        value={m.year || ''}
                        onChange={(val) => updateMilestone(idx, { year: val })}
                        placeholder="พ.ศ."
                      />
                    </span>
                    <div className="text-xs text-[#334155] flex-1 min-w-0 space-y-0.5">
                      <strong
                        className={`${
                          m.highlight ? 'text-emerald-800' : 'text-[#0F172A]'
                        } block font-semibold`}
                      >
                        <InlineText
                          editable={editable}
                          value={m.title || ''}
                          onChange={(val) => updateMilestone(idx, { title: val })}
                          placeholder="ชื่อเหตุการณ์สำคัญ..."
                        />
                      </strong>
                      {(m.desc || editable) && (
                        <div className="block">
                          <InlineText
                            editable={editable}
                            value={m.desc || ''}
                            onChange={(val) => updateMilestone(idx, { desc: val })}
                            placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)"
                            multiline={true}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {editable && (
              <InlineAddButton
                label="เพิ่มหมุดหมายสำคัญ"
                onClick={() =>
                  onPatchProps?.({
                    milestones: [
                      ...milestones,
                      { year: 'พ.ศ. 25xx', title: 'เหตุการณ์สำคัญ', desc: '', highlight: false },
                    ],
                  })
                }
              />
            )}
          </div>
        )}

        {/* Summary Badges */}
        {(summaryBadges.length > 0 || editable) && (
          <div className="pt-3 border-t border-[#F1F5F9] space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {summaryBadges.map((label, idx) => {
                const Icon = idx === 0 ? MapPin : idx === 1 ? Calendar : Award;
                const isLast = idx === summaryBadges.length - 1;
                return (
                  <span
                    key={idx}
                    className={`relative group/item px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 ${
                      isLast
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                        : 'bg-[#F1F5F9] font-semibold text-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <InlineText
                      editable={editable}
                      value={label}
                      onChange={(val) => updateBadge(idx, val)}
                      placeholder="ป้ายสรุป"
                    />
                    {editable && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPatchProps?.({
                            summaryBadges: summaryBadges.filter((_, j) => j !== idx),
                          });
                        }}
                        title="ลบป้ายนี้"
                        className="ml-1 text-slate-400 hover:text-red-600 cursor-pointer opacity-0 group-hover/item:opacity-100 transition"
                      >
                        ×
                      </button>
                    )}
                  </span>
                );
              })}
              {editable && (
                <InlineAddButton
                  label="เพิ่มป้ายสรุป"
                  onClick={() =>
                    onPatchProps?.({ summaryBadges: [...summaryBadges, 'ข้อมูลเด่น'] })
                  }
                />
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
