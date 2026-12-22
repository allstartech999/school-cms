import React from 'react';
import {
  Building2,
  FileText,
  GraduationCap,
  Home,
  Newspaper,
  Phone,
  Sparkles,
  Users,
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
  return (
      <Modal
        open={pageModalOpen}
        onClose={closePageModalSafely}
        fullScreen={true}
        title={editingPage ? 'แก้ไขหน้าเพจ' : 'สร้างหน้าเพจใหม่'}
        subtitle="สร้างหน้าเนื้อหาสำหรับเว็บไซต์โรงเรียน"
        headerActions={
          <>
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
          className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 text-sm"
        >
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-4 sm:p-6 space-y-4">
              <div>
                <label className="block font-semibold text-neutral-800 mb-1.5">ชื่อหน้าเพจ *</label>
                <input
                  type="text"
                  required
                  value={pageFormData.title}
                  onChange={(e) => setPageFormData({ ...pageFormData, title: e.target.value })}
                  placeholder="เช่น ประวัติโรงเรียน, แผนผังอาคารเรียน"
                  className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1.5">ที่อยู่หน้าเว็บ *</label>
                  <input
                    type="text"
                    required
                    value={pageFormData.slug}
                    onChange={(e) => setPageFormData({ ...pageFormData, slug: e.target.value })}
                    placeholder="เช่น school-history"
                    className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 mb-1.5">สถานะ</label>
                  <select
                    value={pageFormData.status}
                    onChange={(e) => setPageFormData({ ...pageFormData, status: e.target.value })}
                    className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer"
                  >
                    <option value="published">เผยแพร่ทันที</option>
                    <option value="draft">บันทึกเป็นฉบับร่าง</option>
                  </select>
                </div>
              </div>

              {/* Menu Display Options */}
              <div className="space-y-3 p-3 bg-neutral-50 rounded-2xl border border-neutral-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pageFormData.show_in_menu}
                        onChange={(e) => setPageFormData({ ...pageFormData, show_in_menu: e.target.checked })}
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="font-semibold text-neutral-700 text-xs sm:text-sm">แสดงในเมนูนำทางหลักด้านบน</span>
                    </label>
                    <p className="text-[11px] text-neutral-400 ml-6">แสดงใน Navbar หลักของเว็บไซต์</p>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pageFormData.show_in_bottom_nav}
                        onChange={(e) => setPageFormData({ ...pageFormData, show_in_bottom_nav: e.target.checked })}
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="font-semibold text-neutral-700 text-xs sm:text-sm">แสดงในเมนูลัดด้านล่างบนมือถือ (Mobile Bottom Nav)</span>
                    </label>
                    <p className="text-[11px] text-neutral-400 ml-6">แสดงเป็นปุ่มลัดด้านล่างเมื่อเปิดบนสมาร์ทโฟน</p>
                  </div>
                </div>

                {pageFormData.show_in_menu && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-neutral-200/80">
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1 text-xs">
                        แสดงภายใต้เมนูหลัก
                      </label>
                      <select
                        value={pageFormData.menu_parent || ''}
                        onChange={(e) => setPageFormData({ ...pageFormData, menu_parent: e.target.value })}
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none cursor-pointer"
                      >
                        <option value="">แสดงเป็นเมนูหลักด้านบน</option>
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
                      <p className="text-xs text-neutral-400 mt-1">
                        หากเลือกเมนูหลัก หน้านี้จะซ่อนอยู่ใต้เมนูดรอปดาวน์
                      </p>
                    </div>

                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1 text-xs">
                        ชื่อที่แสดงในเมนู (ไม่บังคับ)
                      </label>
                      <input
                        type="text"
                        value={pageFormData.menu_title || ''}
                        onChange={(e) => setPageFormData({ ...pageFormData, menu_title: e.target.value })}
                        placeholder="เว้นว่างเพื่อใช้ชื่อหน้าเพจ"
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
                      <p className="text-xs text-neutral-400 mt-1">
                        ใช้เมื่อต้องการให้ชื่อบนเมนูสั้นกว่าชื่อหน้าเพจ
                      </p>
                    </div>

                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1 text-xs">
                        ลำดับการแสดงผล
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={pageFormData.menu_order ?? 0}
                        onChange={(e) => setPageFormData({ ...pageFormData, menu_order: e.target.value })}
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
                      <p className="text-xs text-neutral-400 mt-1">
                        ตัวเลขน้อยจะแสดงก่อน (เช่น 1, 2, 3)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Menu Icon Selector */}
              <div>
                <label className="block font-semibold text-neutral-700 mb-1 text-xs sm:text-sm">
                  ไอคอนเมนู (Menu Icon)
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200 flex items-center justify-center shrink-0 shadow-xs">
                    {renderMenuIconPreview(pageFormData.menu_icon)}
                  </div>
                  <select
                    value={pageFormData.menu_icon || ''}
                    onChange={(e) => setPageFormData({ ...pageFormData, menu_icon: e.target.value })}
                    className="flex-1 py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none cursor-pointer"
                  >
                    <option value="">ตรวจจับอัตโนมัติ (Auto-detect ตามชื่อหน้า)</option>
                    <option value="Home">Home (หน้าแรก / อาคาร)</option>
                    <option value="Building2">Building2 (เกี่ยวกับเรา / องค์กร)</option>
                    <option value="Newspaper">Newspaper (ข่าวสาร / ประชาสัมพันธ์)</option>
                    <option value="Sparkles">Sparkles (E-Service / บริการ)</option>
                    <option value="Phone">Phone (ติดต่อเรา / เบอร์โทร)</option>
                    <option value="GraduationCap">GraduationCap (วิชาการ / การศึกษา)</option>
                    <option value="Users">Users (บุคลากร / ครู / นักเรียน)</option>
                    <option value="FileText">FileText (เอกสาร / ทั่วไป)</option>
                  </select>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    { id: '', label: 'Auto', icon: Sparkles },
                    { id: 'Home', label: 'Home', icon: Home },
                    { id: 'Building2', label: 'Building', icon: Building2 },
                    { id: 'Newspaper', label: 'News', icon: Newspaper },
                    { id: 'Sparkles', label: 'Service', icon: Sparkles },
                    { id: 'Phone', label: 'Phone', icon: Phone },
                    { id: 'GraduationCap', label: 'Academic', icon: GraduationCap },
                    { id: 'Users', label: 'Users', icon: Users },
                    { id: 'FileText', label: 'Doc', icon: FileText },
                  ].map((preset) => {
                    const PresetIcon = preset.icon;
                    const isSelected = (pageFormData.menu_icon || '') === preset.id;
                    return (
                      <button
                        key={preset.id || 'auto'}
                        type="button"
                        onClick={() => setPageFormData({ ...pageFormData, menu_icon: preset.id })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-xs'
                            : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        <PresetIcon className="w-3 h-3" />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block font-semibold text-neutral-700">
                    ออกแบบเนื้อหาหน้าเพจ
                  </label>
                  <span className="text-[11px] text-emerald-700 font-medium">
                    เพิ่มข้อความ หัวข้อ รูปภาพ และเอกสารได้หลายรูปแบบ
                  </span>
                </div>
                <VisualBlockEditor
                  value={pageFormData.layout_data || '[]'}
                  onChange={(layout_data) => setPageFormData({ ...pageFormData, layout_data })}
                  siteSettings={siteSettings}
                  token={token}
                  mediaList={mediaList}
                  onMediaUploaded={handleMediaUploadedFromField}
                  showNotification={showNotification}
                  linkTargets={editorLinkTargets}
                  onNavigateSchoolData={(targetSection) => {
                    setPageModalOpen(false);
                    setSchoolDataSection(targetSection || 'profile');
                    setActiveTab('school_data');
                  }}
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-4 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={closePageModalSafely}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-medium transition cursor-pointer text-center"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submittingPage}
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold transition shadow-sm cursor-pointer disabled:opacity-50 text-center"
                >
                  {submittingPage ? 'กำลังบันทึก...' : editingPage ? 'บันทึกการแก้ไข' : 'สร้างหน้าเพจ'}
                </button>
              </div>
          </div>
        </form>
      </Modal>
  );
}
