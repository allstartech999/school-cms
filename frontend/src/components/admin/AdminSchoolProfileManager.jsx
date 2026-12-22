import React, { useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
  Info,
  BookOpen,
  Share2,
} from 'lucide-react';
import AdminImagePickerField from './AdminImagePickerField';

const SOCIAL_PLATFORMS = ['Facebook', 'LINE OA', 'YouTube', 'TikTok', 'Instagram', 'Website'];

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

function parseSocialLinks(raw) {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AdminSchoolProfileManager({
  siteSettings,
  onSavePatch,
  saving = false,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
  onOpenIdentitySettings,
}) {
  const [subTab, setSubTab] = useState('basic'); // basic | history | social
  const [profile, setProfile] = useState(() => parseInitialProfile(siteSettings));
  const [socialLinks, setSocialLinks] = useState(() => parseSocialLinks(siteSettings?.social_links_json));
  const [serviceSchoolDraft, setServiceSchoolDraft] = useState('');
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

    const cleanSocial = socialLinks
      .filter((sl) => (sl.url || '').trim())
      .map((sl) => ({
        platform: (sl.platform || 'Website').trim(),
        label: (sl.label || sl.platform || '').trim(),
        url: sl.url.trim(),
      }));

    const patch = {
      school_profile_json: JSON.stringify(cleanProfile),
      social_links_json: JSON.stringify(cleanSocial),
    };

    const ok = await onSavePatch(
      patch,
      'บันทึกข้อมูลประวัติ เอกลักษณ์ และโซเชียลมีเดียสำเร็จ'
    );
    if (ok) setDirty(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-neutral-900">
            ข้อมูลพื้นฐาน ประวัติ วิสัยทัศน์ และโซเชียลมีเดีย
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            จัดการรายละเอียดเอกลักษณ์ ประวัติ พันธกิจ และช่องทางโซเชียลมีเดียของโรงเรียน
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

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'basic', label: 'ข้อมูลพื้นฐาน & เอกลักษณ์', icon: Info },
          { id: 'history', label: 'ประวัติ วิสัยทัศน์ & พันธกิจ', icon: BookOpen },
          { id: 'social', label: `โซเชียลมีเดีย (${socialLinks.length})`, icon: Share2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBTAB 1: BASIC INFO */}
      {subTab === 'basic' && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-4 text-xs max-w-3xl">
          {/* Synced Identity Summary (Single Source of Truth) */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-bold text-emerald-900">
                ชื่อโรงเรียน, อักษรย่อ, สังกัด และโลโก้หลัก
              </div>
              <div className="text-xs text-emerald-800 truncate">
                <span className="font-semibold">{siteSettings?.school_name || 'ยังไม่ระบุชื่อโรงเรียน'}</span>
                {siteSettings?.school_short_name ? ` (${siteSettings.school_short_name})` : ''}
                {siteSettings?.school_subtitle ? ` • ${siteSettings.school_subtitle}` : ''}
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

          <AdminImagePickerField
            label="ตราสัญลักษณ์แบบนูน / 3D (ไม่บังคับ)"
            value={profile.emblem3d}
            onChange={(url) => updateField('emblem3d', url)}
            token={token}
            mediaList={mediaList}
            onMediaUploaded={onMediaUploaded}
            showNotification={showNotification}
          />

          <div>
            <label className="block font-semibold text-neutral-700 mb-1">ความหมายตราสัญลักษณ์</label>
            <textarea
              rows={2}
              value={profile.emblemMeaning}
              onChange={(e) => updateField('emblemMeaning', e.target.value)}
              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">สีประจำโรงเรียน (ข้อความ)</label>
              <input
                type="text"
                value={profile.colorsPrimary}
                onChange={(e) => updateField('colorsPrimary', e.target.value)}
                placeholder="เช่น สีเขียว-ขาว, สีน้ำเงิน-ขาว"
                className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">คำขวัญสั้น (หน้าข้อมูลพื้นฐาน)</label>
              <input
                type="text"
                value={profile.basicMotto}
                onChange={(e) => updateField('basicMotto', e.target.value)}
                placeholder="เช่น เรียนดี กีฬาเด่น เน้นคุณธรรม นำชุมชน"
                className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">คติพจน์ (บาลี / ปรัชญา)</label>
              <input
                type="text"
                value={profile.paliText}
                onChange={(e) => updateField('paliText', e.target.value)}
                placeholder="เช่น ปญฺญา นรานํ รตนํ"
                className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">ความหมายคติพจน์</label>
              <input
                type="text"
                value={profile.paliMeaning}
                onChange={(e) => updateField('paliMeaning', e.target.value)}
                placeholder="เช่น ปัญญา คือ ดวงประทีปแก้วของนรชน"
                className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-100 space-y-3">
            <h4 className="font-bold text-neutral-900">โรงเรียนในเขตพื้นที่บริการ (ไม่บังคับ)</h4>
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">พื้นที่เขตบริการ</label>
              <input
                type="text"
                value={profile.serviceLocation}
                onChange={(e) => updateField('serviceLocation', e.target.value)}
                placeholder="เช่น ตำบล... อำเภอ... จังหวัด..."
                className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              {profile.serviceSchools.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 text-center text-neutral-400 font-semibold">{i + 1}.</span>
                  <input
                    type="text"
                    value={s}
                    onChange={(e) => {
                      const next = [...profile.serviceSchools];
                      next[i] = e.target.value;
                      updateField('serviceSchools', next);
                    }}
                    className="flex-1 py-1.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('serviceSchools', profile.serviceSchools.filter((_, idx) => idx !== i))}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={serviceSchoolDraft}
                  onChange={(e) => setServiceSchoolDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && serviceSchoolDraft.trim()) {
                      e.preventDefault();
                      updateField('serviceSchools', [...profile.serviceSchools, serviceSchoolDraft.trim()]);
                      setServiceSchoolDraft('');
                    }
                  }}
                  placeholder="เพิ่มชื่อโรงเรียนในเขตพื้นที่บริการ..."
                  className="flex-1 py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!serviceSchoolDraft.trim()) return;
                    updateField('serviceSchools', [...profile.serviceSchools, serviceSchoolDraft.trim()]);
                    setServiceSchoolDraft('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold cursor-pointer"
                >
                  เพิ่ม
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: HISTORY & VISION */}
      {subTab === 'history' && (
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
      )}

      {/* SUBTAB 3: SOCIAL LINKS */}
      {subTab === 'social' && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-3 text-xs max-w-3xl">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-100">
            <div>
              <h4 className="text-sm font-bold text-neutral-900">ช่องทางโซเชียลมีเดีย</h4>
              <p className="text-[11px] text-neutral-500">แสดงในหน้า /contact ของเว็บไซต์โรงเรียน</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSocialLinks((prev) => [...prev, { platform: 'Facebook', label: 'Facebook', url: '' }]);
                setDirty(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มช่องทาง</span>
            </button>
          </div>

          {socialLinks.length === 0 ? (
            <div className="py-8 text-center text-neutral-400">
              ยังไม่มีช่องทางโซเชียลมีเดีย กด "เพิ่มช่องทาง" เพื่อเพิ่ม Facebook, LINE OA, YouTube ฯลฯ
            </div>
          ) : (
            <div className="space-y-2.5">
              {socialLinks.map((sl, i) => (
                <div key={i} className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex flex-col sm:flex-row gap-2 sm:items-center">
                  <select
                    value={sl.platform || 'Facebook'}
                    onChange={(e) => {
                      const next = [...socialLinks];
                      next[i] = { ...next[i], platform: e.target.value, label: next[i].label || e.target.value };
                      setSocialLinks(next);
                      setDirty(true);
                    }}
                    className="py-2 px-2.5 bg-white rounded-lg border border-neutral-200 outline-none focus:border-emerald-500 sm:w-32"
                  >
                    {SOCIAL_PLATFORMS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={sl.label || ''}
                    placeholder="ชื่อที่แสดง"
                    onChange={(e) => {
                      const next = [...socialLinks];
                      next[i] = { ...next[i], label: e.target.value };
                      setSocialLinks(next);
                      setDirty(true);
                    }}
                    className="py-2 px-2.5 bg-white rounded-lg border border-neutral-200 outline-none focus:border-emerald-500 sm:w-36"
                  />
                  <input
                    type="text"
                    value={sl.url || ''}
                    placeholder="https://..."
                    onChange={(e) => {
                      const next = [...socialLinks];
                      next[i] = { ...next[i], url: e.target.value };
                      setSocialLinks(next);
                      setDirty(true);
                    }}
                    className="flex-1 py-2 px-2.5 bg-white rounded-lg border border-neutral-200 outline-none focus:border-emerald-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSocialLinks((prev) => prev.filter((_, idx) => idx !== i));
                      setDirty(true);
                    }}
                    className="p-2 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer self-end sm:self-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
