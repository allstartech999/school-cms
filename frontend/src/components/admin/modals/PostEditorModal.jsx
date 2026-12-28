import React, { useState } from 'react';
import { ChevronDown, PanelRightClose, PanelRightOpen, X } from 'lucide-react';
import Modal from '../ui/Modal';
import VisualBlockEditor from '../VisualBlockEditor';
import AdminImagePickerField from '../AdminImagePickerField';

export default function PostEditorModal({
  postModalOpen,
  closePostModalSafely,
  editingPost,
  submittingPost,
  handleSavePost,
  postFormData,
  setPostFormData,
  categories,
  showPostAdvanced,
  setShowPostAdvanced,
  siteSettings,
  token,
  mediaList,
  handleMediaUploadedFromField,
  showNotification,
  editorLinkTargets,
  setPostModalOpen,
  setSchoolDataSection,
  setActiveTab,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <Modal
      open={postModalOpen}
      onClose={closePostModalSafely}
      fullScreen={true}
      bodyClassName="flex-1 flex flex-col min-h-0 overflow-hidden bg-white"
      title={editingPost ? 'แก้ไขข่าวสาร' : 'เขียนข่าวสารใหม่'}
      subtitle={postFormData.category || 'กรอกหัวข้อและเนื้อหาข่าวเพื่อเผยแพร่บนเว็บไซต์'}
      headerActions={
        <>
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            title={sidebarOpen ? 'ซ่อนแถบตั้งค่า' : 'แสดงแถบตั้งค่า'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none ${
              sidebarOpen
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border-transparent'
            }`}
          >
            {sidebarOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">ตั้งค่า</span>
          </button>
          <button
            type="button"
            onClick={closePostModalSafely}
            className="hidden sm:inline-flex px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-sm font-medium transition cursor-pointer focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:outline-none"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            form="admin-post-editor-form"
            disabled={submittingPost}
            className="px-4 sm:px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition shadow-sm cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
          >
            {submittingPost ? 'กำลังบันทึก...' : editingPost ? 'บันทึกการแก้ไข' : 'เผยแพร่ข่าว'}
          </button>
        </>
      }
    >
      <form
        id="admin-post-editor-form"
        onSubmit={handleSavePost}
        className="relative flex flex-1 min-h-0 h-full overflow-hidden text-sm"
      >
        {/* Left: Full-Height WordPress Writing Canvas */}
        <div className="flex-1 min-w-0 overflow-y-auto bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8">
            <label htmlFor="post-editor-title" className="sr-only">
              หัวข้อข่าว
            </label>
            <input
              id="post-editor-title"
              type="text"
              required
              value={postFormData.title}
              onChange={(e) => setPostFormData({ ...postFormData, title: e.target.value })}
              placeholder="เพิ่มหัวข้อข่าวสาร..."
              className="w-full py-2 mb-4 bg-transparent border-0 border-b border-transparent focus:border-neutral-200 text-2xl sm:text-3xl lg:text-4xl font-bold text-neutral-900 placeholder:text-neutral-300 outline-none transition"
            />

            <VisualBlockEditor
              value={postFormData.layout_data || '[]'}
              onChange={(layout_data) => setPostFormData({ ...postFormData, layout_data })}
              siteSettings={siteSettings}
              token={token}
              mediaList={mediaList}
              onMediaUploaded={handleMediaUploadedFromField}
              showNotification={showNotification}
              linkTargets={editorLinkTargets}
              previewTitle={postFormData.title || ''}
              previewKind="post"
              seamless={true}
              onNavigateSchoolData={(targetSection) => {
                setPostModalOpen(false);
                setSchoolDataSection(targetSection || 'profile');
                setActiveTab('school_data', targetSection || 'profile');
              }}
            />
          </div>
        </div>

        {/* Mobile backdrop when sidebar is open */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="ปิดแถบตั้งค่า"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden fixed inset-0 top-16 z-20 bg-black/30 cursor-pointer"
          />
        )}

        {/* Right: Collapsible WordPress Settings Sidebar */}
        {sidebarOpen && (
          <aside className="fixed lg:static right-0 top-16 bottom-0 z-30 w-[310px] sm:w-[340px] lg:w-[320px] xl:w-[360px] shrink-0 bg-neutral-50 border-l border-neutral-200 overflow-y-auto shadow-xl lg:shadow-none">
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 bg-white lg:hidden">
              <span className="font-bold text-neutral-800 text-sm">ตั้งค่าข่าวสาร</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-neutral-200/80">
              {/* Publish Status & Category */}
              <div className="p-4 space-y-3.5">
                <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wide">
                  การเผยแพร่
                </h3>

                <div>
                  <label htmlFor="post-editor-status" className="block font-medium text-neutral-700 mb-1 text-sm">
                    สถานะ
                  </label>
                  <select
                    id="post-editor-status"
                    value={postFormData.status}
                    onChange={(e) => setPostFormData({ ...postFormData, status: e.target.value })}
                    className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer"
                  >
                    <option value="published">เผยแพร่ทันที</option>
                    <option value="draft">บันทึกเป็นฉบับร่าง</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="post-editor-category" className="block font-medium text-neutral-700 mb-1 text-sm">
                    หมวดหมู่
                  </label>
                  <select
                    id="post-editor-category"
                    value={postFormData.category}
                    onChange={(e) => setPostFormData({ ...postFormData, category: e.target.value })}
                    className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id || cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cover Image */}
              <div className="p-4">
                <AdminImagePickerField
                  label="รูปภาพหน้าปกข่าว"
                  value={postFormData.image_url}
                  onChange={(url) => setPostFormData({ ...postFormData, image_url: url })}
                  placeholder="เลือกรูป อัปโหลด หรือวางลิงก์"
                  previewShape="banner"
                  token={token}
                  mediaList={mediaList}
                  onMediaUploaded={handleMediaUploadedFromField}
                  showNotification={showNotification}
                />
              </div>

              {/* Summary */}
              <div className="p-4 space-y-2">
                <label htmlFor="post-editor-summary" className="block text-xs font-bold text-neutral-500 uppercase tracking-wide">
                  สรุปย่อข่าว
                </label>
                <textarea
                  id="post-editor-summary"
                  rows="3"
                  value={postFormData.summary}
                  onChange={(e) => setPostFormData({ ...postFormData, summary: e.target.value })}
                  placeholder="คำโปรยสั้นๆ 1-2 ประโยค แสดงใต้หัวข้อบนหน้าแรก..."
                  className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </div>

              {/* Collapsible Advanced Options */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => setShowPostAdvanced((prev) => !prev)}
                  className="w-full text-sm font-medium text-neutral-600 hover:text-neutral-900 flex items-center justify-between cursor-pointer"
                  aria-expanded={showPostAdvanced}
                >
                  <span>ตัวเลือกเพิ่มเติม</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${showPostAdvanced ? 'rotate-180' : ''}`}
                  />
                </button>

                {showPostAdvanced && (
                  <div className="space-y-3 mt-3 pt-3 border-t border-neutral-200/70">
                    <div>
                      <label htmlFor="post-editor-slug" className="block font-medium text-neutral-700 mb-1 text-sm">
                        ชื่อลิงก์ข่าว (Slug)
                      </label>
                      <input
                        id="post-editor-slug"
                        type="text"
                        value={postFormData.slug}
                        onChange={(e) => setPostFormData({ ...postFormData, slug: e.target.value })}
                        placeholder="เว้นว่างเพื่อสร้างอัตโนมัติ"
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 outline-none font-mono"
                      />
                    </div>

                    <div>
                      <label htmlFor="post-editor-author" className="block font-medium text-neutral-700 mb-1 text-sm">
                        ชื่อผู้เขียน
                      </label>
                      <input
                        id="post-editor-author"
                        type="text"
                        value={postFormData.author}
                        onChange={(e) => setPostFormData({ ...postFormData, author: e.target.value })}
                        placeholder="งานประชาสัมพันธ์"
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </form>
    </Modal>
  );
}
