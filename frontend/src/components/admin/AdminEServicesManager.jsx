import React, { useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  ExternalLink,
  Sparkles,
  X,
  BookOpen,
  Globe,
} from 'lucide-react';
import AdminImagePickerField from './AdminImagePickerField';

const OBEC_STARTER_PRESETS = [
  {
    id: 'sgs',
    title: 'ระบบประเมินผลการเรียนออนไลน์ (SGS)',
    category: 'นักเรียน / ครู / ผู้ปกครอง',
    desc: 'Secondary Grading System ระบบประเมินผลการเรียนออนไลน์ ตรวจสอบผลการเรียนและบันทึกคะแนน สพฐ.',
    url: 'https://sgs.bopp-obec.info/',
    manualUrl: 'https://sgs.bopp-obec.info/Data/Manual.zip',
    image: '',
    badge: 'สพฐ. OBEC',
  },
  {
    id: 'dmc',
    title: 'ระบบจัดเก็บข้อมูลนักเรียนรายบุคคล (DMC)',
    category: 'ครูและบุคลากร',
    desc: 'ระบบฐานข้อมูลสารสนเทศและสถิตินักเรียนรายบุคคล สพฐ.',
    url: 'https://portal.bopp-obec.info/',
    manualUrl: '',
    image: '',
    badge: 'ฐานข้อมูล สพฐ.',
  },
  {
    id: 'ita',
    title: 'ระบบการประเมินคุณธรรมและความโปร่งใส (ITA)',
    category: 'บริการประชาชน & ITA',
    desc: 'ช่องทางการประเมินคุณธรรมและความโปร่งใสในการดำเนินงานของหน่วยงานภาครัฐ',
    url: 'https://itas.nacc.go.th/',
    manualUrl: '',
    image: '',
    badge: 'ITA โปร่งใส',
  },
];

function parseEServices(raw) {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isValidUrl(url) {
  const s = (url || '').trim();
  return s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/');
}

const EMPTY_FORM = {
  id: '',
  title: '',
  category: '',
  badge: '',
  desc: '',
  url: '',
  manualUrl: '',
  image: '',
};

export default function AdminEServicesManager({
  siteSettings,
  onSavePatch,
  saving = false,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
}) {
  const [items, setItems] = useState(() => parseEServices(siteSettings?.e_services_json));
  const [dirty, setDirty] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(-1);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const handleOpenCreate = () => {
    setEditingIndex(-1);
    setFormData(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const handleOpenEdit = (idx) => {
    const target = items[idx];
    if (!target) return;
    setEditingIndex(idx);
    setFormData({
      id: target.id || `srv_${Date.now()}`,
      title: target.title || '',
      category: target.category || '',
      badge: target.badge || '',
      desc: target.desc || '',
      url: target.url || '',
      manualUrl: target.manualUrl || '',
      image: target.image || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    const title = formData.title.trim();
    const url = formData.url.trim();
    if (!title) {
      setFormError('กรุณากรอกชื่อระบบ E-Service');
      return;
    }
    if (!url || !isValidUrl(url)) {
      setFormError('กรุณากรอกลิงก์ที่ถูกต้อง (ขึ้นต้นด้วย https://, http:// หรือ /)');
      return;
    }
    if (formData.manualUrl.trim() && !isValidUrl(formData.manualUrl.trim())) {
      setFormError('ลิงก์คู่มือการใช้งานต้องขึ้นต้นด้วย https://, http:// หรือ /');
      return;
    }

    const entry = {
      id: editingIndex >= 0 ? (formData.id || `srv_${Date.now()}`) : `srv_${Date.now()}`,
      title,
      category: formData.category.trim(),
      badge: formData.badge.trim(),
      desc: formData.desc.trim(),
      url,
      manualUrl: formData.manualUrl.trim() || null,
      image: formData.image.trim(),
    };

    if (editingIndex >= 0) {
      setItems((prev) => prev.map((it, i) => (i === editingIndex ? entry : it)));
    } else {
      setItems((prev) => [...prev, entry]);
    }
    setDirty(true);
    setModalOpen(false);
  };

  const handleDelete = (idx) => {
    if (!window.confirm(`ต้องการลบระบบ "${items[idx]?.title || ''}" หรือไม่?`)) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setDirty(true);
  };

  const handleMove = (idx, dir) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
    setDirty(true);
  };

  const handleLoadPreset = () => {
    const existingUrls = new Set(items.map((it) => (it.url || '').trim().toLowerCase()));
    const toAdd = OBEC_STARTER_PRESETS.filter(
      (preset) => !existingUrls.has(preset.url.trim().toLowerCase())
    ).map((preset, i) => ({ ...preset, id: `${preset.id}_${Date.now()}_${i}` }));

    if (toAdd.length === 0) {
      showNotification?.('รายการแม่แบบ สพฐ. ทั้งหมดมีอยู่แล้วในระบบ');
      return;
    }
    setItems((prev) => [...prev, ...toAdd]);
    setDirty(true);
    showNotification?.(`เพิ่มแม่แบบ สพฐ. ${toAdd.length} รายการ (อย่าลืมกดบันทึก)`);
  };

  const handleSave = async () => {
    const ok = await onSavePatch(
      { e_services_json: JSON.stringify(items) },
      'บันทึกรายการ E-Service สำเร็จ'
    );
    if (ok) setDirty(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-neutral-900">
            จัดการระบบบริการออนไลน์ (E-Service) ({items.length} รายการ)
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            เพิ่ม แก้ไข จัดเรียงลำดับ หรือลบรายการลิงก์ระบบสารสนเทศสำหรับหน้าแรกและหน้า /eservice
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadPreset}
            className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>โหลดแม่แบบ สพฐ. (OBEC)</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มระบบ E-Service</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 shadow-sm ${
              dirty
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-500/30'
                : 'bg-emerald-600/80 hover:bg-emerald-600 text-white'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'กำลังบันทึก...' : dirty ? 'บันทึกการเปลี่ยนแปลง *' : 'บันทึก'}</span>
          </button>
        </div>
      </div>

      {/* Items List */}
      {items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-neutral-200/80 text-center space-y-3">
          <Globe className="w-10 h-10 text-neutral-300 mx-auto" />
          <h4 className="text-sm font-bold text-neutral-800">ยังไม่มีรายการระบบ E-Service</h4>
          <p className="text-xs text-neutral-500 max-w-md mx-auto">
            กดปุ่ม "โหลดแม่แบบ สพฐ. (OBEC)" เพื่อเพิ่มระบบพื้นฐาน (SGS, DMC, ITA) หรือกด "เพิ่มระบบ E-Service" เพื่อเพิ่มลิงก์ของโรงเรียนเอง
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={item.id || idx}
              className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-emerald-300 transition"
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <span className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>

                {item.image && (
                  <div className="w-16 h-12 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0 hidden xs:block">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/placeholder-news.svg';
                      }}
                    />
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="font-bold text-sm text-neutral-900">{item.title}</h4>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {item.badge}
                      </span>
                    )}
                    {item.category && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-neutral-100 text-neutral-600">
                        {item.category}
                      </span>
                    )}
                  </div>
                  {item.desc && (
                    <p className="text-xs text-neutral-500 line-clamp-1">{item.desc}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 hover:underline inline-flex items-center gap-1 font-mono truncate max-w-xs"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span className="truncate">{item.url}</span>
                    </a>
                    {item.manualUrl && (
                      <a
                        href={item.manualUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-600 hover:underline inline-flex items-center gap-1 font-medium"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>มีคู่มือการใช้งาน</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  title="เลื่อนขึ้น"
                  className="p-1.5 rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  title="เลื่อนลง"
                  className="p-1.5 rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEdit(idx)}
                  title="แก้ไข"
                  className="p-1.5 rounded-lg border border-neutral-200 text-neutral-700 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(idx)}
                  title="ลบ"
                  className="p-1.5 rounded-lg border border-neutral-200 text-neutral-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-neutral-200 p-5 sm:p-6 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 mb-4">
              <h4 className="text-sm sm:text-base font-bold text-neutral-900">
                {editingIndex >= 0 ? 'แก้ไขระบบ E-Service' : 'เพิ่มระบบ E-Service ใหม่'}
              </h4>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-3.5 text-xs">
              {formError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">ชื่อระบบ *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="เช่น ระบบประเมินผลการเรียนออนไลน์ (SGS)"
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">ลิงก์เข้าใช้งาน (URL) *</label>
                <input
                  type="text"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://..."
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">หมวดหมู่กลุ่มผู้ใช้</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="เช่น นักเรียน / ครู / ผู้ปกครอง"
                    className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">ป้ายกำกับสั้น (Badge)</label>
                  <input
                    type="text"
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    placeholder="เช่น สพฐ. OBEC, ระบบภายใน"
                    className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">คำอธิบายสั้น</label>
                <textarea
                  rows={2}
                  value={formData.desc}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
                  placeholder="อธิบายการใช้งานระบบโดยย่อ..."
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">ลิงก์คู่มือการใช้งาน (ไม่บังคับ)</label>
                <input
                  type="text"
                  value={formData.manualUrl}
                  onChange={(e) => setFormData({ ...formData, manualUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none font-mono"
                />
              </div>

              <AdminImagePickerField
                label="รูปแบนเนอร์ประกอบ (ไม่บังคับ)"
                value={formData.image}
                onChange={(url) => setFormData({ ...formData, image: url })}
                placeholder="/images/placeholder-news.svg"
                previewShape="banner"
                token={token}
                mediaList={mediaList}
                onMediaUploaded={onMediaUploaded}
                showNotification={showNotification}
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-700 hover:bg-neutral-50 font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer shadow-sm"
                >
                  {editingIndex >= 0 ? 'อัปเดตรายการ' : 'เพิ่มรายการ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
