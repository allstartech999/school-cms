import React, { useState, useMemo } from 'react';
import { Edit, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { AdminTableSkeleton } from '../../skeleton';

export default function PagesTab({
  loading,
  pages,
  getMenuParentLabel,
  onCreatePage,
  onEditPage,
  onDeletePage,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | published | draft
  const [menuFilter, setMenuFilter] = useState('all'); // all | menu | hidden

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((page) => {
      if (statusFilter === 'published' && page.status !== 'published') return false;
      if (statusFilter === 'draft' && page.status === 'published') return false;
      if (menuFilter === 'menu' && !page.show_in_menu) return false;
      if (menuFilter === 'hidden' && page.show_in_menu) return false;
      if (!q) return true;
      return (
        (page.title || '').toLowerCase().includes(q) ||
        (page.slug || '').toLowerCase().includes(q)
      );
    });
  }, [pages, search, statusFilter, menuFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-neutral-200/80 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อหน้าเพจ หรือที่อยู่หน้าเว็บ..."
                className="w-full pl-9 pr-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="กรองตามสถานะ"
              className="px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 text-sm text-neutral-700 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer shrink-0"
            >
              <option value="all">ทุกสถานะ</option>
              <option value="published">เผยแพร่แล้ว</option>
              <option value="draft">ฉบับร่าง</option>
            </select>

            <select
              value={menuFilter}
              onChange={(e) => setMenuFilter(e.target.value)}
              aria-label="กรองตามการแสดงในเมนู"
              className="px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 text-sm text-neutral-700 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer shrink-0"
            >
              <option value="all">ทุกการแสดงผลเมนู</option>
              <option value="menu">แสดงในเมนูด้านบน</option>
              <option value="hidden">ซ่อนจากเมนู</option>
            </select>
          </div>

          <button
            onClick={onCreatePage}
            className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
          >
            <Plus className="w-4 h-4" />
            <span>สร้างหน้าเพจใหม่</span>
          </button>
        </div>

        {(search || statusFilter !== 'all' || menuFilter !== 'all') && (
          <div className="flex items-center justify-between text-xs text-neutral-500 pt-1 border-t border-neutral-100">
            <span>
              พบ {filteredPages.length} จาก {pages.length} หน้า
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setMenuFilter('all');
              }}
              className="text-emerald-700 hover:underline font-medium cursor-pointer"
            >
              ล้างตัวกรอง
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <AdminTableSkeleton rows={5} columns={6} hasThumbnail={false} />
      ) : (
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
          {/* Desktop / Tablet Table View */}
          <div className="overflow-x-auto hidden md:block">
            <table className="w-full text-left text-sm min-w-[600px]">
              <thead className="bg-neutral-50 border-b border-neutral-200/80 text-neutral-600 font-medium text-xs">
                <tr>
                  <th className="py-3 px-4">ชื่อหน้าเพจ</th>
                  <th className="py-3 px-4">ที่อยู่หน้าเว็บ</th>
                  <th className="py-3 px-4">แสดงในเมนู</th>
                  <th className="py-3 px-4">สถานะ</th>
                  <th className="py-3 px-4">อัปเดตล่าสุด</th>
                  <th className="py-3 px-4 text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredPages.map((page) => (
                  <tr key={page.id} className="hover:bg-neutral-50/80 transition">
                    <td className="py-3 px-4 font-semibold text-neutral-900">{page.title}</td>
                    <td className="py-3 px-4 font-mono text-xs text-emerald-700">
                      /pages/{page.slug}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            page.show_in_menu
                              ? page.menu_parent
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
                          }`}
                        >
                          {page.show_in_menu
                            ? page.menu_parent
                              ? `เมนูย่อย: ${getMenuParentLabel(page.menu_parent)}`
                              : 'บนบาร์'
                            : 'ซ่อน'}
                        </span>
                        {page.show_in_bottom_nav && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            ลัดล่าง
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          page.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
                        }`}
                      >
                        {page.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-neutral-500 text-xs">
                      {page.updated_at ? new Date(page.updated_at).toLocaleDateString('th-TH') : '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={`/pages/${page.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
                          title="เปิดดูหน้าเพจ"
                          aria-label={`เปิดดู ${page.title}`}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => onEditPage(page)}
                          className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition cursor-pointer"
                          title="แก้ไขหน้าเพจ"
                          aria-label={`แก้ไข ${page.title}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeletePage(page.id, page.title)}
                          className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition cursor-pointer"
                          title="ลบหน้าเพจ"
                          aria-label={`ลบ ${page.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredPages.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-sm text-neutral-400">
                      {pages.length === 0 ? 'ยังไม่มีหน้าเพจในระบบ' : 'ไม่พบหน้าเพจที่ค้นหา'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View for Pages */}
          <div className="divide-y divide-neutral-100 md:hidden">
            {filteredPages.map((page) => (
              <div key={page.id} className="p-3.5 hover:bg-neutral-50/80 transition space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-bold text-neutral-900 text-sm">{page.title}</h4>
                    <div className="font-mono text-xs text-emerald-700 mt-0.5 truncate">
                      /pages/{page.slug}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        page.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
                      }`}
                    >
                      {page.status === 'published' ? 'เผยแพร่' : 'ร่าง'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        page.show_in_menu
                          ? page.menu_parent
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
                      }`}
                    >
                      {page.show_in_menu
                        ? page.menu_parent
                          ? `เมนูย่อย: ${getMenuParentLabel(page.menu_parent)}`
                          : 'บนบาร์'
                        : 'ซ่อน'}
                    </span>
                    {page.show_in_bottom_nav && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ลัดล่าง
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-neutral-100 text-xs text-neutral-500">
                  <span>อัปเดต: {page.updated_at ? new Date(page.updated_at).toLocaleDateString('th-TH') : '-'}</span>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`/pages/${page.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
                      title="เปิดดูหน้าเพจ"
                      aria-label={`เปิดดู ${page.title}`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => onEditPage(page)}
                      className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition cursor-pointer"
                      title="แก้ไขหน้าเพจ"
                      aria-label={`แก้ไข ${page.title}`}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeletePage(page.id, page.title)}
                      className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition cursor-pointer"
                      title="ลบหน้าเพจ"
                      aria-label={`ลบ ${page.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredPages.length === 0 && (
              <div className="py-10 text-center text-sm text-neutral-400">
                {pages.length === 0 ? 'ยังไม่มีหน้าเพจในระบบ' : 'ไม่พบหน้าเพจที่ค้นหา'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
