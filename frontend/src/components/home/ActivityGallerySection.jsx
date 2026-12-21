import { useEffect, useMemo, useState } from 'react';
import { Images, X, ChevronLeft, ChevronRight, ArrowUpRight, ZoomIn } from 'lucide-react';
import OptimizedImage from '../OptimizedImage';

export default function ActivityGallerySection({ posts = [], excludeIds = [], onOpenPost, onViewAll, formatDate }) {
  const galleryItems = useMemo(() => {
    const excluded = new Set(excludeIds);
    const withImages = posts.filter((p) => {
      if (!p || typeof p.image_url !== 'string' || p.image_url.trim() === '') return false;
      const c = (p.category || '').toLowerCase();
      // Always allow explicit gallery posts; skip duplicates from other homepage sections
      if (c.includes('ภาพกิจกรรม')) return true;
      return !excluded.has(p.id);
    });
    const prioritized = [
      ...withImages.filter((p) => {
        const c = (p.category || '').toLowerCase();
        return c.includes('ภาพกิจกรรม') || c.includes('กิจกรรม');
      }),
      ...withImages.filter((p) => {
        const c = (p.category || '').toLowerCase();
        return !c.includes('ภาพกิจกรรม') && !c.includes('กิจกรรม');
      }),
    ];
    return prioritized.slice(0, 8);
  }, [posts, excludeIds]);

  const [activeIndex, setActiveIndex] = useState(null);
  const activeItem = activeIndex !== null ? galleryItems[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % galleryItems.length));
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === null ? null : (prev - 1 + galleryItems.length) % galleryItems.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, galleryItems.length]);

  if (galleryItems.length === 0) return null;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + galleryItems.length) % galleryItems.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % galleryItems.length);

  return (
    <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-rose-700 text-xs font-bold uppercase tracking-wider bg-rose-50 border border-rose-200 px-3 py-1 rounded-full">
            <Images className="w-3.5 h-3.5" />
            <span>Gallery</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
            ภาพกิจกรรม
          </h2>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs inline-flex items-center gap-1 transition cursor-pointer shrink-0"
        >
          <span>ทั้งหมด</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {galleryItems.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="group relative aspect-4/3 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/80 shadow-xs hover:shadow-lg transition cursor-pointer text-left"
          >
            <OptimizedImage
              src={item.image_url}
              alt={item.title}
              width={480}
              quality={75}
              fallbackSrc="/images/placeholder-gallery.svg"
              className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent opacity-0 group-hover:opacity-100 transition duration-300" />
            <div className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/25 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
              <ZoomIn className="w-4 h-4" />
            </div>
            <div className="absolute bottom-0 inset-x-0 p-3 opacity-0 group-hover:opacity-100 transition duration-300">
              <p className="text-xs font-bold text-white line-clamp-2 leading-snug">{item.title}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="ปิดแกลเลอรี"
            className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {galleryItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="ภาพก่อนหน้า"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label="ภาพถัดไป"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl w-full bg-slate-900/90 border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-black flex items-center justify-center max-h-[65vh]">
              <img
                src={activeItem.image_url}
                alt={activeItem.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/images/placeholder-gallery.svg';
                }}
                className="max-h-[65vh] w-auto max-w-full object-contain"
              />
            </div>

            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-semibold">
                  <span>{activeItem.category}</span>
                  <span className="text-white/30">•</span>
                  <span className="text-slate-300">{formatDate(activeItem.created_at)}</span>
                  <span className="text-white/30">•</span>
                  <span className="text-slate-400">
                    {activeIndex + 1} / {galleryItems.length}
                  </span>
                </div>
                <h4 className="text-sm sm:text-base font-bold text-white mt-1 line-clamp-2">
                  {activeItem.title}
                </h4>
              </div>

              <button
                type="button"
                onClick={() => {
                  const chosen = activeItem;
                  setActiveIndex(null);
                  onOpenPost(chosen);
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer"
              >
                อ่านข่าวกิจกรรมฉบับเต็ม →
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
