import { useMemo, useRef, useState } from 'react';
import {
  MapPin,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Building2,
  BookOpen,
  Monitor,
  Trophy,
  Sprout,
  Users,
  Move,
  Sparkles,
  ExternalLink,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import SvgCampusMapView from '../blocks/SvgCampusMapView';
import {
  getCategoryMeta,
  getSvgCategoryMeta,
  normalizeCampusMap,
} from '../../utils/campusMap';
import { SVG_ITEM_TYPES } from '../../utils/svgMapEngine';

const CAMPUS_ZONES = [
  {
    id: 'admin',
    name: 'อาคารอำนวยการ & บริการ',
    tag: 'จุดศูนย์กลาง',
    x: 24,
    y: 34,
    color: 'bg-emerald-500 ring-emerald-300',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Building2,
    desc: 'ศูนย์รวมงานบริหาร 4 ฝ่าย ห้องผู้อำนวยการ งานทะเบียน-วัดผล และจุดบริการผู้ปกครอง',
    stats: 'เปิดบริการ 08:00 – 16:30 น.',
  },
  {
    id: 'ict',
    name: 'ศูนย์ ICT & ห้องสมุดมีชีวิต',
    tag: 'Active Learning',
    x: 52,
    y: 26,
    color: 'bg-sky-500 ring-sky-300',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: Monitor,
    desc: 'ห้องปฏิบัติการคอมพิวเตอร์ความเร็วสูง สื่อดิจิทัล และพื้นที่สืบค้นเรียนรู้ด้วยตนเอง',
    stats: 'Wi-Fi ครอบคลุม & สื่อออนไลน์',
  },
  {
    id: 'academic',
    name: 'กลุ่มอาคารเรียน ม.1 – ม.6',
    tag: 'ห้องเรียนคุณภาพ',
    x: 42,
    y: 56,
    color: 'bg-violet-500 ring-violet-300',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    icon: BookOpen,
    desc: 'อาคารเรียนโปร่งสบาย ครบครันด้วยห้องวิทยาศาสตร์ ห้องภาษา และห้องเรียนอัจฉริยะ',
    stats: 'ระดับมัธยมศึกษาตอนต้น – ปลาย',
  },
  {
    id: 'auditorium',
    name: 'หอประชุมอเนกประสงค์',
    tag: 'กิจกรรม & ประชุม',
    x: 74,
    y: 38,
    color: 'bg-amber-500 ring-amber-300',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Users,
    desc: 'พื้นที่จัดกิจกรรมวันสำคัญ พิธีการ การอบรมเชิงปฏิบัติการ และเวทีแสดงความสามารถนักเรียน',
    stats: 'รองรับนักเรียนและผู้ปกครองเต็มรูปแบบ',
  },
  {
    id: 'sports',
    name: 'สนามกีฬา & ลานสุขภาพ',
    tag: 'กีฬา & นันทนาการ',
    x: 70,
    y: 72,
    color: 'bg-rose-500 ring-rose-300',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: Trophy,
    desc: 'สนามฟุตบอล ลานกีฬาอเนกประสงค์ และพื้นที่ออกกำลังกายเพื่อเสริมสร้างพลานามัยที่ดี',
    stats: 'พื้นที่กิจกรรมกลางแจ้งมาตรฐาน',
  },
  {
    id: 'garden',
    name: 'ศูนย์เรียนรู้ศาสตร์พระราชา',
    tag: 'เศรษฐกิจพอเพียง',
    x: 22,
    y: 72,
    color: 'bg-teal-500 ring-teal-300',
    badge: 'bg-teal-50 text-teal-700 border-teal-200',
    icon: Sprout,
    desc: 'แปลงเกษตรทฤษฎีใหม่ สวนสมุนไพร และพื้นที่สีเขียวร่มรื่นภายในบริเวณสถานศึกษา',
    stats: 'ภูมิทัศน์สีเขียวเพื่อการเรียนรู้',
  },
];

const SVG_CATEGORY_SHORT_LABELS = {
  edu: 'อาคารเรียน',
  sport: 'กีฬา',
  farm: 'เกษตร',
  service: 'บริการ',
  other: 'อื่น ๆ',
};

function getSvgItemLabel(it) {
  return String(it?.name || SVG_ITEM_TYPES[it?.type] || 'อาคาร')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function compareSvgItems(a, b) {
  const aNo = String(a?.no || '').trim();
  const bNo = String(b?.no || '').trim();
  if (aNo && !bNo) return -1;
  if (!aNo && bNo) return 1;
  if (aNo && bNo) {
    const aNum = parseInt(aNo, 10);
    const bNum = parseInt(bNo, 10);
    if (!Number.isNaN(aNum) && !Number.isNaN(bNum) && aNum !== bNum) {
      return aNum - bNum;
    }
    return aNo.localeCompare(bNo, 'th');
  }
  return getSvgItemLabel(a).localeCompare(getSvgItemLabel(b), 'th');
}

function extractRawCampusMap(campusMapProp, siteSettings) {
  if (campusMapProp && typeof campusMapProp === 'object') {
    return campusMapProp;
  }
  if (siteSettings?.school_profile_json) {
    try {
      const profile = JSON.parse(siteSettings.school_profile_json);
      if (profile?.campusMap && typeof profile.campusMap === 'object') {
        return profile.campusMap;
      }
    } catch {
      // ignore invalid json
    }
  }
  return null;
}

/**
 * Interactive Campus Explorer displaying the admin-created school map
 * (SVG Plan or Image Hotspot) with fallback to the default stylized map.
 */
export default function CampusExplorerSection({
  onNavigate,
  schoolName = 'สถานศึกษา',
  campusLabel = 'Interactive Campus',
  locationLabel = '',
  zones = CAMPUS_ZONES,
  siteSettings = null,
  campusMap: campusMapProp = null,
}) {
  const rawCampusMap = useMemo(
    () => extractRawCampusMap(campusMapProp, siteSettings),
    [campusMapProp, siteSettings]
  );

  const normalizedMap = useMemo(
    () => (rawCampusMap ? normalizeCampusMap(rawCampusMap, siteSettings) : null),
    [rawCampusMap, siteSettings]
  );

  const hasSvgMap = Boolean(
    normalizedMap &&
      normalizedMap.mode === 'svg_plan' &&
      Array.isArray(normalizedMap.svgPlans) &&
      normalizedMap.svgPlans.some((p) => Array.isArray(p.items) && p.items.length > 0)
  );

  const hasImageMap = Boolean(
    normalizedMap &&
      normalizedMap.mode === 'image_hotspot' &&
      normalizedMap.mapImageUrl
  );

  // Plan switching for SVG mode
  const [activePlanId, setActivePlanId] = useState(
    () => normalizedMap?.activePlanId || normalizedMap?.svgPlans?.[0]?.id || null
  );

  const activePlan = useMemo(() => {
    if (!hasSvgMap || !normalizedMap) return null;
    return (
      normalizedMap.svgPlans.find((p) => p.id === activePlanId) ||
      normalizedMap.svgPlans.find((p) => p.id === normalizedMap.activePlanId) ||
      normalizedMap.svgPlans[0] ||
      null
    );
  }, [hasSvgMap, normalizedMap, activePlanId]);

  const namedSvgItems = useMemo(() => {
    if (!activePlan?.items) return [];
    return activePlan.items
      .filter((it) => {
        if (it.type === 'tree' || it.type === 'palm' || it.type === 'compass') return false;
        const no = String(it.no || '').trim();
        const name = String(it.name || '').trim();
        if (it.type === 'road' && !no) return false;
        return Boolean(no || name);
      })
      .sort(compareSvgItems);
  }, [activePlan]);

  // Selection, search & filter state for SVG / Image / Default modes
  const [selectedSvgId, setSelectedSvgId] = useState(null);
  const [svgSearch, setSvgSearch] = useState('');
  const [svgCategoryFilter, setSvgCategoryFilter] = useState('all');
  const [selectedBuildingId, setSelectedBuildingId] = useState(null);

  const selectedSvgItem = useMemo(() => {
    if (!namedSvgItems.length) return null;
    if (selectedSvgId) {
      const inDirectory = namedSvgItems.find((it) => it.id === selectedSvgId);
      if (inDirectory) return inDirectory;
      const inAll = activePlan?.items?.find((it) => it.id === selectedSvgId);
      if (inAll) return inAll;
    }
    return namedSvgItems[0];
  }, [namedSvgItems, activePlan, selectedSvgId]);

  const selectedSvgIndex = useMemo(() => {
    if (!selectedSvgItem || !namedSvgItems.length) return -1;
    return namedSvgItems.findIndex((it) => it.id === selectedSvgItem.id);
  }, [namedSvgItems, selectedSvgItem]);

  const svgCategoryCounts = useMemo(() => {
    const counts = {};
    namedSvgItems.forEach((it) => {
      const cat = it.category && SVG_CATEGORY_SHORT_LABELS[it.category] ? it.category : 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [namedSvgItems]);

  const filteredSvgItems = useMemo(() => {
    const q = svgSearch.trim().toLowerCase();
    return namedSvgItems.filter((it) => {
      if (svgCategoryFilter !== 'all') {
        const cat = it.category && SVG_CATEGORY_SHORT_LABELS[it.category] ? it.category : 'other';
        if (cat !== svgCategoryFilter) return false;
      }
      if (!q) return true;
      const label = getSvgItemLabel(it).toLowerCase();
      const no = String(it.no || '').toLowerCase();
      const detail = String(it.detail || '').toLowerCase();
      return label.includes(q) || no.includes(q) || detail.includes(q);
    });
  }, [namedSvgItems, svgCategoryFilter, svgSearch]);

  const goSvgStep = (delta) => {
    if (!namedSvgItems.length) return;
    const base = selectedSvgIndex >= 0 ? selectedSvgIndex : 0;
    const nextIdx = (base + delta + namedSvgItems.length) % namedSvgItems.length;
    setSelectedSvgId(namedSvgItems[nextIdx].id);
  };

  const imageBuildings = useMemo(
    () => (hasImageMap && Array.isArray(normalizedMap?.buildings) ? normalizedMap.buildings : []),
    [hasImageMap, normalizedMap]
  );

  const selectedBuilding = useMemo(() => {
    if (!imageBuildings.length) return null;
    return imageBuildings.find((b) => b.id === selectedBuildingId) || imageBuildings[0];
  }, [imageBuildings, selectedBuildingId]);

  // Fallback stylized campus state
  const activeZones = Array.isArray(zones) && zones.length > 0 ? zones : CAMPUS_ZONES;
  const [selectedId, setSelectedId] = useState(activeZones[0].id);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const draggingRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0 });

  const selectedZone = activeZones.find((z) => z.id === selectedId) || activeZones[0];
  const SelectedIcon = selectedZone.icon;

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    draggingRef.current = true;
    startRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const maxOffset = 140 * zoom;
    const nextX = Math.max(-maxOffset, Math.min(maxOffset, e.clientX - startRef.current.x));
    const nextY = Math.max(-maxOffset, Math.min(maxOffset, e.clientY - startRef.current.y));
    setPan({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const sectionSubtitle = hasSvgMap || hasImageMap
    ? (normalizedMap?.subtitle || 'ลากเพื่อเลื่อนแผนที่ ซูมเข้าออก หรือคลิกที่อาคารเพื่อดูรายละเอียด')
    : 'ลากเพื่อเลื่อนแผนที่ หรือคลิกที่หมุดแต่ละอาคารเพื่อดูรายละเอียด';

  return (
    <section id="campus-explorer" className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full">
            <MapPin className="w-3.5 h-3.5" />
            <span>{campusLabel || 'Interactive Campus'}</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
            {(hasSvgMap || hasImageMap) && normalizedMap?.title
              ? normalizedMap.title
              : `สำรวจพื้นที่การเรียนรู้${schoolName}`}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {hasSvgMap && normalizedMap.svgPlans.length > 1 && (
            <select
              value={activePlan?.id || ''}
              onChange={(e) => {
                setActivePlanId(e.target.value);
                setSelectedSvgId(null);
                setSvgSearch('');
                setSvgCategoryFilter('all');
              }}
              aria-label="เลือกผังโรงเรียน"
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800"
            >
              {normalizedMap.svgPlans.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
          <p className="text-xs text-[#64748B] flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{sectionSubtitle}</span>
          </p>
        </div>
      </div>

      {/* Mode 1: Admin SVG School Plan */}
      {hasSvgMap && activePlan ? (
        <div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 relative flex flex-col">
            <SvgCampusMapView
              plan={activePlan}
              selectedId={selectedSvgItem?.id || null}
              onSelectItem={(it) => setSelectedSvgId(it.id)}
              showPaperHeader={false}
              heightClass="min-h-[380px] sm:min-h-[440px]"
            />
          </div>

          <div className="lg:col-span-4 lg:relative">
            <div className="lg:absolute lg:inset-0 flex flex-col rounded-2xl bg-white border border-slate-200 p-6 min-h-0">
            {/* Zone 1: Selected Item Details */}
            {selectedSvgItem ? (
              <div className="shrink-0">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border truncate ${
                      getSvgCategoryMeta(selectedSvgItem.category).badgeClass
                    }`}
                  >
                    {getSvgCategoryMeta(selectedSvgItem.category).name}
                  </span>
                  {namedSvgItems.length > 1 && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => goSvgStep(-1)}
                        className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 text-slate-600 flex items-center justify-center transition cursor-pointer"
                        title="จุดก่อนหน้า"
                        aria-label="จุดก่อนหน้า"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-[11px] font-semibold text-slate-500 min-w-[42px] text-center tabular-nums">
                        {selectedSvgIndex >= 0 ? selectedSvgIndex + 1 : '–'} / {namedSvgItems.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => goSvgStep(1)}
                        className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 text-slate-600 flex items-center justify-center transition cursor-pointer"
                        title="จุดถัดไป"
                        aria-label="จุดถัดไป"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {selectedSvgItem.img ? (
                  <div className="space-y-3">
                    <div className="w-full h-40 rounded-2xl bg-slate-50 border border-slate-200/80 overflow-hidden flex items-center justify-center p-1.5">
                      <img
                        src={selectedSvgItem.img}
                        alt={getSvgItemLabel(selectedSvgItem)}
                        className="w-full h-full object-cover rounded-xl"
                      />
                    </div>
                    <div className="flex items-center gap-2.5">
                      {selectedSvgItem.no && (
                        <span
                          className="shrink-0 min-w-[28px] h-7 px-2 rounded-lg text-white text-xs font-bold flex items-center justify-center shadow-xs"
                          style={{
                            backgroundColor:
                              selectedSvgItem.color || getSvgCategoryMeta(selectedSvgItem.category).color,
                          }}
                        >
                          {selectedSvgItem.no}
                        </span>
                      )}
                      <h3 className="text-lg font-bold text-[#0F172A] leading-snug">
                        {getSvgItemLabel(selectedSvgItem)}
                      </h3>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-sm font-bold text-base shrink-0"
                      style={{
                        backgroundColor:
                          selectedSvgItem.color || getSvgCategoryMeta(selectedSvgItem.category).color,
                      }}
                    >
                      {selectedSvgItem.no || <Building2 className="w-6 h-6" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-[#0F172A] leading-snug break-words">
                        {getSvgItemLabel(selectedSvgItem)}
                      </h3>
                      {selectedSvgItem.no && (
                        <p className="text-xs font-medium text-emerald-700 mt-0.5">
                          จุดหมายเลข {selectedSvgItem.no} บนแผนผังโรงเรียน
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {selectedSvgItem.detail && (
                  <p className="mt-3 text-xs sm:text-sm text-[#64748B] leading-relaxed whitespace-pre-line bg-slate-50/80 border border-slate-100 rounded-xl px-3.5 py-2.5">
                    {selectedSvgItem.detail}
                  </p>
                )}
              </div>
            ) : (
              <div className="shrink-0 py-6 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <Building2 className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-800">แผนผัง{schoolName}</p>
                <p className="text-xs text-slate-500">คลิกที่อาคารหรือพื้นที่บนแผนผังเพื่อดูรายละเอียด</p>
              </div>
            )}

            {/* Zone 2: Searchable & Filterable Building Directory (hidden on mobile where users pinch/zoom the map directly) */}
            {namedSvgItems.length > 0 && (
              <div className="hidden lg:flex flex-1 min-h-0 flex-col mt-4 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2 mb-2.5 shrink-0">
                  <span className="text-xs font-bold text-slate-700">สารบัญจุดบนแผนผัง</span>
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                    {filteredSvgItems.length} จุด
                  </span>
                </div>

                {/* Search Input */}
                <div className="relative mb-2.5 shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={svgSearch}
                    onChange={(e) => setSvgSearch(e.target.value)}
                    placeholder="ค้นหาชื่อหรือเลขอาคาร..."
                    aria-label="ค้นหาชื่อหรือเลขอาคาร"
                    className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition"
                  />
                  {svgSearch && (
                    <button
                      type="button"
                      onClick={() => setSvgSearch('')}
                      aria-label="ล้างคำค้นหา"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Category Filter Pills */}
                <div className="flex flex-wrap gap-1.5 mb-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSvgCategoryFilter('all')}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      svgCategoryFilter === 'all'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    ทั้งหมด ({namedSvgItems.length})
                  </button>
                  {Object.entries(SVG_CATEGORY_SHORT_LABELS).map(([catKey, catLabel]) => {
                    const count = svgCategoryCounts[catKey] || 0;
                    if (!count) return null;
                    const active = svgCategoryFilter === catKey;
                    const meta = getSvgCategoryMeta(catKey);
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setSvgCategoryFilter(active ? 'all' : catKey)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-white text-slate-600 border-slate-200/80 hover:border-emerald-300 hover:text-emerald-700'
                        }`}
                      >
                        {!active && (
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                        )}
                        <span>{catLabel}</span>
                        <span className={active ? 'text-emerald-100' : 'text-slate-400'}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Scrollable Directory List */}
                <div className="flex-1 min-h-[160px] max-h-[300px] lg:max-h-none overflow-y-auto pr-1 space-y-1.5">
                  {filteredSvgItems.length > 0 ? (
                    filteredSvgItems.map((it) => {
                      const label = getSvgItemLabel(it);
                      const active = selectedSvgItem?.id === it.id;
                      const catMeta = getSvgCategoryMeta(it.category);
                      return (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => setSelectedSvgId(it.id)}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition cursor-pointer border ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-slate-50/70 text-slate-700 border-transparent hover:bg-emerald-50 hover:border-emerald-200/70'
                          }`}
                        >
                          <span
                            className={`shrink-0 min-w-[26px] h-6 px-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center ${
                              active ? 'bg-white/20 text-white' : 'text-white'
                            }`}
                            style={
                              active
                                ? undefined
                                : { backgroundColor: it.color || catMeta.color }
                            }
                          >
                            {it.no || '•'}
                          </span>
                          <span className="text-xs font-semibold truncate flex-1">{label}</span>
                          {!active && (
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0 opacity-70"
                              style={{ backgroundColor: catMeta.color }}
                              title={catMeta.name}
                            />
                          )}
                        </button>
                      );
                    })
                  ) : (
                    <div className="py-8 text-center text-xs text-slate-400">
                      ไม่พบจุดที่ตรงกับคำค้นหา
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Zone 3: Action Footer */}
            <div className="shrink-0 mt-4 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate?.('contact')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                ดูแผนที่ Google Maps & ติดต่อโรงเรียน →
              </button>
            </div>
            </div>
          </div>
        </div>
        {(campusLabel || locationLabel) && (
          <div className="mt-3 text-xs font-medium text-slate-500 flex items-center gap-1.5 px-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{[campusLabel, locationLabel].filter(Boolean).join(' • ')}</span>
          </div>
        )}
        </div>
      ) : hasImageMap ? (
        /* Mode 2: Admin Image Hotspot Map */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 relative rounded-[28px] border border-emerald-200/80 bg-slate-100 shadow-lg overflow-hidden min-h-[380px] sm:min-h-[440px]">
            <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/80 shadow-md">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(1))))}
                className="w-8 h-8 rounded-xl hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 flex items-center justify-center transition cursor-pointer"
                title="ซูมเข้า"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-bold text-slate-600 px-1.5 min-w-[40px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}
                className="w-8 h-8 rounded-xl hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 flex items-center justify-center transition cursor-pointer"
                title="ซูมออก"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetView}
                className="w-8 h-8 rounded-xl hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 flex items-center justify-center transition cursor-pointer"
                title="รีเซ็ตมุมมอง"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-auto max-h-[540px] h-full">
              <div
                className="relative origin-top-left transition-transform duration-200"
                style={{ width: `${zoom * 100}%`, minWidth: '100%' }}
              >
                <img
                  src={normalizedMap.mapImageUrl}
                  alt={normalizedMap.title || 'แผนที่โรงเรียน'}
                  className="w-full h-auto block select-none"
                  draggable={false}
                />
                {imageBuildings.map((b) => {
                  const cat = getCategoryMeta(b.category);
                  const active = selectedBuilding?.id === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBuildingId(b.id)}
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
                            active
                              ? 'scale-110 text-white'
                              : 'bg-white/95 text-slate-900 border border-slate-200 group-hover:scale-105'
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

            {(campusLabel || locationLabel) && (
              <div className="absolute bottom-3 left-4 z-20 px-3 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-slate-200/80 text-[11px] font-semibold text-slate-600 shadow-xs">
                {[campusLabel, locationLabel].filter(Boolean).join(' • ')}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between rounded-[28px] bg-white border border-slate-200/90 shadow-lg p-7">
            {selectedBuilding ? (
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <span
                    className={`text-[11px] font-bold px-3 py-1 rounded-full border ${
                      getCategoryMeta(selectedBuilding.category).badgeClass
                    }`}
                  >
                    {getCategoryMeta(selectedBuilding.category).label}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {imageBuildings.findIndex((b) => b.id === selectedBuilding.id) + 1} / {imageBuildings.length}
                  </span>
                </div>

                {selectedBuilding.imageUrl ? (
                  <img
                    src={selectedBuilding.imageUrl}
                    alt={selectedBuilding.name}
                    className="w-full h-36 object-cover rounded-2xl border border-slate-200 mb-5"
                  />
                ) : (
                  <div
                    className="w-14 h-14 rounded-2xl text-white flex items-center justify-center shadow-md mb-5 font-bold text-sm"
                    style={{ backgroundColor: getCategoryMeta(selectedBuilding.category).color }}
                  >
                    {selectedBuilding.code || <Building2 className="w-7 h-7" />}
                  </div>
                )}

                <h3 className="text-xl font-bold text-[#0F172A] leading-snug mb-2">
                  {selectedBuilding.name}
                </h3>
                {selectedBuilding.description && (
                  <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                    {selectedBuilding.description}
                  </p>
                )}

                {selectedBuilding.rooms && (
                  <div className="mt-5 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-xs text-emerald-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>ห้อง / พื้นที่สำคัญ</span>
                    </div>
                    <p className="whitespace-pre-line leading-relaxed">{selectedBuilding.rooms}</p>
                  </div>
                )}

                {selectedBuilding.linkUrl && (
                  <a
                    href={selectedBuilding.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition"
                  >
                    <span>ดูรายละเอียดเพิ่มเติม</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-slate-500">
                คลิกที่หมุดบนแผนที่เพื่อดูรายละเอียดอาคาร
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
              {imageBuildings.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {imageBuildings.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBuildingId(b.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        selectedBuilding?.id === b.id
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                      }`}
                    >
                      {b.code}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => onNavigate?.('contact')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                ดูแผนที่ Google Maps & ติดต่อโรงเรียน →
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Mode 3: Default Stylized Campus Map (fallback when admin hasn't saved a map yet) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive Map Canvas */}
          <div className="lg:col-span-8 relative rounded-[28px] border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-emerald-50/40 to-[#E0F2FE] shadow-lg overflow-hidden min-h-[380px] sm:min-h-[440px] select-none">
            {/* Zoom Controls */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/80 shadow-md">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(1))))}
                className="w-8 h-8 rounded-xl hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 flex items-center justify-center transition cursor-pointer"
                title="ซูมเข้า"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-bold text-slate-600 px-1.5 min-w-[40px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.9, Number((z - 0.2).toFixed(1))))}
                className="w-8 h-8 rounded-xl hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 flex items-center justify-center transition cursor-pointer"
                title="ซูมออก"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetView}
                className="w-8 h-8 rounded-xl hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 flex items-center justify-center transition cursor-pointer"
                title="รีเซ็ตมุมมอง"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Pan & Zoom Surface */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="w-full h-full min-h-[380px] sm:min-h-[440px] cursor-grab active:cursor-grabbing relative"
            >
              <div
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transition: draggingRef.current ? 'none' : 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)',
                }}
                className="w-full h-full min-h-[380px] sm:min-h-[440px] relative origin-center"
              >
                {/* Stylized Campus Grid & Roads SVG */}
                <svg
                  viewBox="0 0 800 480"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  preserveAspectRatio="xMidYMid slice"
                >
                  <defs>
                    <pattern id="campus-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(16,185,129,0.12)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="800" height="480" fill="url(#campus-grid)" />
                  {/* Green campus zones */}
                  <rect x="48" y="48" width="704" height="384" rx="36" fill="rgba(255,255,255,0.45)" stroke="rgba(16,185,129,0.28)" strokeWidth="2" strokeDasharray="8 6" />
                  {/* Pathways */}
                  <path d="M 180 165 Q 380 130 580 185" fill="none" stroke="rgba(14,165,233,0.25)" strokeWidth="12" strokeLinecap="round" />
                  <path d="M 330 265 L 555 345" fill="none" stroke="rgba(16,185,129,0.22)" strokeWidth="10" strokeLinecap="round" />
                  <path d="M 190 175 L 180 340" fill="none" stroke="rgba(20,184,166,0.22)" strokeWidth="10" strokeLinecap="round" />
                  {/* Sports field oval */}
                  <ellipse cx="560" cy="345" rx="95" ry="52" fill="rgba(244,63,94,0.08)" stroke="rgba(244,63,94,0.25)" strokeWidth="2" />
                  {/* Garden area */}
                  <circle cx="176" cy="345" r="56" fill="rgba(16,185,129,0.12)" stroke="rgba(16,185,129,0.28)" strokeWidth="2" />
                </svg>

                {/* Interactive Hotspot Pins */}
                {activeZones.map((zone) => {
                  const isSelected = zone.id === selectedId;
                  const Icon = zone.icon;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setSelectedId(zone.id)}
                      style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 group cursor-pointer focus:outline-none`}
                    >
                      <span
                        className={`relative flex items-center gap-2 px-3 py-2 rounded-2xl border shadow-md transition-all duration-300 ${
                          isSelected
                            ? 'bg-[#0F172A] text-white border-white scale-110 shadow-xl'
                            : 'bg-white/95 text-[#0F172A] border-slate-200/90 hover:scale-105'
                        }`}
                      >
                        <span
                          className={`w-3 h-3 rounded-full ${zone.color} ring-4 shrink-0 ${
                            isSelected ? 'animate-pulse' : ''
                          }`}
                        />
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold whitespace-nowrap hidden sm:inline">
                          {zone.name}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Legend */}
            {(campusLabel || locationLabel) && (
              <div className="absolute bottom-3 left-4 z-20 px-3 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-slate-200/80 text-[11px] font-semibold text-slate-600 shadow-xs">
                {[campusLabel, locationLabel].filter(Boolean).join(' • ')}
              </div>
            )}
          </div>

          {/* Selected Zone Detail Card */}
          <div className="lg:col-span-4 flex flex-col justify-between rounded-[28px] bg-white border border-slate-200/90 shadow-lg p-7">
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${selectedZone.badge}`}>
                  {selectedZone.tag}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  {activeZones.findIndex((z) => z.id === selectedZone.id) + 1} / {activeZones.length}
                </span>
              </div>

              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/25 mb-5">
                <SelectedIcon className="w-7 h-7" />
              </div>

              <h3 className="text-xl font-bold text-[#0F172A] leading-snug mb-2">
                {selectedZone.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                {selectedZone.desc}
              </p>

              <div className="mt-5 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{selectedZone.stats}</span>
              </div>
            </div>

            {/* Quick Zone Switcher Pills */}
            <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {activeZones.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedId(z.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      z.id === selectedId
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
                  >
                    {z.tag}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate?.('contact')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                ดูแผนที่ Google Maps & ติดต่อโรงเรียน →
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
