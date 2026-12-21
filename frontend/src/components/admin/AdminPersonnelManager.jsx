import React, { useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  Search,
  X,
  UserCheck,
  Building2,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import AdminImagePickerField from './AdminImagePickerField';

const DEPARTMENT_SUGGESTIONS = [
  'กลุ่มสาระการเรียนรู้ภาษาไทย',
  'กลุ่มสาระการเรียนรู้คณิตศาสตร์',
  'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี',
  'กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม',
  'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา',
  'กลุ่มสาระการเรียนรู้ศิลปะ',
  'กลุ่มสาระการเรียนรู้การงานอาชีพ',
  'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ',
  'ฝ่ายสนับสนุนการศึกษา',
  'ฝ่ายบริการและสนับสนุนการศึกษา',
];

const STANDARD_GROUPS = [
  { group: 'กลุ่มบริหารงานวิชาการ', role: 'หัวหน้ากลุ่มบริหารงานวิชาการ', badge: 'ฝ่ายวิชาการ' },
  { group: 'กลุ่มบริหารงานบุคคล', role: 'หัวหน้ากลุ่มบริหารงานบุคคล', badge: 'ฝ่ายบุคคล' },
  { group: 'กลุ่มบริหารงบประมาณ', role: 'หัวหน้ากลุ่มบริหารงบประมาณ', badge: 'ฝ่ายงบประมาณ' },
  { group: 'กลุ่มบริหารงานทั่วไป', role: 'หัวหน้ากลุ่มบริหารงานทั่วไป', badge: 'ฝ่ายทั่วไป' },
];

const EMPTY_DIRECTOR = {
  name: '',
  role: '',
  position: '',
  photo: '',
  quote: '',
  badges: [],
};

function parsePersonnel(raw) {
  if (!raw || typeof raw !== 'string') {
    return { director: { ...EMPTY_DIRECTOR }, administrators: [], teachers: [] };
  }
  try {
    const parsed = JSON.parse(raw);
    const d = parsed?.director || {};
    return {
      director: {
        name: d.name || '',
        role: d.role || '',
        position: d.position || '',
        photo: d.photo || '',
        quote: d.quote || '',
        badges: Array.isArray(d.badges) ? d.badges : [],
      },
      administrators: Array.isArray(parsed?.administrators) ? parsed.administrators : [],
      teachers: Array.isArray(parsed?.teachers) ? parsed.teachers : [],
    };
  } catch {
    return { director: { ...EMPTY_DIRECTOR }, administrators: [], teachers: [] };
  }
}

export default function AdminPersonnelManager({
  siteSettings,
  onSavePatch,
  saving = false,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
}) {
  const initial = useState(() => parsePersonnel(siteSettings?.personnel_json))[0];
  const [subTab, setSubTab] = useState('director'); // director | administrators | teachers
  const [director, setDirector] = useState(initial.director);
  const [badgeDraft, setBadgeDraft] = useState('');
  const [administrators, setAdministrators] = useState(initial.administrators);
  const [teachers, setTeachers] = useState(initial.teachers);
  const [dirty, setDirty] = useState(false);

  // Admin Group Modal
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [editingAdminIdx, setEditingAdminIdx] = useState(-1);
  const [adminForm, setAdminForm] = useState({
    group: '',
    badge: '',
    name: '',
    role: '',
    position: '',
    photo: '',
    dutiesText: '',
  });

  // Teacher Modal & Filters
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherCatFilter, setTeacherCatFilter] = useState('all');
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [editingTeacherIdx, setEditingTeacherIdx] = useState(-1);
  const [teacherForm, setTeacherForm] = useState({
    name: '',
    position: '',
    category: 'teacher',
    department: '',
    subject: '',
    photo: '',
  });

  const markDirty = () => setDirty(true);

  const handleSave = async () => {
    const payload = {
      director: director.name.trim()
        ? {
            name: director.name.trim(),
            role: director.role.trim(),
            position: director.position.trim(),
            photo: director.photo.trim(),
            quote: director.quote.trim(),
            badges: (director.badges || []).filter(Boolean),
          }
        : null,
      administrators,
      teachers,
    };
    const ok = await onSavePatch(
      { personnel_json: JSON.stringify(payload) },
      'บันทึกข้อมูลทำเนียบบุคลากรสำเร็จ'
    );
    if (ok) setDirty(false);
  };

  // Director Badge Helpers
  const addDirectorBadge = () => {
    const val = badgeDraft.trim();
    if (!val) return;
    setDirector((prev) => ({ ...prev, badges: [...(prev.badges || []), val] }));
    setBadgeDraft('');
    markDirty();
  };

  const removeDirectorBadge = (idx) => {
    setDirector((prev) => ({
      ...prev,
      badges: (prev.badges || []).filter((_, i) => i !== idx),
    }));
    markDirty();
  };

  // Administrator Handlers
  const openCreateAdmin = () => {
    setEditingAdminIdx(-1);
    setAdminForm({
      group: '',
      badge: '',
      name: '',
      role: '',
      position: '',
      photo: '',
      dutiesText: '',
    });
    setAdminModalOpen(true);
  };

  const openEditAdmin = (idx) => {
    const a = administrators[idx];
    if (!a) return;
    setEditingAdminIdx(idx);
    setAdminForm({
      group: a.group || '',
      badge: a.badge || '',
      name: a.name || '',
      role: a.role || '',
      position: a.position || '',
      photo: a.photo || '',
      dutiesText: Array.isArray(a.duties) ? a.duties.join('\n') : '',
    });
    setAdminModalOpen(true);
  };

  const submitAdminForm = (e) => {
    e.preventDefault();
    if (!adminForm.name.trim()) {
      showNotification?.('กรุณากรอกชื่อ-สกุลหัวหน้ากลุ่มงาน', 'error');
      return;
    }
    const duties = adminForm.dutiesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const entry = {
      group: adminForm.group.trim(),
      badge: adminForm.badge.trim(),
      name: adminForm.name.trim(),
      role: adminForm.role.trim(),
      position: adminForm.position.trim(),
      photo: adminForm.photo.trim(),
      duties,
    };
    if (editingAdminIdx >= 0) {
      setAdministrators((prev) => prev.map((it, i) => (i === editingAdminIdx ? entry : it)));
    } else {
      setAdministrators((prev) => [...prev, entry]);
    }
    markDirty();
    setAdminModalOpen(false);
  };

  const moveAdmin = (idx, dir) => {
    const next = idx + dir;
    if (next < 0 || next >= administrators.length) return;
    setAdministrators((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(next, 0, moved);
      return copy;
    });
    markDirty();
  };

  const createFourStandardGroups = () => {
    const entries = STANDARD_GROUPS.map((g) => ({
      ...g,
      name: 'ระบุชื่อหัวหน้ากลุ่มงาน',
      position: '',
      photo: '',
      duties: [],
    }));
    setAdministrators(entries);
    markDirty();
    showNotification?.('สร้างโครงสร้าง 4 กลุ่มงานมาตรฐานแล้ว กรุณาแก้ไขชื่อและบันทึก');
  };

  // Teacher Handlers
  const openCreateTeacher = () => {
    setEditingTeacherIdx(-1);
    setTeacherForm({
      name: '',
      position: '',
      category: 'teacher',
      department: '',
      subject: '',
      photo: '',
    });
    setTeacherModalOpen(true);
  };

  const openEditTeacher = (idx) => {
    const t = teachers[idx];
    if (!t) return;
    setEditingTeacherIdx(idx);
    setTeacherForm({
      name: t.name || '',
      position: t.position || '',
      category: t.category === 'staff' ? 'staff' : 'teacher',
      department: t.department || '',
      subject: t.subject || '',
      photo: t.photo || '',
    });
    setTeacherModalOpen(true);
  };

  const submitTeacherForm = (e) => {
    e.preventDefault();
    if (!teacherForm.name.trim()) {
      showNotification?.('กรุณากรอกชื่อ-สกุลบุคลากร', 'error');
      return;
    }
    const entry = {
      name: teacherForm.name.trim(),
      position: teacherForm.position.trim(),
      category: teacherForm.category === 'staff' ? 'staff' : 'teacher',
      department: teacherForm.department.trim(),
      subject: teacherForm.subject.trim(),
      photo: teacherForm.photo.trim(),
    };
    if (editingTeacherIdx >= 0) {
      setTeachers((prev) => prev.map((it, i) => (i === editingTeacherIdx ? entry : it)));
    } else {
      setTeachers((prev) => [...prev, entry]);
    }
    markDirty();
    setTeacherModalOpen(false);
  };

  const moveTeacher = (idx, dir) => {
    const next = idx + dir;
    if (next < 0 || next >= teachers.length) return;
    setTeachers((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(next, 0, moved);
      return copy;
    });
    markDirty();
  };

  const filteredTeachers = teachers
    .map((t, originalIndex) => ({ ...t, _idx: originalIndex }))
    .filter((t) => {
      if (teacherCatFilter !== 'all' && (t.category || 'teacher') !== teacherCatFilter) {
        return false;
      }
      if (!teacherSearch.trim()) return true;
      const q = teacherSearch.trim().toLowerCase();
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.position || '').toLowerCase().includes(q) ||
        (t.department || '').toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q)
      );
    });

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-neutral-900">
            จัดการโครงสร้างและทำเนียบบุคลากร
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            แสดงผลบนหน้าแรก (แนะนำผู้อำนวยการ), หน้า /about และบล็อกโครงสร้างบุคลากร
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
          <span>{saving ? 'กำลังบันทึก...' : dirty ? 'บันทึกทำเนียบบุคลากร *' : 'บันทึกทำเนียบบุคลากร'}</span>
        </button>
      </div>

      {/* Sub-section Selector Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('director')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
            subTab === 'director'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
              : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>ผู้บริหาร (ผอ.)</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('administrators')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
            subTab === 'administrators'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
              : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>กลุ่มบริหารงาน ({administrators.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('teachers')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
            subTab === 'teachers'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
              : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>คณะครูและบุคลากร ({teachers.length})</span>
        </button>
      </div>

      {/* SECTION 1: DIRECTOR */}
      {subTab === 'director' && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-4 text-xs max-w-3xl">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-100">
            <div>
              <h4 className="text-sm font-bold text-neutral-900">ผู้อำนวยการสถานศึกษา</h4>
              <p className="text-[11px] text-neutral-500">หากเว้นว่างชื่อไว้ ระบบจะซ่อนส่วนแนะนำผู้อำนวยการบนหน้าแรกอัตโนมัติ</p>
            </div>
            {director.name && (
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm('ต้องการล้างข้อมูลผู้อำนวยการหรือไม่?')) return;
                  setDirector({ ...EMPTY_DIRECTOR });
                  markDirty();
                }}
                className="px-2.5 py-1.5 rounded-lg text-[11px] text-red-600 hover:bg-red-50 border border-red-200 font-semibold cursor-pointer"
              >
                ล้างข้อมูล
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">ชื่อ-สกุล</label>
              <input
                type="text"
                value={director.name}
                placeholder="เช่น นาย/นาง..."
                onChange={(e) => {
                  setDirector({ ...director, name: e.target.value });
                  markDirty();
                }}
                className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">ตำแหน่งบริหาร</label>
              <input
                type="text"
                value={director.role}
                placeholder="เช่น ผู้อำนวยการโรงเรียน..."
                onChange={(e) => {
                  setDirector({ ...director, role: e.target.value });
                  markDirty();
                }}
                className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-neutral-700 mb-1">วิทยฐานะ</label>
            <input
              type="text"
              value={director.position}
              placeholder="เช่น วิทยฐานะ: ผู้อำนวยการชำนาญการพิเศษ"
              onChange={(e) => {
                setDirector({ ...director, position: e.target.value });
                markDirty();
              }}
              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
            />
          </div>

          <AdminImagePickerField
            label="รูปถ่ายผู้อำนวยการ"
            value={director.photo}
            onChange={(url) => {
              setDirector({ ...director, photo: url });
              markDirty();
            }}
            previewShape="portrait"
            token={token}
            mediaList={mediaList}
            onMediaUploaded={onMediaUploaded}
            showNotification={showNotification}
          />

          <div>
            <label className="block font-semibold text-neutral-700 mb-1">สาร / คำคมผู้บริหาร</label>
            <textarea
              rows={2}
              value={director.quote}
              placeholder="แนวทางการบริหารหรือคติการทำงาน..."
              onChange={(e) => {
                setDirector({ ...director, quote: e.target.value });
                markDirty();
              }}
              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none resize-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-neutral-700 mb-1.5">ป้ายกำกับเกียรติคุณ (Badges)</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {(director.badges || []).map((b, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold"
                >
                  <span>{b}</span>
                  <button
                    type="button"
                    onClick={() => removeDirectorBadge(i)}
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
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addDirectorBadge();
                  }
                }}
                placeholder="พิมพ์ข้อความแล้วกดเพิ่ม..."
                className="flex-1 py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
              />
              <button
                type="button"
                onClick={addDirectorBadge}
                className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold cursor-pointer"
              >
                เพิ่มป้าย
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: ADMINISTRATORS (4 GROUPS) */}
      {subTab === 'administrators' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-neutral-600 font-medium">
              หัวหน้ากลุ่มบริหารงาน ({administrators.length} กลุ่ม)
            </span>
            <div className="flex flex-wrap gap-2">
              {administrators.length === 0 && (
                <button
                  type="button"
                  onClick={createFourStandardGroups}
                  className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>สร้างโครงสร้าง 4 กลุ่มงานมาตรฐาน</span>
                </button>
              )}
              <button
                type="button"
                onClick={openCreateAdmin}
                className="px-3.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มกลุ่มงาน</span>
              </button>
            </div>
          </div>

          {administrators.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-neutral-200/80 text-center text-xs text-neutral-500">
              ยังไม่มีข้อมูลหัวหน้ากลุ่มบริหารงาน กด "สร้างโครงสร้าง 4 กลุ่มงานมาตรฐาน" หรือ "เพิ่มกลุ่มงาน"
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {administrators.map((a, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex gap-3.5 items-start"
                >
                  <div className="w-16 h-20 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0">
                    <img
                      src={a.photo || '/images/placeholder-logo.svg'}
                      alt={a.name}
                      className="w-full h-full object-cover object-top"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/placeholder-logo.svg';
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    {a.group && (
                      <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        {a.group}
                      </span>
                    )}
                    <h4 className="font-bold text-sm text-neutral-900 truncate">{a.name}</h4>
                    <p className="text-xs text-emerald-700 font-medium truncate">{a.role}</p>
                    <p className="text-[11px] text-neutral-500 truncate">{a.position}</p>
                    {Array.isArray(a.duties) && a.duties.length > 0 && (
                      <p className="text-[11px] text-neutral-400">ภาระหน้าที่ {a.duties.length} รายการ</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveAdmin(idx, -1)}
                        className="p-1 rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === administrators.length - 1}
                        onClick={() => moveAdmin(idx, 1)}
                        className="p-1 rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEditAdmin(idx)}
                        className="p-1 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`ต้องการลบ "${a.group || a.name}" หรือไม่?`)) return;
                          setAdministrators((prev) => prev.filter((_, i) => i !== idx));
                          markDirty();
                        }}
                        className="p-1 rounded-lg border border-neutral-200 text-neutral-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: TEACHERS & STAFF */}
      {subTab === 'teachers' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="ค้นหาชื่อ กลุ่มสาระ หรือตำแหน่ง..."
                  className="w-full py-1.5 pl-8 pr-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="flex items-center gap-1 bg-neutral-100 p-0.5 rounded-xl text-[11px]">
                {[
                  { id: 'all', label: `ทั้งหมด (${teachers.length})` },
                  { id: 'teacher', label: `ครู (${teachers.filter((t) => (t.category || 'teacher') === 'teacher').length})` },
                  { id: 'staff', label: `สนับสนุน (${teachers.filter((t) => t.category === 'staff').length})` },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTeacherCatFilter(opt.id)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                      teacherCatFilter === opt.id
                        ? 'bg-white text-emerald-700 shadow-2xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={openCreateTeacher}
              className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มบุคลากร</span>
            </button>
          </div>

          {filteredTeachers.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-neutral-200/80 text-center text-xs text-neutral-500">
              {teachers.length === 0 ? 'ยังไม่มีรายชื่อบุคลากร กด "เพิ่มบุคลากร" เพื่อเริ่มต้น' : 'ไม่พบรายชื่อที่ตรงกับเงื่อนไขการค้นหา'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTeachers.map((t) => (
                <div
                  key={t._idx}
                  className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-xs flex items-center gap-3"
                >
                  <div className="w-12 h-16 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0">
                    <img
                      src={t.photo || '/images/placeholder-logo.svg'}
                      alt={t.name}
                      className="w-full h-full object-cover object-top"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/placeholder-logo.svg';
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-neutral-900 truncate">{t.name}</h4>
                    <div className="flex flex-wrap items-center gap-1 mt-0.5">
                      {t.position && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                          {t.position}
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600 text-[10px]">
                        {t.category === 'staff' ? 'ฝ่ายสนับสนุน' : 'ครูผู้สอน'}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                      {t.subject || t.department}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={t._idx === 0}
                        onClick={() => moveTeacher(t._idx, -1)}
                        className="p-1 rounded-md border border-neutral-200 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={t._idx === teachers.length - 1}
                        onClick={() => moveTeacher(t._idx, 1)}
                        className="p-1 rounded-md border border-neutral-200 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEditTeacher(t._idx)}
                        className="p-1 rounded-md border border-neutral-200 text-neutral-600 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                      >
                        <Edit className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`ต้องการลบ "${t.name}" หรือไม่?`)) return;
                          setTeachers((prev) => prev.filter((_, i) => i !== t._idx));
                          markDirty();
                        }}
                        className="p-1 rounded-md border border-neutral-200 text-neutral-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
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
          <span>{saving ? 'กำลังบันทึก...' : dirty ? 'บันทึกทำเนียบบุคลากร *' : 'บันทึกทำเนียบบุคลากร'}</span>
        </button>
      </div>

      {/* Admin Group Modal */}
      {adminModalOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setAdminModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-neutral-200 p-5 sm:p-6 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 mb-4">
              <h4 className="text-sm sm:text-base font-bold text-neutral-900">
                {editingAdminIdx >= 0 ? 'แก้ไขกลุ่มบริหารงาน' : 'เพิ่มกลุ่มบริหารงาน'}
              </h4>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={submitAdminForm} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">ชื่อกลุ่มบริหารงาน</label>
                  <input
                    type="text"
                    value={adminForm.group}
                    onChange={(e) => setAdminForm({ ...adminForm, group: e.target.value })}
                    placeholder="เช่น กลุ่มบริหารงานวิชาการ"
                    className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">ป้ายสั้น (Badge)</label>
                  <input
                    type="text"
                    value={adminForm.badge}
                    onChange={(e) => setAdminForm({ ...adminForm, badge: e.target.value })}
                    placeholder="เช่น ฝ่ายวิชาการ"
                    className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">ชื่อ-สกุลหัวหน้ากลุ่มงาน *</label>
                <input
                  type="text"
                  value={adminForm.name}
                  onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">ตำแหน่งบริหาร</label>
                  <input
                    type="text"
                    value={adminForm.role}
                    onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value })}
                    placeholder="เช่น หัวหน้ากลุ่มบริหารงานวิชาการ"
                    className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">วิทยฐานะ / ตำแหน่ง</label>
                  <input
                    type="text"
                    value={adminForm.position}
                    onChange={(e) => setAdminForm({ ...adminForm, position: e.target.value })}
                    placeholder="เช่น ครูชำนาญการพิเศษ"
                    className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>
              <AdminImagePickerField
                label="รูปถ่าย"
                value={adminForm.photo}
                onChange={(url) => setAdminForm({ ...adminForm, photo: url })}
                previewShape="portrait"
                token={token}
                mediaList={mediaList}
                onMediaUploaded={onMediaUploaded}
                showNotification={showNotification}
              />
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">ภาระหน้าที่หลัก (บรรทัดละ 1 ข้อ)</label>
                <textarea
                  rows={4}
                  value={adminForm.dutiesText}
                  onChange={(e) => setAdminForm({ ...adminForm, dutiesText: e.target.value })}
                  placeholder={'การพัฒนาหลักสูตรสถานศึกษา\nงานวัดผลและประเมินผล'}
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-700 hover:bg-neutral-50 font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  บันทึกข้อมูลกลุ่มงาน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teacher Modal */}
      {teacherModalOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setTeacherModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-neutral-200 p-5 sm:p-6 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 mb-4">
              <h4 className="text-sm sm:text-base font-bold text-neutral-900">
                {editingTeacherIdx >= 0 ? 'แก้ไขข้อมูลบุคลากร' : 'เพิ่มบุคลากรใหม่'}
              </h4>
              <button
                type="button"
                onClick={() => setTeacherModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={submitTeacherForm} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">ชื่อ-สกุล *</label>
                <input
                  type="text"
                  value={teacherForm.name}
                  onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">ตำแหน่ง / วิทยฐานะ</label>
                  <input
                    type="text"
                    value={teacherForm.position}
                    onChange={(e) => setTeacherForm({ ...teacherForm, position: e.target.value })}
                    placeholder="เช่น ครูชำนาญการ"
                    className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">ประเภทบุคลากร</label>
                  <select
                    value={teacherForm.category}
                    onChange={(e) => setTeacherForm({ ...teacherForm, category: e.target.value })}
                    className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  >
                    <option value="teacher">ครูผู้สอน</option>
                    <option value="staff">ฝ่ายสนับสนุนการศึกษา</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">กลุ่มสาระ / ฝ่ายงาน</label>
                <input
                  type="text"
                  list="school-cms-departments"
                  value={teacherForm.department}
                  onChange={(e) => setTeacherForm({ ...teacherForm, department: e.target.value })}
                  placeholder="เลือกหรือพิมพ์ชื่อกลุ่มสาระ / ฝ่าย..."
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
                <datalist id="school-cms-departments">
                  {DEPARTMENT_SUGGESTIONS.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">วิชาเอก / หน้าที่รับผิดชอบ</label>
                <input
                  type="text"
                  value={teacherForm.subject}
                  onChange={(e) => setTeacherForm({ ...teacherForm, subject: e.target.value })}
                  placeholder="เช่น คอมพิวเตอร์, ธุรการโรงเรียน"
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
              <AdminImagePickerField
                label="รูปถ่ายบุคลากร"
                value={teacherForm.photo}
                onChange={(url) => setTeacherForm({ ...teacherForm, photo: url })}
                previewShape="portrait"
                token={token}
                mediaList={mediaList}
                onMediaUploaded={onMediaUploaded}
                showNotification={showNotification}
              />
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setTeacherModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-700 hover:bg-neutral-50 font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  บันทึกข้อมูล
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
