import React from 'react';
import { ChevronDown } from 'lucide-react';
import Modal from '../ui/Modal';
import VisualBlockEditor from '../VisualBlockEditor';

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
  return (
      <Modal
        open={postModalOpen}
        onClose={closePostModalSafely}
        fullScreen={true}
        title={editingPost ? 'แก้ไขข่าวสาร' : 'เขียนข่าวสารใหม่'}
        subtitle="กรอกหัวข้อ รูปหน้าปก และเนื้อหาข่าวเพื่อเผยแพร่บนเว็บไซต์"
        headerActions={
          <>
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
          className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 text-sm"
        >
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-4 sm:p-6 space-y-4">
            <div>
              <label className="block font-semibold text-neutral-800 mb-1.5">หัวข้อข่าว *</label>
              <input
                type="text"
                required
                value={postFormData.title}
                onChange={(e) => setPostFormData({ ...postFormData, title: e.target.value })}
                placeholder="เช่น พิธีมอบเกียรติบัตรนักเรียนดีเด่น ประจำปีการศึกษา 2569"
                className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-neutral-800 mb-1.5">หมวดหมู่</label>
                <select
                  value={postFormData.category}
                  onChange={(e) => setPostFormData({ ...postFormData, category: e.target.value })}
                  className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat.id || cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-neutral-800 mb-1.5">สถานะ</label>
                <select
                  value={postFormData.status}
                  onChange={(e) => setPostFormData({ ...postFormData, status: e.target.value })}
                  className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer"
                >
                  <option value="published">เผยแพร่ทันที</option>
                  <option value="draft">บันทึกเป็นฉบับร่าง</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-neutral-800 mb-1.5">รูปภาพหน้าปก</label>
              <div className="flex gap-2.5">
                <input
                  type="text"
                  value={postFormData.image_url}
                  onChange={(e) => setPostFormData({ ...postFormData, image_url: e.target.value })}
                  placeholder="วางลิงก์รูปภาพ หรือคัดลอกจากคลังสื่อ"
                  className="flex-1 py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
                {postFormData.image_url && (
                  <div className="w-12 h-10 rounded-xl border border-neutral-200 overflow-hidden bg-neutral-100 shrink-0">
                    <img src={postFormData.image_url} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-neutral-800 mb-1.5">สรุปย่อข่าว (แสดงใต้หัวข้อบนหน้าแรก)</label>
              <textarea
                rows="2"
                value={postFormData.summary}
                onChange={(e) => setPostFormData({ ...postFormData, summary: e.target.value })}
                placeholder="คำโปรยสั้นๆ 1-2 ประโยคเพื่อดึงดูดผู้อ่าน..."
                className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>

            {/* Collapsible Advanced Options */}
            <div className="border-t border-neutral-100 pt-3">
              <button
                type="button"
                onClick={() => setShowPostAdvanced((prev) => !prev)}
                className="text-sm font-medium text-neutral-600 hover:text-neutral-900 flex items-center gap-1.5 cursor-pointer"
                aria-expanded={showPostAdvanced}
              >
                <ChevronDown className={`w-4 h-4 transition-transform ${showPostAdvanced ? 'rotate-180' : ''}`} />
                <span>ตัวเลือกเพิ่มเติม (ที่อยู่ลิงก์ข่าว, ชื่อผู้เขียน)</span>
              </button>

              {showPostAdvanced && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3.5 p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1.5">ชื่อลิงก์ข่าว (เว้นว่างไว้เพื่อสร้างอัตโนมัติ)</label>
                    <input
                      type="text"
                      value={postFormData.slug}
                      onChange={(e) => setPostFormData({ ...postFormData, slug: e.target.value })}
                      placeholder="เช่น student-award-2026"
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1.5">ชื่อผู้เขียน</label>
                    <input
                      type="text"
                      value={postFormData.author}
                      onChange={(e) => setPostFormData({ ...postFormData, author: e.target.value })}
                      placeholder="งานประชาสัมพันธ์"
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label className="block font-semibold text-neutral-800 text-sm">
                เนื้อหาข่าวสาร *
              </label>
              <span className="text-xs text-emerald-700 font-medium">
                เพิ่มข้อความ หัวข้อ รูปภาพ และเอกสารได้หลายรูปแบบ
              </span>
            </div>
            <VisualBlockEditor
              value={postFormData.layout_data || '[]'}
              onChange={(layout_data) => setPostFormData({ ...postFormData, layout_data })}
              siteSettings={siteSettings}
              token={token}
              mediaList={mediaList}
              onMediaUploaded={handleMediaUploadedFromField}
              showNotification={showNotification}
              linkTargets={editorLinkTargets}
              onNavigateSchoolData={(targetSection) => {
                setPostModalOpen(false);
                setSchoolDataSection(targetSection || 'profile');
                setActiveTab('school_data', targetSection || 'profile');
              }}
            />
          </div>
        </form>
      </Modal>
  );
}
