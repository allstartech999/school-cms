import React from 'react';
import { Check, Edit, Plus, Tag, Trash2, X } from 'lucide-react';
import { Skeleton } from '../../skeleton';

export default function CategoryModal({
  categoryModalOpen,
  setCategoryModalOpen,
  categories,
  loading,
  categoryLoading,
  newCategoryName,
  setNewCategoryName,
  editingCategoryId,
  setEditingCategoryId,
  editingCategoryName,
  setEditingCategoryName,
  handleCreateCategory,
  handleUpdateCategory,
  handleDeleteCategory,
}) {
  if (!categoryModalOpen) return null;
  return (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => {
            setCategoryModalOpen(false);
            setEditingCategoryId(null);
            setEditingCategoryName('');
          }}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-neutral-200 relative my-auto animate-in fade-in zoom-in-95 duration-150 p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900">จัดการหมวดหมู่ข่าวสาร</h3>
                  <p className="text-[11px] text-neutral-500">เพิ่ม แก้ไข หรือลบหมวดหมู่สำหรับจัดกลุ่มข่าวสาร</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setCategoryModalOpen(false);
                  setEditingCategoryId(null);
                  setEditingCategoryName('');
                }}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Create Category Form */}
            <form onSubmit={handleCreateCategory} className="mb-5">
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">เพิ่มหมวดหมู่ใหม่</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="เช่น ผลงานและรางวัล, รับสมัครนักเรียน..."
                  disabled={categoryLoading}
                  className="flex-1 py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={categoryLoading || !newCategoryName.trim()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เพิ่ม</span>
                </button>
              </div>
            </form>

            {/* Category List */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-neutral-700">หมวดหมู่ทั้งหมด ({categories.length})</span>
                <span className="text-[11px] text-neutral-400">จำนวนข่าว</span>
              </div>

              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {categoryLoading ? (
                  <div className="space-y-2 py-1">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/50">
                        <Skeleton className="h-4 w-28" />
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-4 w-12 rounded" />
                          <Skeleton className="h-6 w-6 rounded-lg" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : categories.length === 0 ? (
                  <div className="text-center py-6 text-xs text-neutral-400">ยังไม่มีหมวดหมู่</div>
                ) : (
                  categories.map((cat) => (
                    <div
                      key={cat.id || cat.name}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/70 hover:bg-neutral-100/60 transition"
                    >
                      {editingCategoryId === cat.id ? (
                        <div className="flex items-center gap-2 flex-1 mr-2">
                          <input
                            type="text"
                            value={editingCategoryName}
                            onChange={(e) => setEditingCategoryName(e.target.value)}
                            className="flex-1 py-1 px-2.5 bg-white rounded-lg border border-emerald-500 text-xs outline-none"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleUpdateCategory(cat.id, editingCategoryName);
                              } else if (e.key === 'Escape') {
                                setEditingCategoryId(null);
                                setEditingCategoryName('');
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateCategory(cat.id, editingCategoryName)}
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
                            title="บันทึก"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryId(null);
                              setEditingCategoryName('');
                            }}
                            className="p-1.5 rounded-lg bg-neutral-200 hover:bg-neutral-300 text-neutral-700 transition cursor-pointer"
                            title="ยกเลิก"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-neutral-900">{cat.name}</span>
                          {cat.name === 'ทั่วไป' && (
                            <span className="text-xs text-neutral-400 bg-neutral-200/60 px-1.5 py-0.5 rounded font-normal">
                              ค่าเริ่มต้น
                            </span>
                          )}
                        </div>
                      )}

                      {editingCategoryId !== cat.id && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-medium text-neutral-500 bg-white border border-neutral-200/60 px-2 py-0.5 rounded-md">
                            {cat.posts_count || 0} ข่าว
                          </span>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryId(cat.id);
                              setEditingCategoryName(cat.name);
                            }}
                            className="p-1.5 rounded-lg hover:bg-neutral-200 text-neutral-600 hover:text-neutral-900 transition cursor-pointer"
                            title="แก้ไขชื่อหมวดหมู่"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {cat.name !== 'ทั่วไป' ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-neutral-400 hover:text-red-600 transition cursor-pointer"
                              title="ลบหมวดหมู่"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <div className="w-7 h-7" />
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-neutral-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setCategoryModalOpen(false);
                  setEditingCategoryId(null);
                  setEditingCategoryName('');
                }}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
  );
}
