import { useState } from 'react';
import { FileText, ScrollText, ArrowUpRight, FileDown, Calendar } from 'lucide-react';

const DOC_KEYWORDS = ['เอกสาร', 'ประกาศ', 'จัดซื้อ', 'จัดจ้าง', 'ประมูล', 'แผน', 'sar', 'ita', 'รับสมัคร', 'ประชาสัมพันธ์'];
const ORDER_KEYWORDS = ['คำสั่ง', 'หนังสือราชการ', 'ระเบียบ', 'นโยบาย'];

function matchesAny(text, keywords) {
  const lower = (text || '').toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

function hasPdfAttachment(post) {
  const combined = `${post?.content || ''} ${post?.image_url || ''}`.toLowerCase();
  return combined.includes('.pdf');
}

export default function OfficialDocsSection({
  posts = [],
  siteTemplate = 'modern-glass',
  onOpenPost,
  onViewCategory,
  formatDate,
}) {
  const [activeTab, setActiveTab] = useState('docs'); // 'docs' | 'orders'
  const isClassic = siteTemplate === 'classic-prestige';
  const isMinimal = siteTemplate === 'science-minimal' || siteTemplate === 'storytelling';

  const orderPosts = posts
    .filter((p) => matchesAny(p.category, ORDER_KEYWORDS) || matchesAny(p.title, ORDER_KEYWORDS))
    .slice(0, 6);

  const orderIds = new Set(orderPosts.map((p) => p.id));

  const docPosts = posts
    .filter((p) => {
      if (orderIds.has(p.id)) return false;
      if (matchesAny(p.category, ORDER_KEYWORDS)) return false;
      return matchesAny(p.category, DOC_KEYWORDS) || matchesAny(p.title, DOC_KEYWORDS);
    })
    .slice(0, 6);

  const isDocs = activeTab === 'docs';
  const currentPosts = isDocs ? docPosts : orderPosts;
  const viewCategory = isDocs ? 'เอกสารและประกาศ' : 'คำสั่ง/หนังสือราชการ';

  return (
    <section
      id="docs-section"
      className={`scroll-mt-20 py-14 border-y border-slate-200/70 ${
        isMinimal ? 'bg-white' : 'bg-slate-50/80'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
            เอกสารและคำสั่ง
          </h2>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex p-1 rounded-[var(--tpl-radius-btn)] bg-white border border-slate-200 shadow-xs">
              <button
                type="button"
                onClick={() => setActiveTab('docs')}
                className={`px-4 py-1.5 rounded-[var(--tpl-radius-btn)] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  isDocs ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>เอกสารและประกาศ</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`px-4 py-1.5 rounded-[var(--tpl-radius-btn)] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  !isDocs ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ScrollText className="w-3.5 h-3.5" />
                <span>คำสั่งราชการ</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onViewCategory(viewCategory)}
              className="px-4 py-2 rounded-[var(--tpl-radius-btn)] bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <span>ทั้งหมด</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div
          className={`bg-white overflow-hidden ${
            isClassic
              ? 'rounded-[var(--tpl-radius-card)] border-2 border-slate-200 shadow-xs'
              : isMinimal
              ? 'rounded-[var(--tpl-radius-card)] border border-slate-200'
              : 'rounded-[var(--tpl-radius-card)] border border-slate-200/80 shadow-xs'
          }`}
        >
          {isClassic && currentPosts.length > 0 && (
            <div className="hidden sm:flex items-center gap-3.5 px-5 py-2.5 bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-600">
              <span className="w-8 shrink-0" />
              <span className="flex-1">เรื่อง / รายการ</span>
              <span className="w-24 text-right shrink-0">วันที่ประกาศ</span>
            </div>
          )}
          {currentPosts.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-400">
              ยังไม่มีรายการในหมวดนี้
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {currentPosts.map((post) => {
                const isPdf = hasPdfAttachment(post);
                return (
                  <li key={post.id}>
                    <button
                      type="button"
                      onClick={() => onOpenPost(post)}
                      className="w-full text-left py-3.5 px-5 hover:bg-emerald-50/50 transition flex items-center gap-3.5 group cursor-pointer"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isPdf
                            ? 'bg-rose-50 text-rose-600 border border-rose-100'
                            : isDocs
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-sky-50 text-sky-600'
                        }`}
                      >
                        {isPdf ? <FileDown className="w-4 h-4" /> : isDocs ? <FileText className="w-4 h-4" /> : <ScrollText className="w-4 h-4" />}
                      </div>
                      <span className="flex-1 min-w-0 text-xs sm:text-sm font-medium text-slate-800 group-hover:text-emerald-700 truncate">
                        {post.title}
                      </span>
                      {isPdf && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[10px] shrink-0">
                          PDF
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 shrink-0 tabular-nums">
                        <Calendar className="w-3 h-3 hidden sm:inline" />
                        {formatDate(post.created_at)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
