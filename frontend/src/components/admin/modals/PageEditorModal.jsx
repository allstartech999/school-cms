import React, { useState } from 'react';
import {
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import Modal from '../ui/Modal';
import VisualBlockEditor from '../VisualBlockEditor';

export default function PageEditorModal({
  pageModalOpen,
  closePageModalSafely,
  editingPage,
  submittingPage,
  handleSavePage,
  pageFormData,
  setPageFormData,
  siteSettings,
  token,
  mediaList,
  handleMediaUploadedFromField,
  showNotification,
  editorLinkTargets,
  setPageModalOpen,
  setSchoolDataSection,
  setActiveTab,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const documentSidebar = (
    <div className="divide-y divide-neutral-200/80">
      {/* Publish Status & URL */}
      <div className="p-4 space-y-3.5">
        <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wide">
          การเผยแพร่
        </h3>

        <div>
          <label htmlFor="page-editor-status" className="block font-medium text-neutral-700 mb-1 text-sm">
            สถานะ
          </label>
          <select
            id="page-editor-status"
            value={pageFormData.status}
            onChange={(e) => setPageFormData({ ...pageFormData, status: e.target.value })}
            className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer"
          >
            <option value="published">เผยแพร่ทันที</option>
            <option value="draft">บันทึกเป็นฉบับร่าง</option>
          </select>
        </div>

        <div>
          <label htmlFor="page-editor-slug" className="block font-medium text-neutral-700 mb-1 text-sm">
            ที่อยู่หน้าเว็บ *
          </label>
          <input
            id="page-editor-slug"
            type="text"
            required
            value={pageFormData.slug}
            onChange={(e) => setPageFormData({ ...pageFormData, slug: e.target.value })}
            placeholder="เช่น school-history"
            className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none font-mono"
          />
          <p className="text-xs text-neutral-400 mt-1 truncate">
            /pages/{pageFormData.slug || '...'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <Modal
      open={pageModalOpen}
      onClose={closePageModalSafely}
      fullScreen={true}
      bodyClassName="flex-1 flex flex-col min-h-0 overflow-hidden bg-white"
      title={editingPage ? 'แก้ไขหน้าเพจ' : 'สร้างหน้าเพจใหม่'}
      subtitle={
        <span className="inline-flex items-center gap-2">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              pageFormData.status === 'published'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            {pageFormData.status === 'published' ? 'เผยแพร่' : 'ฉบับร่าง'}
          </span>
          <span className="truncate font-mono">
            {pageFormData.slug ? `/pages/${pageFormData.slug}` : 'แก้ไขแบบ Visual บนหน้าเว็บจริง'}
          </span>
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
            onClick={closePageModalSafely}
            className="hidden sm:inline-flex px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-sm font-medium transition cursor-pointer focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:outline-none"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            form="admin-page-editor-form"
            disabled={submittingPage}
            className="px-4 sm:px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition shadow-sm cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
          >
            {submittingPage ? 'กำลังบันทึก...' : editingPage ? 'บันทึกการแก้ไข' : 'สร้างหน้าเพจ'}
          </button>
        </>
      }
    >
      <form
        id="admin-page-editor-form"
        onSubmit={handleSavePage}
        className="flex flex-1 min-h-0 h-full overflow-hidden text-sm"
      >
        <VisualBlockEditor
          value={pageFormData.layout_data || '[]'}
          onChange={(layout_data) => setPageFormData({ ...pageFormData, layout_data })}
          siteSettings={siteSettings}
          token={token}
          mediaList={mediaList}
          onMediaUploaded={handleMediaUploadedFromField}
          showNotification={showNotification}
          linkTargets={editorLinkTargets}
          previewTitle={pageFormData.title || ''}
          previewKind="page"
          studioMode={true}
          sidebarOpen={sidebarOpen}
          onSidebarOpenChange={setSidebarOpen}
          documentTabLabel="หน้าเพจ"
          documentSidebar={documentSidebar}
          canvasHeader={
            <div className="pb-4 border-b border-neutral-100">
              <label htmlFor="page-editor-title" className="sr-only">
                ชื่อหน้าเพจ
              </label>
              <input
                id="page-editor-title"
                type="text"
                required
                value={pageFormData.title}
                onChange={(e) => setPageFormData({ ...pageFormData, title: e.target.value })}
                placeholder="คลิกเพื่อเพิ่มชื่อหน้าเพจ..."
                className="w-full py-1 bg-transparent border-0 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 placeholder:text-neutral-300 outline-none focus:ring-0"
              />
            </div>
          }
          onNavigateSchoolData={(targetSection) => {
            setPageModalOpen(false);
            setSchoolDataSection(targetSection || 'profile');
            setActiveTab('school_data');
          }}
        />
      </form>
    </Modal>
  );
}
