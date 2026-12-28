import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  Globe,
  Laptop,
  Search,
  Sparkles,
  Unlink,
  RefreshCw,
} from 'lucide-react';
import InlineText from '../admin/inline/InlineText';
import { InlineItemToolbar, InlineAddButton, moveArrayItem } from '../admin/inline/InlineListControls';

const ACCENT_THEMES = [
  {
    topBar: 'from-emerald-500 to-teal-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
    button: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20',
    link: 'text-emerald-700 hover:text-emerald-800',
    cardHover: 'hover:border-emerald-300',
  },
  {
    topBar: 'from-sky-500 to-indigo-500',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBg: 'bg-sky-50 text-sky-600 border-sky-200/80',
    button: 'bg-sky-600 hover:bg-sky-700 shadow-sky-600/20',
    link: 'text-sky-700 hover:text-sky-800',
    cardHover: 'hover:border-sky-300',
  },
  {
    topBar: 'from-amber-500 to-orange-500',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600 border-amber-200/80',
    button: 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20',
    link: 'text-amber-700 hover:text-amber-800',
    cardHover: 'hover:border-amber-300',
  },
  {
    topBar: 'from-purple-500 to-fuchsia-500',
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    iconBg: 'bg-purple-50 text-purple-600 border-purple-200/80',
    button: 'bg-purple-600 hover:bg-purple-700 shadow-purple-600/20',
    link: 'text-purple-700 hover:text-purple-800',
    cardHover: 'hover:border-purple-300',
  },
  {
    topBar: 'from-rose-500 to-pink-500',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    iconBg: 'bg-rose-50 text-rose-600 border-rose-200/80',
    button: 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20',
    link: 'text-rose-700 hover:text-rose-800',
    cardHover: 'hover:border-rose-300',
  },
  {
    topBar: 'from-teal-500 to-cyan-500',
    badge: 'bg-teal-50 text-teal-700 border-teal-200',
    iconBg: 'bg-teal-50 text-teal-600 border-teal-200/80',
    button: 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20',
    link: 'text-teal-700 hover:text-teal-800',
    cardHover: 'hover:border-teal-300',
  },
];

function sanitizeUrl(url) {
  if (!url) return '#';
  const trimmed = String(url).trim();
  return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(trimmed) ? trimmed : '#';
}

function parseSiteEServices(siteSettings) {
  if (!siteSettings?.e_services_json) return [];
  try {
    const parsed = JSON.parse(siteSettings.e_services_json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function EServicesGridBlock({
  badge = 'ระบบสารสนเทศออนไลน์',
  title = 'ระบบสารสนเทศและบริการอิเล็กทรอนิกส์ (E-Service)',
  subtitle = 'ศูนย์รวมระบบสารสนเทศ การประเมินผลการเรียน และบริการออนไลน์สำหรับนักเรียน ครู ผู้ปกครอง และชุมชน',
  columns = 3,
  showFilter = true,
  showSearch = true,
  showImages = true,
  items = null,
  siteSettings,
  editable = false,
  onPatchProps,
  editorContext,
}) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [brokenImages, setBrokenImages] = useState({});

  const syncedServices = useMemo(() => parseSiteEServices(siteSettings), [siteSettings]);
  const isCustomItems = Array.isArray(items);
  const sourceItems = isCustomItems ? items : syncedServices;

  const categories = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const s of sourceItems) {
      const cat = (s?.category || '').trim();
      if (cat && !seen.has(cat)) {
        seen.add(cat);
        list.push(cat);
      }
    }
    return list;
  }, [sourceItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sourceItems.map((item, originalIndex) => ({ item, originalIndex })).filter(({ item }) => {
      if (activeCategory !== 'all' && (item?.category || '').trim() !== activeCategory) {
        return false;
      }
      if (q) {
        const hay = `${item?.title || ''} ${item?.desc || ''} ${item?.category || ''} ${item?.badge || ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [sourceItems, activeCategory, searchQuery]);

  if (!editable && sourceItems.length === 0) return null;

  const updateItem = (idx, patch) => {
    if (!isCustomItems) return;
    onPatchProps?.({
      items: items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    });
  };

  const handleDetachToCustom = () => {
    const cloned = syncedServices.map((s) => ({
      id: s.id || `srv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: s.title || '',
      category: s.category || '',
      badge: s.badge || 'E-Service',
      desc: s.desc || '',
      url: s.url || '',
      manualUrl: s.manualUrl || '',
      image: s.image || '',
    }));
    onPatchProps?.({ items: cloned });
  };

  const handleResetToSynced = () => {
    onPatchProps?.({ items: null });
    setActiveCategory('all');
  };

  const gridClass =
    {
      2: 'grid-cols-1 md:grid-cols-2',
      3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
      4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    }[Number(columns)] || 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 space-y-2.5">
        {(badge || editable) && (
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full shadow-2xs">
              <Sparkles className="w-3.5 h-3.5" />
              <InlineText
                editable={editable}
                value={badge}
                onChange={(val) => onPatchProps?.({ badge: val })}
                placeholder="ป้ายกำกับหัวข้อ"
              />
            </span>
          </div>
        )}
        {(title || editable) && (
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900">
            <InlineText
              editable={editable}
              value={title}
              onChange={(val) => onPatchProps?.({ title: val })}
              placeholder="หัวข้อระบบสารสนเทศ E-Service..."
            />
          </h2>
        )}
        {(subtitle || editable) && (
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            <InlineText
              editable={editable}
              value={subtitle}
              onChange={(val) => onPatchProps?.({ subtitle: val })}
              placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
              multiline={true}
            />
          </p>
        )}
      </div>

      {/* Editor sync status bar */}
      {editable && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900">
          <div className="flex items-center gap-2 min-w-0">
            {isCustomItems ? (
              <>
                <Unlink className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>กำลังแก้ไขรายการเฉพาะหน้านี้ ({sourceItems.length} ระบบ)</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  ซิงก์อัตโนมัติจากข้อมูลโรงเรียน &gt; ระบบ E-Service ({syncedServices.length} ระบบ)
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isCustomItems ? (
              <button
                type="button"
                onClick={handleResetToSynced}
                className="px-3 py-1 rounded-full bg-white border border-emerald-300 text-emerald-700 font-semibold hover:bg-emerald-50 transition cursor-pointer"
              >
                กลับไปซิงก์อัตโนมัติ
              </button>
            ) : (
              syncedServices.length > 0 && (
                <button
                  type="button"
                  onClick={handleDetachToCustom}
                  className="px-3 py-1 rounded-full bg-white border border-emerald-300 text-emerald-700 font-semibold hover:bg-emerald-50 transition cursor-pointer"
                >
                  คัดลอกมาแก้ไขเฉพาะหน้านี้
                </button>
              )
            )}
            {editorContext?.onNavigateSchoolData && !isCustomItems && (
              <button
                type="button"
                onClick={() => editorContext.onNavigateSchoolData('eservices')}
                className="px-3 py-1 rounded-full bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition inline-flex items-center gap-1 cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                <span>จัดการรายการกลาง</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search & Category Filter */}
      {sourceItems.length > 0 && (showFilter || showSearch) && (
        <div className="mb-7 space-y-3">
          {showSearch && (
            <div className="relative max-w-md mx-auto">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาระบบสารสนเทศ หรือบริการออนไลน์..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-full border border-slate-200 bg-white shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition"
              />
            </div>
          )}
          {showFilter && categories.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition border cursor-pointer ${
                  activeCategory === 'all'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
                }`}
              >
                ทั้งหมด ({sourceItems.length})
              </button>
              {categories.map((cat) => {
                const count = sourceItems.filter((s) => (s?.category || '').trim() === cat).length;
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition border cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {sourceItems.length === 0 ? (
        <div className="py-12 px-6 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
          <Laptop className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">ยังไม่มีรายการระบบสารสนเทศ E-Service</h3>
          <p className="text-xs text-slate-500 mt-1">
            {editable
              ? 'เพิ่มรายการได้ที่เมนู "ข้อมูลโรงเรียน > ระบบ E-Service" หรือกดปุ่มด้านล่างเพื่อเพิ่มเฉพาะหน้านี้'
              : 'ผู้ดูแลระบบสามารถเพิ่มรายการได้จากระบบหลังบ้าน'}
          </p>
          {editable && (
            <div className="mt-4 flex justify-center">
              <InlineAddButton
                label="เพิ่มระบบบริการ"
                onClick={() =>
                  onPatchProps?.({
                    items: [
                      {
                        id: `srv-${Date.now()}`,
                        title: 'ระบบบริการออนไลน์ใหม่',
                        category: 'ทั่วไป',
                        badge: 'E-Service',
                        desc: 'คำอธิบายระบบบริการออนไลน์',
                        url: '',
                        manualUrl: '',
                        image: '',
                      },
                    ],
                  })
                }
              />
            </div>
          )}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-12 px-6 text-center bg-slate-50 rounded-3xl border border-slate-200/80">
          <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">ไม่พบระบบบริการที่ตรงกับคำค้นหา</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('all');
            }}
            className="mt-3 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className={`grid ${gridClass} gap-5 sm:gap-6`}>
          {filteredItems.map(({ item, originalIndex }) => {
            const theme = ACCENT_THEMES[originalIndex % ACCENT_THEMES.length];
            const href = sanitizeUrl(item?.url);
            const manualHref = item?.manualUrl ? sanitizeUrl(item.manualUrl) : '';
            const hasImage = Boolean(showImages && item?.image && !brokenImages[originalIndex]);

            return (
              <div
                key={item?.id || originalIndex}
                className={`group/item relative bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-xl transition duration-300 overflow-hidden flex flex-col justify-between ${theme.cardHover}`}
              >
                {editable && isCustomItems && (
                  <div className="absolute top-3 right-3 z-10">
                    <InlineItemToolbar
                      index={originalIndex}
                      total={items.length}
                      onMoveUp={(i) => onPatchProps?.({ items: moveArrayItem(items, i, -1) })}
                      onMoveDown={(i) => onPatchProps?.({ items: moveArrayItem(items, i, 1) })}
                      onDelete={(i) => onPatchProps?.({ items: items.filter((_, j) => j !== i) })}
                    />
                  </div>
                )}

                <div className={`h-1.5 w-full bg-gradient-to-r ${theme.topBar}`} />

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Top row: Image/Icon + Badge & Category */}
                    <div className="flex items-start gap-3.5 mb-4">
                      {hasImage ? (
                        <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-50 shrink-0 shadow-2xs">
                          <img
                            src={item.image}
                            alt={item.title || 'E-Service'}
                            loading="lazy"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [originalIndex]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${theme.iconBg}`}
                        >
                          <Globe className="w-6 h-6" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(item?.badge || (editable && isCustomItems)) && (
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border inline-block ${theme.badge}`}
                            >
                              <InlineText
                                editable={editable && isCustomItems}
                                value={item?.badge || ''}
                                onChange={(val) => updateItem(originalIndex, { badge: val })}
                                placeholder="ป้ายกำกับ"
                              />
                            </span>
                          )}
                        </div>
                        {(item?.category || (editable && isCustomItems)) && (
                          <div className="text-xs text-slate-500 font-medium truncate">
                            <InlineText
                              editable={editable && isCustomItems}
                              value={item?.category || ''}
                              onChange={(val) => updateItem(originalIndex, { category: val })}
                              placeholder="หมวดหมู่"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Title & Description */}
                    <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-snug">
                      <InlineText
                        editable={editable && isCustomItems}
                        value={item?.title || ''}
                        onChange={(val) => updateItem(originalIndex, { title: val })}
                        placeholder="ชื่อระบบบริการ"
                      />
                    </h3>
                    {(item?.desc || (editable && isCustomItems)) && (
                      <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed line-clamp-3">
                        <InlineText
                          editable={editable && isCustomItems}
                          value={item?.desc || ''}
                          onChange={(val) => updateItem(originalIndex, { desc: val })}
                          placeholder="คำอธิบายสั้นๆ ของระบบ..."
                          multiline={true}
                        />
                      </p>
                    )}
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                    {href !== '#' || editable ? (
                      <a
                        href={href}
                        target={href !== '#' && !editable ? '_blank' : undefined}
                        rel={href !== '#' && !editable ? 'noopener noreferrer' : undefined}
                        onClick={editable || href === '#' ? (e) => e.preventDefault() : undefined}
                        className={`px-4 py-2 text-white rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 shadow-sm cursor-pointer ${
                          href === '#' ? 'opacity-60' : ''
                        } ${theme.button}`}
                      >
                        <span>เข้าสู่ระบบ</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : null}

                    {manualHref && manualHref !== '#' ? (
                      <a
                        href={manualHref}
                        target={!editable ? '_blank' : undefined}
                        rel={!editable ? 'noopener noreferrer' : undefined}
                        onClick={editable ? (e) => e.preventDefault() : undefined}
                        className={`text-xs font-semibold hover:underline inline-flex items-center gap-1 ${theme.link}`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>คู่มือการใช้งาน</span>
                      </a>
                    ) : editable && isCustomItems ? (
                      <span className="text-[11px] text-slate-400 italic">ไม่มีลิงก์คู่มือ</span>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editable && isCustomItems && sourceItems.length > 0 && (
        <div className="mt-6 flex justify-center">
          <InlineAddButton
            label="เพิ่มระบบบริการ"
            onClick={() =>
              onPatchProps?.({
                items: [
                  ...items,
                  {
                    id: `srv-${Date.now()}`,
                    title: 'ระบบบริการใหม่',
                    category: 'ทั่วไป',
                    badge: 'E-Service',
                    desc: 'คำอธิบายระบบบริการออนไลน์',
                    url: '',
                    manualUrl: '',
                    image: '',
                  },
                ],
              })
            }
          />
        </div>
      )}
    </section>
  );
}
