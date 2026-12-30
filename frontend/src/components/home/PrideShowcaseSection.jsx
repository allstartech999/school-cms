import { Trophy, Award, ArrowUpRight, Sparkles } from 'lucide-react';
import OptimizedImage from '../OptimizedImage';

export const PRIDE_KEYWORDS = ['ผลงาน', 'รางวัล', 'ดีเด่น', 'เกียรติบัตร', 'ชนะเลิศ', 'ความภาคภูมิใจ'];

export function isPridePost(post) {
  const haystack = `${post?.category || ''} ${post?.title || ''} ${post?.summary || ''}`.toLowerCase();
  return PRIDE_KEYWORDS.some((kw) => haystack.includes(kw));
}

export default function PrideShowcaseSection({ posts = [], onOpenPost, onViewAll, formatDate }) {
  const matched = posts.filter(isPridePost);
  const showcase = matched.slice(0, 4);

  if (showcase.length === 0) return null;

  const [featured, ...rest] = showcase;

  return (
    <section className="py-20 bg-gradient-to-br from-emerald-950 via-emerald-900 to-[#0F172A] text-white relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider bg-amber-400/15 border border-amber-300/30 px-3 py-1 rounded-full">
              <Trophy className="w-3.5 h-3.5" />
              <span>Pride & Awards</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              ผลงานและความภาคภูมิใจ
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewAll}
            className="px-4 py-2 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-300/40 font-bold text-xs inline-flex items-center gap-1 transition cursor-pointer shrink-0"
          >
            <span>ทั้งหมด</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        <div className={`grid grid-cols-1 ${rest.length > 0 ? 'lg:grid-cols-12' : ''} gap-6`}>
          {/* Featured Spotlight Card */}
          <article
            onClick={() => onOpenPost(featured)}
            className={`${rest.length > 0 ? 'lg:col-span-7' : 'max-w-3xl mx-auto w-full'} rounded-3xl overflow-hidden bg-white/10 backdrop-blur-sm border border-white/15 hover:border-amber-300/60 transition cursor-pointer group flex flex-col justify-between shadow-xl`}
          >
            <div className="aspect-16/10 w-full overflow-hidden bg-emerald-950/60 relative">
              <OptimizedImage
                src={featured.image_url || '/images/placeholder-award.svg'}
                alt={featured.title}
                width={800}
                quality={80}
                fallbackSrc="/images/placeholder-award.svg"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-[11px] font-bold shadow-md">
                <Sparkles className="w-3.5 h-3.5" />
                <span>ผลงานเด่น</span>
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-2">
              <span className="text-[11px] text-amber-200 font-medium">
                {formatDate(featured.created_at)}
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-amber-200 transition leading-snug line-clamp-2">
                {featured.title}
              </h3>
            </div>
          </article>

          {/* Secondary 3 Award Cards */}
          {rest.length > 0 && (
          <div className="lg:col-span-5 flex flex-col gap-4">
            {rest.map((item) => (
              <article
                key={item.id}
                onClick={() => onOpenPost(item)}
                className="flex-1 p-4 rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-sm border border-white/15 hover:border-amber-300/50 transition cursor-pointer flex items-center gap-4 group"
              >
                <div className="w-24 h-20 rounded-xl overflow-hidden bg-emerald-950/60 shrink-0 border border-white/10">
                  <OptimizedImage
                    src={item.image_url || '/images/placeholder-award.svg'}
                    alt={item.title}
                    width={240}
                    quality={70}
                    fallbackSrc="/images/placeholder-award.svg"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-amber-300 font-semibold">
                    <Award className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.category}</span>
                    <span className="text-white/30">•</span>
                    <span className="text-emerald-100/70 shrink-0">{formatDate(item.created_at)}</span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-200 leading-snug line-clamp-2">
                    {item.title}
                  </h4>
                </div>
              </article>
            ))}
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
