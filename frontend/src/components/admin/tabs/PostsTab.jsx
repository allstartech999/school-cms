import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { AdminTableSkeleton } from '../../skeleton';

function PostThumbnail({ src, className = 'w-14 h-10 rounded-lg', iconClassName = 'w-4 h-4' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src && failedSrc !== src);

  return (
    <div
      className={`${className} bg-neutral-100 overflow-hidden border border-neutral-200/80 flex items-center justify-center shrink-0`}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="w-full h-full object-cover"
        />
      ) : (
        <ImageIcon className={`${iconClassName} text-neutral-400`} />
      )}
    </div>
  );
}

export default function PostsTab({
  loading,
  categories,
  postSearch,
  setPostSearch,
  postCategoryFilter,
  setPostCategoryFilter,
  postStatusFilter,
  setPostStatusFilter,
  postSortBy,
  setPostSortBy,
  selectedPostIds,
  setSelectedPostIds,
  bulkPostLoading,
  filteredPosts,
  paginatedAdminPosts,
  adminPostPage,
  setAdminPostPage,
  adminPostsPerPage,
  totalAdminPostPages,
  toggleSelectPost,
  toggleSelectAllVisiblePosts,
  handleBulkPostStatus,
  handleBulkDeletePosts,
  handleOpenCreatePost,
  handleOpenEditPost,
  handleDeletePost,
  setCategoryModalOpen,
}) {
  return (
          <div className="space-y-4">
            {/* Header Toolbar */}
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-neutral-200/80 shadow-xs flex flex-col gap-3">
              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-neutral-400" />
                    <input
                      type="text"
                      value={postSearch}
                      onChange={(e) => setPostSearch(e.target.value)}
                      placeholder="ค้นหาชื่อข่าวสาร หรือคำโปรย..."
                      className="w-full pl-9 pr-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    />
                  </div>

                  <select
                    value={postCategoryFilter}
                    onChange={(e) => setPostCategoryFilter(e.target.value)}
                    aria-label="กรองตามหมวดหมู่"
                    className="px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 text-sm text-neutral-700 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer shrink-0"
                  >
                    <option value="ทั้งหมด">ทุกหมวดหมู่</option>
                    {categories.map((cat) => (
                      <option key={cat.id || cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={postStatusFilter}
                    onChange={(e) => setPostStatusFilter(e.target.value)}
                    aria-label="กรองตามสถานะ"
                    className="px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 text-sm text-neutral-700 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer shrink-0"
                  >
                    <option value="all">ทุกสถานะ</option>
                    <option value="published">เผยแพร่แล้ว</option>
                    <option value="draft">ฉบับร่าง</option>
                  </select>

                  <select
                    value={postSortBy}
                    onChange={(e) => setPostSortBy(e.target.value)}
                    aria-label="เรียงลำดับข่าว"
                    className="px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 text-sm text-neutral-700 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer shrink-0"
                  >
                    <option value="newest">ล่าสุดก่อน</option>
                    <option value="oldest">เก่าสุดก่อน</option>
                    <option value="views">ยอดเปิดอ่านมากสุด</option>
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCategoryModalOpen(true)}
                    className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:outline-none"
                    title="จัดการหมวดหมู่ข่าวสาร"
                  >
                    <Tag className="w-4 h-4 text-neutral-500" />
                    <span>จัดการหมวดหมู่</span>
                  </button>

                  <button
                    onClick={handleOpenCreatePost}
                    className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
                  >
                    <Plus className="w-4 h-4" />
                    <span>เขียนข่าวใหม่</span>
                  </button>
                </div>
              </div>

              {selectedPostIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 px-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm">
                  <span className="font-semibold text-emerald-900">
                    เลือกอยู่ {selectedPostIds.length} รายการ
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={bulkPostLoading}
                      onClick={() => handleBulkPostStatus('published')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-medium transition cursor-pointer disabled:opacity-50"
                    >
                      เผยแพร่ที่เลือก
                    </button>
                    <button
                      type="button"
                      disabled={bulkPostLoading}
                      onClick={() => handleBulkPostStatus('draft')}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-100 border border-neutral-300 text-neutral-700 text-xs sm:text-sm font-medium transition cursor-pointer disabled:opacity-50"
                    >
                      เปลี่ยนเป็นฉบับร่าง
                    </button>
                    <button
                      type="button"
                      disabled={bulkPostLoading}
                      onClick={handleBulkDeletePosts}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-medium transition cursor-pointer disabled:opacity-50"
                    >
                      ลบที่เลือก
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPostIds([])}
                      className="px-2 py-1.5 text-xs sm:text-sm text-neutral-600 hover:text-neutral-900 cursor-pointer"
                    >
                      ยกเลิกการเลือก
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Posts Table / Card List */}
            {loading ? (
              <AdminTableSkeleton rows={6} columns={7} />
            ) : (
              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
              {/* Desktop / Tablet Table View */}
              <div className="overflow-x-auto hidden md:block">
                <table className="w-full text-left text-sm min-w-[820px]">
                  <thead className="bg-neutral-50 border-b border-neutral-200/80 text-neutral-600 font-medium text-xs">
                    <tr>
                      <th className="py-3 pl-4 pr-2 w-10">
                        <input
                          type="checkbox"
                          aria-label="เลือกข่าวทั้งหมดในหน้านี้"
                          checked={
                            paginatedAdminPosts.length > 0 &&
                            paginatedAdminPosts.every((p) => selectedPostIds.includes(p.id))
                          }
                          onChange={toggleSelectAllVisiblePosts}
                          className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-2 w-16 whitespace-nowrap">รูปภาพ</th>
                      <th className="py-3 px-3 whitespace-nowrap">หัวข้อข่าว</th>
                      <th className="py-3 px-3 w-px whitespace-nowrap">หมวดหมู่</th>
                      <th className="py-3 px-3 w-px whitespace-nowrap">วันที่ / ผู้เขียน</th>
                      <th className="py-3 px-3 w-px whitespace-nowrap">สถานะ</th>
                      <th className="py-3 px-3 w-px whitespace-nowrap text-right">ยอดวิว</th>
                      <th className="py-3 pl-3 pr-4 w-px whitespace-nowrap text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {paginatedAdminPosts.map((post) => (
                      <tr
                        key={post.id}
                        className={`hover:bg-neutral-50/80 transition ${
                          selectedPostIds.includes(post.id) ? 'bg-emerald-50/40' : ''
                        }`}
                      >
                        <td className="py-3 pl-4 pr-2 w-10 align-middle">
                          <input
                            type="checkbox"
                            aria-label={`เลือกข่าว ${post.title}`}
                            checked={selectedPostIds.includes(post.id)}
                            onChange={() => toggleSelectPost(post.id)}
                            className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-2 w-16 align-middle">
                          <PostThumbnail
                            src={post.image_url}
                            className="w-14 h-10 rounded-lg"
                            iconClassName="w-4 h-4"
                          />
                        </td>
                        <td className="py-3 px-3 max-w-0 w-full min-w-[240px] align-middle">
                          <div className="font-semibold text-neutral-900 truncate" title={post.title}>
                            {post.title}
                          </div>
                          <div
                            className="text-xs text-neutral-400 truncate mt-0.5"
                            title={post.summary || post.slug}
                          >
                            {post.summary || post.slug}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap align-middle">
                          <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-700 text-xs font-semibold">
                            {post.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap align-middle text-neutral-500 text-xs">
                          <div className="tabular-nums">
                            {post.created_at ? new Date(post.created_at).toLocaleDateString('th-TH') : '-'}
                          </div>
                          <div className="text-[11px] text-neutral-400 mt-0.5">
                            {post.created_by_agent ? (
                              <span className="text-purple-600 font-medium inline-flex items-center gap-1 whitespace-nowrap">
                                <Sparkles className="w-3 h-3 shrink-0" />
                                <span>{post.agent_name || 'AI Agent'}</span>
                              </span>
                            ) : (
                              <span className="whitespace-nowrap">{post.author || 'แอดมิน'}</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap align-middle">
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              post.status === 'published'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                post.status === 'published' ? 'bg-emerald-500' : 'bg-neutral-400'
                              }`}
                            />
                            {post.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap align-middle text-right text-neutral-600 font-mono text-xs tabular-nums">
                          {Number(post.views || 0).toLocaleString('th-TH')}
                        </td>
                        <td className="py-3 pl-3 pr-4 whitespace-nowrap align-middle text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <a
                              href={`/posts/${post.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
                              title="เปิดดูหน้าข่าว"
                              aria-label={`เปิดดูข่าว ${post.title}`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button
                              onClick={() => handleOpenEditPost(post)}
                              className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition cursor-pointer"
                              title="แก้ไขข่าว"
                              aria-label={`แก้ไขข่าว ${post.title}`}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeletePost(post.id, post.title)}
                              className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition cursor-pointer"
                              title="ลบข่าว"
                              aria-label={`ลบข่าว ${post.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredPosts.length === 0 && (
                      <tr>
                        <td colSpan="8" className="py-12 text-center text-sm text-neutral-400">
                          ไม่พบข่าวสารที่ค้นหา
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List View */}
              <div className="divide-y divide-neutral-100 md:hidden">
                {paginatedAdminPosts.map((post) => (
                  <div
                    key={post.id}
                    className={`p-3.5 hover:bg-neutral-50/80 transition space-y-2.5 ${
                      selectedPostIds.includes(post.id) ? 'bg-emerald-50/40' : ''
                    }`}
                  >
                    <div className="flex gap-3">
                      <input
                        type="checkbox"
                        aria-label={`เลือกข่าว ${post.title}`}
                        checked={selectedPostIds.includes(post.id)}
                        onChange={() => toggleSelectPost(post.id)}
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 mt-1 shrink-0 cursor-pointer"
                      />
                      <PostThumbnail
                        src={post.image_url}
                        className="w-14 h-14 rounded-xl"
                        iconClassName="w-5 h-5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-700 text-xs font-semibold">
                            {post.category}
                          </span>
                          <span
                            className={`inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-xs font-semibold border ${
                              post.status === 'published'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                            }`}
                          >
                            {post.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                          </span>
                          {post.created_by_agent && (
                            <span className="px-1.5 py-0.5 rounded text-xs bg-purple-100 text-purple-700 font-medium flex items-center gap-0.5">
                              <Sparkles className="w-2.5 h-2.5" /> AI
                            </span>
                          )}
                        </div>
                        <h4 className="font-semibold text-neutral-900 text-xs line-clamp-2 leading-snug">
                          {post.title}
                        </h4>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-neutral-100 text-[11px] text-neutral-500">
                      <div className="flex items-center gap-2">
                        <span>{post.created_at ? new Date(post.created_at).toLocaleDateString('th-TH') : '-'}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3 text-neutral-400" />
                          <span className="font-mono">{post.views || 0}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <a
                          href={`/posts/${post.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
                          title="เปิดดูหน้าข่าว"
                          aria-label={`เปิดดูข่าว ${post.title}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          onClick={() => handleOpenEditPost(post)}
                          className="px-2.5 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-medium text-xs flex items-center gap-1 transition cursor-pointer"
                        >
                          <Edit className="w-3 h-3" />
                          <span>แก้ไข</span>
                        </button>
                        <button
                          onClick={() => handleDeletePost(post.id, post.title)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-medium text-xs flex items-center gap-1 transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>ลบ</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredPosts.length === 0 && (
                  <div className="py-10 text-center text-xs text-neutral-400">
                    ไม่พบข่าวสารที่ค้นหา
                  </div>
                )}
              </div>

              {/* Admin Posts Pagination Bar */}
              {totalAdminPostPages > 1 && (
                <div className="p-4 border-t border-neutral-200/80 bg-neutral-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <div className="text-neutral-500">
                    แสดง <span className="font-semibold text-neutral-800">{(adminPostPage - 1) * adminPostsPerPage + 1}</span> ถึง{' '}
                    <span className="font-semibold text-neutral-800">{Math.min(adminPostPage * adminPostsPerPage, filteredPosts.length)}</span> จาก{' '}
                    <span className="font-semibold text-neutral-800">{filteredPosts.length}</span> ข่าว
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setAdminPostPage(p => Math.max(1, p - 1))}
                      disabled={adminPostPage === 1}
                      className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 text-neutral-700 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>ก่อนหน้า</span>
                    </button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalAdminPostPages }, (_, i) => i + 1).map((pg) => {
                        if (
                          totalAdminPostPages > 7 &&
                          pg !== 1 &&
                          pg !== totalAdminPostPages &&
                          Math.abs(pg - adminPostPage) > 1
                        ) {
                          if (pg === 2 || pg === totalAdminPostPages - 1) {
                            return <span key={pg} className="px-1 text-neutral-400">...</span>;
                          }
                          return null;
                        }
                        return (
                          <button
                            key={pg}
                            onClick={() => setAdminPostPage(pg)}
                            className={`w-7 h-7 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center ${
                              adminPostPage === pg
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-white hover:bg-neutral-100 text-neutral-600 border border-neutral-200'
                            }`}
                          >
                            {pg}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      onClick={() => setAdminPostPage(p => Math.min(totalAdminPostPages, p + 1))}
                      disabled={adminPostPage === totalAdminPostPages}
                      className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 text-neutral-700 cursor-pointer"
                    >
                      <span>ถัดไป</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
  );
}
