import React, { useState } from 'react';
import { ChevronDown, PanelRightClose, PanelRightOpen } from 'lucide-react';
import Modal from '../ui/Modal';
import VisualBlockEditor from '../VisualBlockEditor';
import AdminImagePickerField from '../AdminImagePickerField';
import InlineImage from '../inline/InlineImage';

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

  const documentSidebar = (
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
  );

  return (
    <Modal
      open={postModalOpen}
      onClose={closePostModalSafely}
      fullScreen={true}
      bodyClassName="flex-1 flex flex-col min-h-0 overflow-hidden bg-white"
      title={editingPost ? 'แก้ไขข่าวสาร' : 'เขียนข่าวสารใหม่'}
      subtitle={
        <span className="inline-flex items-center gap-2">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              postFormData.status === 'published'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            {postFormData.status === 'published' ? 'เผยแพร่' : 'ฉบับร่าง'}
          </span>
          <span className="truncate">{postFormData.category || 'แก้ไขแบบ Visual บนหน้ากระดาษจริง'}</span>
        </span>
      }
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
        className="flex flex-1 min-h-0 h-full overflow-hidden text-sm"
      >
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
          studioMode={true}
          sidebarOpen={sidebarOpen}
          onSidebarOpenChange={setSidebarOpen}
          documentTabLabel="ข่าวสาร"
          documentSidebar={documentSidebar}
          canvasHeader={({ openMediaPicker }) => (
            <div className="space-y-4 pb-5 border-b border-neutral-100">
              {postFormData.image_url && (
                <div className="relative w-full max-h-[340px] aspect-16/7 rounded-2xl overflow-hidden border border-neutral-200/80 shadow-xs">
                  <InlineImage
                    editable={true}
                    src={postFormData.image_url}
                    alt={postFormData.title || ''}
                    onChange={(url) => setPostFormData({ ...postFormData, image_url: url })}
                    editorContext={{
                      token,
                      mediaList,
                      onMediaUploaded: handleMediaUploadedFromField,
                      showNotification,
                      openMediaPicker,
                    }}
                    className="w-full h-full object-cover"
                    placeholderLabel="คลิกเพื่อเปลี่ยนรูปหน้าปก"
                  />
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2 text-xs text-neutral-500">
                  {postFormData.category && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                      {postFormData.category}
                    </span>
                  )}
                  {postFormData.author && (
                    <span>โดย {postFormData.author}</span>
                  )}
                </div>

                <label htmlFor="post-editor-title" className="sr-only">
                  หัวข้อข่าว
                </label>
                <input
                  id="post-editor-title"
                  type="text"
                  required
                  value={postFormData.title}
                  onChange={(e) => setPostFormData({ ...postFormData, title: e.target.value })}
                  placeholder="คลิกเพื่อเพิ่มหัวข้อข่าวสาร..."
                  className="w-full py-1 bg-transparent border-0 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 placeholder:text-neutral-300 outline-none focus:ring-0"
                />
              </div>
            </div>
          )}
          onNavigateSchoolData={(targetSection) => {
            setPostModalOpen(false);
            setSchoolDataSection(targetSection || 'profile');
            setActiveTab('school_data', targetSection || 'eservices');
          }}
        />
      </form>
    </Modal>
  );
}
