import React, { useEffect, useState } from 'react';
import { Calendar, Eye, ArrowRight, Newspaper, Loader2 } from 'lucide-react';
import { fetchPosts } from '../../api';
import InlineText from '../admin/inline/InlineText';

export default function NewsFeedBlock({
  title = 'ข่าวสารและประชาสัมพันธ์ล่าสุด',
  subtitle = '',
  category = '',
  limit = 6,
  layout = 'grid', // 'grid' | 'list'
  viewAllText = 'ดูข่าวทั้งหมด',
  viewAllUrl = '/news',
  editable = false,
  onPatchProps,
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = { limit: Math.max(1, Math.min(24, Number(limit) || 6)) };
    if (category && category.trim() && category.trim() !== 'ทั้งหมด') {
      params.category = category.trim();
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
  }, [category, limit]);

  const navigateToPost = (slugOrId) => {
    if (editable) return;
    const path = `/posts/${slugOrId}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      window.location.href = path;
    }
  };

  const handleViewAllClick = (e) => {
    if (editable) {
      e.preventDefault();
      return;
    }
    const href = String(viewAllUrl || '').trim();
    if (!href) {
      e.preventDefault();
      return;
    }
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
  };

  const formatDate = (iso) => {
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
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle || editable) && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div className="flex-1 min-w-0">
            {(title || editable) && (
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <span className="w-2 h-7 bg-emerald-600 rounded-full inline-block shrink-0" />
                <InlineText
                  editable={editable}
                  value={title}
                  onChange={(val) => onPatchProps?.({ title: val })}
                  placeholder="หัวข้อข่าวสารล่าสุด..."
                />
              </h2>
            )}
            {(subtitle || editable) && (
              <p className="mt-1.5 text-sm sm:text-base text-slate-600">
                <InlineText
                  editable={editable}
                  value={subtitle}
                  onChange={(val) => onPatchProps?.({ subtitle: val })}
                  placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
                />
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            {category && category !== 'ทั้งหมด' && (
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                หมวดหมู่: {category}
              </span>
            )}
            {((viewAllText && String(viewAllText).trim() && viewAllUrl) || editable) && (
              <a
                href={viewAllUrl || '/news'}
                onClick={handleViewAllClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs sm:text-sm font-bold transition cursor-pointer"
              >
                <InlineText
                  editable={editable}
                  value={viewAllText || ''}
                  onChange={(val) => onPatchProps?.({ viewAllText: val })}
                  placeholder="ปุ่มดูทั้งหมด"
                />
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-slate-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          <span>กำลังโหลดข่าวสารล่าสุด...</span>
        </div>
      ) : posts.length === 0 ? (
        <div className="py-12 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-slate-400 text-sm">
          <Newspaper className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <div>ยังไม่มีข่าวสารในหมวดหมู่นี้</div>
        </div>
      ) : layout === 'list' ? (
        <div className="divide-y divide-slate-200/80 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          {posts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => navigateToPost(post.slug || post.id)}
              className="w-full text-left p-4 sm:p-5 hover:bg-emerald-50/40 transition flex flex-col sm:flex-row sm:items-center gap-4 cursor-pointer"
            >
              {post.image_url && (
                <div className="w-full sm:w-32 h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <img
                    src={post.image_url}
                    alt={post.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {post.category && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/60">
                      {post.category}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Calendar className="w-3 h-3" />
                    {formatDate(post.created_at)}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base line-clamp-2">
                  {post.title}
                </h3>
                {post.summary && (
                  <p className="text-xs text-slate-600 line-clamp-2">{post.summary}</p>
                )}
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-600 shrink-0 hidden sm:block" />
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {posts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => navigateToPost(post.slug || post.id)}
              className="group text-left bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition duration-300 overflow-hidden flex flex-col cursor-pointer"
            >
              <div className="aspect-16/10 bg-slate-100 overflow-hidden relative">
                {post.image_url ? (
                  <img
                    src={post.image_url}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/images/placeholder-news.svg';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-300">
                    <Newspaper className="w-10 h-10" />
                  </div>
                )}
                {post.category && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-emerald-800 text-[11px] font-bold shadow-xs">
                    {post.category}
                  </span>
                )}
              </div>
              <div className="p-4 sm:p-5 flex-1 flex flex-col">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-emerald-700 transition mb-2">
                  {post.title}
                </h3>
                {post.summary && (
                  <p className="text-xs text-slate-600 line-clamp-2 mb-3 flex-1">
                    {post.summary}
                  </p>
                )}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-3 border-t border-slate-100 mt-auto">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {formatDate(post.created_at)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {post.views || 0}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
