import { useEffect, useState } from 'react';
import {
  Home,
  Building2,
  Laptop,
  Newspaper,
  MapPin,
  Search,
  ArrowUp,
} from 'lucide-react';

/**
 * macOS-style Floating Bottom Dock for Desktop with cursor magnification
 * and a circular scroll-progress indicator.
 */
export default function FloatingDock({ currentPage, onNavigate, onOpenSearch }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const items = [
    { id: 'home', label: 'หน้าแรก', icon: Home, active: currentPage === 'home', action: () => onNavigate('home') },
    { id: 'about', label: 'โครงสร้าง', icon: Building2, active: currentPage === 'about', action: () => onNavigate('about') },
    { id: 'eservice', label: 'E-Service', icon: Laptop, active: currentPage === 'eservice', action: () => onNavigate('eservice') },
    { id: 'news', label: 'ข่าวสาร', icon: Newspaper, active: currentPage === 'news', action: () => onNavigate('news') },
    {
      id: 'campus',
      label: 'แผนที่โรงเรียน',
      icon: MapPin,
      active: false,
      action: () => {
        if (currentPage !== 'home') {
          onNavigate('home');
          setTimeout(() => document.getElementById('campus-explorer')?.scrollIntoView({ behavior: 'smooth' }), 180);
        } else {
          document.getElementById('campus-explorer')?.scrollIntoView({ behavior: 'smooth' });
        }
      },
    },
    { id: 'search', label: 'ค้นหา (⌘K)', icon: Search, active: false, isSearch: true, action: onOpenSearch },
  ];

  const getSize = (idx) => {
    if (hoveredIdx === null) return 40;
    const dist = Math.abs(hoveredIdx - idx);
    if (dist === 0) return 52;
    if (dist === 1) return 46;
    return 40;
  };

  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (scrollProgress / 100) * circumference;

  return (
    <div
      onMouseLeave={() => setHoveredIdx(null)}
      className="hidden md:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-40 items-end gap-2 px-3 py-2.5 rounded-3xl bg-white/85 backdrop-blur-xl border border-emerald-200/80 shadow-xl shadow-emerald-600/20"
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const size = getSize(idx);
        const iconSize = size >= 52 ? 20 : size >= 46 ? 18 : 16;
        return (
          <button
            key={item.id}
            type="button"
            onMouseEnter={() => setHoveredIdx(idx)}
            onClick={item.action}
            style={{ width: `${size}px`, height: `${size}px` }}
            className="relative group shrink-0 rounded-2xl flex items-center justify-center transition-[width,height,background-color] duration-200 ease-out cursor-pointer"
            aria-label={item.label}
          >
            <div
              className={`w-full h-full rounded-2xl flex items-center justify-center transition-colors ${
                item.isSearch
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/25'
                  : item.active
                  ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                  : 'bg-slate-100/80 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
              }`}
            >
              <Icon
                style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
                className="transition-[width,height] duration-200 ease-out"
              />
            </div>

            {/* Tooltip */}
            <span className="pointer-events-none z-50 absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-[#0F172A] text-white text-[10px] font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
              {item.label}
            </span>

            {item.active && (
              <span className="absolute -bottom-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
        );
      })}

      {/* Divider */}
      <div className="w-px h-6 bg-slate-200 mx-0.5 mb-2" />

      {/* Scroll Progress Ring + Back to Top */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="relative w-10 h-10 rounded-2xl flex items-center justify-center hover:bg-emerald-50 transition cursor-pointer group"
        title="กลับขึ้นด้านบน"
        aria-label="กลับขึ้นด้านบน"
      >
        <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="2.5" />
          <circle
            cx="18"
            cy="18"
            r={radius}
            fill="none"
            stroke="#059669"
            strokeWidth="2.5"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <ArrowUp className="w-3.5 h-3.5 text-emerald-700 absolute group-hover:-translate-y-0.5 transition-transform" />
      </button>
    </div>
  );
}
