import { useRef, useState } from 'react';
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
} from 'lucide-react';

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

/**
 * Interactive Campus Explorer with zoom, drag-to-pan, and clickable hotspots.
 */
export default function CampusExplorerSection({
  onNavigate,
  schoolName = 'สถานศึกษา',
  campusLabel = 'Interactive Campus',
  locationLabel = '',
  zones = CAMPUS_ZONES,
}) {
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

  return (
    <section id="campus-explorer" className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full">
            <MapPin className="w-3.5 h-3.5" />
            <span>{campusLabel || 'Interactive Campus'}</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
            สำรวจพื้นที่การเรียนรู้{schoolName}
          </h2>
        </div>
        <p className="text-xs text-[#64748B] flex items-center gap-1.5">
          <Move className="w-3.5 h-3.5 text-emerald-600" />
          <span>ลากเพื่อเลื่อนแผนที่ หรือคลิกที่หมุดแต่ละอาคารเพื่อดูรายละเอียด</span>
        </p>
      </div>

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
    </section>
  );
}
