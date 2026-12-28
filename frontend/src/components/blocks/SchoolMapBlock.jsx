import React, { useMemo, useState } from 'react';
import {
  MapPin,
  PenTool,
  List,
  Search,
  Building2,
  ExternalLink,
  X,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import SvgCampusMapView from './SvgCampusMapView';
import InlineText from '../admin/inline/InlineText';
import {
  BUILDING_CATEGORIES,
  getCategoryMeta,
  getSvgCategoryMeta,
  normalizeCampusMap,
} from '../../utils/campusMap';
import { SVG_ITEM_CATEGORIES, SVG_ITEM_TYPES } from '../../utils/svgMapEngine';

function parseCampusMap(props, siteSettings) {
  if (props?.campusMap && typeof props.campusMap === 'object') {
    return normalizeCampusMap(props.campusMap, siteSettings);
  }
  if (Array.isArray(props?.buildings)) {
    return normalizeCampusMap(props, siteSettings);
  }
  if (siteSettings?.school_profile_json) {
    try {
      const profile = JSON.parse(siteSettings.school_profile_json);
      if (profile?.campusMap) {
        return normalizeCampusMap(profile.campusMap, siteSettings);
      }
    } catch {
      // ignore invalid json
    }
  }
  return normalizeCampusMap(null, siteSettings);
}

function ImageHotspotMap({ mapImageUrl, buildings, selectedId, onSelect }) {
  const [zoom, setZoom] = useState(1);

  if (!mapImageUrl) {
    return (
      <div className="h-[240px] sm:h-[360px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-center p-6 space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-slate-200/70 text-slate-500 flex items-center justify-center">
          <ImageIcon className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-700">ยังไม่ได้อัปโหลดภาพแผนที่โรงเรียน</p>
        <p className="text-xs text-slate-500 max-w-sm">
          ผู้ดูแลระบบสามารถอัปโหลดภาพถ่ายมุมสูงหรือภาพวาดได้ทีเมนู ข้อมูลโรงเรียน → แผนที่โรงเรียน
        </p>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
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

      <div className="overflow-auto max-h-[380px] sm:max-h-[560px]">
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
  const { siteSettings, editable = false, onPatchProps } = props;
  const campusMap = useMemo(() => parseCampusMap(props, siteSettings), [props, siteSettings]);

  const title = props.title || campusMap.title || 'แผนผังอาคารและสถานที่ภายในโรงเรียน';
  const subtitle = props.subtitle || campusMap.subtitle || '';

  const [viewMode, setViewMode] = useState(
    campusMap.mode === 'image_hotspot' ? 'image_hotspot' : 'svg_plan'
  );
  const [activePlanId, setActivePlanId] = useState(
    campusMap.activePlanId || campusMap.svgPlans?.[0]?.id || null
  );
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const activePlan = useMemo(
    () =>
      (campusMap.svgPlans || []).find((p) => p.id === activePlanId) ||
      campusMap.svgPlans?.[0] ||
      null,
    [campusMap.svgPlans, activePlanId]
  );

  // Build unified items list for search & list view depending on active mode
  const isSvgMode = viewMode === 'svg_plan';
  const namedSvgItems = useMemo(() => {
    const raw = activePlan?.items || [];
    return raw.filter((it) => {
      if (it.type === 'tree' || it.type === 'palm' || it.type === 'compass') return false;
      return Boolean(String(it.no || '').trim() || String(it.name || '').trim());
    });
  }, [activePlan]);

  const filteredSvgItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return namedSvgItems.filter((it) => {
      if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(it.no || '').toLowerCase().includes(q) ||
        String(it.name || '').toLowerCase().includes(q) ||
        String(it.detail || '').toLowerCase().includes(q)
      );
    });
  }, [namedSvgItems, search, categoryFilter]);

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

  const selectedSvgItem = useMemo(
    () => (activePlan?.items || []).find((it) => it.id === selectedId) || null,
    [activePlan, selectedId]
  );
  const selectedBuilding = useMemo(
    () => campusMap.buildings.find((b) => b.id === selectedId) || null,
    [campusMap.buildings, selectedId]
  );

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200/80">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-xs font-semibold">
            <MapPin className="w-3.5 h-3.5" />
            <span>แผนผังสถานศึกษา</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            <InlineText
              editable={editable}
              value={title}
              onChange={(val) => onPatchProps?.({ title: val })}
              placeholder="แผนผังอาคารและสถานที่ภายในโรงเรียน"
            />
          </h1>
          {(subtitle || editable) && (
            <p className="text-sm text-slate-600 max-w-2xl">
              <InlineText
                editable={editable}
                value={subtitle}
                onChange={(val) => onPatchProps?.({ subtitle: val })}
                placeholder="คำอธิบายย่อย (ไม่บังคับ)"
              />
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {/* Multi-map selector when in SVG mode */}
          {isSvgMode && (campusMap.svgPlans || []).length > 1 && (
            <select
              value={activePlan?.id || ''}
              onChange={(e) => {
                setActivePlanId(e.target.value);
                setSelectedId(null);
              }}
              aria-label="เลือกผังโรงเรียน"
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800"
            >
              {campusMap.svgPlans.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}

          {/* View Mode Switcher */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setViewMode('svg_plan');
                setCategoryFilter('all');
                setSelectedId(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'svg_plan'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>แผนผัง</span>
            </button>
            {campusMap.mapImageUrl && (
              <button
                type="button"
                onClick={() => {
                  setViewMode('image_hotspot');
                  setCategoryFilter('all');
                  setSelectedId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'image_hotspot'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>แผนที่ภาพ</span>
              </button>
            )}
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
              <span>รายการ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-nowrap overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible gap-1.5 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`shrink-0 px-3 py-1.5 sm:py-1 rounded-full text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            ทั้งหมด ({isSvgMode || (viewMode === 'list' && campusMap.mode === 'svg_plan') ? namedSvgItems.length : campusMap.buildings.length})
          </button>
          {isSvgMode || (viewMode === 'list' && campusMap.mode === 'svg_plan')
            ? Object.keys(SVG_ITEM_CATEGORIES).map((catId) => {
                const count = namedSvgItems.filter((it) => it.category === catId).length;
                if (!count) return null;
                const cat = SVG_ITEM_CATEGORIES[catId];
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => setCategoryFilter(catId)}
                    className={`shrink-0 px-3 py-1.5 sm:py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                      categoryFilter === catId
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span>{cat.name}</span>
                  </button>
                );
              })
            : BUILDING_CATEGORIES.map((cat) => {
                const count = campusMap.buildings.filter((b) => b.category === cat.id).length;
                if (count === 0) return null;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`shrink-0 px-3 py-1.5 sm:py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                      categoryFilter === cat.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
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
            placeholder="ค้นหาอาคารหรือหมายเลข..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Main Content */}
      {viewMode === 'list' ? (
        campusMap.mode === 'svg_plan' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSvgItems.map((it) => {
              const cat = getSvgCategoryMeta(it.category);
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(it.id);
                    setViewMode('svg_plan');
                  }}
                  className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cat.badgeClass}`}>
                      {cat.name}
                    </span>
                    {it.no && <span className="text-xs font-bold text-slate-700">#{it.no}</span>}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {String(it.name || SVG_ITEM_TYPES[it.type]).replace(/\|/g, ' ')}
                  </h3>
                  {it.detail && (
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{it.detail}</p>
                  )}
                </button>
              );
            })}
            {filteredSvgItems.length === 0 && (
              <div className="col-span-full py-12 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                ไม่พบอาคารที่ตรงกับคำค้นหา
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBuildings.map((b) => {
              const cat = getCategoryMeta(b.category);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(b.id);
                    setViewMode('image_hotspot');
                  }}
                  className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition cursor-pointer"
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
          </div>
        )
      ) : isSvgMode ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className={selectedSvgItem ? 'lg:col-span-9' : 'lg:col-span-12'}>
            <SvgCampusMapView
              plan={activePlan}
              fallbackLogoUrl={siteSettings?.logo_url || ''}
              selectedId={selectedId}
              onSelectItem={(it) => setSelectedId(it.id)}
            />
          </div>

          {selectedSvgItem && (
            <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div
                className="h-16 relative flex items-end p-3.5"
                style={{ backgroundColor: selectedSvgItem.color || getSvgCategoryMeta(selectedSvgItem.category).color }}
              >
                <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-slate-900 text-xs font-bold shadow-sm">
                  {selectedSvgItem.no ? `หมายเลข ${selectedSvgItem.no}` : SVG_ITEM_TYPES[selectedSvgItem.type]}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/30 text-white hover:bg-black/50 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-4 space-y-3">
                <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getSvgCategoryMeta(selectedSvgItem.category).badgeClass}`}>
                  {getSvgCategoryMeta(selectedSvgItem.category).name}
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  {String(selectedSvgItem.name || SVG_ITEM_TYPES[selectedSvgItem.type]).replace(/\|/g, ' ')}
                </h2>
                {selectedSvgItem.detail && (
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {selectedSvgItem.detail}
                  </p>
                )}
                {selectedSvgItem.img && (
                  <img
                    src={selectedSvgItem.img}
                    alt={selectedSvgItem.name}
                    className="w-full h-32 object-contain rounded-xl border border-slate-100 bg-slate-50 p-2"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2">
            <ImageHotspotMap
              mapImageUrl={campusMap.mapImageUrl}
              buildings={filteredBuildings}
              selectedId={selectedId}
              onSelect={(b) => setSelectedId(b.id)}
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {selectedBuilding ? (
              <div>
                {selectedBuilding.imageUrl ? (
                  <div className="relative h-44 bg-slate-100">
                    <img src={selectedBuilding.imageUrl} alt={selectedBuilding.name} className="w-full h-full object-cover" />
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
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getCategoryMeta(selectedBuilding.category).badgeClass}`}>
                      {getCategoryMeta(selectedBuilding.category).label}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900">{selectedBuilding.name}</h2>
                  </div>
                  {selectedBuilding.description && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{selectedBuilding.description}</p>
                  )}
                  {selectedBuilding.rooms && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                      <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>ห้อง / พื้นที่สำคัญ</span>
                      </div>
                      <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">{selectedBuilding.rooms}</p>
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
                <p className="text-xs text-slate-500">คลิกที่หมุดเพื่อดูรายละเอียดและห้องสำคัญภายในอาคาร</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
