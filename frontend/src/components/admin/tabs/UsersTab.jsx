import React from 'react';
import { Edit, Lock, Plus, Shield, Trash2, Users } from 'lucide-react';
import { AdminTableSkeleton } from '../../skeleton';

export default function UsersTab({
  loading,
  users,
  currentUser,
  onCreateUser,
  onEditUser,
  onDeleteUser,
}) {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            <span>จัดการผู้ใช้งานและสิทธิ์</span>
          </h3>
          <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
            จัดการบัญชีผู้ดูแลระบบและเจ้าหน้าที่สำหรับเข้าใช้งานระบบหลังบ้านของโรงเรียน
          </p>
        </div>

        <button
          onClick={onCreateUser}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มผู้ใช้งานใหม่</span>
        </button>
      </div>

      {/* Users List */}
      {loading ? (
        <AdminTableSkeleton rows={4} columns={5} />
      ) : (
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-neutral-100 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-neutral-700">
              รายชื่อผู้ใช้ทั้งหมด ({users.length} บัญชี)
            </span>
            <span className="text-xs text-neutral-500">
              รหัสผ่านถูกเข้ารหัสอย่างปลอดภัย
            </span>
          </div>

          <div className="overflow-x-auto hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50/70 border-b border-neutral-200/80 text-neutral-600 text-xs">
                <tr>
                  <th className="py-3 px-4 font-semibold">ผู้ใช้งาน</th>
                  <th className="py-3 px-4 font-semibold">ชื่อบัญชี</th>
                  <th className="py-3 px-4 font-semibold">ระดับสิทธิ์</th>
                  <th className="py-3 px-4 font-semibold hidden md:table-cell">วันที่สร้าง</th>
                  <th className="py-3 px-4 font-semibold text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-neutral-50/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-sm shrink-0">
                          {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                          <div className="font-semibold text-neutral-900">{u.name}</div>
                          <div className="text-xs text-neutral-500 md:hidden font-mono">@{u.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-neutral-700 font-medium text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>@{u.username}</span>
                        {u.username === 'admin' && (
                          <span className="px-2 py-0.5 text-xs bg-amber-50 text-amber-800 border border-amber-200/80 rounded font-sans font-semibold">
                            ผู้ดูแลหลัก
                          </span>
                        )}
                        {u.id === currentUser?.id && (
                          <span className="px-2 py-0.5 text-xs bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded font-sans font-semibold">
                            คุณ
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.role === 'admin'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : u.role === 'editor'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-purple-100 text-purple-800 border border-purple-200'
                        }`}
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>
                          {u.role === 'admin'
                            ? 'ผู้ดูแลระบบ'
                            : u.role === 'editor'
                            ? 'ผู้แก้ไขข่าว'
                            : 'คุณครู/เจ้าหน้าที่'}
                        </span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-500 text-xs hidden md:table-cell">
                      {u.created_at || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onEditUser(u)}
                          className="p-2 text-neutral-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                          title="แก้ไขข้อมูลผู้ใช้"
                          aria-label={`แก้ไข ${u.name}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {u.username !== 'admin' && u.id !== currentUser?.id ? (
                          <button
                            onClick={() => onDeleteUser(u)}
                            className="p-2 text-neutral-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                            title="ลบผู้ใช้"
                            aria-label={`ลบ ${u.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span
                            className="p-2 text-neutral-300 cursor-not-allowed"
                            title={u.username === 'admin' ? 'บัญชีผู้ดูแลหลักได้รับการปกป้อง ห้ามลบ' : 'ไม่สามารถลบบัญชีของตนเองได้'}
                          >
                            <Lock className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-neutral-400 text-sm">
                      ยังไม่มีผู้ใช้งานในระบบ
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="divide-y divide-neutral-100 md:hidden">
            {users.map((u) => (
              <div key={u.id} className="p-3.5 hover:bg-neutral-50/60 transition space-y-2.5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-sm shrink-0">
                      {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-neutral-900 truncate">{u.name}</div>
                      <div className="text-xs text-neutral-500 font-mono truncate">@{u.username}</div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                      u.role === 'admin'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : u.role === 'editor'
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-purple-100 text-purple-800 border border-purple-200'
                    }`}
                  >
                    <Shield className="w-3 h-3" />
                    <span>
                      {u.role === 'admin'
                        ? 'ผู้ดูแลระบบ'
                        : u.role === 'editor'
                        ? 'ผู้แก้ไขข่าว'
                        : 'คุณครู/เจ้าหน้าที่'}
                    </span>
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-neutral-100 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {u.username === 'admin' && (
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200/80 rounded font-semibold">
                        ผู้ดูแลหลัก
                      </span>
                    )}
                    {u.id === currentUser?.id && (
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded font-semibold">
                        คุณ
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onEditUser(u)}
                      className="px-2.5 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-medium flex items-center gap-1 transition cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>แก้ไข</span>
                    </button>
                    {u.username !== 'admin' && u.id !== currentUser?.id && (
                      <button
                        onClick={() => onDeleteUser(u)}
                        className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-medium flex items-center gap-1 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>ลบ</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {users.length === 0 && (
              <div className="py-8 text-center text-neutral-400 text-sm">
                ยังไม่มีผู้ใช้งานในระบบ
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
