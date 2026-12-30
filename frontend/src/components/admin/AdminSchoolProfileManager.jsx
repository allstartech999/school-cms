import React, { useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
} from 'lucide-react';

function parseInitialProfile(siteSettings) {
  let raw = {};
  if (siteSettings?.school_profile_json) {
    try {
      const parsed = JSON.parse(siteSettings.school_profile_json);
      if (parsed && typeof parsed === 'object') raw = parsed;
    } catch {
      raw = {};
    }
  }
  return {
    abbreviation: raw.abbreviation ?? siteSettings?.school_short_name ?? '',
    schoolFullName: raw.schoolFullName ?? siteSettings?.school_name ?? '',
    subtitle: raw.subtitle ?? siteSettings?.school_subtitle ?? '',
    badge: raw.badge || '',
    historySubtitle: raw.historySubtitle || '',
    historyOriginSubtitle: raw.historyOriginSubtitle || '',
    emblem2d: raw.emblem2d ?? siteSettings?.logo_url ?? '',
    emblem3d: raw.emblem3d || '',
    emblemMeaning: raw.emblemMeaning || '',
    colorsPrimary: raw.colors?.primary || '',
    colorsGreenDesc: raw.colors?.greenDesc || '',
    colorsWhiteDesc: raw.colors?.whiteDesc || '',
    paliText: raw.paliMotto?.pali || '',
    paliMeaning: raw.paliMotto?.meaning || '',
    basicMotto: raw.basicMotto || '',
    motto: raw.motto ?? siteSettings?.school_motto ?? '',
    vision: raw.vision ?? siteSettings?.school_vision ?? '',
    visionDesc: raw.visionDesc || '',
    missions: Array.isArray(raw.missions) ? raw.missions : [],
    historyParagraphs: Array.isArray(raw.historyParagraphs) ? raw.historyParagraphs : [],
    milestones: Array.isArray(raw.milestones) ? raw.milestones : [],
    summaryBadges: Array.isArray(raw.summaryBadges) ? raw.summaryBadges : [],
    mgmtTitle: raw.managementModel?.title || '',
    mgmtDesc: raw.managementModel?.desc || '',
    mgmtBadge: raw.managementModel?.badge || '',
    serviceLocation: raw.serviceLocation ?? siteSettings?.school_address ?? '',
    serviceSchools: Array.isArray(raw.serviceSchools) ? raw.serviceSchools : [],
  };
}

export default function AdminSchoolProfileManager({
  siteSettings,
  onSavePatch,
  saving = false,
  onOpenIdentitySettings,
}) {
  const [profile, setProfile] = useState(() => parseInitialProfile(siteSettings));
  const [badgeDraft, setBadgeDraft] = useState('');
  const [missionDraft, setMissionDraft] = useState('');
  const [dirty, setDirty] = useState(false);

  const updateField = (key, value) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const moveArrayItem = (arr, idx, dir) => {
    const next = idx + dir;
    if (next < 0 || next >= arr.length) return arr;
    const copy = [...arr];
    const [moved] = copy.splice(idx, 1);
    copy.splice(next, 0, moved);
    return copy;
  };

  const handleSave = async () => {
    // Preserve extra keys stored inside school_profile_json (such as campusMap)
    let existingRaw = {};
    if (siteSettings?.school_profile_json) {
      try {
        const parsed = JSON.parse(siteSettings.school_profile_json);
        if (parsed && typeof parsed === 'object') existingRaw = parsed;
      } catch {
        existingRaw = {};
      }
    }

    // Top-level identity fields come from "ข้อมูลพื้นฐาน & ติดต่อ" (Single Source of Truth)
    const syncedAbbrev = (siteSettings?.school_short_name ?? profile.abbreviation ?? '').trim();
    const syncedFullName = (siteSettings?.school_name ?? profile.schoolFullName ?? '').trim();
    const syncedSubtitle = (siteSettings?.school_subtitle ?? profile.subtitle ?? '').trim();
    const syncedLogo = (siteSettings?.logo_url ?? profile.emblem2d ?? '').trim();
    const syncedMotto = (siteSettings?.school_motto ?? profile.motto ?? '').trim();
    const syncedVision = (siteSettings?.school_vision ?? profile.vision ?? '').trim();

    const cleanProfile = {
      ...existingRaw,
      abbreviation: syncedAbbrev,
      schoolFullName: syncedFullName,
      subtitle: syncedSubtitle,
      badge: profile.badge.trim(),
      historySubtitle: profile.historySubtitle.trim(),
      historyOriginSubtitle: profile.historyOriginSubtitle.trim(),
      emblem2d: syncedLogo,
      emblem3d: profile.emblem3d.trim(),
      emblemMeaning: profile.emblemMeaning.trim(),
      colors: {
        primary: profile.colorsPrimary.trim(),
        ...(profile.colorsGreenDesc.trim() ? { greenDesc: profile.colorsGreenDesc.trim() } : {}),
        ...(profile.colorsWhiteDesc.trim() ? { whiteDesc: profile.colorsWhiteDesc.trim() } : {}),
      },
      paliMotto:
        profile.paliText.trim() || profile.paliMeaning.trim()
          ? {
              pali: profile.paliText.trim(),
              meaning: profile.paliMeaning.trim(),
            }
          : null,
      motto: syncedMotto,
      basicMotto: profile.basicMotto.trim(),
      vision: syncedVision,
      visionDesc: profile.visionDesc.trim(),
      missions: profile.missions.map((m) => m.trim()).filter(Boolean),
      historyParagraphs: profile.historyParagraphs.map((p) => p.trim()).filter(Boolean),
      milestones: profile.milestones
        .filter((m) => (m.year || '').trim() || (m.title || '').trim())
        .map((m) => ({
          year: (m.year || '').trim(),
          title: (m.title || '').trim(),
          desc: (m.desc || '').trim(),
          highlight: !!m.highlight,
        })),
      summaryBadges: profile.summaryBadges.map((b) => b.trim()).filter(Boolean),
      serviceLocation: profile.serviceLocation.trim(),
      serviceSchools: profile.serviceSchools.map((s) => s.trim()).filter(Boolean),
    };

    if (profile.mgmtTitle.trim()) {
      cleanProfile.managementModel = {
        title: profile.mgmtTitle.trim(),
        desc: profile.mgmtDesc.trim(),
        badge: profile.mgmtBadge.trim(),
      };
    }

    const patch = {
      school_profile_json: JSON.stringify(cleanProfile),
    };

    const ok = await onSavePatch(
      patch,
      'บันทึกข้อมูลประวัติและวิสัยทัศน์สำเร็จ'
    );
    if (ok) setDirty(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-neutral-900">
            ประวัติ วิสัยทัศน์ และพันธกิจ
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            ลิงก์ตรงกับหน้า /history ของเว็บไซต์โรงเรียน
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 shadow-sm shrink-0 ${
            dirty
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-500/30'
              : 'bg-emerald-600/80 hover:bg-emerald-600 text-white'
          }`}
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'กำลังบันทึก...' : dirty ? 'บันทึกข้อมูลโรงเรียน *' : 'บันทึกข้อมูลโรงเรียน'}</span>
        </button>
      </div>

      {/* HISTORY & VISION */}
      <div className="space-y-4 text-xs max-w-4xl">
          {/* Vision & Motto */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-3.5">
            <h4 className="text-sm font-bold text-neutral-900">วิสัยทัศน์ พันธกิจ และคำขวัญ</h4>
            <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div>
                  <span className="text-[11px] font-bold text-emerald-900">วิสัยทัศน์หลัก: </span>
                  <span className="text-xs text-emerald-800">{siteSettings?.school_vision || 'ยังไม่ระบุ'}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-emerald-900">คำขวัญหลัก: </span>
                  <span className="text-xs text-emerald-800">{siteSettings?.school_motto || 'ยังไม่ระบุ'}</span>
                </div>
              </div>
              {onOpenIdentitySettings && (
                <button
                  type="button"
                  onClick={onOpenIdentitySettings}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100/70 text-emerald-700 border border-emerald-200 text-[11px] font-semibold transition cursor-pointer shrink-0"
                >
                  แก้ไขที่ข้อมูลพื้นฐาน & ติดต่อ →
                </button>
              )}
            </div>
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">คำอธิบายขยายวิสัยทัศน์ (ไม่บังคับ)</label>
              <textarea
                rows={2}
                value={profile.visionDesc}
                onChange={(e) => updateField('visionDesc', e.target.value)}
                className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none resize-none"
              />
            </div>

            <div className="pt-2 space-y-2">
              <label className="block font-semibold text-neutral-700">พันธกิจหลัก (Mission)</label>
              {profile.missions.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={m}
                    onChange={(e) => {
                      const next = [...profile.missions];
                      next[i] = e.target.value;
                      updateField('missions', next);
                    }}
                    className="flex-1 py-1.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('missions', profile.missions.filter((_, idx) => idx !== i))}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={missionDraft}
                  onChange={(e) => setMissionDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && missionDraft.trim()) {
                      e.preventDefault();
                      updateField('missions', [...profile.missions, missionDraft.trim()]);
                      setMissionDraft('');
                    }
                  }}
                  placeholder="พิมพ์ข้อพันธกิจแล้วกดเพิ่ม..."
                  className="flex-1 py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!missionDraft.trim()) return;
                    updateField('missions', [...profile.missions, missionDraft.trim()]);
                    setMissionDraft('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold cursor-pointer"
                >
                  เพิ่มพันธกิจ
                </button>
              </div>
            </div>
          </div>

          {/* History Paragraphs */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-neutral-900">ย่อหน้าประวัติความเป็นมา</h4>
              <button
                type="button"
                onClick={() => updateField('historyParagraphs', [...profile.historyParagraphs, ''])}
                className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มย่อหน้า</span>
              </button>
            </div>
            {profile.historyParagraphs.length === 0 && (
              <p className="text-neutral-400">ยังไม่มีข้อความประวัติ กด "เพิ่มย่อหน้า"</p>
            )}
            {profile.historyParagraphs.map((para, i) => (
              <div key={i} className="flex items-start gap-2">
                <textarea
                  rows={3}
                  value={para}
                  onChange={(e) => {
                    const next = [...profile.historyParagraphs];
                    next[i] = e.target.value;
                    updateField('historyParagraphs', next);
                  }}
                  placeholder={`ย่อหน้าที่ ${i + 1}...`}
                  className="flex-1 py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => updateField('historyParagraphs', moveArrayItem(profile.historyParagraphs, i, -1))}
                    className="p-1 rounded-lg border border-neutral-200 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={i === profile.historyParagraphs.length - 1}
                    onClick={() => updateField('historyParagraphs', moveArrayItem(profile.historyParagraphs, i, 1))}
                    className="p-1 rounded-lg border border-neutral-200 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField('historyParagraphs', profile.historyParagraphs.filter((_, idx) => idx !== i))}
                    className="p-1 rounded-lg border border-neutral-200 text-neutral-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Milestones */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-neutral-900">หมุดหมายสำคัญ (Milestones)</h4>
              <button
                type="button"
                onClick={() =>
                  updateField('milestones', [
                    ...profile.milestones,
                    { year: '', title: '', desc: '', highlight: false },
                  ])
                }
                className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มหมุดหมาย</span>
              </button>
            </div>
            {profile.milestones.map((m, i) => (
              <div key={i} className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2">
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    value={m.year || ''}
                    placeholder="พ.ศ."
                    onChange={(e) => {
                      const next = [...profile.milestones];
                      next[i] = { ...next[i], year: e.target.value };
                      updateField('milestones', next);
                    }}
                    className="w-24 py-1.5 px-2.5 bg-white rounded-lg border border-neutral-200 font-semibold outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    value={m.title || ''}
                    placeholder="เหตุการณ์สำคัญ"
                    onChange={(e) => {
                      const next = [...profile.milestones];
                      next[i] = { ...next[i], title: e.target.value };
                      updateField('milestones', next);
                    }}
                    className="flex-1 min-w-[160px] py-1.5 px-2.5 bg-white rounded-lg border border-neutral-200 outline-none focus:border-emerald-500"
                  />
                  <label className="flex items-center gap-1.5 text-[11px] text-neutral-600 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={!!m.highlight}
                      onChange={(e) => {
                        const next = [...profile.milestones];
                        next[i] = { ...next[i], highlight: e.target.checked };
                        updateField('milestones', next);
                      }}
                    />
                    <span>ไฮไลต์</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => updateField('milestones', profile.milestones.filter((_, idx) => idx !== i))}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={m.desc || ''}
                  placeholder="รายละเอียดเพิ่มเติม..."
                  onChange={(e) => {
                    const next = [...profile.milestones];
                    next[i] = { ...next[i], desc: e.target.value };
                    updateField('milestones', next);
                  }}
                  className="w-full py-1.5 px-2.5 bg-white rounded-lg border border-neutral-200 outline-none focus:border-emerald-500"
                />
              </div>
            ))}
          </div>

          {/* Summary Badges & Management Model */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-4">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1.5">ป้ายข้อมูลสรุป (Summary Badges)</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {profile.summaryBadges.map((b, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold"
                  >
                    <span>{b}</span>
                    <button
                      type="button"
                      onClick={() => updateField('summaryBadges', profile.summaryBadges.filter((_, idx) => idx !== i))}
                      className="hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={badgeDraft}
                  onChange={(e) => setBadgeDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && badgeDraft.trim()) {
                      e.preventDefault();
                      updateField('summaryBadges', [...profile.summaryBadges, badgeDraft.trim()]);
                      setBadgeDraft('');
                    }
                  }}
                  placeholder="เช่น ก่อตั้ง พ.ศ. 2540, เนื้อที่ 20 ไร่..."
                  className="flex-1 py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!badgeDraft.trim()) return;
                    updateField('summaryBadges', [...profile.summaryBadges, badgeDraft.trim()]);
                    setBadgeDraft('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold cursor-pointer"
                >
                  เพิ่มป้าย
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-neutral-100 space-y-2.5">
              <h4 className="font-bold text-neutral-900">รูปแบบการบริหารจัดการสถานศึกษา (ไม่บังคับ)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={profile.mgmtTitle}
                  onChange={(e) => updateField('mgmtTitle', e.target.value)}
                  placeholder="หัวข้อ เช่น รูปแบบการบริหาร"
                  className="py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
                <input
                  type="text"
                  value={profile.mgmtDesc}
                  onChange={(e) => updateField('mgmtDesc', e.target.value)}
                  placeholder="คำอธิบาย เช่น SMART Model"
                  className="py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
                <input
                  type="text"
                  value={profile.mgmtBadge}
                  onChange={(e) => updateField('mgmtBadge', e.target.value)}
                  placeholder="ป้ายย่อ เช่น SMART"
                  className="py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

      {/* Bottom Save Bar */}
      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2 transition cursor-pointer disabled:opacity-50 shadow-sm"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'กำลังบันทึก...' : dirty ? 'บันทึกข้อมูลโรงเรียน *' : 'บันทึกข้อมูลโรงเรียน'}</span>
        </button>
      </div>
    </div>
  );
}
