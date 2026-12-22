import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  Building2,
  Palette,
  Phone,
  Upload,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Globe,
  LayoutDashboard,
  Sparkles,
  FilePlus2,
} from 'lucide-react';
import { fetchSetupStatus, uploadSetupLogo, completeSetup } from '../../api';
import { THEME_PRESETS, applySchoolTheme } from '../../utils/theme';

const STEPS = [
  { id: 1, title: 'บัญชีผู้ดูแลระบบ', icon: ShieldCheck },
  { id: 2, title: 'ข้อมูลสถานศึกษา', icon: Building2 },
  { id: 3, title: 'สีประจำโรงเรียน', icon: Palette },
  { id: 4, title: 'ติดต่อ & เริ่มต้น', icon: Phone },
];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export default function SetupWizard({ dbDriver = '', onSetupComplete }) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [completedResult, setCompletedResult] = useState(null);
  const [initialToken] = useState(() =>
    typeof window !== 'undefined'
      ? (new URLSearchParams(window.location.search).get('token') || '').trim()
      : ''
  );
  const [setupToken, setSetupToken] = useState(initialToken);
  const [requiresSetupToken, setRequiresSetupToken] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    fetchSetupStatus()
      .then((st) => {
        if (!cancelled) setRequiresSetupToken(Boolean(st?.requires_setup_token));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const [form, setForm] = useState({
    // Step 1
    admin_username: 'admin',
    admin_name: 'ผู้ดูแลระบบ',
    admin_password: '',
    confirm_password: '',
    // Step 2
    school_name: '',
    school_name_en: '',
    school_short_name: '',
    school_subtitle: '',
    school_subtitle_short: '',
    school_motto: '',
    school_vision: '',
    logo_url: '',
    favicon_url: '',
    // Step 3
    theme_preset: 'emerald',
    theme_primary_color: '#059669',
    theme_secondary_color: '#0D9488',
    // Step 4
    school_address: '',
    school_phone: '',
    school_email: '',
    school_website: '',
    school_office_hours: 'จันทร์ – ศุกร์: 08:30 – 16:30 น.',
    school_map_query: '',
    seed_sample_content: true,
  });

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  };

  const handleSelectPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      theme_preset: preset.id,
      theme_primary_color: preset.primaryHex,
      theme_secondary_color: preset.secondaryHex,
    }));
    applySchoolTheme(
      {
        preset: preset.id,
        primaryColor: preset.primaryHex,
        secondaryColor: preset.secondaryHex,
      },
      { persist: false }
    );
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    setError('');
    try {
      const res = await uploadSetupLogo(file, setupToken.trim());
      if (res?.url) {
        setForm((prev) => ({
          ...prev,
          logo_url: res.url,
          favicon_url: res.url,
        }));
      }
    } catch (err) {
      setError(err.message || 'อัปโหลดโลโก้ไม่สำเร็จ');
    } finally {
      setUploadingLogo(false);
    }
  };

  const validateStep = (targetStep) => {
    if (targetStep === 1) {
      if (requiresSetupToken && !setupToken.trim()) {
        setError('กรุณากรอกรหัสตั้งค่าเริ่มต้นที่ได้รับจากผู้ดูแลระบบ');
        return false;
      }
      const u = form.admin_username.trim();
      if (!/^[a-zA-Z0-9._-]{3,32}$/.test(u)) {
        setError('ชื่อผู้ใช้ต้องมีความยาว 3–32 ตัวอักษร (a-z, A-Z, 0-9, ., _, -)');
        return false;
      }
      if (form.admin_password.trim().length < 6) {
        setError('รหัสผ่านผู้ดูแลระบบต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
        return false;
      }
      if (form.admin_password.trim() === 'admin123') {
        setError('กรุณาตั้งรหัสผ่านอื่นที่ไม่ใช่ "admin123" เพื่อความปลอดภัย');
        return false;
      }
      if (form.admin_password !== form.confirm_password) {
        setError('รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');
        return false;
      }
    }
    if (targetStep === 2) {
      if (!form.school_name.trim()) {
        setError('กรุณากรอกชื่อสถานศึกษา');
        return false;
      }
    }
    if (targetStep === 3) {
      if (form.theme_preset === 'custom') {
        if (!HEX_RE.test(form.theme_primary_color.trim())) {
          setError('รหัสสีหลักต้องอยู่ในรูปแบบ #RRGGBB (เช่น #059669)');
          return false;
        }
        if (!HEX_RE.test(form.theme_secondary_color.trim())) {
          setError('รหัสสีรองต้องอยู่ในรูปแบบ #RRGGBB (เช่น #0D9488)');
          return false;
        }
      }
    }
    setError('');
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        admin_username: form.admin_username.trim(),
        admin_name: form.admin_name.trim() || 'ผู้ดูแลระบบ',
        admin_password: form.admin_password.trim(),
        school_name: form.school_name.trim(),
        school_name_en: form.school_name_en.trim(),
        school_short_name: form.school_short_name.trim(),
        school_subtitle: form.school_subtitle.trim(),
        school_subtitle_short: form.school_subtitle_short.trim(),
        school_motto: form.school_motto.trim(),
        school_vision: form.school_vision.trim(),
        logo_url: form.logo_url.trim(),
        favicon_url: form.favicon_url.trim() || form.logo_url.trim(),
        theme_preset: form.theme_preset,
        theme_primary_color: form.theme_primary_color.trim(),
        theme_secondary_color: form.theme_secondary_color.trim(),
        school_address: form.school_address.trim(),
        school_phone: form.school_phone.trim(),
        school_email: form.school_email.trim(),
        school_website: form.school_website.trim(),
        school_office_hours: form.school_office_hours.trim(),
        school_map_query: form.school_map_query.trim(),
        seed_sample_content: !!form.seed_sample_content,
      };
      const res = await completeSetup(payload, setupToken.trim());
      applySchoolTheme(
        {
          preset: payload.theme_preset,
          primaryColor: payload.theme_primary_color,
          secondaryColor: payload.theme_secondary_color,
        },
        { persist: true }
      );
      setCompletedResult(res);
    } catch (err) {
      setError(err.message || 'บันทึกการตั้งค่าเริ่มต้นไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center p-4">
        <div className="bg-white max-w-lg w-full rounded-3xl shadow-2xl border border-emerald-100 p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">ตั้งค่าระบบเสร็จสมบูรณ์!</h1>
            <p className="text-sm text-slate-600">
              ยินดีต้อนรับ <strong className="text-emerald-700">{completedResult?.settings?.school_name || form.school_name}</strong> สู่ School CMS
            </p>
            <p className="text-xs text-slate-400">
              คุณสามารถจัดการข่าวสาร หน้าเว็บ บุคลากร และระบบ E-Service ได้ทันที
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onSetupComplete?.(completedResult, true)}
              className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>เข้าสู่ระบบหลังบ้าน</span>
            </button>
            <button
              type="button"
              onClick={() => onSetupComplete?.(completedResult, false)}
              className="py-3 px-4 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>ดูหน้าเว็บไซต์</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-50 py-8 sm:py-12 px-4 flex flex-col items-center justify-center">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-700 px-6 sm:px-8 py-6 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 p-1.5 flex items-center justify-center shrink-0">
                <img
                  src={form.logo_url || '/images/placeholder-logo.svg'}
                  alt="Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight">ตั้งค่าเริ่มต้น School CMS</h1>
                <p className="text-xs text-emerald-100/85">Setup Wizard สำหรับการติดตั้งใช้งานครั้งแรก</p>
              </div>
            </div>
            {dbDriver && (
              <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-[10px] font-bold uppercase tracking-wider shrink-0">
                DB: {dbDriver}
              </span>
            )}
          </div>

          {/* Stepper */}
          <div className="grid grid-cols-4 gap-2 mt-6">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const active = step === s.id;
              const done = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id < step) {
                      setError('');
                      setStep(s.id);
                    }
                  }}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-left transition ${
                    active
                      ? 'bg-white text-emerald-800 shadow-sm'
                      : done
                      ? 'bg-white/20 text-white cursor-pointer hover:bg-white/25'
                      : 'bg-white/5 text-emerald-100/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-semibold truncate hidden sm:inline">{s.title}</span>
                  <span className="text-[11px] font-semibold sm:hidden">{s.id}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          {/* STEP 1: ADMIN ACCOUNT */}
          {step === 1 && (
            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-base font-bold text-slate-900">1. สร้างบัญชีผู้ดูแลระบบสูงสุด (Super Admin)</h2>
                <p className="text-slate-500 mt-0.5">ตั้งชื่อผู้ใช้และรหัสผ่านของคุณเอง เพื่อความปลอดภัยระบบจะไม่ใช้รหัสผ่านเริ่มต้น admin123</p>
              </div>

              {requiresSetupToken && !initialToken && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">รหัสตั้งค่าเริ่มต้น *</label>
                  <input
                    type="text"
                    value={setupToken}
                    onChange={(e) => {
                      setSetupToken(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="กรอกรหัสตั้งค่าเริ่มต้นที่ได้รับจากผู้ดูแลระบบ"
                    className="w-full py-2.5 px-3 bg-amber-50 rounded-xl border border-amber-200 focus:bg-white focus:border-emerald-500 outline-none font-mono"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">หากเปิดจากลิงก์ตั้งค่าที่ได้รับ ระบบจะกรอกรหัสนี้ให้อัตโนมัติ</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ชื่อผู้ใช้ (Username) *</label>
                  <input
                    type="text"
                    value={form.admin_username}
                    onChange={(e) => update('admin_username', e.target.value)}
                    placeholder="admin"
                    className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ชื่อที่แสดง</label>
                  <input
                    type="text"
                    value={form.admin_name}
                    onChange={(e) => update('admin_name', e.target.value)}
                    placeholder="ผู้ดูแลระบบ"
                    className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">รหัสผ่าน (อย่างน้อย 6 ตัวอักษร) *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.admin_password}
                      onChange={(e) => update('admin_password', e.target.value)}
                      placeholder="ตั้งรหัสผ่านที่ปลอดภัย..."
                      className="w-full py-2.5 pl-3 pr-9 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ยืนยันรหัสผ่าน *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.confirm_password}
                    onChange={(e) => update('confirm_password', e.target.value)}
                    placeholder="กรอกรหัสผ่านอีกครั้ง..."
                    className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: SCHOOL IDENTITY */}
          {step === 2 && (
            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-base font-bold text-slate-900">2. ข้อมูลอัตลักษณ์สถานศึกษา</h2>
                <p className="text-slate-500 mt-0.5">กรอกชื่อโรงเรียน สังกัด และอัปโหลดโลโก้ (สามารถแก้ไขภายหลังได้)</p>
              </div>

              <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={form.logo_url || '/images/placeholder-logo.svg'}
                    alt="School logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <div className="font-semibold text-slate-800">โลโก้ / ตราสัญลักษณ์โรงเรียน</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingLogo}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {uploadingLogo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      <span>{uploadingLogo ? 'กำลังอัปโหลด...' : 'อัปโหลดโลโก้'}</span>
                    </button>
                    {form.logo_url && (
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, logo_url: '', favicon_url: '' }))}
                        className="text-slate-500 hover:text-red-600 text-[11px] font-medium cursor-pointer"
                      >
                        ใช้ค่าเริ่มต้น
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">ชื่อโรงเรียน (ภาษาไทย) *</label>
                  <input
                    type="text"
                    value={form.school_name}
                    onChange={(e) => update('school_name', e.target.value)}
                    placeholder="เช่น โรงเรียนวิทยาพัฒน์"
                    className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">อักษรย่อ</label>
                  <input
                    type="text"
                    value={form.school_short_name}
                    onChange={(e) => update('school_short_name', e.target.value)}
                    placeholder="เช่น ว.พ."
                    className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ชื่อโรงเรียน (ภาษาอังกฤษ)</label>
                  <input
                    type="text"
                    value={form.school_name_en}
                    onChange={(e) => update('school_name_en', e.target.value)}
                    placeholder="Sample School"
                    className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">สังกัดแบบสั้น (แสดงบนเมนู)</label>
                  <input
                    type="text"
                    value={form.school_subtitle_short}
                    onChange={(e) => update('school_subtitle_short', e.target.value)}
                    placeholder="เช่น สพม. / สพป. / อำเภอ"
                    className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">สังกัด / หน่วยงานต้นสังกัด (เต็ม)</label>
                <input
                  type="text"
                  value={form.school_subtitle}
                  onChange={(e) => update('school_subtitle', e.target.value)}
                  placeholder="เช่น สำนักงานเขตพื้นที่การศึกษามัธยมศึกษา..."
                  className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">คำขวัญโรงเรียน (ไม่บังคับ)</label>
                <input
                  type="text"
                  value={form.school_motto}
                  onChange={(e) => update('school_motto', e.target.value)}
                  className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">วิสัยทัศน์โรงเรียน (ไม่บังคับ)</label>
                <textarea
                  rows={2}
                  value={form.school_vision}
                  onChange={(e) => update('school_vision', e.target.value)}
                  className="w-full py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none resize-none"
                />
              </div>
            </div>
          )}

          {/* STEP 3: SCHOOL COLOR THEME */}
          {step === 3 && (
            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-base font-bold text-slate-900">3. เลือกสีประจำโรงเรียน & ธีมเว็บไซต์</h2>
                <p className="text-slate-500 mt-0.5">คลิกเลือกชุดสีเพื่อดูตัวอย่างการแสดงผลทันที</p>
              </div>

              {/* Live Mini Preview */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400" />
                <div className="p-4 bg-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={form.logo_url || '/images/placeholder-logo.svg'}
                      alt=""
                      className="w-9 h-9 rounded-xl object-contain bg-emerald-50 p-1 border border-emerald-200"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate">
                        {form.school_name || 'ชื่อโรงเรียนของคุณ'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {form.school_subtitle_short || form.school_subtitle || 'หน่วยงานต้นสังกัด'}
                      </div>
                    </div>
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white font-semibold text-[11px] shrink-0">
                    E-Service
                  </span>
                </div>
                <div className="bg-gradient-to-r from-emerald-900 via-emerald-700 to-teal-700 px-4 py-3 text-white text-[11px] flex items-center justify-between">
                  <span className="truncate">{form.school_vision || form.school_motto || 'ตัวอย่างแถบหัวเว็บไซต์ตามสีประจำโรงเรียน'}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold shrink-0">Live</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {THEME_PRESETS.map((preset) => {
                  const active = form.theme_preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full shrink-0 border border-black/10"
                        style={{
                          background: `linear-gradient(135deg, ${preset.swatch} 50%, ${preset.secondarySwatch} 50%)`,
                        }}
                      />
                      <span className="text-[11px] font-semibold text-slate-800 truncate">
                        {preset.name.split(' (')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Hex */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                  <input
                    type="radio"
                    checked={form.theme_preset === 'custom'}
                    onChange={() => {
                      update('theme_preset', 'custom');
                      applySchoolTheme(
                        {
                          preset: 'custom',
                          primaryColor: form.theme_primary_color,
                          secondaryColor: form.theme_secondary_color,
                        },
                        { persist: false }
                      );
                    }}
                  />
                  <span>กำหนดสีเอง (Custom Hex)</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={HEX_RE.test(form.theme_primary_color) ? form.theme_primary_color : '#059669'}
                      onChange={(e) => {
                        const v = e.target.value.toUpperCase();
                        setForm((p) => ({ ...p, theme_preset: 'custom', theme_primary_color: v }));
                        applySchoolTheme({ preset: 'custom', primaryColor: v, secondaryColor: form.theme_secondary_color }, { persist: false });
                      }}
                      className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer bg-white"
                    />
                    <input
                      type="text"
                      value={form.theme_primary_color}
                      onChange={(e) => {
                        const v = e.target.value;
                        setForm((p) => ({ ...p, theme_preset: 'custom', theme_primary_color: v }));
                        if (HEX_RE.test(v.trim())) {
                          applySchoolTheme({ preset: 'custom', primaryColor: v.trim(), secondaryColor: form.theme_secondary_color }, { persist: false });
                        }
                      }}
                      placeholder="#059669"
                      className="flex-1 py-2 px-2.5 bg-white rounded-lg border border-slate-200 font-mono outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={HEX_RE.test(form.theme_secondary_color) ? form.theme_secondary_color : '#0D9488'}
                      onChange={(e) => {
                        const v = e.target.value.toUpperCase();
                        setForm((p) => ({ ...p, theme_preset: 'custom', theme_secondary_color: v }));
                        applySchoolTheme({ preset: 'custom', primaryColor: form.theme_primary_color, secondaryColor: v }, { persist: false });
                      }}
                      className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer bg-white"
                    />
                    <input
                      type="text"
                      value={form.theme_secondary_color}
                      onChange={(e) => {
                        const v = e.target.value;
                        setForm((p) => ({ ...p, theme_preset: 'custom', theme_secondary_color: v }));
                        if (HEX_RE.test(v.trim())) {
                          applySchoolTheme({ preset: 'custom', primaryColor: form.theme_primary_color, secondaryColor: v.trim() }, { persist: false });
                        }
                      }}
                      placeholder="#0D9488"
                      className="flex-1 py-2 px-2.5 bg-white rounded-lg border border-slate-200 font-mono outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: CONTACT & STARTER CONTENT */}
          {step === 4 && (
            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-base font-bold text-slate-900">4. ข้อมูลการติดต่อ & เนื้อหาเริ่มต้น</h2>
                <p className="text-slate-500 mt-0.5">สามารถเว้นว่างแล้วมากรอกเพิ่มเติมในหน้าตั้งค่าภายหลังได้</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">ที่อยู่สถานศึกษา</label>
                <textarea
                  rows={2}
                  value={form.school_address}
                  onChange={(e) => update('school_address', e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">เบอร์โทรศัพท์</label>
                  <input
                    type="text"
                    value={form.school_phone}
                    onChange={(e) => update('school_phone', e.target.value)}
                    placeholder="0-xxxx-xxxx"
                    className="w-full py-2 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">อีเมลติดต่อ</label>
                  <input
                    type="email"
                    value={form.school_email}
                    onChange={(e) => update('school_email', e.target.value)}
                    placeholder="contact@myschool.ac.th"
                    className="w-full py-2 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">เว็บไซต์ทางการ</label>
                  <input
                    type="text"
                    value={form.school_website}
                    onChange={(e) => update('school_website', e.target.value)}
                    placeholder="https://www.myschool.ac.th"
                    className="w-full py-2 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">เวลาทำการ</label>
                  <input
                    type="text"
                    value={form.school_office_hours}
                    onChange={(e) => update('school_office_hours', e.target.value)}
                    className="w-full py-2 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">คำค้นหาสำหรับ Google Maps (ไม่บังคับ)</label>
                <input
                  type="text"
                  value={form.school_map_query}
                  onChange={(e) => update('school_map_query', e.target.value)}
                  placeholder="เช่น ชื่อโรงเรียน อำเภอ จังหวัด"
                  className="w-full py-2 px-3 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="pt-2 space-y-2">
                <label className="block font-semibold text-slate-700">เลือกข้อมูลเริ่มต้น</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => update('seed_sample_content', true)}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                      form.seed_sample_content
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-900">สร้างข้อมูลตัวอย่างเริ่มต้น (แนะนำ)</div>
                      <p className="text-[11px] text-slate-500 mt-0.5">ข่าวตัวอย่าง 3 เรื่อง หน้าพื้นฐาน 3 หน้า และลิงก์ สพฐ. (SGS, DMC, ITA)</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => update('seed_sample_content', false)}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                      !form.seed_sample_content
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <FilePlus2 className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-900">เริ่มจากเว็บไซต์เปล่า</div>
                      <p className="text-[11px] text-slate-500 mt-0.5">ไม่สร้างข่าวตัวอย่าง เหมาะสำหรับกรอกข้อมูลจริงทั้งหมดเอง</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep((s) => s - 1);
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>ย้อนกลับ</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-400">ขั้นตอน {step} จาก {STEPS.length}</span>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>ถัดไป</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>กำลังติดตั้งระบบ...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>เสร็จสิ้นการตั้งค่า</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
