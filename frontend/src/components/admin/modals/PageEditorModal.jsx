import React, { useState } from 'react';
import {
  Building2,
  FileText,
  GraduationCap,
  Home,
  Newspaper,
  PanelRightClose,
  PanelRightOpen,
  Phone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import Modal from '../ui/Modal';
import VisualBlockEditor from '../VisualBlockEditor';

const MENU_ICON_PRESETS = [
  { id: '', label: 'อัตโนมัติ', icon: Sparkles },
  { id: 'Home', label: 'หน้าแรก', icon: Home },
  { id: 'Building2', label: 'องค์กร', icon: Building2 },
  { id: 'Newspaper', label: 'ข่าวสาร', icon: Newspaper },
  { id: 'Sparkles', label: 'บริการ', icon: Sparkles },
  { id: 'Phone', label: 'ติดต่อ', icon: Phone },
  { id: 'GraduationCap', label: 'วิชาการ', icon: GraduationCap },
  { id: 'Users', label: 'บุคลากร', icon: Users },
  { id: 'FileText', label: 'เอกสาร', icon: FileText },
];

export default function PageEditorModal({
  pageModalOpen,
  closePageModalSafely,
  editingPage,
  submittingPage,
  handleSavePage,
  pageFormData,
  setPageFormData,
  navMenuParents,
  renderMenuIconPreview,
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

  return (
    <Modal
      open={pageModalOpen}
      onClose={closePageModalSafely}
      fullScreen={true}
      bodyClassName="flex-1 flex flex-col min-h-0 overflow-hidden bg-white"
      title={editingPage ? 'แก้ไขหน้าเพจ' : 'สร้างหน้าเพจใหม่'}
      subtitle={pageFormData.slug ? `/pages/${pageFormData.slug}` : 'สร้างหน้าเนื้อหาสำหรับเว็บไซต์โรงเรียน'}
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
        className="relative flex flex-1 min-h-0 h-full overflow-hidden text-sm"
      >
        {/* Left: Full-Height WordPress Writing Canvas */}
        <div className="flex-1 min-w-0 overflow-y-auto bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8">
            <label htmlFor="page-editor-title" className="sr-only">
              ชื่อหน้าเพจ
            </label>
            <input
              id="page-editor-title"
              type="text"
              required
              value={pageFormData.title}
              onChange={(e) => setPageFormData({ ...pageFormData, title: e.target.value })}
              placeholder="เพิ่มชื่อหน้าเพจ..."
              className="w-full py-2 mb-4 bg-transparent border-0 border-b border-transparent focus:border-neutral-200 text-2xl sm:text-3xl lg:text-4xl font-bold text-neutral-900 placeholder:text-neutral-300 outline-none transition"
            />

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
              seamless={true}
              onNavigateSchoolData={(targetSection) => {
                setPageModalOpen(false);
                setSchoolDataSection(targetSection || 'profile');
                setActiveTab('school_data');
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
              <span className="font-bold text-neutral-800 text-sm">ตั้งค่าหน้าเพจ</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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

              {/* Navigation Menu Settings */}
              <div className="p-4 space-y-3">
                <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wide">
                  เมนูนำทาง
                </h3>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pageFormData.show_in_menu}
                    onChange={(e) => setPageFormData({ ...pageFormData, show_in_menu: e.target.checked })}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                  />
                  <span className="leading-snug">
                    <span className="block font-medium text-neutral-800 text-sm">แสดงในเมนูหลักด้านบน</span>
                    <span className="block text-xs text-neutral-500">แสดงในแถบเมนูหลักของเว็บไซต์</span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pageFormData.show_in_bottom_nav}
                    onChange={(e) => setPageFormData({ ...pageFormData, show_in_bottom_nav: e.target.checked })}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                  />
                  <span className="leading-snug">
                    <span className="block font-medium text-neutral-800 text-sm">แสดงในเมนูลัดมือถือ</span>
                    <span className="block text-xs text-neutral-500">ปุ่มลัดด้านล่างเมื่อเปิดบนสมาร์ทโฟน</span>
                  </span>
                </label>

                {pageFormData.show_in_menu && (
                  <div className="space-y-3 pt-2 border-t border-neutral-200/70">
                    <div>
                      <label htmlFor="page-editor-menu-parent" className="block font-medium text-neutral-700 mb-1 text-sm">
                        แสดงภายใต้เมนูหลัก
                      </label>
                      <select
                        id="page-editor-menu-parent"
                        value={pageFormData.menu_parent || ''}
                        onChange={(e) => setPageFormData({ ...pageFormData, menu_parent: e.target.value })}
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 outline-none cursor-pointer"
                      >
                        <option value="">เป็นเมนูหลักด้านบน</option>
                        {navMenuParents
                          .filter((item) => item.id !== `page-${editingPage?.slug || ''}`)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              เมนูย่อยของ: {item.title}
                            </option>
                          ))}
                        {pageFormData.menu_parent &&
                          !navMenuParents.some((item) => item.id === pageFormData.menu_parent) && (
                            <option value={pageFormData.menu_parent}>
                              เมนูย่อยของ: {pageFormData.menu_parent}
                            </option>
                          )}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="page-editor-menu-title" className="block font-medium text-neutral-700 mb-1 text-sm">
                        ชื่อที่แสดงในเมนู
                      </label>
                      <input
                        id="page-editor-menu-title"
                        type="text"
                        value={pageFormData.menu_title || ''}
                        onChange={(e) => setPageFormData({ ...pageFormData, menu_title: e.target.value })}
                        placeholder="เว้นว่างเพื่อใช้ชื่อหน้าเพจ"
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="page-editor-menu-order" className="block font-medium text-neutral-700 mb-1 text-sm">
                        ลำดับการแสดงผล
                      </label>
                      <input
                        id="page-editor-menu-order"
                        type="number"
                        min="0"
                        value={pageFormData.menu_order ?? 0}
                        onChange={(e) => setPageFormData({ ...pageFormData, menu_order: e.target.value })}
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 outline-none"
                      />
                      <p className="text-xs text-neutral-400 mt-1">ตัวเลขน้อยแสดงก่อน (เช่น 1, 2, 3)</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Menu Icon Picker (Compact Grid) */}
              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wide">
                    ไอคอนเมนู
                  </h3>
                  <div className="w-7 h-7 rounded-lg bg-white border border-neutral-200 flex items-center justify-center">
                    {renderMenuIconPreview(pageFormData.menu_icon)}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {MENU_ICON_PRESETS.map((preset) => {
                    const PresetIcon = preset.icon;
                    const isSelected = (pageFormData.menu_icon || '') === preset.id;
                    return (
                      <button
                        key={preset.id || 'auto'}
                        type="button"
                        onClick={() => setPageFormData({ ...pageFormData, menu_icon: preset.id })}
                        className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-2xs'
                            : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-100'
                        }`}
                      >
                        <PresetIcon className="w-4 h-4" />
                        <span className="truncate w-full text-center">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        )}
      </form>
    </Modal>
  );
}
