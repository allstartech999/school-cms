import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  FileText,
  ExternalLink,
  Users,
  Compass,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

function HighlightText({ text = '', query = '' }) {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = String(text).split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <mark key={i} className="bg-emerald-100 text-emerald-900 rounded px-0.5 font-bold">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

/**
 * Instant Omnisearch Command Palette (Ctrl+K / Cmd+K).
 * Searches across news posts, E-Services, personnel, and site pages.
 */
export default function CommandPalette({
  isOpen,
  onClose,
  schoolName = 'สถานศึกษา',
  posts = [],
  eServices = [],
  teachers = [],
  menuItems = [],
  onOpenPost,
  onNavigate,
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];

    // 1. Pages & Menu items
    const staticPages = [
      { title: 'หน้าแรก', subtitle: `หน้าหลัก${schoolName}`, path: 'home' },
      { title: 'เกี่ยวกับโรงเรียน & กลุ่มบริหารงาน', subtitle: 'โครงสร้างการบริหารสถานศึกษา', path: 'about' },
      { title: 'ประวัติและวิสัยทัศน์', subtitle: 'ข้อมูลประวัติความเป็นมาและปรัชญาโรงเรียน', path: 'history' },
      { title: 'บริการอิเล็กทรอนิกส์ E-Service', subtitle: 'รวมระบบสารสนเทศสำหรับนักเรียนและครู', path: 'eservice' },
      { title: 'ข่าวสารและประกาศ', subtitle: 'บทความ กิจกรรม และประชาสัมพันธ์', path: 'news' },
      { title: 'ติดต่อเรา & แผนที่', subtitle: 'ที่อยู่ เบอร์โทรศัพท์ และช่องทางติดต่อ', path: 'contact' },
    ];
    const menuMapped = menuItems.flatMap((m) => [
      { title: m.title, subtitle: 'เมนูเว็บไซต์', path: m.path },
      ...(m.children || []).map((c) => ({ title: c.title, subtitle: m.title, path: c.path })),
    ]);

    const seenPaths = new Set();
    [...staticPages, ...menuMapped].forEach((p) => {
      if (!p.path || seenPaths.has(p.path)) return;
      seenPaths.add(p.path);
      if (!q || p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)) {
        list.push({
          id: `page-${p.path}`,
          type: 'page',
          badge: 'หน้าเว็บ',
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          title: p.title,
          subtitle: p.subtitle,
          icon: Compass,
          action: () => onNavigate?.(p.path),
        });
      }
    });

    // 2. E-Services
    eServices.forEach((srv) => {
      const match =
        !q ||
        srv.title?.toLowerCase().includes(q) ||
        srv.desc?.toLowerCase().includes(q) ||
        srv.category?.toLowerCase().includes(q);
      if (match) {
        list.push({
          id: `srv-${srv.id}`,
          type: 'eservice',
          badge: srv.badge || 'E-Service',
          badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
          title: srv.title,
          subtitle: srv.desc || srv.category,
          icon: ExternalLink,
          action: () => window.open(srv.url, '_blank', 'noopener,noreferrer'),
        });
      }
    });

    // 3. Teachers / Personnel
    teachers.forEach((t) => {
      const match =
        !q ||
        t.name?.toLowerCase().includes(q) ||
        t.role?.toLowerCase().includes(q) ||
        t.department?.toLowerCase().includes(q);
      if (match) {
        list.push({
          id: `teacher-${t.id || t.name}`,
          type: 'teacher',
          badge: 'บุคลากร',
          badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
          title: t.name,
          subtitle: [t.role, t.department].filter(Boolean).join(' • '),
          icon: Users,
          action: () => onNavigate?.('/page/personnel'),
        });
      }
    });

    // 4. News Posts
    posts.forEach((post) => {
      const match =
        !q ||
        post.title?.toLowerCase().includes(q) ||
        post.category?.toLowerCase().includes(q) ||
        post.summary?.toLowerCase().includes(q);
      if (match) {
        list.push({
          id: `post-${post.id}`,
          type: 'post',
          badge: post.category || 'ข่าวสาร',
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
          title: post.title,
          subtitle: post.summary || 'คลิกเพื่อเปิดอ่านบทความ',
          icon: FileText,
          action: () => onOpenPost?.(post),
        });
      }
    });

    return q ? list.slice(0, 14) : list.slice(0, 10);
  }, [query, schoolName, posts, eServices, teachers, menuItems, onNavigate, onOpenPost]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        results[selectedIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/55 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-emerald-200/80 overflow-hidden"
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50/60 via-white to-sky-50/50">
          <Search className="w-5 h-5 text-emerald-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาข่าวสาร, ระบบ E-Service, รายชื่อครู หรือหน้าข้อมูล..."
            className="flex-1 bg-transparent text-sm sm:text-base text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-slate-400 hover:text-slate-700 px-2 py-1 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              ล้าง
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
            aria-label="ปิดหน้าต่างค้นหา"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[58vh] overflow-y-auto p-3 space-y-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs sm:text-sm">
              <Sparkles className="w-8 h-8 mx-auto mb-2 text-emerald-400 opacity-70" />
              ไม่พบผลลัพธ์สำหรับ "{query}"
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-2xl flex items-center gap-3.5 transition cursor-pointer ${
                    active ? 'bg-emerald-50/90 border border-emerald-200/80' : 'border border-transparent hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#0F172A] truncate">
                        <HighlightText text={item.title} query={query} />
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${item.badgeClass}`}>
                        {item.badge}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="text-xs text-[#64748B] truncate mt-0.5">
                        <HighlightText text={item.subtitle} query={query} />
                      </p>
                    )}
                  </div>
                  <ArrowRight className={`w-4 h-4 shrink-0 transition ${active ? 'text-emerald-600 translate-x-0.5' : 'text-slate-300'}`} />
                </button>
              );
            })
          )}
        </div>

        {/* Footer Shortcuts Hint */}
        <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span><kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-600 font-semibold">↑↓</kbd> เลือก</span>
            <span><kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-600 font-semibold">Enter</kbd> เปิด</span>
            <span><kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-600 font-semibold">Esc</kbd> ปิด</span>
          </div>
          <span className="font-medium text-emerald-700">Instant Omnisearch</span>
        </div>
      </div>
    </div>
  );
}
