import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, Loader2, X, Search, Check } from 'lucide-react';
import { uploadMedia } from '../../api';

const SHAPE_CLASSES = {
  square: 'w-12 h-12 rounded-xl',
  portrait: 'w-12 h-16 rounded-xl',
  banner: 'w-20 h-12 rounded-xl',
};

export default function AdminImagePickerField({
  label,
  value = '',
  onChange,
  placeholder = '/images/placeholder-logo.svg',
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
  previewShape = 'square',
}) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');

  const imageItems = (Array.isArray(mediaList) ? mediaList : []).filter((m) => {
    const mime = (m?.mime_type || '').toLowerCase();
    const url = (m?.url || '').toLowerCase();
    if (mime.includes('pdf') || url.endsWith('.pdf')) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (m?.original_name || '').toLowerCase().includes(q) ||
      (m?.alt_text || '').toLowerCase().includes(q) ||
      url.includes(q)
    );
  });

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (label) formData.append('alt_text', label);
      const res = await uploadMedia(formData, token);
      if (res?.url) {
        onChange?.(res.url);
        onMediaUploaded?.(res);
        showNotification?.('อัปโหลดรูปภาพสำเร็จ');
      } else {
        throw new Error('ไม่ได้รับ URL รูปภาพจากเซิร์ฟเวอร์');
      }
    } catch (err) {
      console.error('Image upload failed:', err);
      showNotification?.(err.message || 'อัปโหลดรูปภาพไม่สำเร็จ', 'error');
    } finally {
      setUploading(false);
    }
  };

  const thumbClass = SHAPE_CLASSES[previewShape] || SHAPE_CLASSES.square;

  return (
    <div className="space-y-1.5 w-full min-w-0 max-w-full">
      {label && (
        <label className="block font-semibold text-neutral-700 text-xs">{label}</label>
      )}
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <div
          className={`${thumbClass} bg-neutral-100 border border-neutral-200 overflow-hidden shrink-0 flex items-center justify-center`}
        >
          {value ? (
            <img
              src={value}
              alt={label || 'preview'}
              className={`w-full h-full ${previewShape === 'portrait' ? 'object-cover object-top' : 'object-contain'}`}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/images/placeholder-logo.svg';
              }}
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-neutral-300" />
          )}
        </div>

        <div className="flex-1 min-w-[160px] max-w-full flex flex-wrap items-center gap-1.5">
          <div className="relative flex-1 min-w-[120px] max-w-full">
            <input
              type="text"
              value={value || ''}
              placeholder={placeholder}
              onChange={(e) => onChange?.(e.target.value)}
              className="w-full py-2 pl-3 pr-7 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
            />
            {value && (
              <button
                type="button"
                onClick={() => onChange?.('')}
                title="ล้างรูปภาพ"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-neutral-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer shrink-0 disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploading ? 'กำลังอัป...' : 'อัปโหลด'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPickerOpen(true);
              }}
              className="px-2.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-neutral-200 text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer shrink-0"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>คลังภาพ</span>
            </button>
          </div>
        </div>
      </div>

      {pickerOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-neutral-100 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-neutral-900">เลือกจากคลังสื่อ</h4>
                <p className="text-[11px] text-neutral-500">คลิกที่รูปภาพที่ต้องการนำมาใช้งาน ({imageItems.length} รายการ)</p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-neutral-100">
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ค้นหาชื่อไฟล์หรือคำอธิบายภาพ..."
                  className="w-full py-2 pl-9 pr-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {imageItems.length === 0 ? (
                <div className="py-12 text-center text-xs text-neutral-400">
                  ไม่พบรูปภาพในคลังสื่อ สามารถกดปุ่ม "อัปโหลด" เพื่อเพิ่มรูปใหม่ได้ทันที
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {imageItems.map((m) => {
                    const isSelected = value === m.url;
                    return (
                      <button
                        key={m.id || m.url}
                        type="button"
                        onClick={() => {
                          onChange?.(m.url);
                          setPickerOpen(false);
                        }}
                        className={`group rounded-xl border overflow-hidden text-left transition cursor-pointer relative ${
                          isSelected
                            ? 'border-emerald-600 ring-2 ring-emerald-500/30'
                            : 'border-neutral-200 hover:border-emerald-400'
                        }`}
                      >
                        <div className="aspect-square bg-neutral-100 overflow-hidden">
                          <img
                            src={m.url}
                            alt={m.alt_text || m.original_name || ''}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                            loading="lazy"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/images/placeholder-logo.svg';
                            }}
                          />
                        </div>
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                        <div className="p-1.5 text-[10px] truncate text-neutral-700 bg-white">
                          {m.original_name || m.alt_text || m.filename}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
