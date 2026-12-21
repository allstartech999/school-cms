import React, { Suspense, useRef, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  MapPin,
  Box,
  Image as ImageIcon,
  Layers,
  Crosshair,
} from 'lucide-react';
import AdminImagePickerField from './AdminImagePickerField';
import {
  BUILDING_CATEGORIES,
  MAP_MODES,
  MESH_TYPES,
  createEmptyBuilding,
  getCategoryMeta,
  normalizeCampusMap,
} from '../../utils/campusMap';

const CampusMap3DScene = React.lazy(() => import('../blocks/CampusMap3DScene'));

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
    return normalizeCampusMap(profile.campusMap);
  });
  const [selectedId, setSelectedId] = useState(
    () => campusMap.buildings[0]?.id || null
  );
  const [dirty, setDirty] = useState(false);
  const imageWrapRef = useRef(null);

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

  const updateMesh = (id, patch) => {
    updateBuilding(id, (b) => ({
      ...b,
      mesh3d: { ...b.mesh3d, ...patch },
    }));
  };

  const handleAddBuilding = () => {
    const next = createEmptyBuilding(campusMap.buildings.length + 1);
    setCampusMap((prev) => ({ ...prev, buildings: [...prev.buildings, next] }));
    setSelectedId(next.id);
    setDirty(true);
  };

  const handleDeleteBuilding = (id) => {
    setCampusMap((prev) => {
      const remaining = prev.buildings.filter((b) => b.id !== id);
      if (selectedId === id) {
        setSelectedId(remaining[0]?.id || null);
      }
      return { ...prev, buildings: remaining };
    });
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
      'บันทึกข้อมูลแผนที่โรงเรียนสำเร็จ'
    );
    if (ok) setDirty(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-neutral-900">
            ตั้งค่าแผนที่โรงเรียน 3D และจุดสำคัญ
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            ใช้ได้ทั้งโหมดต่อบล็อก 3D (Isometric) และโหมดปักหมุดบนภาพมุมสูง โดยใช้ข้อมูลอาคารชุดเดียวกัน
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer self-start sm:self-auto ${
            dirty
              ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
              : 'bg-neutral-900 text-white hover:bg-neutral-800'
          } disabled:opacity-60`}
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'กำลังบันทึก...' : dirty ? 'บันทึกการเปลี่ยนแปลง*' : 'บันทึกแผนที่'}</span>
        </button>
      </div>

      {/* Mode & Basic Settings */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {MAP_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => updateMapField('mode', m.id)}
              className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                campusMap.mode === m.id
                  ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/20'
                  : 'border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              <div className="text-xs font-bold text-neutral-900">{m.label}</div>
              <div className="text-[11px] text-neutral-500 mt-1 leading-snug">{m.description}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-100">
          <div>
            <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
              หัวข้อแผนที่
            </label>
            <input
              type="text"
              value={campusMap.title}
              onChange={(e) => updateMapField('title', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
              คำอธิบายย่อย
            </label>
            <input
              type="text"
              value={campusMap.subtitle}
              onChange={(e) => updateMapField('subtitle', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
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

        {campusMap.mode === 'glb_model' && (
          <div className="pt-2 border-t border-neutral-100 space-y-1">
            <label className="block text-[11px] font-semibold text-neutral-700">
              URL ไฟล์โมเดล 3D (.glb / .gltf)
            </label>
            <input
              type="text"
              value={campusMap.glbUrl}
              onChange={(e) => updateMapField('glbUrl', e.target.value)}
              placeholder="/uploads/school-model.glb"
              className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <p className="text-[11px] text-neutral-500">
              เก็บลิงก์ไฟล์ไว้รองรับตัวแสดงผล WebGL ในอนาคต — ระหว่างนี้หน้าเว็บจะแสดงโหมด 3D Isometric แทนอัตโนมัติ
            </p>
          </div>
        )}
      </div>

      {/* Interactive Preview + Building Editor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Live Preview */}
        <div className="xl:col-span-7 bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
              {campusMap.mode === 'image_hotspot' ? (
                <>
                  <ImageIcon className="w-4 h-4 text-emerald-600" />
                  <span>ตัวอย่างแผนที่ภาพ (คลิกบนภาพเพื่อย้ายหมุดอาคารที่เลือก)</span>
                </>
              ) : (
                <>
                  <Box className="w-4 h-4 text-emerald-600" />
                  <span>ตัวอย่างแผนที่ 3D สด (คลิกอาคารเพื่อแก้ไข)</span>
                </>
              )}
            </div>
            {campusMap.mode === 'image_hotspot' && selectedBuilding && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                <Crosshair className="w-3 h-3" />
                {selectedBuilding.code}: ({selectedBuilding.pin2d?.x ?? 50}%, {selectedBuilding.pin2d?.y ?? 50}%)
              </span>
            )}
          </div>

          {campusMap.mode === 'image_hotspot' ? (
            campusMap.mapImageUrl ? (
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
              <div className="h-[320px] rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50 flex items-center justify-center text-xs text-neutral-500">
                กรุณาอัปโหลดภาพแผนที่ด้านบนก่อนเริ่มปักหมุด
              </div>
            )
          ) : (
            <Suspense
              fallback={
                <div className="h-[380px] rounded-xl bg-neutral-100 flex items-center justify-center text-xs text-neutral-500">
                  กำลังโหลดตัวอย่าง 3D...
                </div>
              }
            >
              <CampusMap3DScene
                buildings={campusMap.buildings}
                gridSize={campusMap.gridSize}
                selectedId={selectedId}
                onSelectBuilding={(b) => setSelectedId(b.id)}
                heightClass="h-[380px]"
              />
            </Suspense>
          )}
        </div>

        {/* Right: Building List + Inspector */}
        <div className="xl:col-span-5 space-y-3">
          {/* Building List */}
          <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-neutral-800">
                รายการอาคาร / จุดสำคัญ ({campusMap.buildings.length})
              </h4>
              <button
                type="button"
                onClick={handleAddBuilding}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold flex items-center gap-1 hover:bg-emerald-700 cursor-pointer"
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
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/70 font-semibold text-neutral-900'
                        : 'border-neutral-200 hover:bg-neutral-50 text-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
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

          {/* Selected Building Editor */}
          {selectedBuilding && (
            <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs space-y-3">
              <div className="text-xs font-bold text-neutral-800 pb-2 border-b border-neutral-100">
                แก้ไข: {selectedBuilding.code}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                    รหัส/ป้ายสั้น
                  </label>
                  <input
                    type="text"
                    value={selectedBuilding.code}
                    onChange={(e) =>
                      updateBuilding(selectedBuilding.id, (b) => ({ ...b, code: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                    ประเภท
                  </label>
                  <select
                    value={selectedBuilding.category}
                    onChange={(e) => {
                      const cat = getCategoryMeta(e.target.value);
                      updateBuilding(selectedBuilding.id, (b) => ({
                        ...b,
                        category: cat.id,
                        mesh3d: { ...b.mesh3d, roofColor: cat.roof },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 bg-white"
                  >
                    {BUILDING_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                  ชื่ออาคาร / สถานที่
                </label>
                <input
                  type="text"
                  value={selectedBuilding.name}
                  onChange={(e) =>
                    updateBuilding(selectedBuilding.id, (b) => ({ ...b, name: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                  รายละเอียด
                </label>
                <textarea
                  rows={2}
                  value={selectedBuilding.description}
                  onChange={(e) =>
                    updateBuilding(selectedBuilding.id, (b) => ({ ...b, description: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                  ห้อง / พื้นที่สำคัญ (บรรทัดละรายการ)
                </label>
                <textarea
                  rows={2}
                  value={selectedBuilding.rooms}
                  onChange={(e) =>
                    updateBuilding(selectedBuilding.id, (b) => ({ ...b, rooms: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200"
                />
              </div>

              <AdminImagePickerField
                label="รูปภาพอาคาร (ไม่บังคับ)"
                value={selectedBuilding.imageUrl}
                onChange={(url) =>
                  updateBuilding(selectedBuilding.id, (b) => ({ ...b, imageUrl: url }))
                }
                token={token}
                mediaList={mediaList}
                onMediaUploaded={onMediaUploaded}
                showNotification={showNotification}
                previewShape="banner"
              />

              {/* 3D Mesh Controls */}
              <div className="pt-2 border-t border-neutral-100 space-y-2.5">
                <div className="text-[11px] font-bold text-neutral-700 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ตั้งค่าบล็อก 3D</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">รูปทรง</label>
                    <select
                      value={selectedBuilding.mesh3d?.type || 'building'}
                      onChange={(e) => {
                        const preset = MESH_TYPES.find((t) => t.id === e.target.value);
                        updateMesh(selectedBuilding.id, {
                          type: e.target.value,
                          ...(preset
                            ? {
                                w: preset.defaultW,
                                d: preset.defaultD,
                                floors: preset.defaultFloors,
                                color: preset.defaultColor,
                                roofColor: preset.defaultRoof,
                              }
                            : {}),
                        });
                      }}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-200 bg-white"
                    >
                      {MESH_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">จำนวนชั้น</label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={selectedBuilding.mesh3d?.floors ?? 2}
                      onChange={(e) => updateMesh(selectedBuilding.id, { floors: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">X</label>
                    <input
                      type="number"
                      step={5}
                      value={selectedBuilding.mesh3d?.x ?? 0}
                      onChange={(e) => updateMesh(selectedBuilding.id, { x: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">Z</label>
                    <input
                      type="number"
                      step={5}
                      value={selectedBuilding.mesh3d?.z ?? 0}
                      onChange={(e) => updateMesh(selectedBuilding.id, { z: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">กว้าง</label>
                    <input
                      type="number"
                      min={20}
                      step={5}
                      value={selectedBuilding.mesh3d?.w ?? 100}
                      onChange={(e) => updateMesh(selectedBuilding.id, { w: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">ลึก</label>
                    <input
                      type="number"
                      min={20}
                      step={5}
                      value={selectedBuilding.mesh3d?.d ?? 50}
                      onChange={(e) => updateMesh(selectedBuilding.id, { d: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 items-center">
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">หมุน (°)</label>
                    <input
                      type="number"
                      step={15}
                      value={selectedBuilding.mesh3d?.rotY ?? 0}
                      onChange={(e) => updateMesh(selectedBuilding.id, { rotY: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">สีผนัง</label>
                    <input
                      type="color"
                      value={selectedBuilding.mesh3d?.color || '#f8fafc'}
                      onChange={(e) => updateMesh(selectedBuilding.id, { color: e.target.value })}
                      className="w-full h-7 rounded-lg border border-neutral-200 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 mb-0.5">สีหลังคา</label>
                    <input
                      type="color"
                      value={selectedBuilding.mesh3d?.roofColor || '#047857'}
                      onChange={(e) => updateMesh(selectedBuilding.id, { roofColor: e.target.value })}
                      className="w-full h-7 rounded-lg border border-neutral-200 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
