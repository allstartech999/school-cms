import React from 'react';
import {
  Edit,
  Eye,
  FileText,
  Files,
  Layers,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { AdminStatCardSkeleton, AdminTableSkeleton } from '../../skeleton';

export default function OverviewTab({
  loading,
  isAdmin,
  stats,
  posts,
  pages,
  mediaList,
  updateInfo,
  dismissUpdateBanner,
  setDismissUpdateBanner,
  publishedPostsCount,
  draftPostsCount,
  publishedPagesCount,
  draftPagesCount,
  latestPostDateText,
  navigateTo,
  setActiveTab,
  onCreatePost,
  onEditPost,
  onCreatePage,
  onEditPage,
}) {
  return (
    <div className="space-y-4 sm:space-y-6">
      {updateInfo?.has_update && !dismissUpdateBanner && isAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 shadow-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <p className="font-bold">
                มีเวอร์ชันใหม่ {updateInfo.latest_version} พร้อมให้อัปเดต (ปัจจุบัน {updateInfo.current_version})
              </p>
              <p className="text-xs text-amber-800/90">
                {updateInfo.can_self_update
                  ? 'สามารถกดอัปเดตได้จากเมนูอัปเดตระบบ ระบบจะสำรองข้อมูลให้อัตโนมัติก่อนอัปเดต'
                  : 'เปิดเมนูอัปเดตระบบเพื่อดูรายละเอียดการเปลี่ยนแปลงและวิธีอัปเดต'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('settings', 'update')}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
            >
              ไปหน้าอัปเดต
            </button>
            <button
              type="button"
              onClick={() => setDismissUpdateBanner(true)}
              className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-100 cursor-pointer"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 4 Stat Cards */}
      {loading ? (
        <AdminStatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => navigateTo('posts')}
            className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-neutral-500 group-hover:text-emerald-700 transition truncate">ข่าวสารทั้งหมด</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900">{stats?.total_posts ?? posts.length}</span>
              <span className="text-xs text-neutral-500">บทความ</span>
            </div>
            <div className="mt-2 sm:mt-3 text-xs text-neutral-600 font-medium truncate">
              เผยแพร่ {publishedPostsCount} · ร่าง {draftPostsCount}
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('pages')}
            className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs hover:shadow-md hover:border-blue-300 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-neutral-500 group-hover:text-blue-700 transition truncate">หน้าเพจทั้งหมด</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Files className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900">{stats?.total_pages ?? pages.length}</span>
              <span className="text-xs text-neutral-500">หน้า</span>
            </div>
            <div className="mt-2 sm:mt-3 text-xs text-neutral-600 font-medium truncate">
              เผยแพร่ {publishedPagesCount} · ร่าง {draftPagesCount}
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('media')}
            className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs hover:shadow-md hover:border-neutral-400 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:outline-none group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-neutral-500 group-hover:text-neutral-900 transition truncate">คลังสื่อทั้งหมด</span>
              <div className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-600 flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900">{mediaList.length}</span>
              <span className="text-xs text-neutral-500">ไฟล์</span>
            </div>
            <div className="mt-2 sm:mt-3 text-xs text-neutral-600 font-medium truncate">
              ข่าวล่าสุด: {latestPostDateText}
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('posts')}
            className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs hover:shadow-md hover:border-amber-300 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-neutral-500 group-hover:text-amber-700 transition truncate">ยอดเปิดอ่านรวม</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900">{stats?.total_views ?? 0}</span>
              <span className="text-xs text-neutral-500">ครั้ง</span>
            </div>
            <div className="mt-2 sm:mt-3 text-xs text-amber-700 font-medium truncate">
              สถิติการเข้าชมจริง
            </div>
          </button>
        </div>
      )}

      {/* Quick Actions & Recent Content */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
          <div>
            <h3 className="text-base font-bold text-neutral-900">เริ่มต้นจัดการเว็บไซต์</h3>
            <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">เลือกงานที่ใช้งานบ่อยได้ทันที</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCreatePost}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 transition shadow-sm cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
            >
              <Plus className="w-4 h-4" />
              <span>เขียนข่าวใหม่</span>
            </button>
            <button
              type="button"
              onClick={onCreatePage}
              className="px-3.5 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-sm font-medium flex items-center gap-1.5 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:outline-none"
            >
              <Layers className="w-4 h-4 text-neutral-600" />
              <span>สร้างหน้าเพจ</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('media')}
              className="px-3.5 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-sm font-medium flex items-center gap-1.5 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:outline-none"
            >
              <Upload className="w-4 h-4 text-neutral-600" />
              <span>อัปโหลดรูป</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-5">
          {/* Recent Posts List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-neutral-800">ข่าวสารล่าสุด</h4>
              <button
                onClick={() => setActiveTab('posts')}
                className="text-xs sm:text-sm text-emerald-700 hover:text-emerald-800 font-medium cursor-pointer"
              >
                ดูทั้งหมด →
              </button>
            </div>

            <div className="space-y-2">
              {loading ? (
                <AdminTableSkeleton rows={4} compact={true} />
              ) : (
                <>
                  {posts.slice(0, 5).map((post) => (
                    <div
                      key={post.id}
                      className="p-3 rounded-xl bg-neutral-50 hover:bg-neutral-100/80 transition flex items-center justify-between gap-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            post.status === 'published' ? 'bg-emerald-500' : 'bg-neutral-400'
                          }`}
                          title={post.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                        />
                        <span className="font-medium text-neutral-900 truncate">{post.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-neutral-500 hidden sm:inline">
                          {post.created_at ? new Date(post.created_at).toLocaleDateString('th-TH') : ''}
                        </span>
                        <button
                          onClick={() => onEditPost(post)}
                          className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-white cursor-pointer"
                          title="แก้ไข"
                          aria-label={`แก้ไข ${post.title}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {posts.length === 0 && (
                    <div className="text-center py-8 text-sm text-neutral-400">ยังไม่มีข่าวสารในระบบ</div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Recent Pages List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-neutral-800">หน้าเพจล่าสุด</h4>
              <button
                onClick={() => setActiveTab('pages')}
                className="text-xs sm:text-sm text-emerald-700 hover:text-emerald-800 font-medium cursor-pointer"
              >
                ดูทั้งหมด →
              </button>
            </div>

            <div className="space-y-2">
              {loading ? (
                <AdminTableSkeleton rows={4} compact={true} hasThumbnail={false} />
              ) : (
                <>
                  {pages.slice(0, 5).map((page) => (
                    <div
                      key={page.id}
                      className="p-3 rounded-xl bg-neutral-50 hover:bg-neutral-100/80 transition flex items-center justify-between gap-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            page.status === 'published' ? 'bg-emerald-500' : 'bg-neutral-400'
                          }`}
                          title={page.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                        />
                        <span className="font-medium text-neutral-900 truncate">{page.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-neutral-500 hidden sm:inline">
                          {page.updated_at ? new Date(page.updated_at).toLocaleDateString('th-TH') : ''}
                        </span>
                        <button
                          onClick={() => onEditPage(page)}
                          className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-white cursor-pointer"
                          title="แก้ไข"
                          aria-label={`แก้ไข ${page.title}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {pages.length === 0 && (
                    <div className="text-center py-8 text-sm text-neutral-400">ยังไม่มีหน้าเพจในระบบ</div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
