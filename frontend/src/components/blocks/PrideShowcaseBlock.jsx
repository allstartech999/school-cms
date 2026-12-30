import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, Award, ArrowUpRight, Sparkles, Loader2 } from 'lucide-react';
import { fetchPosts } from '../../api';
import OptimizedImage from '../OptimizedImage';
import InlineText from '../admin/inline/InlineText';
import { isPridePost } from '../home/PrideShowcaseSection';

function sanitizeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^(https?:\/\/|\/|#)/i.test(trimmed)) return trimmed;
  if (/^(eservice|news|contact|about|home)$/i.test(trimmed)) return `/${trimmed}`;
  return '';
}

function navigateInternal(e, href) {
  if (!href) return;
  if (href.startsWith('/') && !href.startsWith('//')) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      window.location.href = href;
    }
  }
}

function formatThaiDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function PrideShowcaseBlock({
  badge = 'Pride & Awards',
  title = 'ผลงานและความภาคภูมิใจ',
  category = '',
  limit = 4,
  viewAllText = 'ทั้งหมด',
  viewAllUrl = '/news',
  editable = false,
  onPatchProps,
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const maxItems = Math.max(1, Math.min(8, Number(limit) || 4));
  const normalizedCategory = String(category || '').trim();

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = { limit: normalizedCategory && normalizedCategory !== 'ทั้งหมด' ? Math.max(maxItems, 12) : 40 };
    if (normalizedCategory && normalizedCategory !== 'ทั้งหมด') {
      params.category = normalizedCategory;
    }
    fetchPosts(params)
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : [];
        setPosts(list);
      })
      .catch(() => {
        if (active) setPosts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [normalizedCategory, maxItems]);

  const showcase = useMemo(() => {
    if (normalizedCategory && normalizedCategory !== 'ทั้งหมด') {
      return posts.slice(0, maxItems);
    }
    return posts.filter(isPridePost).slice(0, maxItems);
  }, [posts, normalizedCategory, maxItems]);

  if (!editable && !loading && showcase.length === 0) return null;

  const [featured, ...rest] = showcase;
  const href = sanitizeUrl(viewAllUrl);
  const isExternal = /^https?:\/\//i.test(href);
  const showViewAll = Boolean((viewAllText && String(viewAllText).trim() && href) || editable);

  const handleOpenPost = (post) => {
    if (editable || !post) return;
    const slugOrId = post.slug || post.id;
    if (!slugOrId) return;
    const path = `/posts/${slugOrId}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      window.location.href = path;
    }
  };

  return (
    <section
      data-testid="pride-showcase-block"
      className="py-16 sm:py-20 bg-gradient-to-br from-emerald-950 via-emerald-900 to-[#0F172A] text-white relative overflow-hidden"
    >
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="min-w-0">
            {(badge || editable) && (
              <span className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider bg-amber-400/15 border border-amber-300/30 px-3 py-1 rounded-full">
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <InlineText
                  editable={editable}
                  value={badge}
                  onChange={(val) => onPatchProps?.({ badge: val })}
                  placeholder="Pride & Awards"
                />
              </span>
            )}
            {(title || editable) && (
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
                <InlineText
                  editable={editable}
                  value={title}
                  onChange={(val) => onPatchProps?.({ title: val })}
                  placeholder="ผลงานและความภาคภูมิใจ"
                />
              </h2>
            )}
          </div>
          {showViewAll && (
            <a
              href={href || '#'}
              target={isExternal && !editable ? '_blank' : undefined}
              rel={isExternal && !editable ? 'noopener noreferrer' : undefined}
              onClick={
                editable
                  ? (e) => e.preventDefault()
                  : isExternal
                  ? undefined
                  : (e) => navigateInternal(e, href)
              }
              className="px-4 py-2 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-300/40 font-bold text-xs inline-flex items-center gap-1 transition cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <InlineText
                editable={editable}
                value={viewAllText}
                onChange={(val) => onPatchProps?.({ viewAllText: val })}
                placeholder="ทั้งหมด"
              />
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </a>
          )}
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center text-emerald-200/80 gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>กำลังโหลดผลงานและรางวัล...</span>
          </div>
        ) : showcase.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-amber-300/40 bg-white/5 px-6 py-12 text-center space-y-2">
            <Trophy className="w-8 h-8 text-amber-300/80 mx-auto" />
            <p className="text-sm font-semibold text-white">
              ยังไม่มีข่าวผลงานหรือรางวัลที่ตรงเงื่อนไข
            </p>
            <p className="text-xs text-emerald-100/80">
              เพิ่มข่าวที่มีคำว่า “ผลงาน”, “รางวัล”, “ดีเด่น” หรือเลือกหมวดหมู่ในตั้งค่าบล็อกทางขวามือ
            </p>
          </div>
        ) : (
          <div className={`grid grid-cols-1 ${rest.length > 0 ? 'lg:grid-cols-12' : ''} gap-6`}>
            {/* Featured Spotlight Card */}
            <article
              onClick={() => handleOpenPost(featured)}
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
                  {formatThaiDate(featured.created_at)}
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-amber-200 transition leading-snug line-clamp-2">
                  {featured.title}
                </h3>
              </div>
            </article>

            {/* Secondary Award Cards */}
            {rest.length > 0 && (
              <div className="lg:col-span-5 flex flex-col gap-4">
                {rest.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => handleOpenPost(item)}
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
                        <span className="text-emerald-100/70 shrink-0">{formatThaiDate(item.created_at)}</span>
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
        )}
      </div>
    </section>
  );
}
