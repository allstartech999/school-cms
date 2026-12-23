import { useEffect, useState } from 'react';
import { BarChart3, Users, Calendar, CalendarDays, TrendingUp } from 'lucide-react';
import { fetchVisitorStats, trackVisitor } from '../../api';

let visitorStatsPromise = null;

function loadVisitorStatsOnce() {
  if (!visitorStatsPromise) {
    let alreadyTracked = false;
    try {
      alreadyTracked = sessionStorage.getItem('ppk_visit_tracked') === '1';
    } catch {
      alreadyTracked = false;
    }

    const req = alreadyTracked ? fetchVisitorStats() : trackVisitor();
    visitorStatsPromise = req
      .then((data) => {
        if (!alreadyTracked) {
          try {
            sessionStorage.setItem('ppk_visit_tracked', '1');
          } catch {
            // ignore storage errors
          }
        }
        return data;
      })
      .catch(() => null);
  }
  return visitorStatsPromise;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('th-TH');
}

export default function VisitorCounterPlugin({ config = {}, slot = 'footer' }) {
  const [stats, setStats] = useState(null);
  const title = config.title || 'สถิติผู้เข้าชมเว็บไซต์';
  const style = config.display_style || 'compact';

  useEffect(() => {
    let active = true;
    loadVisitorStatsOnce().then((data) => {
      if (active && data) setStats(data);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!stats) return null;

  const isFooter = slot === 'footer';
  const digits = String(Math.max(0, Number(stats.total || 0))).padStart(8, '0').split('');

  if (isFooter && style === 'compact') {
    return (
      <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs text-xs text-emerald-50">
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-200">
          <BarChart3 className="w-3.5 h-3.5" />
          <span>{title}:</span>
        </span>
        <span className="font-bold text-white tabular-nums">
          {formatNumber(stats.total)} ครั้ง
        </span>
        <span className="text-white/30">|</span>
        <span className="text-emerald-100/90 tabular-nums">
          วันนี้ {formatNumber(stats.today)}
        </span>
      </div>
    );
  }

  if (style === 'digital') {
    const content = (
      <div
        className={`rounded-2xl p-5 sm:p-6 ${
          isFooter
            ? 'bg-black/25 border border-white/15 text-emerald-50'
            : 'bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 border border-emerald-800/60 text-emerald-50 shadow-xl'
        }`}
      >
        <div className="flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">{title}</h4>
              <p className="text-[11px] text-emerald-200/75">นับจากฐานข้อมูลผู้เข้าชมจริง</p>
            </div>
          </div>

          <div className="flex items-center gap-1" aria-label={`ผู้เข้าชมทั้งหมด ${stats.total} ครั้ง`}>
            {digits.map((digit, idx) => (
              <span
                key={idx}
                className="w-7 h-9 sm:w-8 sm:h-10 rounded-lg bg-black/80 border border-emerald-500/40 text-emerald-300 font-mono text-base sm:text-lg font-bold flex items-center justify-center shadow-inner"
              >
                {digit}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-[11px]">
            <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-emerald-200/70">วันนี้</div>
              <div className="font-bold text-white tabular-nums">{formatNumber(stats.today)}</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-emerald-200/70">สัปดาห์นี้</div>
              <div className="font-bold text-white tabular-nums">{formatNumber(stats.this_week)}</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-emerald-200/70">เดือนนี้</div>
              <div className="font-bold text-white tabular-nums">{formatNumber(stats.this_month)}</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-emerald-200/70">ปีนี้</div>
              <div className="font-bold text-white tabular-nums">{formatNumber(stats.this_year)}</div>
            </div>
          </div>
        </div>
      </div>
    );

    if (isFooter) return content;
    return (
      <section className="py-10 max-w-6xl mx-auto px-4 sm:px-6">
        {content}
      </section>
    );
  }

  // Detailed 5-stat grid (or homepage compact fallback)
  const items = [
    { label: 'วันนี้', value: stats.today, icon: Users },
    { label: 'สัปดาห์นี้', value: stats.this_week, icon: Calendar },
    { label: 'เดือนนี้', value: stats.this_month, icon: CalendarDays },
    { label: 'ปีนี้', value: stats.this_year, icon: TrendingUp },
    { label: 'ผู้เข้าชมสะสม', value: stats.total, icon: BarChart3 },
  ];

  const cardBody = (
    <div
      className={`rounded-2xl ${
        isFooter
          ? 'w-full px-5 py-4 bg-white/10 border border-white/15 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4'
          : 'p-5 sm:p-6 bg-white border border-emerald-100 shadow-sm'
      }`}
    >
      <div className={`flex items-center gap-2 ${isFooter ? 'shrink-0' : 'mb-4'}`}>
        <BarChart3 className={`w-4 h-4 ${isFooter ? 'text-emerald-300' : 'text-emerald-600'}`} />
        <h4 className={`text-sm font-bold ${isFooter ? 'text-white' : 'text-slate-900'}`}>{title}</h4>
      </div>
      <div
        className={`grid gap-2.5 ${
          isFooter
            ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 lg:flex-1 lg:max-w-3xl'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3'
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`rounded-xl border ${
                isFooter
                  ? 'px-3 py-2 bg-black/15 border-white/10 flex items-center justify-center gap-2.5 sm:flex-col sm:gap-0.5 text-center'
                  : 'p-3 bg-emerald-50/60 border-emerald-100 text-center'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isFooter ? 'text-emerald-300 sm:mx-auto' : 'text-emerald-600 mx-auto mb-1'}`} />
              <div className={isFooter ? 'text-left sm:text-center' : ''}>
                <div className={`font-bold tabular-nums leading-tight ${isFooter ? 'text-base text-white' : 'text-lg text-emerald-800'}`}>
                  {formatNumber(item.value)}
                </div>
                <div className={`text-[11px] leading-tight ${isFooter ? 'text-emerald-100/80' : 'text-slate-500'}`}>
                  {item.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (isFooter) return cardBody;
  return (
    <section className="py-10 max-w-6xl mx-auto px-4 sm:px-6">
      {cardBody}
    </section>
  );
}
