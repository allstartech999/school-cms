import { Megaphone, ArrowRight } from 'lucide-react';

export default function AnnouncementTicker({ announcement, onViewNews }) {
  const text = (announcement || '').trim();
  if (!text) return null;

  return (
    <div
      data-testid="announcement-ticker"
      className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-emerald-50 border-b border-emerald-700/40"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-10 flex items-center gap-3 overflow-hidden">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[11px] font-bold shrink-0 shadow-xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-900 opacity-50" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-900" />
          </span>
          <Megaphone className="w-3 h-3" />
          <span>ประกาศด่วน</span>
        </span>

        <div className="flex-1 overflow-hidden relative">
          <div className="animate-ppk-marquee text-xs font-medium text-emerald-50/95">
            <span className="pr-16">{text}</span>
            <span className="pr-16" aria-hidden="true">{text}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onViewNews}
          className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200 hover:text-white shrink-0 transition cursor-pointer"
        >
          <span>ดูประกาศทั้งหมด</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
