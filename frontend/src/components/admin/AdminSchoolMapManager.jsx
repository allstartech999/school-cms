import React, { useMemo, useRef, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  MapPin,
  Image as ImageIcon,
  Crosshair,
  PenTool,
} from 'lucide-react';
import AdminImagePickerField from './AdminImagePickerField';
import AdminSvgMapEditor from './AdminSvgMapEditor';
import {
  BUILDING_CATEGORIES,
  MAP_MODES,
  createEmptyBuilding,
  getCategoryMeta,
  normalizeCampusMap,
} from '../../utils/campusMap';

function parseProfileObject(siteSettings) {
  if (!siteSettings?.school_profile_json) return {};
  try {
    const parsed = JSON.parse(siteSettings.school_profile_json);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function AdminSchoolMapManager({
  siteSettings,
  onSavePatch,
  saving = false,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
}) {
  const [campusMap, setCampusMap] = useState(() => {
    const profile = parseProfileObject(siteSettings);
    return normalizeCampusMap(profile.campusMap, siteSettings);
  });
  const [selectedId, setSelectedId] = useState(
    () => campusMap.buildings[0]?.id || null
  );
  const [dirty, setDirty] = useState(false);
  const imageWrapRef = useRef(null);

  const defaultHeader = useMemo(
    () => ({
      schoolName: siteSettings?.school_name || '',
      office: siteSettings?.school_affiliation || '',
      logoUrl: siteSettings?.school_logo || '',
      director: '',
    }),
    [siteSettings]
  );

  const selectedBuilding =
    campusMap.buildings.find((b) => b.id === selectedId) || null;

  const updateMapField = (field, value) => {
    setCampusMap((prev) => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  const updateBuilding = (id, updater) => {
    setCampusMap((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) => (b.id === id ? updater(b) : b)),
    }));
    setDirty(true);
  };

  const handleAddBuilding = () => {
    const next = createEmptyBuilding(campusMap.buildings.length + 1);
    setCampusMap((prev) => ({ ...prev, buildings: [...prev.buildings, next] }));
    setSelectedId(next.id);
    setDirty(true);
  };

  const handleDeleteBuilding = (id) => {
    const remaining = campusMap.buildings.filter((b) => b.id !== id);
    setCampusMap((prev) => ({ ...prev, buildings: remaining }));
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id || null);
    }
    setDirty(true);
  };

  const handleImageClick = (e) => {
    if (!selectedBuilding || !imageWrapRef.current) return;
    const rect = imageWrapRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1))));
    const y = Math.max(0, Math.min(100, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1))));
    updateBuilding(selectedBuilding.id, (b) => ({ ...b, pin2d: { x, y } }));
  };

  const handleSave = async () => {
    const currentProfile = parseProfileObject(siteSettings);
    const nextProfile = {
      ...currentProfile,
      campusMap,
    };
    const ok = await onSavePatch(
      { school_profile_json: JSON.stringify(nextProfile) },
      'บันทึกข้อมูลแผนผังโรงเรียนสำเร็จ'
    );
    if (ok) setDirty(false);
  };

  const handlePersistPresets = async (nextPresets, successMsg = 'บันทึกรายการของฉันแล้ว') => {
    const currentProfile = parseProfileObject(siteSettings);
    const baseCampusMap =
      currentProfile.campusMap && typeof currentProfile.campusMap === 'object'
        ? currentProfile.campusMap
        : campusMap;
    const nextProfile = {
      ...currentProfile,
      campusMap: {
        ...baseCampusMap,
        presets: nextPresets,
      },
    };
    await onSavePatch({ school_profile_json: JSON.stringify(nextProfile) }, successMsg);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-neutral-900">
            เลือกโหมดแสดงผลและจัดการแผนผังโรงเรียน
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">
            ใช้โหมดแผนผัง SVG เพื่อลากวางอาคาร ใส่หมายเลข ส่งออก PNG และพิมพ์ A4 แนวนอน หรือใช้โหมดปักหมุดบนภาพมุมสูง
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition cursor-pointer self-start sm:self-auto ${
            dirty
              ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
              : 'bg-neutral-900 text-white hover:bg-neutral-800'
          } disabled:opacity-60`}
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'กำลังบันทึก...' : dirty ? 'บันทึกการเปลี่ยนแปลง*' : 'บันทึกแผนผัง'}</span>
        </button>
      </div>

      {/* Mode & Basic Settings */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {MAP_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => updateMapField('mode', m.id)}
              className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                campusMap.mode === m.id
                  ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/20'
                  : 'border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              <div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                {m.id === 'svg_plan' ? (
                  <PenTool className="w-4 h-4 text-emerald-700" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-emerald-700" />
                )}
                <span>{m.label}</span>
              </div>
              <div className="text-xs text-neutral-500 mt-1 leading-snug">{m.description}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-100">
          <div>
            <label htmlFor="map-title" className="block text-sm font-medium text-neutral-700 mb-1">
              หัวข้อแผนผัง (บนหน้าเว็บ)
            </label>
            <input
              id="map-title"
              type="text"
              value={campusMap.title}
              onChange={(e) => updateMapField('title', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
          <div>
            <label htmlFor="map-subtitle" className="block text-sm font-medium text-neutral-700 mb-1">
              คำอธิบายย่อย
            </label>
            <input
              id="map-subtitle"
              type="text"
              value={campusMap.subtitle}
              onChange={(e) => updateMapField('subtitle', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
        </div>

        {campusMap.mode === 'image_hotspot' && (
          <div className="pt-2 border-t border-neutral-100">
            <AdminImagePickerField
              label="ภาพแผนที่โรงเรียน (ภาพถ่ายโดรน / Isometric / แผนผัง)"
              value={campusMap.mapImageUrl}
              onChange={(url) => updateMapField('mapImageUrl', url)}
              token={token}
              mediaList={mediaList}
              onMediaUploaded={onMediaUploaded}
              showNotification={showNotification}
              previewShape="banner"
            />
          </div>
        )}
      </div>

      {/* Editor Body */}
      {campusMap.mode === 'svg_plan' ? (
        <AdminSvgMapEditor
          svgPlans={campusMap.svgPlans || []}
          activePlanId={campusMap.activePlanId}
          presets={campusMap.presets || []}
          onChangePlans={(updater) =>
            setCampusMap((prev) => ({
              ...prev,
              svgPlans: typeof updater === 'function' ? updater(prev.svgPlans || []) : updater,
            }))
          }
          onChangeActivePlan={(id) => updateMapField('activePlanId', id)}
          onChangePresets={(updater) =>
            setCampusMap((prev) => ({
              ...prev,
              presets: typeof updater === 'function' ? updater(prev.presets || []) : updater,
            }))
          }
          onPersistPresets={handlePersistPresets}
          onMarkDirty={() => setDirty(true)}
          token={token}
          mediaList={mediaList}
          onMediaUploaded={onMediaUploaded}
          showNotification={showNotification}
          defaultHeader={defaultHeader}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Image Hotspot Preview */}
          <div className="xl:col-span-7 bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-neutral-800 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <span>ตัวอย่างแผนที่ภาพ (คลิกบนภาพเพื่อย้ายหมุดอาคารที่เลือก)</span>
              </div>
              {selectedBuilding && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                  <Crosshair className="w-3 h-3" />
                  {selectedBuilding.code}: ({selectedBuilding.pin2d?.x ?? 50}%, {selectedBuilding.pin2d?.y ?? 50}%)
                </span>
              )}
            </div>

            {campusMap.mapImageUrl ? (
              <div
                ref={imageWrapRef}
                onClick={handleImageClick}
                className="relative rounded-xl overflow-hidden border border-neutral-200 bg-neutral-100 cursor-crosshair"
              >
                <img
                  src={campusMap.mapImageUrl}
                  alt="แผนที่โรงเรียน"
                  className="w-full h-auto block select-none"
                  draggable={false}
                />
                {campusMap.buildings.map((b) => {
                  const cat = getCategoryMeta(b.category);
                  const active = selectedId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(b.id);
                      }}
                      style={{
                        left: `${b.pin2d?.x ?? 50}%`,
                        top: `${b.pin2d?.y ?? 50}%`,
                        transform: 'translate(-50%, -100%)',
                      }}
                      className="absolute z-10 cursor-pointer"
                    >
                      <div className="flex flex-col items-center">
                        <span
                          className={`px-1.5 py-0.5 mb-0.5 rounded-full text-[10px] font-bold shadow whitespace-nowrap ${
                            active ? 'text-white' : 'bg-white text-neutral-900 border border-neutral-200'
                          }`}
                          style={active ? { backgroundColor: cat.color } : undefined}
                        >
                          {b.code}
                        </span>
                        <div
                          className={`w-6 h-6 rounded-full border-2 border-white shadow flex items-center justify-center ${
                            active ? 'scale-125' : ''
                          }`}
                          style={{ backgroundColor: cat.color }}
                        >
                          <MapPin className="w-3 h-3 text-white" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="h-[320px] rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50 flex items-center justify-center text-sm text-neutral-500">
                กรุณาอัปโหลดภาพแผนที่ด้านบนก่อนเริ่มปักหมุด
              </div>
            )}
          </div>

          {/* Right: Building List + Inspector */}
          <div className="xl:col-span-5 space-y-3">
            <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-neutral-800">
                  รายการอาคาร / จุดสำคัญ ({campusMap.buildings.length})
                </h4>
                <button
                  type="button"
                  onClick={handleAddBuilding}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 hover:bg-emerald-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เพิ่มจุด</span>
                </button>
              </div>

              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                {campusMap.buildings.map((b) => {
                  const cat = getCategoryMeta(b.category);
                  const active = selectedId === b.id;
                  return (
                    <div
                      key={b.id}
                      onClick={() => setSelectedId(b.id)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-sm cursor-pointer transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/70 font-semibold text-neutral-900'
                          : 'border-neutral-200 hover:bg-neutral-50 text-neutral-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="truncate">{b.code} — {b.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteBuilding(b.id);
                        }}
                        className="p-1 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        title="ลบ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedBuilding && (
              <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs space-y-3">
                <div className="text-sm font-bold text-neutral-800 pb-2 border-b border-neutral-100">
                  แก้ไข: {selectedBuilding.code}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="pin-code" className="block text-sm font-medium text-neutral-700 mb-1">
                      รหัส/ป้ายสั้น
                    </label>
                    <input
                      id="pin-code"
                      type="text"
                      value={selectedBuilding.code}
                      onChange={(e) => updateBuilding(selectedBuilding.id, (b) => ({ ...b, code: e.target.value }))}
                      className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200"
                    />
                  </div>
                  <div>
                    <label htmlFor="pin-cat" className="block text-sm font-medium text-neutral-700 mb-1">
                      ประเภท
                    </label>
                    <select
                      id="pin-cat"
                      value={selectedBuilding.category}
                      onChange={(e) => {
                        const cat = getCategoryMeta(e.target.value);
                        updateBuilding(selectedBuilding.id, (b) => ({ ...b, category: cat.id }));
                      }}
                      className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                    >
                      {BUILDING_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="pin-name" className="block text-sm font-medium text-neutral-700 mb-1">
                    ชื่ออาคาร / สถานที่
                  </label>
                  <input
                    id="pin-name"
                    type="text"
                    value={selectedBuilding.name}
                    onChange={(e) => updateBuilding(selectedBuilding.id, (b) => ({ ...b, name: e.target.value }))}
                    className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200"
                  />
                </div>

                <div>
                  <label htmlFor="pin-desc" className="block text-sm font-medium text-neutral-700 mb-1">
                    รายละเอียด
                  </label>
                  <textarea
                    id="pin-desc"
                    rows={2}
                    value={selectedBuilding.description}
                    onChange={(e) => updateBuilding(selectedBuilding.id, (b) => ({ ...b, description: e.target.value }))}
                    className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200"
                  />
                </div>

                <div>
                  <label htmlFor="pin-rooms" className="block text-sm font-medium text-neutral-700 mb-1">
                    ห้อง / พื้นที่สำคัญ (บรรทัดละรายการ)
                  </label>
                  <textarea
                    id="pin-rooms"
                    rows={2}
                    value={selectedBuilding.rooms}
                    onChange={(e) => updateBuilding(selectedBuilding.id, (b) => ({ ...b, rooms: e.target.value }))}
                    className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200"
                  />
                </div>

                <AdminImagePickerField
                  label="รูปภาพอาคาร (ไม่บังคับ)"
                  value={selectedBuilding.imageUrl}
                  onChange={(url) => updateBuilding(selectedBuilding.id, (b) => ({ ...b, imageUrl: url }))}
                  token={token}
                  mediaList={mediaList}
                  onMediaUploaded={onMediaUploaded}
                  showNotification={showNotification}
                  previewShape="banner"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {dirty && (
        <div className="sticky bottom-3 z-20 bg-neutral-900/95 text-white backdrop-blur-sm rounded-2xl px-4 py-3 shadow-lg border border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">
            มีการเปลี่ยนแปลงแผนผังที่ยังไม่ได้บันทึก
          </span>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกแผนผัง'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
