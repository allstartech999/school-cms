import React from 'react';
import { Loader2, Users, X } from 'lucide-react';

export default function UserModal({
  userModalOpen,
  setUserModalOpen,
  editingUser,
  userFormData,
  setUserFormData,
  submittingUser,
  handleSaveUser,
  currentUser,
}) {
  if (!userModalOpen) return null;
  return (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full shadow-2xl border border-neutral-200 relative my-auto animate-in fade-in zoom-in-95 duration-150 p-5 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-neutral-100 mb-4 sm:mb-5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900">
                    {editingUser ? 'แก้ไขข้อมูลผู้ใช้' : 'เพิ่มผู้ใช้งานใหม่'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-neutral-500">
                    {editingUser ? 'แก้ไขชื่อ สิทธิ์ หรือรีเซ็ตรหัสผ่าน' : 'สร้างบัญชีผู้ใช้สำหรับเข้าสู่ระบบหลังบ้าน'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setUserModalOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ชื่อ-นามสกุล หรือชื่อแสดง *
                </label>
                <input
                  type="text"
                  required
                  value={userFormData.name}
                  onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                  placeholder="เช่น ครูสมชาย ใจดี"
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ชื่อผู้ใช้งาน (Username) *
                </label>
                <input
                  type="text"
                  required
                  disabled={!!editingUser}
                  value={userFormData.username}
                  onChange={(e) => setUserFormData({ ...userFormData, username: e.target.value })}
                  placeholder="เช่น somchai_admin"
                  className={`w-full py-2.5 px-3 rounded-xl border text-xs outline-none ${
                    editingUser
                      ? 'bg-neutral-100 text-neutral-400 border-neutral-200 cursor-not-allowed'
                      : 'bg-neutral-50 border-neutral-200 focus:bg-white focus:border-emerald-500'
                  }`}
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ระดับสิทธิ์ (Role) *
                </label>
                <select
                  value={userFormData.role}
                  disabled={editingUser && (editingUser.username === 'admin' || editingUser.id === currentUser?.id)}
                  onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
                  className={`w-full py-2.5 px-3 rounded-xl border text-xs outline-none ${
                    editingUser && (editingUser.username === 'admin' || editingUser.id === currentUser?.id)
                      ? 'bg-neutral-100 text-neutral-400 border-neutral-200 cursor-not-allowed'
                      : 'bg-neutral-50 border-neutral-200 focus:bg-white focus:border-emerald-500 cursor-pointer'
                  }`}
                >
                  <option value="admin">ผู้ดูแลระบบ (Admin) - จัดการได้ทุกส่วน</option>
                  <option value="editor">ผู้แก้ไขเนื้อหา (Editor) - จัดการข่าวสารและหน้าเพจ</option>
                  <option value="teacher">คุณครู / เจ้าหน้าที่ (Teacher)</option>
                </select>
                {editingUser && editingUser.username === 'admin' && (
                  <p className="text-xs text-amber-600 mt-1">
                    * บัญชีผู้ดูแลระบบหลัก (Super Admin) ได้รับการคุ้มครอง ไม่สามารถเปลี่ยนระดับสิทธิ์ได้
                  </p>
                )}
                {editingUser && editingUser.username !== 'admin' && editingUser.id === currentUser?.id && (
                  <p className="text-xs text-amber-600 mt-1">
                    * ไม่สามารถลดหรือเปลี่ยนระดับสิทธิ์ของบัญชีตนเองที่กำลังใช้งานอยู่ได้
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  {editingUser ? 'รหัสผ่านใหม่ (เว้นว่างไว้หากไม่ต้องการเปลี่ยน)' : 'รหัสผ่าน (อย่างน้อย 4 ตัวอักษร) *'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={userFormData.password}
                  onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                  placeholder={editingUser ? 'กรอกเมื่อต้องการเปลี่ยนรหัสผ่านใหม่...' : 'ตั้งรหัสผ่านสำหรับเข้าสู่ระบบ...'}
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100 mt-5">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-neutral-600 hover:bg-neutral-100 font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submittingUser}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  {submittingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingUser ? 'บันทึกการแก้ไข' : 'สร้างผู้ใช้'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
