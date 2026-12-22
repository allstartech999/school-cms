import React from 'react';
import { AlertCircle, Key, Loader2 } from 'lucide-react';

export default function ForceChangePasswordModal({
  mustChangePassword,
  forceOldPassword,
  setForceOldPassword,
  forceNewPassword,
  setForceNewPassword,
  forceConfirmPassword,
  setForceConfirmPassword,
  forcePasswordError,
  forcePasswordLoading,
  handleForceChangePassword,
  onLogout,
}) {
  if (!mustChangePassword) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full shadow-2xl border border-neutral-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800 p-5 sm:p-6 text-white text-center">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 p-2.5 flex items-center justify-center mx-auto mb-3 shadow-md">
                <Key className="w-6 h-6 sm:w-7 sm:h-7 text-amber-200" />
              </div>
              <h3 className="text-base sm:text-lg font-bold tracking-tight">เข้าสู่ระบบครั้งแรก: บังคับเปลี่ยนรหัสผ่าน</h3>
              <p className="text-amber-100/90 text-[11px] sm:text-xs mt-1">
                เพื่อความปลอดภัยของเว็บไซต์โรงเรียน ท่านต้องเปลี่ยนรหัสผ่านเพื่อความปลอดภัยก่อนเริ่มใช้งาน
              </p>
            </div>

            <form onSubmit={handleForceChangePassword} className="p-6 space-y-4 text-xs">
              {forcePasswordError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{forcePasswordError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  รหัสผ่านเดิม *
                </label>
                <input
                  type="password"
                  required
                  value={forceOldPassword}
                  onChange={(e) => setForceOldPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านเดิม..."
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร) *
                </label>
                <input
                  type="password"
                  required
                  value={forceNewPassword}
                  onChange={(e) => setForceNewPassword(e.target.value)}
                  placeholder="ตั้งรหัสผ่านใหม่..."
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ยืนยันรหัสผ่านใหม่อีกครั้ง *
                </label>
                <input
                  type="password"
                  required
                  value={forceConfirmPassword}
                  onChange={(e) => setForceConfirmPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้งเพื่อยืนยัน..."
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-amber-500 outline-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={forcePasswordLoading}
                  className="w-full py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition shadow-md shadow-amber-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {forcePasswordLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>กำลังบันทึกรหัสผ่านใหม่...</span>
                    </>
                  ) : (
                    <>
                      <Key className="w-4 h-4" />
                      <span>บันทึกรหัสผ่านใหม่และเข้าใช้งานระบบ</span>
                    </>
                  )}
                </button>
              </div>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={onLogout}
                  className="text-[11px] text-neutral-400 hover:text-neutral-600 cursor-pointer"
                >
                  ออกจากระบบ
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
