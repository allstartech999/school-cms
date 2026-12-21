import React, { Suspense, useMemo, useState } from 'react';
import {
  MapPin,
  Box,
  List,
  Search,
  Building2,
  ExternalLink,
  X,
  Image as ImageIcon,
  Layers,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import {
  BUILDING_CATEGORIES,
  getCategoryMeta,
  normalizeCampusMap,
} from '../../utils/campusMap';

const CampusMap3DScene = React.lazy(() => import('./CampusMap3DScene'));

function parseCampusMap(props, siteSettings) {
  if (props?.campusMap && typeof props.campusMap === 'object') {
    return normalizeCampusMap(props.campusMap);
  }
  if (Array.isArray(props?.buildings)) {
    return normalizeCampusMap(props);
  }
  if (siteSettings?.school_profile_json) {
    try {
      const profile = JSON.parse(siteSettings.school_profile_json);
      if (profile?.campusMap) {
        return normalizeCampusMap(profile.campusMap);
      }
    } catch {
      // ignore invalid json
    }
  }
  return normalizeCampusMap(null);
}

function ImageHotspotMap({ mapImageUrl, buildings, selectedId, onSelect }) {
  const [zoom, setZoom] = useState(1);

  if (!mapImageUrl) {
    return (
      <div className="h-[360px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-center p-6 space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-slate-200/70 text-slate-500 flex items-center justify-center">
          <ImageIcon className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-700">ยังไม่ได้อัปโหลดภาพแผนที่โรงเรียน</p>
        <p className="text-xs text-slate-500 max-w-sm">
          ผู้ดูแลระบบสามารถอัปโหลดภาพถ่ายมุมสูงหรือภาพวาด Isometric ได้ที่เมนู ข้อมูลโรงเรียน → แผนที่โรงเรียน 3D
        </p>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
      {/* Zoom controls */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          title="ซูมเข้า"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          title="ซูมออก"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          title="รีเซ็ต"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-auto max-h-[560px]">
        <div
          className="relative origin-top-left transition-transform duration-200"
          style={{ width: `${zoom * 100}%`, minWidth: '100%' }}
        >
          <img
            src={mapImageUrl}
            alt="แผนที่โรงเรียน"
            className="w-full h-auto block select-none"
            draggable={false}
          />
          {buildings.map((b) => {
            const cat = getCategoryMeta(b.category);
            const active = selectedId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelect(b)}
                style={{
                  left: `${b.pin2d?.x ?? 50}%`,
                  top: `${b.pin2d?.y ?? 50}%`,
                  transform: 'translate(-50%, -100%)',
                }}
                className="absolute z-10 group cursor-pointer focus:outline-none"
                title={`${b.code}: ${b.name}`}
              >
                <div className="flex flex-col items-center">
                  <span
                    className={`px-2 py-0.5 mb-1 rounded-full text-[11px] font-bold shadow-md whitespace-nowrap transition-transform ${
                      active ? 'scale-110 text-white' : 'bg-white/95 text-slate-900 border border-slate-200 group-hover:scale-105'
                    }`}
                    style={active ? { backgroundColor: cat.color } : undefined}
                  >
                    {b.code}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-full border-2 border-white shadow-lg flex items-center justify-center transition-transform ${
                      active ? 'scale-125' : 'group-hover:scale-110'
                    }`}
                    style={{ backgroundColor: cat.color }}
                  >
                    <MapPin className="w-3.5 h-3.5 text-white" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function SchoolMapBlock(props) {
  const { siteSettings } = props;
  const campusMap = useMemo(() => parseCampusMap(props, siteSettings), [props, siteSettings]);

  const title = props.title || campusMap.title || 'แผนผังอาคารและสถานที่ภายในโรงเรียน';
  const subtitle = props.subtitle || campusMap.subtitle || '';

  const [viewMode, setViewMode] = useState(
    campusMap.mode === 'image_hotspot' ? 'image_hotspot' : 'builder_3d'
  );
  const [selectedId, setSelectedId] = useState(campusMap.buildings[0]?.id || null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filteredBuildings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campusMap.buildings.filter((b) => {
      if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        (b.code || '').toLowerCase().includes(q) ||
        (b.name || '').toLowerCase().includes(q) ||
        (b.description || '').toLowerCase().includes(q) ||
        (b.rooms || '').toLowerCase().includes(q)
      );
    });
  }, [campusMap.buildings, search, categoryFilter]);

  const selectedBuilding = useMemo(
    () => campusMap.buildings.find((b) => b.id === selectedId) || null,
    [campusMap.buildings, selectedId]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200/80">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-xs font-semibold">
            <MapPin className="w-3.5 h-3.5" />
            <span>แผนผังสถานศึกษา</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-slate-600 max-w-2xl">{subtitle}</p>
          )}
        </div>

        {/* View Mode Switcher */}
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 self-start">
          <button
            type="button"
            onClick={() => setViewMode('builder_3d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'builder_3d'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('image_hotspot')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'image_hotspot'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>แผนที่ภาพ</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>รายการอาคาร</span>
          </button>
        </div>
      </div>

      {/* Category Filter & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            ทั้งหมด ({campusMap.buildings.length})
          </button>
          {BUILDING_CATEGORIES.map((cat) => {
            const count = campusMap.buildings.filter((b) => b.category === cat.id).length;
            if (count === 0) return null;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาอาคารหรือห้อง..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Main Content */}
      {viewMode === 'list' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBuildings.map((b) => {
            const cat = getCategoryMeta(b.category);
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedId(b.id)}
                className={`text-left bg-white rounded-2xl p-4 border transition cursor-pointer hover:shadow-sm ${
                  selectedId === b.id ? 'border-emerald-500 ring-2 ring-emerald-500/15' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cat.badgeClass}`}>
                    {cat.label}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{b.code}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{b.name}</h3>
                {b.description && (
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{b.description}</p>
                )}
              </button>
            );
          })}
          {filteredBuildings.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              ไม่พบอาคารที่ตรงกับคำค้นหา
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Map Area */}
          <div className="lg:col-span-2">
            {viewMode === 'builder_3d' ? (
              <Suspense
                fallback={
                  <div className="h-[420px] sm:h-[500px] rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-sm text-slate-500">
                    กำลังโหลดแผนที่ 3D...
                  </div>
                }
              >
                <CampusMap3DScene
                  buildings={filteredBuildings}
                  gridSize={campusMap.gridSize}
                  selectedId={selectedId}
                  onSelectBuilding={(b) => setSelectedId(b.id)}
                />
              </Suspense>
            ) : (
              <ImageHotspotMap
                mapImageUrl={campusMap.mapImageUrl}
                buildings={filteredBuildings}
                selectedId={selectedId}
                onSelect={(b) => setSelectedId(b.id)}
              />
            )}
          </div>

          {/* Detail Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {selectedBuilding ? (
              <div>
                {selectedBuilding.imageUrl ? (
                  <div className="relative h-44 bg-slate-100">
                    <img
                      src={selectedBuilding.imageUrl}
                      alt={selectedBuilding.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/70 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div
                    className="h-20 relative flex items-end p-4"
                    style={{
                      background: `linear-gradient(135deg, ${getCategoryMeta(selectedBuilding.category).color}, ${getCategoryMeta(selectedBuilding.category).roof})`,
                    }}
                  >
                    <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-slate-900 text-xs font-bold shadow-sm">
                      {selectedBuilding.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="absolute top-2.5 right-2.5 p-1 rounded-full bg-black/25 text-white hover:bg-black/40 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="p-5 space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          getCategoryMeta(selectedBuilding.category).badgeClass
                        }`}
                      >
                        {getCategoryMeta(selectedBuilding.category).label}
                      </span>
                      {selectedBuilding.mesh3d?.floors > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <Layers className="w-3 h-3" />
                          {selectedBuilding.mesh3d.floors} ชั้น
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {selectedBuilding.name}
                    </h2>
                  </div>

                  {selectedBuilding.description && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {selectedBuilding.description}
                    </p>
                  )}

                  {selectedBuilding.rooms && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                      <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>ห้อง / พื้นที่สำคัญ</span>
                      </div>
                      <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                        {selectedBuilding.rooms}
                      </p>
                    </div>
                  )}

                  {selectedBuilding.linkUrl && (
                    <a
                      href={selectedBuilding.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition"
                    >
                      <span>ดูรายละเอียดเพิ่มเติม</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center space-y-2">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <MapPin className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-700">เลือกอาคารบนแผนที่</p>
                <p className="text-xs text-slate-500">
                  คลิกที่อาคารหรือหมุดเพื่อดูรายละเอียดและห้องสำคัญภายในอาคาร
                </p>
              </div>
            )}

            {/* Quick switcher */}
            {filteredBuildings.length > 0 && (
              <div className="border-t border-slate-100 p-3 max-h-44 overflow-y-auto space-y-1">
                {filteredBuildings.map((b) => {
                  const cat = getCategoryMeta(b.category);
                  const active = selectedId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedId(b.id)}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center gap-2 transition cursor-pointer ${
                        active
                          ? 'bg-emerald-50 text-emerald-900 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">{b.code} — {b.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
