import React from 'react';
import {
  Building2,
  Compass,
  Calendar,
  MapPin,
  Award,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Users,
  Plus,
  Trash2,
} from 'lucide-react';
import InlineText from '../admin/inline/InlineText';

function parseProfile(siteSettings) {
  if (!siteSettings?.school_profile_json) return {};
  try {
    const parsed = JSON.parse(siteSettings.school_profile_json);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function SchoolHistoryBlock(props) {
  const { siteSettings, editable = false, onPatchProps } = props;
  const profile = parseProfile(siteSettings);
  const schoolName = siteSettings?.school_name || profile.schoolFullName || 'สถานศึกษา';

  const title = props.title || 'ประวัติความเป็นมาและวิสัยทัศน์';
  const subtitle =
    props.subtitle ||
    profile.historySubtitle ||
    `รากฐานการศึกษา ภารกิจ อัตลักษณ์ และทิศทางการพัฒนา${schoolName}`;
  const badge = props.badge || profile.badge || `ข้อมูลสถานศึกษา • ${schoolName}`;
  const historyOriginSubtitle =
    props.historyOriginSubtitle ||
    profile.historyOriginSubtitle ||
    `จุดเริ่มต้นและวิวัฒนาการของ${schoolName}`;

  const historyParagraphs = Array.isArray(props.historyParagraphs)
    ? props.historyParagraphs
    : Array.isArray(profile.historyParagraphs)
    ? profile.historyParagraphs
    : [
        `${schoolName} มุ่งมั่นจัดการศึกษาที่มีคุณภาพ พัฒนาผู้เรียนให้มีสมรรถนะตามมาตรฐานการศึกษาขั้นพื้นฐาน ควบคู่คุณธรรมจริยธรรมและทักษะในศตวรรษที่ 21`,
        'สามารถแก้ไขประวัติความเป็นมา หมุดหมายสำคัญ วิสัยทัศน์ และพันธกิจได้จากระบบผู้ดูแลระบบ (Admin)',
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

  const vision =
    props.vision ||
    profile.vision ||
    siteSettings?.school_vision ||
    'มุ่งพัฒนาผู้เรียนให้มีความรู้คู่คุณธรรม มีทักษะแห่งอนาคต และพร้อมเติบโตเป็นพลเมืองที่มีคุณภาพ';
  const visionDesc = props.visionDesc || profile.visionDesc || '';
  const missions = Array.isArray(props.missions)
    ? props.missions
    : Array.isArray(profile.missions)
    ? profile.missions
    : [
        'จัดการเรียนรู้เชิงรุก (Active Learning) เพื่อพัฒนาศักยภาพผู้เรียนอย่างรอบด้าน',
        'ส่งเสริมคุณธรรม จริยธรรม และความเป็นพลเมืองที่ดีของสังคม',
        'พัฒนาครูและบุคลากรทางการศึกษาสู่ความเป็นมืออาชีพ',
      ];
  const motto = props.motto || profile.motto || siteSettings?.school_motto || '';
  const paliMotto = props.paliMotto || profile.paliMotto || null;
  const managementModel = props.managementModel || profile.managementModel || null;

  const navigateTo = (path) => {
    if (editable) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      window.location.href = path;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 animate-in fade-in duration-200">

      {editable && (
        <div className="max-w-4xl mx-auto mb-6">
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2">
            <span>คลิกแก้ไขข้อความ ประวัติ หมุดหมาย วิสัยทัศน์ และพันธกิจได้โดยตรงในหน้านี้ หรือคลิก &ldquo;แยกเป็นบล็อกย่อย&rdquo; ในแถบตั้งค่าด้านขวา</span>
          </div>
        </div>
      )}

      {/* Header Title */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider mb-2.5 shadow-2xs">
          <InlineText
            editable={editable}
            value={badge}
            onChange={(val) => onPatchProps?.({ badge: val })}
            placeholder="ป้ายกำกับ"
          />
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold site-emerald tracking-tight">
          <InlineText
            editable={editable}
            value={title}
            onChange={(val) => onPatchProps?.({ title: val })}
            placeholder="ประวัติความเป็นมาและวิสัยทัศน์"
          />
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-2.5 font-medium max-w-xl mx-auto">
          <InlineText
            editable={editable}
            value={subtitle}
            onChange={(val) => onPatchProps?.({ subtitle: val })}
            placeholder="คำอธิบายย่อย..."
            multiline={true}
          />
        </p>

        {/* Sub Navigation Bar to related school info */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 mt-6">
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-xs flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-white" />
            <span>ประวัติ & วิสัยทัศน์</span>
          </span>
          <button
            onClick={() => navigateTo('/pages/basic-info')}
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-emerald-50 text-[#0F172A] hover:text-emerald-600 border border-[#E2E8F0] hover:border-emerald-400 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>ข้อมูลพื้นฐานโรงเรียน (ตรา/คำขวัญ)</span>
          </button>
          <button
            onClick={() => navigateTo('/about')}
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-emerald-50 text-[#0F172A] hover:text-emerald-600 border border-[#E2E8F0] hover:border-emerald-400 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <span>โครงสร้างและบุคลากร</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">

        {/* 1. History Section */}
        <div className="akat-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">
                ประวัติการก่อตั้งสถานศึกษา
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                <InlineText
                  editable={editable}
                  value={historyOriginSubtitle}
                  onChange={(val) => onPatchProps?.({ historyOriginSubtitle: val })}
                  placeholder="จุดเริ่มต้นและวิวัฒนาการของสถานศึกษา"
                />
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm text-[#334155] leading-relaxed">
            {historyParagraphs.map((para, idx) => (
              <div key={idx} className="group relative flex items-start gap-2">
                <p className="flex-1">
                  <InlineText
                    editable={editable}
                    value={para}
                    onChange={(val) => {
                      const next = [...historyParagraphs];
                      next[idx] = val;
                      onPatchProps?.({ historyParagraphs: next });
                    }}
                    placeholder="พิมพ์ย่อหน้าประวัติโรงเรียน..."
                    multiline={true}
                  />
                </p>
                {editable && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = historyParagraphs.filter((_, i) => i !== idx);
                      onPatchProps?.({ historyParagraphs: next });
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition shrink-0 cursor-pointer"
                    title="ลบย่อหน้า"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            {editable && (
              <button
                type="button"
                onClick={() => onPatchProps?.({ historyParagraphs: [...historyParagraphs, 'ย่อหน้าประวัติเพิ่มเติม...'] })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มย่อหน้าประวัติ</span>
              </button>
            )}
          </div>

          {/* Founding Timeline Highlights */}
          {(milestones.length > 0 || editable) && (
            <div className="pt-2 border-t border-[#F1F5F9] space-y-3">
              <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
                หมุดหมายสำคัญ (Milestones)
              </h3>
              <div className="space-y-2.5">
                {milestones.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 p-3 rounded-xl border ${
                      m.highlight
                        ? 'bg-emerald-50/60 border-emerald-200/70'
                        : 'bg-slate-50 border-slate-200/70'
                    }`}
                  >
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
                        onChange={(val) => {
                          const next = milestones.map((it, i) => (i === idx ? { ...it, year: val } : it));
                          onPatchProps?.({ milestones: next });
                        }}
                        placeholder="พ.ศ."
                      />
                    </span>
                    <div className="text-xs text-[#334155] flex-1 min-w-0 space-y-0.5">
                      <strong className={`${m.highlight ? 'text-emerald-800' : 'text-[#0F172A]'} block font-semibold`}>
                        <InlineText
                          editable={editable}
                          value={m.title || ''}
                          onChange={(val) => {
                            const next = milestones.map((it, i) => (i === idx ? { ...it, title: val } : it));
                            onPatchProps?.({ milestones: next });
                          }}
                          placeholder="หัวข้อเหตุการณ์"
                        />
                      </strong>
                      {(m.desc || editable) && (
                        <span className="block">
                          <InlineText
                            editable={editable}
                            value={m.desc || ''}
                            onChange={(val) => {
                              const next = milestones.map((it, i) => (i === idx ? { ...it, desc: val } : it));
                              onPatchProps?.({ milestones: next });
                            }}
                            placeholder="รายละเอียดเพิ่มเติม..."
                            multiline={true}
                          />
                        </span>
                      )}
                    </div>
                    {editable && (
                      <button
                        type="button"
                        onClick={() => onPatchProps?.({ milestones: milestones.filter((_, i) => i !== idx) })}
                        className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition shrink-0 cursor-pointer"
                        title="ลบหมุดหมาย"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {editable && (
                  <button
                    type="button"
                    onClick={() =>
                      onPatchProps?.({
                        milestones: [...milestones, { year: '25xx', title: 'เหตุการณ์สำคัญ', desc: '', highlight: false }],
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มหมุดหมาย</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Summary Badges */}
          {(summaryBadges.length > 0 || editable) && (
            <div className="pt-2 flex flex-wrap gap-2 text-xs">
              {summaryBadges.map((label, idx) => {
                const Icon = idx === 0 ? MapPin : idx === 1 ? Calendar : Award;
                const isLast = idx === summaryBadges.length - 1;
                return (
                  <span
                    key={idx}
                    className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 ${
                      isLast
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                        : 'bg-[#F1F5F9] font-semibold text-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <InlineText
                      editable={editable}
                      value={label}
                      onChange={(val) => {
                        const next = [...summaryBadges];
                        next[idx] = val;
                        onPatchProps?.({ summaryBadges: next });
                      }}
                      placeholder="ข้อความป้าย"
                    />
                    {editable && (
                      <button
                        type="button"
                        onClick={() => onPatchProps?.({ summaryBadges: summaryBadges.filter((_, i) => i !== idx) })}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                        title="ลบป้าย"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                );
              })}
              {editable && (
                <button
                  type="button"
                  onClick={() => onPatchProps?.({ summaryBadges: [...summaryBadges, 'ข้อมูลย่อ'] })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-dashed border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เพิ่มป้าย</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 2. Vision, Mission & Motto Section */}
        <div className="akat-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">
                วิสัยทัศน์ พันธกิจ และคำขวัญ
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                ทิศทาง กลยุทธ์ และเป้าหมายการพัฒนาคุณภาพการศึกษา
              </p>
            </div>
          </div>

          {/* Vision Box */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white border border-emerald-100 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
              วิสัยทัศน์ (Vision)
            </span>
            <h3 className="text-lg font-bold text-emerald-800 leading-snug">
              <InlineText
                editable={editable}
                value={vision}
                onChange={(val) => onPatchProps?.({ vision: val })}
                placeholder="พิมพ์วิสัยทัศน์โรงเรียน..."
                multiline={true}
              />
            </h3>
            {(visionDesc || editable) && (
              <p className="text-xs text-emerald-700 leading-relaxed">
                <InlineText
                  editable={editable}
                  value={visionDesc}
                  onChange={(val) => onPatchProps?.({ visionDesc: val })}
                  placeholder="คำอธิบายวิสัยทัศน์เพิ่มเติม (ไม่บังคับ)..."
                  multiline={true}
                />
              </p>
            )}
          </div>

          {/* Mission Box */}
          {(missions.length > 0 || editable) && (
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-3">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                พันธกิจหลัก (Mission)
              </span>
              <ul className="space-y-2 text-xs text-[#334155]">
                {missions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="flex-1 min-w-0">
                      <InlineText
                        editable={editable}
                        value={item}
                        onChange={(val) => {
                          const next = [...missions];
                          next[idx] = val;
                          onPatchProps?.({ missions: next });
                        }}
                        placeholder="พิมพ์พันธกิจ..."
                        multiline={true}
                      />
                    </span>
                    {editable && (
                      <button
                        type="button"
                        onClick={() => onPatchProps?.({ missions: missions.filter((_, i) => i !== idx) })}
                        className="p-0.5 rounded text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                        title="ลบพันธกิจ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {editable && (
                <button
                  type="button"
                  onClick={() => onPatchProps?.({ missions: [...missions, 'พันธกิจเพิ่มเติม...'] })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เพิ่มพันธกิจ</span>
                </button>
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
                  placeholder="พิมพ์คำขวัญโรงเรียน..."
                />
              </h3>
            </div>
          )}

          {/* Pali Motto Box */}
          {(paliMotto?.pali || editable) && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                พุทธศาสนสุภาษิต / ปรัชญาโรงเรียน
              </span>
              <p className="text-sm font-bold text-emerald-800">
                <InlineText
                  editable={editable}
                  value={paliMotto?.pali || ''}
                  onChange={(val) =>
                    onPatchProps?.({ paliMotto: { ...(paliMotto || {}), pali: val } })
                  }
                  placeholder="พิมพ์คติพจน์หรือปรัชญา..."
                />
              </p>
              {(paliMotto?.meaning || editable) && (
                <p className="text-xs text-[#64748B]">
                  <InlineText
                    editable={editable}
                    value={paliMotto?.meaning || ''}
                    onChange={(val) =>
                      onPatchProps?.({ paliMotto: { ...(paliMotto || {}), meaning: val } })
                    }
                    placeholder="คำแปลหรือความหมาย..."
                  />
                </p>
              )}
            </div>
          )}

          {/* Management Model */}
          {(managementModel?.title || editable) && (
            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 text-xs text-[#334155] flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0 space-y-0.5">
                <strong className="block text-emerald-800 font-bold">
                  <InlineText
                    editable={editable}
                    value={managementModel?.title || ''}
                    onChange={(val) =>
                      onPatchProps?.({ managementModel: { ...(managementModel || {}), title: val } })
                    }
                    placeholder="ชื่อรูปแบบการบริหาร (ไม่บังคับ)"
                  />
                </strong>
                {(managementModel?.desc || editable) && (
                  <span className="block">
                    <InlineText
                      editable={editable}
                      value={managementModel?.desc || ''}
                      onChange={(val) =>
                        onPatchProps?.({ managementModel: { ...(managementModel || {}), desc: val } })
                      }
                      placeholder="คำอธิบายสั้น..."
                    />
                  </span>
                )}
              </div>
              {(managementModel?.badge || editable) && (
                <span className="px-2.5 py-1 rounded-md bg-emerald-600 text-white font-bold text-[10px] shadow-2xs shrink-0">
                  <InlineText
                    editable={editable}
                    value={managementModel?.badge || ''}
                    onChange={(val) =>
                      onPatchProps?.({ managementModel: { ...(managementModel || {}), badge: val } })
                    }
                    placeholder="ป้าย"
                  />
                </span>
              )}
            </div>
          )}
        </div>

      </div>

      {/* Bottom Quick Navigation Cards */}
      <div className="mt-12 pt-8 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => navigateTo('/pages/basic-info')}
          className="p-5 rounded-2xl bg-white hover:bg-emerald-50/50 border border-[#E2E8F0] hover:border-emerald-300 text-left transition shadow-xs group cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-bold text-sm text-[#0F172A] group-hover:text-emerald-700 transition">
                ข้อมูลพื้นฐานโรงเรียน
              </p>
              <p className="text-xs text-[#64748B]">
                ตราสัญลักษณ์ สีประจำโรงเรียน และข้อมูลทั่วไป
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#94A3B8] group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
        </button>

        <button
          onClick={() => navigateTo('/about')}
          className="p-5 rounded-2xl bg-white hover:bg-emerald-50/50 border border-[#E2E8F0] hover:border-emerald-300 text-left transition shadow-xs group cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-bold text-sm text-[#0F172A] group-hover:text-emerald-700 transition">
                โครงสร้างและทำเนียบบุคลากร
              </p>
              <p className="text-xs text-[#64748B]">
                ผู้บริหาร 4 กลุ่มงาน และคณะครูอาจารย์
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#94A3B8] group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
        </button>
      </div>

    </div>
  );
}
