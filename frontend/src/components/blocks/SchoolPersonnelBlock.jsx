import React, { useState } from 'react';
import {
  Building2,
  Compass,
  GraduationCap,
  Sparkles,
  UserCheck,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import InlineText from '../admin/inline/InlineText';

function parsePersonnel(siteSettings) {
  if (!siteSettings?.personnel_json) return {};
  try {
    const parsed = JSON.parse(siteSettings.personnel_json);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function SchoolPersonnelBlock(props) {
  const { siteSettings, editable = false, onPatchProps } = props;
  const saved = parsePersonnel(siteSettings);

  const schoolName = siteSettings?.school_name || 'สถานศึกษา';
  const title = props.title || 'โครงสร้างการบริหารและทำเนียบบุคลากร';
  const subtitle = props.subtitle || siteSettings?.school_subtitle || schoolName;
  const badge = props.badge || `แผนผังโครงสร้างสายการบริหาร • ${schoolName}`;
  const director = props.director || saved.director || null;
  const administrators = Array.isArray(props.administrators)
    ? props.administrators
    : Array.isArray(saved.administrators)
    ? saved.administrators
    : [];
  const teachers = Array.isArray(props.teachers)
    ? props.teachers
    : Array.isArray(saved.teachers)
    ? saved.teachers
    : [];
  const fallbackPhoto = siteSettings?.logo_url || '/images/placeholder-logo.svg';

  const [facultyCategoryFilter, setFacultyCategoryFilter] = useState('all');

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

  const hasAnyData = Boolean(director?.name) || administrators.length > 0 || teachers.length > 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 animate-in fade-in duration-200">

      {/* Header Title */}
      <div className="text-center max-w-3xl mx-auto mb-12">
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
            placeholder="โครงสร้างการบริหารและทำเนียบบุคลากร"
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

        {/* Fast Anchor Navigation Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 mt-6">
          <button
            onClick={() => navigateTo('/pages/history')}
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-600" />
            <span>ประวัติ & วิสัยทัศน์</span>
          </button>
          <button
            onClick={() => navigateTo('/pages/basic-info')}
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>ข้อมูลพื้นฐานโรงเรียน (ตรา/คำขวัญ)</span>
          </button>
          {director?.name && (
            <a
              href="#director"
              className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-emerald-50 text-[#0F172A] hover:text-emerald-600 border border-[#E2E8F0] hover:border-emerald-400 transition shadow-xs flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>ผู้บริหารสถานศึกษา</span>
            </a>
          )}
          {administrators.length > 0 && (
            <a
              href="#departments"
              className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-emerald-50 text-[#0F172A] hover:text-emerald-600 border border-[#E2E8F0] hover:border-emerald-400 transition shadow-xs flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>กลุ่มบริหารงานหลัก</span>
            </a>
          )}
          {teachers.length > 0 && (
            <a
              href="#faculty"
              className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-emerald-50 text-[#0F172A] hover:text-emerald-600 border border-[#E2E8F0] hover:border-emerald-400 transition shadow-xs flex items-center gap-1.5"
            >
              <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
              <span>คณะครูและบุคลากร</span>
            </a>
          )}
        </div>
      </div>

      {!hasAnyData && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2 shadow-xs">
          <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">ยังไม่มีข้อมูลทำเนียบบุคลากร</p>
          <p className="text-xs text-slate-500">
            แนะนำให้ใช้บล็อก <code>การ์ดบุคลากร (person_cards)</code> เพื่อแก้ไขรายชื่อ รูปภาพ และตำแหน่งบนหน้าเว็บได้โดยตรง
          </p>
        </div>
      )}

      {/* LEVEL 1: ผู้บริหารสถานศึกษา */}
      {director?.name && (
        <div id="director" className="scroll-mt-24">
          <div className="max-w-2xl mx-auto akat-card p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-8 text-center sm:text-left relative z-10 shadow-lg border-2 border-emerald-100">
            <div className="w-36 h-48 sm:w-44 sm:h-56 rounded-2xl overflow-hidden bg-emerald-50 border-2 border-emerald-400/40 shadow-md shrink-0">
              <img
                src={director.photo || fallbackPhoto}
                alt={`${director.name} ${director.role || ''}`}
                className="w-full h-full object-cover object-top"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = fallbackPhoto;
                }}
              />
            </div>
            <div className="flex-1 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                <span>ผู้บริหารสูงสุดของสถานศึกษา (School Director)</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                {director.name}
              </h2>
              {director.role && (
                <p className="text-sm font-bold text-emerald-600">{director.role}</p>
              )}
              {director.position && (
                <p className="text-xs text-[#64748B] font-medium">{director.position}</p>
              )}
              {Array.isArray(director.badges) && director.badges.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#64748B]">
                  {director.badges.map((b, i) => (
                    <span key={i} className="bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md font-bold text-emerald-700">
                      {b}
                    </span>
                  ))}
                </div>
              )}
              {director.quote && (
                <p className="text-xs text-[#475569] italic pt-2 border-t border-[#F1F5F9] leading-relaxed">
                  "{director.quote}"
                </p>
              )}
            </div>
          </div>

          {administrators.length > 0 && (
            <>
              <div className="flex flex-col items-center my-6">
                <div className="w-0.5 h-10 bg-gradient-to-b from-emerald-500 to-emerald-600"></div>
                <div className="px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-xs flex items-center gap-1.5 z-10">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>โครงสร้างการบริหาร {administrators.length} กลุ่มงานหลักสถานศึกษา</span>
                </div>
                <div className="w-0.5 h-6 bg-emerald-600"></div>
              </div>

              <div className="hidden lg:block relative max-w-5xl mx-auto -mt-6 mb-8">
                <div className="h-0.5 bg-emerald-200 w-3/4 mx-auto"></div>
                <div className="grid grid-cols-4 w-3/4 mx-auto">
                  {administrators.slice(0, 4).map((_, i) => (
                    <div key={i} className="flex justify-center"><div className="w-0.5 h-6 bg-emerald-200"></div></div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* LEVEL 2: กลุ่มบริหารงานหลัก */}
      {administrators.length > 0 && (
        <div id="departments" className="scroll-mt-24">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {administrators.map((admin, idx) => (
              <div
                key={idx}
                className="akat-card p-6 flex flex-col justify-between text-center relative hover:shadow-xl transition-all"
              >
                <div>
                  {admin.group && (
                    <div className="mb-4">
                      <span className="inline-block px-3 py-1 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                        {admin.group}
                      </span>
                    </div>
                  )}

                  <div className="w-28 h-36 rounded-2xl overflow-hidden bg-emerald-50 border border-emerald-100 shadow-xs mx-auto mb-4">
                    <img
                      src={admin.photo || fallbackPhoto}
                      alt={admin.name}
                      className="w-full h-full object-cover object-top"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = fallbackPhoto;
                      }}
                    />
                  </div>

                  <h3 className="font-bold text-sm sm:text-base text-[#0F172A] leading-tight">
                    {admin.name}
                  </h3>
                  {admin.role && (
                    <p className="text-xs text-emerald-600 font-bold mt-1">{admin.role}</p>
                  )}
                  {admin.position && (
                    <p className="text-[11px] text-[#64748B] mt-0.5">{admin.position}</p>
                  )}
                </div>

                {Array.isArray(admin.duties) && admin.duties.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-[#E2E8F0] text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] block mb-2">
                      ภาระหน้าที่หลัก
                    </span>
                    <ul className="space-y-1.5 text-xs text-[#475569]">
                      {admin.duties.map((duty, dIdx) => (
                        <li key={dIdx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span className="leading-tight text-[11px]">{duty}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LEVEL 3: ทำเนียบคณะครูและบุคลากร */}
      {teachers.length > 0 && (
        <>
          <div className="flex flex-col items-center my-10">
            <div className="w-0.5 h-10 bg-gradient-to-b from-emerald-600 to-emerald-400"></div>
            <div className="px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-xs flex items-center gap-1.5 z-10">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              <span>คณะครูผู้สอนและบุคลากรทางการศึกษาประจำสถานศึกษา</span>
            </div>
            <div className="w-0.5 h-6 bg-emerald-400"></div>
          </div>

          <div id="faculty" className="scroll-mt-24">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 pb-4 border-b border-[#E2E8F0]">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
                  ทำเนียบคณะครูและบุคลากรทางการศึกษา
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  บุคลากรผู้ปฏิบัติหน้าที่จัดการเรียนการสอนและสนับสนุนการศึกษา ({teachers.length} ท่าน)
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-white p-1 rounded-full border border-[#E2E8F0] shadow-xs">
                <button
                  onClick={() => setFacultyCategoryFilter('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    facultyCategoryFilter === 'all'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  ทั้งหมด ({teachers.length})
                </button>
                <button
                  onClick={() => setFacultyCategoryFilter('teacher')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    facultyCategoryFilter === 'teacher'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  กลุ่มสาระการเรียนรู้ ({teachers.filter((t) => t.category === 'teacher').length})
                </button>
                <button
                  onClick={() => setFacultyCategoryFilter('staff')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    facultyCategoryFilter === 'staff'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  ฝ่ายสนับสนุน ({teachers.filter((t) => t.category === 'staff').length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {teachers
                .filter((t) => facultyCategoryFilter === 'all' || t.category === facultyCategoryFilter)
                .map((t, idx) => (
                  <div
                    key={idx}
                    className="akat-card p-5 text-center flex flex-col items-center justify-between hover:shadow-lg transition-all group"
                  >
                    <div className="flex flex-col items-center w-full">
                      <div className="w-24 h-32 rounded-2xl overflow-hidden bg-emerald-50 border border-emerald-100 shadow-xs mb-3.5 group-hover:scale-105 transition-transform duration-300">
                        <img
                          src={t.photo || fallbackPhoto}
                          alt={t.name}
                          className="w-full h-full object-cover object-top"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = fallbackPhoto;
                          }}
                        />
                      </div>
                      <h4 className="font-bold text-xs sm:text-sm text-[#0F172A] leading-tight group-hover:text-emerald-600 transition line-clamp-1">
                        {t.name}
                      </h4>
                      {t.position && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 mt-1.5">
                          {t.position}
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 pt-2.5 border-t border-[#E2E8F0] w-full">
                      <p className="text-[11px] font-semibold text-[#334155] line-clamp-1">
                        {t.subject || t.department}
                      </p>
                      <p className="text-[10px] text-[#94A3B8] mt-0.5">
                        {t.category === 'staff' ? 'ฝ่ายสนับสนุนการศึกษา' : 'ผู้ปฏิบัติหน้าที่การสอน'}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </>
      )}

      {/* Bottom Quick Navigation Cards */}
      <div className="mt-12 pt-8 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => navigateTo('/pages/history')}
          className="p-5 rounded-2xl bg-white hover:bg-emerald-50/50 border border-[#E2E8F0] hover:border-emerald-300 text-left transition shadow-xs group cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Compass className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-bold text-sm text-[#0F172A] group-hover:text-emerald-700 transition">
                ประวัติความเป็นมาและวิสัยทัศน์
              </p>
              <p className="text-xs text-[#64748B]">
                จุดเริ่มต้น พันธกิจ และทิศทางสถานศึกษา
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#94A3B8] group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
        </button>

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
                ตราสัญลักษณ์ สีประจำโรงเรียน และคำขวัญ
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#94A3B8] group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
        </button>
      </div>

    </div>
  );
}
