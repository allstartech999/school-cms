import React, { useMemo, useState } from 'react';
import { Search, Image as ImageIcon, Check } from 'lucide-react';
import Modal from '../ui/Modal';

export default function MediaLibraryPickerModal({
  open,
  onClose,
  mediaList = [],
  onSelect,
}) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const list = Array.isArray(mediaList) ? mediaList : [];
    const images = list.filter((m) => {
      const mime = String(m.mime_type || m.type || '').toLowerCase();
      const url = String(m.url || '').toLowerCase();
      if (mime.startsWith('image/')) return true;
      return /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/.test(url);
    });
    const q = search.trim().toLowerCase();
    if (!q) return images;
    return images.filter((m) =>
      String(m.filename || m.original_name || m.url || '').toLowerCase().includes(q)
    );
  }, [mediaList, search]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="เลือกจากคลังภาพ"
      subtitle="คลิกที่รูปภาพที่ต้องการแทรกลงบนหน้าเว็บ"
      maxWidthClass="max-w-4xl"
      zIndexClass="z-[60]"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อไฟล์รูปภาพ..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 outline-none"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-neutral-400 border border-dashed border-neutral-200 rounded-2xl">
            <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm font-medium">ไม่พบรูปภาพในคลังสื่อ</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[55vh] overflow-y-auto p-1">
            {filtered.map((item, idx) => {
              const url = item.url || '';
              const name = item.original_name || item.filename || `ภาพที่ ${idx + 1}`;
              return (
                <button
                  key={item.id || url || idx}
                  type="button"
                  onClick={() => {
                    onSelect?.(url);
                    onClose?.();
                  }}
                  className="group relative rounded-xl overflow-hidden border border-neutral-200 hover:border-emerald-500 hover:ring-2 hover:ring-emerald-200 bg-neutral-50 text-left transition cursor-pointer"
                >
                  <div className="aspect-4/3 overflow-hidden bg-neutral-100">
                    <img
                      src={url}
                      alt={name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-2 text-[11px] font-medium text-neutral-700 truncate bg-white">
                    {name}
                  </div>
                  <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-xs">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
