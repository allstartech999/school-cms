import React from 'react';
import {
  BarChart3,
  LayoutGrid,
  Monitor,
  Minimize2,
  PanelBottom,
  Home,
  Layers,
  Users,
  MousePointerClick,
  Check,
  Hash,
} from 'lucide-react';

const DISPLAY_STYLES = [
  {
    value: 'compact',
    label: 'แบบกะทัดรัด',
    description: 'แสดงรวมในแถวเดียว ไม่เปลืองพื้นที่',
    icon: Minimize2,
  },
  {
    value: 'detailed',
    label: 'แบบการ์ดละเอียด',
    description: 'แสดงแยก 5 ช่อง วันนี้ ถึงสะสมทั้งหมด',
    icon: LayoutGrid,
  },
  {
    value: 'digital',
    label: 'แบบตัวเลขดิจิทัล',
    description: 'หน้าปัดตัวเลขคลาสสิก โทนสีเข้มโดดเด่น',
    icon: Monitor,
  },
];

const PLACEMENT_OPTIONS = [
  {
    value: 'footer',
    label: 'ท้ายเว็บไซต์',
    description: 'แสดงด้านล่างสุดของทุกหน้า',
    icon: PanelBottom,
  },
  {
    value: 'homepage_section',
    label: 'หน้าแรก',
    description: 'แสดงเป็นกล่องเด่นบนหน้าแรก',
    icon: Home,
  },
  {
    value: 'both',
    label: 'แสดงทั้งสองที่',
    description: 'ทั้งหน้าแรกและท้ายเว็บไซต์',
    icon: Layers,
  },
];

const COUNT_MODES = [
  {
    value: 'unique_daily',
    label: 'นับคนไม่ซ้ำต่อวัน',
    badge: 'แนะนำ',
    description: 'คนเดิมเปิดหลายหน้าในวันเดียวกัน นับเป็น 1 ครั้ง',
    icon: Users,
  },
  {
    value: 'pageviews',
    label: 'นับทุกครั้งที่เปิดหน้า',
    badge: null,
    description: 'ทุกครั้งที่มีการโหลดหน้าเว็บ จะบวกเพิ่ม 1 ครั้ง',
    icon: MousePointerClick,
  },
];

function CounterPreview({ title, displayStyle, baseOffset }) {
  const sampleBase = Number.isFinite(Number(baseOffset)) ? Math.max(0, Number(baseOffset)) : 0;
  const totalSample = sampleBase + 1248;
  const todaySample = 42;
  const weekSample = 286;
  const monthSample = 1034;
  const yearSample = totalSample;
  const digits = String(totalSample).padStart(7, '0').split('');
  const displayTitle = title?.trim() || 'สถิติผู้เข้าชมเว็บไซต์';

  if (displayStyle === 'digital') {
    return (
      <div className="rounded-xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 border border-emerald-800/60 p-4 text-emerald-50 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">{displayTitle}</div>
              <div className="text-[10px] text-emerald-200/70">ตัวอย่างการแสดงผล</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {digits.map((d, i) => (
              <span
                key={i}
                className="w-6 h-7 rounded bg-black/80 border border-emerald-500/40 text-emerald-300 font-mono text-sm font-bold flex items-center justify-center"
              >
                {d}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
          {[
            ['วันนี้', todaySample],
            ['สัปดาห์นี้', weekSample],
            ['เดือนนี้', monthSample],
            ['ปีนี้', yearSample],
          ].map(([label, val]) => (
            <div key={label} className="px-2 py-1 rounded-lg bg-white/5 border border-white/10">
              <div className="text-emerald-200/70 text-[10px]">{label}</div>
              <div className="font-bold text-white tabular-nums">{val.toLocaleString('th-TH')}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (displayStyle === 'detailed') {
    return (
      <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-neutral-800">
          <BarChart3 className="w-4 h-4 text-emerald-600" />
          <span>{displayTitle}</span>
        </div>
        <div className="grid grid-cols-5 gap-2 text-center">
          {[
            ['วันนี้', todaySample],
            ['สัปดาห์นี้', weekSample],
            ['เดือนนี้', monthSample],
            ['ปีนี้', yearSample],
            ['ทั้งหมด', totalSample],
          ].map(([label, val], idx) => (
            <div
              key={label}
              className={`rounded-lg p-2 border ${
                idx === 4
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-neutral-800 border-neutral-200'
              }`}
            >
              <div className={`text-[10px] ${idx === 4 ? 'text-emerald-100' : 'text-neutral-500'}`}>
                {label}
              </div>
              <div className="text-xs font-bold tabular-nums mt-0.5">
                {val.toLocaleString('th-TH')}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // compact
  return (
    <div className="rounded-xl bg-emerald-950 px-4 py-3 flex items-center justify-center">
      <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-emerald-50">
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-200">
          <BarChart3 className="w-3.5 h-3.5" />
          <span>{displayTitle}:</span>
        </span>
        <span className="font-bold text-white tabular-nums">
          {totalSample.toLocaleString('th-TH')} ครั้ง
        </span>
        <span className="text-white/30">|</span>
        <span className="text-emerald-100/90 tabular-nums">
          วันนี้ {todaySample.toLocaleString('th-TH')}
        </span>
      </div>
    </div>
  );
}

export default function VisitorCounterEditor({ config = {}, onChange }) {
  const title = config.title ?? 'สถิติผู้เข้าชมเว็บไซต์';
  const displayStyle = config.display_style || 'compact';
  const placement = config.placement || 'footer';
  const countMode = config.count_mode || 'unique_daily';
  const baseOffset = config.base_offset ?? 0;

  const update = (key, value) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="space-y-5">
      {/* Live Preview */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-neutral-800">ตัวอย่างการแสดงผล</span>
          <span className="text-xs text-neutral-400">ตัวเลขจำลองสำหรับดูรูปแบบ</span>
        </div>
        <CounterPreview title={title} displayStyle={displayStyle} baseOffset={baseOffset} />
      </div>

      {/* Title Input */}
      <div className="space-y-1.5">
        <label
          htmlFor="vc-title"
          className="block text-sm font-semibold text-neutral-800"
        >
          หัวข้อกล่องสถิติ
        </label>
        <input
          id="vc-title"
          type="text"
          value={title}
          placeholder="เช่น สถิติผู้เข้าชมเว็บไซต์"
          onChange={(e) => update('title', e.target.value)}
          className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 outline-none"
        />
      </div>

      {/* Display Style Cards */}
      <div className="space-y-2">
        <span className="block text-sm font-semibold text-neutral-800">
          รูปแบบการแสดงผล
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {DISPLAY_STYLES.map((opt) => {
            const Icon = opt.icon;
            const selected = displayStyle === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => update('display_style', opt.value)}
                className={`relative text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/15'
                    : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50/60'
                }`}
              >
                {selected && (
                  <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${
                    selected
                      ? 'bg-emerald-600 text-white'
                      : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-sm font-semibold text-neutral-900 pr-4">{opt.label}</div>
                <p className="text-xs text-neutral-500 mt-0.5 leading-snug">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Placement Options */}
      <div className="space-y-2">
        <span className="block text-sm font-semibold text-neutral-800">
          ตำแหน่งที่แสดงผล
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PLACEMENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = placement === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => update('placement', opt.value)}
                className={`relative text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/15'
                    : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50/60'
                }`}
              >
                {selected && (
                  <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
                <div className="flex items-center gap-2 mb-1">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      selected ? 'text-emerald-600' : 'text-neutral-500'
                    }`}
                  />
                  <span className="text-sm font-semibold text-neutral-900">{opt.label}</span>
                </div>
                <p className="text-xs text-neutral-500 leading-snug">{opt.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Count Mode */}
      <div className="space-y-2">
        <span className="block text-sm font-semibold text-neutral-800">
          วิธีนับผู้เข้าชม
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {COUNT_MODES.map((opt) => {
            const Icon = opt.icon;
            const selected = countMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => update('count_mode', opt.value)}
                className={`relative text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/15'
                    : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        selected ? 'text-emerald-600' : 'text-neutral-500'
                      }`}
                    />
                    <span className="text-sm font-semibold text-neutral-900">{opt.label}</span>
                  </div>
                  {opt.badge && (
                    <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-700 shrink-0">
                      {opt.badge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-500 leading-snug">{opt.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Base Offset */}
      <div className="space-y-1.5 pt-2 border-t border-neutral-100">
        <label
          htmlFor="vc-base-offset"
          className="flex items-center gap-1.5 text-sm font-semibold text-neutral-800"
        >
          <Hash className="w-4 h-4 text-neutral-500" />
          <span>ยอดสะสมเริ่มต้น</span>
          <span className="text-xs font-normal text-neutral-400">(ไม่บังคับ)</span>
        </label>
        <input
          id="vc-base-offset"
          type="number"
          min="0"
          step="1"
          value={baseOffset}
          onChange={(e) => {
            const raw = e.target.value;
            update('base_offset', raw === '' ? 0 : Math.max(0, Number(raw) || 0));
          }}
          className="w-full sm:w-56 py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm tabular-nums focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 outline-none"
        />
        <p className="text-xs text-neutral-500">
          หากย้ายมาจากเว็บไซต์เก่า สามารถกรอกจำนวนผู้เข้าชมเดิมเพื่อนับรวมเข้ากับยอดทั้งหมดได้
        </p>
      </div>
    </div>
  );
}
