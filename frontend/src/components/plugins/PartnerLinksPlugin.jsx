import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';

function PartnerLogo({ item }) {
  const [imgError, setImgError] = useState(false);
  const bgColor = item.color || '#047857';
  const shortText = item.short || (item.name || '?').slice(0, 3);

  if (item.logo_url && !imgError) {
    return (
      <img
        src={item.logo_url}
        alt={item.name}
        onError={() => setImgError(true)}
        className="w-12 h-12 rounded-xl object-contain bg-white border border-slate-100 p-1 shrink-0"
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: bgColor }}
      className="w-12 h-12 rounded-xl text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs px-1 text-center leading-tight"
    >
      {shortText}
    </div>
  );
}

export default function PartnerLinksPlugin({ config = {} }) {
  const title = config.title || 'หน่วยงานที่เกี่ยวข้อง';
  const autoScroll = config.auto_scroll === true || config.auto_scroll === 'true';
  const scrollRef = useRef(null);
  const [paused, setPaused] = useState(false);

  const links = useMemo(() => {
    try {
      const parsed = typeof config.links_json === 'string'
        ? JSON.parse(config.links_json)
        : config.links_json;
      return Array.isArray(parsed) ? parsed.filter((item) => item && item.name && item.url) : [];
    } catch {
      return [];
    }
  }, [config.links_json]);

  useEffect(() => {
    if (!autoScroll || paused || links.length <= 2) return;
    const el = scrollRef.current;
    if (!el) return;

    const timer = setInterval(() => {
      if (!scrollRef.current) return;
      const node = scrollRef.current;
      const maxScroll = node.scrollWidth - node.clientWidth;
      if (maxScroll <= 4) return;
      if (node.scrollLeft >= maxScroll - 4) {
        node.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        node.scrollBy({ left: 260, behavior: 'smooth' });
      }
    }, 3800);

    return () => clearInterval(timer);
  }, [autoScroll, paused, links.length]);

  if (links.length === 0) return null;

  const scrollByAmount = (delta) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section className="py-16 bg-white border-t border-slate-200/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A]">{title}</h2>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollByAmount(-280)}
              aria-label="เลื่อนซ้าย"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(280)}
              aria-label="เลื่อนขวา"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="flex gap-4 overflow-x-auto pb-2 scroll-smooth snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {links.map((item, idx) => (
            <a
              key={`${item.url}-${idx}`}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="snap-start shrink-0 w-64 p-4 rounded-2xl bg-slate-50/80 hover:bg-emerald-50/60 border border-slate-200/80 hover:border-emerald-300 transition flex items-center gap-3.5 group"
            >
              <PartnerLogo item={item} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 leading-snug line-clamp-2">
                  {item.name}
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-600 shrink-0 transition" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
