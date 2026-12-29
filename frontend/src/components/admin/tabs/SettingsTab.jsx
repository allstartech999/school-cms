import React from 'react';
import { Database, FileText, Globe, Key, KeyRound, Palette, Phone, RefreshCw, RotateCcw, Save } from 'lucide-react';
import AdminImagePickerField from '../AdminImagePickerField';
import AdminBackupCard from '../AdminBackupCard';
import AdminCustomDomainCard from '../AdminCustomDomainCard';
import AdminUpdateCard from '../AdminUpdateCard';
import { THEME_PRESETS, applySchoolTheme } from '../../../utils/theme';
import { SITE_TEMPLATES, applySiteTemplate } from '../../../utils/templates';
import ColorPicker from '../ui/ColorPicker';

function StickySettingsSaveBar({ isDirty, saving, label, onReset }) {
  return (
    <div
      className={`sticky bottom-3 z-20 -mx-1 px-3.5 py-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all ${
        isDirty
          ? 'bg-amber-50/95 backdrop-blur-sm border-amber-300 shadow-lg'
          : 'bg-white/95 backdrop-blur-sm border-neutral-200/80 shadow-xs'
      }`}
    >
      <span className={`text-xs sm:text-sm font-medium ${isDirty ? 'text-amber-900' : 'text-neutral-500'}`}>
        {isDirty ? 'มีการเปลี่ยนแปลงที่ยังไม่บันทึก' : 'บันทึกข้อมูลล่าสุดแล้ว'}
      </span>
      <div className="flex items-center gap-2 justify-end">
        {isDirty && onReset && (
          <button
            type="button"
            onClick={onReset}
            disabled={saving}
            className="px-3.5 py-2 bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-300 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ยกเลิก</span>
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="flex-1 sm:flex-none px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'กำลังบันทึก...' : label}</span>
        </button>
      </div>
    </div>
  );
}

export default function SettingsTab({
  siteSettings,
  setSiteSettingsState,
  settingsSection,
  isAdmin,
  savingSettings,
  handleSaveSiteSettings,
  handleMediaUploadedFromField,
  mediaList,
  token,
  showNotification,
  onSiteSettingsUpdated,
  loadAllData,
  updateInfo,
  setUpdateInfo,
  currentUser,
  oldPassword,
  setOldPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  passwordLoading,
  handleChangePassword,
  navigateTo,
  confirm,
  isDirty = false,
  onResetSettings,
}) {
          const effectiveSection =
            !isAdmin && ['seo', 'domain', 'backup', 'update'].includes(settingsSection)
              ? 'identity'
              : settingsSection;

          return (
            <div className="space-y-4 sm:space-y-5 max-w-4xl">
              {/* Section: Identity & Contact */}
              {effectiveSection === 'identity' && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
                  <p className="text-sm text-neutral-500 mb-5">ชื่อโรงเรียน สังกัด โลโก้ ที่อยู่ และช่องทางติดต่อที่แสดงบนหน้าเว็บไซต์</p>

                  {siteSettings ? (
                    <form onSubmit={handleSaveSiteSettings} className="space-y-5 text-sm">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">ชื่อโรงเรียน (ภาษาไทย)</label>
                          <input
                            type="text"
                            value={siteSettings.school_name || ''}
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_name: e.target.value })}
                            className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">ชื่อโรงเรียน (ภาษาอังกฤษ)</label>
                          <input
                            type="text"
                            value={siteSettings.school_name_en || ''}
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_name_en: e.target.value })}
                            className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">อักษรย่อโรงเรียน (ไม่บังคับ)</label>
                          <input
                            type="text"
                            value={siteSettings.school_short_name || ''}
                            placeholder="เช่น ส.ก., ร.ร.ต."
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_short_name: e.target.value })}
                            className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">สังกัดแบบสั้น (แถบเมนูด้านบน)</label>
                          <input
                            type="text"
                            value={siteSettings.school_subtitle_short || ''}
                            placeholder="เช่น สพม. / สพป. / อำเภอ"
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_subtitle_short: e.target.value })}
                            className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">สังกัด / หน่วยงานต้นสังกัด</label>
                        <input
                          type="text"
                          value={siteSettings.school_subtitle || ''}
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, school_subtitle: e.target.value })}
                          className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">คำขวัญโรงเรียน</label>
                        <input
                          type="text"
                          value={siteSettings.school_motto || ''}
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, school_motto: e.target.value })}
                          className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">วิสัยทัศน์โรงเรียน</label>
                        <textarea
                          rows={2}
                          value={siteSettings.school_vision || ''}
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, school_vision: e.target.value })}
                          className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                        <AdminImagePickerField
                          label="โลโก้โรงเรียน"
                          value={siteSettings.logo_url || ''}
                          onChange={(url) => setSiteSettingsState({ ...siteSettings, logo_url: url })}
                          token={token}
                          mediaList={mediaList}
                          onMediaUploaded={handleMediaUploadedFromField}
                          showNotification={showNotification}
                        />

                        <AdminImagePickerField
                          label="ไอคอนหน้าเว็บ (แสดงบนแท็บเบราว์เซอร์)"
                          value={siteSettings.favicon_url || ''}
                          onChange={(url) => setSiteSettingsState({ ...siteSettings, favicon_url: url })}
                          token={token}
                          mediaList={mediaList}
                          onMediaUploaded={handleMediaUploadedFromField}
                          showNotification={showNotification}
                        />
                      </div>

                      {/* Contact & Location */}
                      <div className="pt-4 border-t border-neutral-200/80 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                              <Phone className="w-4 h-4 text-emerald-600" />
                              <span>ข้อมูลการติดต่อและที่ตั้งโรงเรียน</span>
                            </h4>
                            <p className="text-xs text-neutral-500 mt-0.5">
                              แสดงในหน้าติดต่อเรา ส่วนท้ายเว็บไซต์ และแผนที่นำทาง
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateTo('school_data', 'map')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition cursor-pointer shrink-0"
                          >
                            จัดการแผนที่โรงเรียน →
                          </button>
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">ที่อยู่สถานศึกษา</label>
                          <textarea
                            rows={2}
                            value={siteSettings.school_address || ''}
                            placeholder="เลขที่ ... ตำบล ... อำเภอ ... จังหวัด ..."
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_address: e.target.value })}
                            className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">หมายเหตุที่อยู่ (ไม่บังคับ)</label>
                            <input
                              type="text"
                              value={siteSettings.school_address_note || ''}
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_address_note: e.target.value })}
                              className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">ขนาดพื้นที่โรงเรียน (ไม่บังคับ)</label>
                            <input
                              type="text"
                              value={siteSettings.school_campus_label || ''}
                              placeholder="เช่น พื้นที่ 32 ไร่"
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_campus_label: e.target.value })}
                              className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">หมายเลขโทรศัพท์</label>
                            <input
                              type="text"
                              value={siteSettings.school_phone || ''}
                              placeholder="0-xxxx-xxxx"
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_phone: e.target.value })}
                              className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">อีเมลติดต่อ</label>
                            <input
                              type="email"
                              value={siteSettings.school_email || ''}
                              placeholder="contact@myschool.ac.th"
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_email: e.target.value })}
                              className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">เว็บไซต์ทางการ</label>
                            <input
                              type="text"
                              value={siteSettings.school_website || ''}
                              placeholder="https://www.myschool.ac.th"
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_website: e.target.value })}
                              className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">เวลาทำการ</label>
                            <input
                              type="text"
                              value={siteSettings.school_office_hours || ''}
                              placeholder="จันทร์ – ศุกร์: 08:30 – 16:30 น."
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_office_hours: e.target.value })}
                              className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">คำค้นหาสำหรับ Google Maps</label>
                          <input
                            type="text"
                            value={siteSettings.school_map_query || ''}
                            placeholder="เช่น ชื่อโรงเรียน อำเภอ จังหวัด"
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_map_query: e.target.value })}
                            className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">รายละเอียดเส้นทางการเดินทาง</label>
                          <textarea
                            rows={2}
                            value={siteSettings.school_directions || ''}
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_directions: e.target.value })}
                            className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
                          />
                        </div>
                      </div>

                      <StickySettingsSaveBar
                        isDirty={isDirty}
                        saving={savingSettings}
                        label="บันทึกข้อมูลโรงเรียน"
                        onReset={onResetSettings}
                      />
                    </form>
                  ) : (
                    <div className="text-center py-8 text-sm text-neutral-400">กำลังโหลด...</div>
                  )}
                </div>
              )}

              {/* Section: School Template & Color Theme */}
              {effectiveSection === 'theme' && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
                  <p className="text-sm text-neutral-500 mb-5">
                    เลือกรูปแบบหน้าเว็บไซต์และชุดสีประจำโรงเรียนเพื่อดูตัวอย่างทันที แล้วกด “บันทึกสีและธีม” เพื่อใช้งานกับผู้เข้าชมทุกคน
                  </p>

                  {siteSettings ? (
                    <form onSubmit={handleSaveSiteSettings} className="space-y-6 text-sm">
                      {/* Template Picker */}
                      <div className="space-y-3">
                        <div className="font-semibold text-neutral-800 text-sm">รูปแบบเทมเพลตเว็บไซต์</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {SITE_TEMPLATES.map((tpl) => {
                            const active = (siteSettings.site_template || 'modern-glass') === tpl.id;
                            return (
                              <button
                                key={tpl.id}
                                type="button"
                                onClick={() => {
                                  setSiteSettingsState({
                                    ...siteSettings,
                                    site_template: tpl.id,
                                  });
                                  applySiteTemplate(tpl.id, { persist: false });
                                }}
                                className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col gap-2.5 ${
                                  active
                                    ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                                    : 'border-neutral-200 bg-neutral-50 hover:bg-white'
                                }`}
                              >
                                {/* Mini CSS wireframe preview */}
                                <div className="w-full h-16 rounded-lg bg-white border border-neutral-200/80 overflow-hidden flex flex-col">
                                  {tpl.id === 'modern-glass' && (
                                    <>
                                      <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-400" />
                                      <div className="h-2.5 px-2 flex items-center justify-between border-b border-neutral-100">
                                        <div className="w-6 h-1 rounded-full bg-emerald-600" />
                                        <div className="flex gap-1">
                                          <div className="w-2.5 h-0.5 bg-neutral-300" />
                                          <div className="w-2.5 h-0.5 bg-neutral-300" />
                                        </div>
                                      </div>
                                      <div className="flex-1 bg-emerald-50/70 flex items-center justify-center p-1.5">
                                        <div className="w-3/4 h-6 rounded-md bg-white border border-emerald-200 shadow-2xs flex items-center justify-center gap-1">
                                          <div className="w-4 h-1.5 rounded-full bg-emerald-500" />
                                          <div className="w-4 h-1.5 rounded-full bg-neutral-200" />
                                        </div>
                                      </div>
                                    </>
                                  )}
                                  {tpl.id === 'classic-prestige' && (
                                    <>
                                      <div className="h-2 bg-emerald-900" />
                                      <div className="h-2.5 px-2 flex items-center justify-between border-b border-neutral-200">
                                        <div className="w-7 h-1 bg-neutral-700" />
                                        <div className="flex gap-1">
                                          <div className="w-2.5 h-1 bg-emerald-600" />
                                          <div className="w-2.5 h-1 bg-neutral-300" />
                                        </div>
                                      </div>
                                      <div className="flex-1 p-1.5 space-y-1 bg-slate-50">
                                        <div className="h-4 rounded-xs bg-emerald-800/80" />
                                        <div className="grid grid-cols-3 gap-1">
                                          <div className="h-2.5 bg-white border border-neutral-200" />
                                          <div className="h-2.5 bg-white border border-neutral-200" />
                                          <div className="h-2.5 bg-white border border-neutral-200" />
                                        </div>
                                      </div>
                                    </>
                                  )}
                                  {tpl.id === 'science-minimal' && (
                                    <>
                                      <div className="h-3 px-2 flex items-center justify-between border-b border-neutral-200">
                                        <div className="w-5 h-1 bg-neutral-900" />
                                        <div className="flex gap-1">
                                          <div className="w-2.5 h-1 border-b border-emerald-600" />
                                          <div className="w-2.5 h-1 bg-neutral-200" />
                                        </div>
                                      </div>
                                      <div className="flex-1 p-2 space-y-1.5 bg-white">
                                        <div className="w-2/3 h-2 bg-neutral-800 rounded-xs" />
                                        <div className="w-1/2 h-1 bg-neutral-300" />
                                        <div className="grid grid-cols-3 gap-1 pt-0.5">
                                          <div className="h-3 border border-neutral-200 rounded-xs" />
                                          <div className="h-3 border border-neutral-200 rounded-xs" />
                                          <div className="h-3 border border-neutral-200 rounded-xs" />
                                        </div>
                                      </div>
                                    </>
                                  )}
                                  {tpl.id === 'storytelling' && (
                                    <div className="flex-1 bg-stone-900 relative flex flex-col justify-between p-1.5">
                                      <div className="flex items-center justify-between">
                                        <div className="w-5 h-1 bg-white/90" />
                                        <div className="flex gap-1">
                                          <div className="w-2 h-0.5 bg-white/60" />
                                          <div className="w-2 h-0.5 bg-white/60" />
                                        </div>
                                      </div>
                                      <div className="space-y-1">
                                        <div className="w-2/3 h-2 bg-white" />
                                        <div className="w-1/3 h-1.5 bg-emerald-400" />
                                      </div>
                                    </div>
                                  )}
                                </div>
                                <div className="space-y-0.5">
                                  <div className="text-sm font-bold text-neutral-900 flex items-center justify-between gap-2">
                                    <span>{tpl.name}</span>
                                    {active && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white shrink-0">
                                        ใช้งานอยู่
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-neutral-500 leading-snug">{tpl.description}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Color Presets */}
                      <div className="space-y-3 pt-2 border-t border-neutral-100">
                        <div className="font-semibold text-neutral-800 text-sm">ชุดสีประจำโรงเรียน</div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {THEME_PRESETS.map((preset) => {
                          const active = (siteSettings.theme_preset || 'emerald') === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setSiteSettingsState({
                                  ...siteSettings,
                                  theme_preset: preset.id,
                                  theme_primary_color: preset.primaryHex,
                                  theme_secondary_color: preset.secondaryHex,
                                });
                                applySchoolTheme(
                                  {
                                    preset: preset.id,
                                    primaryColor: preset.primaryHex,
                                    secondaryColor: preset.secondaryHex,
                                  },
                                  { persist: false }
                                );
                              }}
                              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                                active
                                  ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                                  : 'border-neutral-200 bg-neutral-50 hover:bg-white'
                              }`}
                            >
                              <span
                                className="w-6 h-6 rounded-full shrink-0 border border-black/10"
                                style={{
                                  background: `linear-gradient(135deg, ${preset.swatch} 50%, ${preset.secondarySwatch} 50%)`,
                                }}
                              />
                              <span className="text-[11px] font-semibold text-neutral-800 leading-tight truncate">
                                {preset.name.split(' (')[0]}
                              </span>
                            </button>
                          );
                        })}
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="theme_preset_custom"
                            checked={siteSettings.theme_preset === 'custom'}
                            onChange={() => {
                              const p = siteSettings.theme_primary_color || '#059669';
                              const s = siteSettings.theme_secondary_color || '#0D9488';
                              setSiteSettingsState({ ...siteSettings, theme_preset: 'custom' });
                              applySchoolTheme({ preset: 'custom', primaryColor: p, secondaryColor: s }, { persist: false });
                            }}
                          />
                          <span className="font-semibold text-neutral-700">เลือกสีประจำโรงเรียนเอง</span>
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <ColorPicker
                            id="theme-primary-color"
                            label="สีหลัก"
                            value={siteSettings.theme_primary_color || '#059669'}
                            fallback="#059669"
                            onChange={(val) => {
                              setSiteSettingsState({
                                ...siteSettings,
                                theme_preset: 'custom',
                                theme_primary_color: val,
                              });
                              if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
                                applySchoolTheme(
                                  {
                                    preset: 'custom',
                                    primaryColor: val.trim(),
                                    secondaryColor: siteSettings.theme_secondary_color || val.trim(),
                                  },
                                  { persist: false }
                                );
                              }
                            }}
                          />
                          <ColorPicker
                            id="theme-secondary-color"
                            label="สีรอง"
                            value={siteSettings.theme_secondary_color || '#0D9488'}
                            fallback="#0D9488"
                            onChange={(val) => {
                              setSiteSettingsState({
                                ...siteSettings,
                                theme_preset: 'custom',
                                theme_secondary_color: val,
                              });
                              if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
                                applySchoolTheme(
                                  {
                                    preset: 'custom',
                                    primaryColor: siteSettings.theme_primary_color || val.trim(),
                                    secondaryColor: val.trim(),
                                  },
                                  { persist: false }
                                );
                              }
                            }}
                          />
                        </div>
                      </div>

                      <StickySettingsSaveBar
                        isDirty={isDirty}
                        saving={savingSettings}
                        label="บันทึกสีและธีม"
                        onReset={onResetSettings}
                      />
                    </form>
                  ) : (
                    <div className="text-center py-8 text-sm text-neutral-400">กำลังโหลด...</div>
                  )}
                </div>
              )}

              {/* Section: SEO & Social Sharing (Admin Only) */}
              {effectiveSection === 'seo' && isAdmin && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
                  <p className="text-sm text-neutral-500 mb-5">
                    ปรับแต่งข้อความและรูปตัวอย่างที่จะแสดงเมื่อค้นหาใน Google หรือแชร์ลิงก์ผ่าน Facebook, LINE
                  </p>

                  {siteSettings ? (
                    <form onSubmit={handleSaveSiteSettings} className="space-y-4 text-sm">
                      <div>
                        <label htmlFor="seo-title" className="block font-semibold text-neutral-700 mb-1">ชื่อเว็บไซต์ที่แสดงบน Google และโซเชียล</label>
                        <input
                          id="seo-title"
                          type="text"
                          value={siteSettings.seo_title || ''}
                          placeholder="เช่น โรงเรียนตัวอย่าง – เว็บไซต์สถานศึกษา"
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, seo_title: e.target.value })}
                          className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="seo-description" className="block font-semibold text-neutral-700 mb-1">คำอธิบายเว็บไซต์แบบย่อ</label>
                        <textarea
                          id="seo-description"
                          rows={2}
                          value={siteSettings.seo_description || ''}
                          placeholder="คำอธิบายสั้นๆ แนะนำโรงเรียน จะแสดงใต้ชื่อเว็บในหน้าค้นหา Google"
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, seo_description: e.target.value })}
                          className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="seo-keywords" className="block font-semibold text-neutral-700 mb-1">คำค้นหาหลัก (คั่นด้วยเครื่องหมายจุลภาค)</label>
                        <input
                          id="seo-keywords"
                          type="text"
                          value={siteSettings.seo_keywords || ''}
                          placeholder="เช่น โรงเรียน, ข่าวสารการศึกษา, รับสมัครนักเรียน"
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, seo_keywords: e.target.value })}
                          className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        />
                      </div>

                      <AdminImagePickerField
                        label="ภาพตัวอย่างเริ่มต้นเมื่อแชร์ลิงก์"
                        value={siteSettings.og_default_image || ''}
                        onChange={(url) => setSiteSettingsState({ ...siteSettings, og_default_image: url })}
                        placeholder="/images/placeholder-news.svg"
                        previewShape="banner"
                        token={token}
                        mediaList={mediaList}
                        onMediaUploaded={handleMediaUploadedFromField}
                        showNotification={showNotification}
                      />

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">รหัสยืนยันเว็บไซต์สำหรับ Google (ถ้ามี)</label>
                        <input
                          type="text"
                          value={siteSettings.google_site_verification || ''}
                          placeholder="วางรหัสยืนยันจาก Google Search Console"
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, google_site_verification: e.target.value })}
                          className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        />
                      </div>

                      <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
                        <span className="font-medium text-neutral-700">ลิงก์สำหรับระบบค้นหา (Google):</span>
                        <div className="flex items-center gap-3">
                          <a
                            href="/sitemap.xml"
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:text-emerald-800 underline inline-flex items-center gap-1 font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>แผนผังเว็บ (sitemap.xml)</span>
                          </a>
                          <a
                            href="/robots.txt"
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:text-emerald-800 underline inline-flex items-center gap-1 font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>สิทธิ์การเข้าเก็บข้อมูล (robots.txt)</span>
                          </a>
                        </div>
                      </div>

                      <StickySettingsSaveBar
                        isDirty={isDirty}
                        saving={savingSettings}
                        label="บันทึกการค้นหาและแชร์"
                        onReset={onResetSettings}
                      />
                    </form>
                  ) : (
                    <div className="text-center py-8 text-sm text-neutral-400">กำลังโหลด...</div>
                  )}
                </div>
              )}

              {/* Section: Custom Domain (Admin Only) */}
              {effectiveSection === 'domain' && isAdmin && (
                <AdminCustomDomainCard
                  token={token}
                  showNotification={showNotification}
                  confirm={confirm}
                />
              )}

              {/* Section: Backup & Restore (Admin Only) */}
              {effectiveSection === 'backup' && isAdmin && (
                <AdminBackupCard
                  token={token}
                  showNotification={showNotification}
                  confirm={confirm}
                  onBackupImported={(saved) => {
                    if (saved) {
                      setSiteSettingsState(saved);
                      onSiteSettingsUpdated?.(saved);
                    }
                    loadAllData();
                  }}
                />
              )}

              {/* Section: System Update (Admin Only) */}
              {effectiveSection === 'update' && isAdmin && (
                <AdminUpdateCard
                  token={token}
                  showNotification={showNotification}
                  confirm={confirm}
                  updateInfo={updateInfo}
                  onUpdateInfoChange={setUpdateInfo}
                />
              )}

              {/* Section: My Account / Change Password */}
              {effectiveSection === 'account' && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs max-w-xl">
                  <p className="text-sm text-neutral-500 mb-5">
                    บัญชี: <span className="font-semibold text-neutral-700">{currentUser?.name || currentUser?.username || 'ผู้ดูแลระบบ'}</span> — เพื่อความปลอดภัย แนะนำให้เปลี่ยนรหัสผ่านเป็นประจำ
                  </p>

                  <form onSubmit={handleChangePassword} className="space-y-4 text-sm">
                    <div>
                      <label htmlFor="account-old-password" className="block font-semibold text-neutral-700 mb-1">รหัสผ่านปัจจุบัน</label>
                      <input
                        id="account-old-password"
                        type="password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านปัจจุบัน..."
                        className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="account-new-password" className="block font-semibold text-neutral-700 mb-1">รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร)</label>
                      <input
                        id="account-new-password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านใหม่..."
                        className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="account-confirm-password" className="block font-semibold text-neutral-700 mb-1">ยืนยันรหัสผ่านใหม่</label>
                      <input
                        id="account-confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านใหม่อีกครั้ง..."
                        className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                    </div>

                    <div className="flex justify-end pt-2 border-t border-neutral-100">
                      <button
                        type="submit"
                        disabled={passwordLoading}
                        className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-50"
                      >
                        <Key className="w-4 h-4" />
                        <span>{passwordLoading ? 'กำลังเปลี่ยนรหัสผ่าน...' : 'บันทึกรหัสผ่านใหม่'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          );
}
