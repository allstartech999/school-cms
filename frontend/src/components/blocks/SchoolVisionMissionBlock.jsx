import React from 'react';
import { Compass, CheckCircle2 } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import {
  InlineItemToolbar,
  InlineAddButton,
  moveArrayItem,
} from '../admin/inline/InlineListControls';
import { parseSchoolProfile } from './schoolProfileUtils';

export default function SchoolVisionMissionBlock(props) {
  const { siteSettings, editable = false, onPatchProps } = props;
  const profile = parseSchoolProfile(siteSettings);

  const heading = props.heading ?? 'วิสัยทัศน์ พันธกิจ และคำขวัญ';
  const subtitle = props.subtitle ?? 'ทิศทาง กลยุทธ์ และเป้าหมายการพัฒนาคุณภาพการศึกษา';

  const vision =
    props.vision ??
    profile.vision ??
    siteSettings?.school_vision ??
    'มุ่งพัฒนาผู้เรียนให้มีความรู้คู่คุณธรรม มีทักษะแห่งอนาคต และพร้อมเติบโตเป็นพลเมืองที่มีคุณภาพ';
  const visionDesc = props.visionDesc ?? profile.visionDesc ?? '';
  const missions = Array.isArray(props.missions)
    ? props.missions
    : Array.isArray(profile.missions)
    ? profile.missions
    : [
        'จัดการเรียนรู้เชิงรุก (Active Learning) เพื่อพัฒนาศักยภาพผู้เรียนอย่างรอบด้าน',
        'ส่งเสริมคุณธรรม จริยธรรม และความเป็นพลเมืองที่ดีของสังคม',
      ];
  const motto = props.motto ?? profile.motto ?? siteSettings?.school_motto ?? '';
  const paliMotto = props.paliMotto ?? profile.paliMotto ?? null;
  const managementModel = props.managementModel ?? profile.managementModel ?? null;

  const updateMission = (idx, val) => {
    const next = [...missions];
    next[idx] = val;
    onPatchProps?.({ missions: next });
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-4">
      <div className="akat-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-[#0F172A]">
              <InlineText
                editable={editable}
                value={heading}
                onChange={(val) => onPatchProps?.({ heading: val })}
                placeholder="วิสัยทัศน์ พันธกิจ และคำขวัญ"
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

        {/* Vision Box */}
        {(vision || visionDesc || editable) && (
          <div className="p-5 rounded-2xl bg-linear-to-br from-emerald-50 via-teal-50/50 to-white border border-emerald-100 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
              วิสัยทัศน์ (Vision)
            </span>
            <h3 className="text-lg font-bold text-emerald-800 leading-snug">
              <InlineText
                editable={editable}
                value={vision}
                onChange={(val) => onPatchProps?.({ vision: val })}
                placeholder="ระบุวิสัยทัศน์ของโรงเรียน..."
                multiline={true}
              />
            </h3>
            {(visionDesc || editable) && (
              <p className="text-xs text-emerald-700 leading-relaxed">
                <InlineText
                  editable={editable}
                  value={visionDesc}
                  onChange={(val) => onPatchProps?.({ visionDesc: val })}
                  placeholder="คำอธิบายวิสัยทัศน์เพิ่มเติม (ไม่บังคับ)"
                  multiline={true}
                />
              </p>
            )}
          </div>
        )}

        {/* Mission Box */}
        {(missions.length > 0 || editable) && (
          <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-3">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
              พันธกิจหลัก (Mission)
            </span>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#334155]">
              {missions.map((item, idx) => (
                <li key={idx} className="relative group/item flex items-start gap-2 pr-14">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <InlineText
                      editable={editable}
                      value={item}
                      onChange={(val) => updateMission(idx, val)}
                      placeholder={`พันธกิจข้อที่ ${idx + 1}...`}
                      multiline={true}
                      className="block"
                    />
                  </div>
                  {editable && (
                    <div className="absolute right-0 top-0">
                      <InlineItemToolbar
                        index={idx}
                        total={missions.length}
                        onMoveUp={(i) =>
                          onPatchProps?.({ missions: moveArrayItem(missions, i, -1) })
                        }
                        onMoveDown={(i) =>
                          onPatchProps?.({ missions: moveArrayItem(missions, i, 1) })
                        }
                        onDelete={(i) =>
                          onPatchProps?.({ missions: missions.filter((_, j) => j !== i) })
                        }
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {editable && (
              <InlineAddButton
                label="เพิ่มพันธกิจ"
                onClick={() => onPatchProps?.({ missions: [...missions, ''] })}
              />
            )}
          </div>
        )}

        {/* Motto Box */}
        {(motto || editable) && (
          <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200/60">
              คำขวัญโรงเรียน (Motto)
            </span>
            <h3 className="text-base font-bold text-[#0F172A] leading-snug">
              <InlineText
                editable={editable}
                value={motto}
                onChange={(val) => onPatchProps?.({ motto: val })}
                placeholder="ระบุคำขวัญโรงเรียน (ไม่บังคับ)"
              />
            </h3>
          </div>
        )}

        {/* Pali Motto Box */}
        {(paliMotto?.pali || editable) && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
              พุทธศาสนสุภาษิต / ปรัชญาโรงเรียน
            </span>
            <p className="text-sm font-bold text-emerald-800">
              <InlineText
                editable={editable}
                value={paliMotto?.pali || ''}
                onChange={(val) =>
                  onPatchProps?.({
                    paliMotto: { ...(paliMotto || {}), pali: val },
                  })
                }
                placeholder="ระบุคติพจน์ / พุทธศาสนสุภาษิต (ไม่บังคับ)"
              />
            </p>
            {(paliMotto?.meaning || editable) && (
              <p className="text-xs text-[#64748B]">
                <InlineText
                  editable={editable}
                  value={paliMotto?.meaning || ''}
                  onChange={(val) =>
                    onPatchProps?.({
                      paliMotto: { ...(paliMotto || {}), meaning: val },
                    })
                  }
                  placeholder="ความหมาย / คำแปล (ไม่บังคับ)"
                />
              </p>
            )}
          </div>
        )}

        {/* Management Model */}
        {(managementModel?.title || editable) && (
          <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 text-xs text-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 min-w-0 space-y-0.5">
              <strong className="block text-emerald-800 font-bold">
                <InlineText
                  editable={editable}
                  value={managementModel?.title || ''}
                  onChange={(val) =>
                    onPatchProps?.({
                      managementModel: { ...(managementModel || {}), title: val },
                    })
                  }
                  placeholder="ชื่อโมเดลการบริหารจัดการ (ไม่บังคับ)"
                />
              </strong>
              {(managementModel?.desc || editable) && (
                <div className="block">
                  <InlineText
                    editable={editable}
                    value={managementModel?.desc || ''}
                    onChange={(val) =>
                      onPatchProps?.({
                        managementModel: { ...(managementModel || {}), desc: val },
                      })
                    }
                    placeholder="คำอธิบายโมเดลการบริหาร..."
                    multiline={true}
                  />
                </div>
              )}
            </div>
            {(managementModel?.badge || editable) && (
              <span className="px-2.5 py-1 rounded-md bg-emerald-600 text-white font-bold text-[10px] shadow-2xs shrink-0 self-start sm:self-center">
                <InlineText
                  editable={editable}
                  value={managementModel?.badge || ''}
                  onChange={(val) =>
                    onPatchProps?.({
                      managementModel: { ...(managementModel || {}), badge: val },
                    })
                  }
                  placeholder="ป้ายย่อ"
                />
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
