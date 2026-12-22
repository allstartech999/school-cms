import React, { useState } from 'react';
import { Globe, Users, BookOpen, Building2, MapPin } from 'lucide-react';
import AdminEServicesManager from './AdminEServicesManager';
import AdminPersonnelManager from './AdminPersonnelManager';
import AdminSchoolProfileManager from './AdminSchoolProfileManager';
import AdminSchoolMapManager from './AdminSchoolMapManager';

function countJsonArray(raw) {
  if (!raw || typeof raw !== 'string') return 0;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function countPersonnel(raw) {
  if (!raw || typeof raw !== 'string') return 0;
  try {
    const parsed = JSON.parse(raw);
    const d = parsed?.director?.name ? 1 : 0;
    const t = Array.isArray(parsed?.teachers) ? parsed.teachers.length : 0;
    return d + t;
  } catch {
    return 0;
  }
}

export default function AdminSchoolDataTab({
  siteSettings,
  dataVersion = 0,
  initialSection = 'eservices',
  onSectionChange,
  onSavePatch,
  saving = false,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
  onOpenIdentitySettings,
}) {
  const [section, setSection] = useState(initialSection || 'eservices'); // eservices | personnel | profile | map
  const [lastInitial, setLastInitial] = useState(initialSection);
  if (initialSection !== lastInitial) {
    setLastInitial(initialSection);
    if (initialSection) setSection(initialSection);
  }

  const changeSection = (next) => {
    setSection(next);
    onSectionChange?.(next);
  };

  const eServiceCount = countJsonArray(siteSettings?.e_services_json);
  const personnelCount = countPersonnel(siteSettings?.personnel_json);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header & Section Tabs */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-neutral-900">
              จัดการข้อมูลโรงเรียน (E-Service, บุคลากร และประวัติ)
            </h2>
            <p className="text-xs text-neutral-500">
              แก้ไขข้อมูลทั้งหมดของสถานศึกษาผ่านแบบฟอร์มที่เข้าใจง่าย
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-neutral-100">
          <button
            type="button"
            onClick={() => changeSection('eservices')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
              section === 'eservices'
                ? 'bg-neutral-900 text-white shadow-sm'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>ระบบ E-Service ({eServiceCount})</span>
          </button>

          <button
            type="button"
            onClick={() => changeSection('personnel')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
              section === 'personnel'
                ? 'bg-neutral-900 text-white shadow-sm'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>โครงสร้างและบุคลากร ({personnelCount})</span>
          </button>

          <button
            type="button"
            onClick={() => changeSection('profile')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
              section === 'profile'
                ? 'bg-neutral-900 text-white shadow-sm'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>ประวัติ เอกลักษณ์ & โซเชียล</span>
          </button>

          <button
            type="button"
            onClick={() => changeSection('map')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
              section === 'map'
                ? 'bg-neutral-900 text-white shadow-sm'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>แผนที่โรงเรียน 3D</span>
          </button>
        </div>
      </div>

      {section === 'eservices' && (
        <AdminEServicesManager
          key={`es-${dataVersion}`}
          siteSettings={siteSettings}
          onSavePatch={onSavePatch}
          saving={saving}
          token={token}
          mediaList={mediaList}
          onMediaUploaded={onMediaUploaded}
          showNotification={showNotification}
        />
      )}

      {section === 'personnel' && (
        <AdminPersonnelManager
          key={`ps-${dataVersion}`}
          siteSettings={siteSettings}
          onSavePatch={onSavePatch}
          saving={saving}
          token={token}
          mediaList={mediaList}
          onMediaUploaded={onMediaUploaded}
          showNotification={showNotification}
        />
      )}

      {section === 'profile' && (
        <AdminSchoolProfileManager
          key={`pr-${dataVersion}`}
          siteSettings={siteSettings}
          onSavePatch={onSavePatch}
          saving={saving}
          token={token}
          mediaList={mediaList}
          onMediaUploaded={onMediaUploaded}
          showNotification={showNotification}
          onOpenIdentitySettings={onOpenIdentitySettings}
        />
      )}

      {section === 'map' && (
        <AdminSchoolMapManager
          key={`map-${dataVersion}`}
          siteSettings={siteSettings}
          onSavePatch={onSavePatch}
          saving={saving}
          token={token}
          mediaList={mediaList}
          onMediaUploaded={onMediaUploaded}
          showNotification={showNotification}
        />
      )}
    </div>
  );
}
