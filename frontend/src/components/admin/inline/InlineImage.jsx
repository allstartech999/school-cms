import React, { useRef, useState } from 'react';
import { Upload, FolderOpen, Trash2, Loader2, Image as ImageIcon } from 'lucide-react';
import { uploadMedia } from '../../../api';

/**
 * InlineImage
 * Public mode (`!editable`): renders standard <img> (or null if no src).
 * Edit mode (`editable`): renders image (or dashed placeholder) with hover overlay
 * for direct Upload / Media Library / Remove actions right on the visual canvas.
 */
export default function InlineImage({
  editable = false,
  src = '',
  alt = '',
  onChange,
  editorContext,
  className = '',
  placeholderLabel = 'คลิกเพื่อเพิ่มรูปภาพ',
  emptyClassName = 'min-h-[180px] rounded-2xl',
  imgProps = {},
  allowRemove = true,
  compact = false,
}) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const token = editorContext?.token;
  const onMediaUploaded = editorContext?.onMediaUploaded;
  const showNotification = editorContext?.showNotification;
  const openMediaPicker = editorContext?.openMediaPicker;

  if (!editable) {
    if (!src) return null;
    return <img src={src} alt={alt} className={className} {...imgProps} />;
  }

  const handleUpload = async (file) => {
    if (!file) return;
    if (!token) {
      showNotification?.('ไม่พบสิทธิ์การอัปโหลด กรุณาเข้าสู่ระบบใหม่', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await uploadMedia(fd, token);
      const uploadedUrl = res?.url || res?.media?.url || '';
      if (uploadedUrl) {
        onChange?.(uploadedUrl);
        onMediaUploaded?.(res?.media || res);
        showNotification?.('อัปโหลดรูปภาพเรียบร้อยแล้ว', 'success');
      } else {
        showNotification?.('อัปโหลดสำเร็จแต่ไม่พบ URL ของรูปภาพ', 'error');
      }
    } catch (err) {
      showNotification?.(err?.message || 'อัปโหลดรูปภาพไม่สำเร็จ', 'error');
    } finally {
      setUploading(false);
    }
  };

  const triggerUpload = (e) => {
    e.preventDefault();
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const triggerPicker = (e) => {
    e.preventDefault();
    e.stopPropagation();
    openMediaPicker?.((pickedUrl) => {
      if (pickedUrl) onChange?.(pickedUrl);
    });
  };

  const triggerRemove = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onChange?.('');
  };

  return (
    <div
      className={`relative group/img overflow-hidden ${!src ? emptyClassName : ''} ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          handleUpload(f);
        }}
      />

      {src ? (
        <>
          <img src={src} alt={alt} className="w-full h-full object-cover" {...imgProps} />
          {/* Hover Action Overlay */}
          <div
            className={`absolute inset-0 flex flex-wrap items-center justify-center gap-1.5 p-2 bg-neutral-900/45 backdrop-blur-[1px] transition-opacity ${
              uploading
                ? 'opacity-100'
                : 'opacity-0 group-hover/img:opacity-100 focus-within:opacity-100'
            }`}
          >
            {uploading ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white text-neutral-800 text-xs font-semibold shadow-sm">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                {!compact && 'กำลังอัปโหลด...'}
              </span>
            ) : compact ? (
              <>
                <button
                  type="button"
                  onClick={triggerUpload}
                  title="อัปโหลดรูปภาพ"
                  aria-label="อัปโหลดรูปภาพ"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white hover:bg-emerald-50 text-neutral-800 hover:text-emerald-700 shadow-sm cursor-pointer transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
                {openMediaPicker && (
                  <button
                    type="button"
                    onClick={triggerPicker}
                    title="เลือกจากคลังภาพ"
                    aria-label="เลือกจากคลังภาพ"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white hover:bg-emerald-50 text-neutral-800 hover:text-emerald-700 shadow-sm cursor-pointer transition"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                  </button>
                )}
                {allowRemove && (
                  <button
                    type="button"
                    onClick={triggerRemove}
                    title="ลบรูปภาพ"
                    aria-label="ลบรูปภาพ"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-red-600 hover:bg-red-700 text-white shadow-sm cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={triggerUpload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 text-neutral-800 hover:text-emerald-700 text-xs font-semibold shadow-sm cursor-pointer transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  อัปโหลด
                </button>
                {openMediaPicker && (
                  <button
                    type="button"
                    onClick={triggerPicker}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 text-neutral-800 hover:text-emerald-700 text-xs font-semibold shadow-sm cursor-pointer transition"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    คลังภาพ
                  </button>
                )}
                {allowRemove && (
                  <button
                    type="button"
                    onClick={triggerRemove}
                    title="ลบรูปภาพ"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-sm cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        </>
      ) : compact ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-neutral-50 border-2 border-dashed border-neutral-300 text-neutral-600 p-2 rounded-2xl">
          <ImageIcon className="w-5 h-5 text-neutral-400 shrink-0" />
          <span className="text-[11px] font-medium text-center leading-tight">{placeholderLabel}</span>
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          ) : (
            <div className="flex items-center justify-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={triggerUpload}
                title="อัปโหลดรูปภาพ"
                aria-label="อัปโหลดรูปภาพ"
                className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white hover:bg-emerald-50 text-neutral-700 hover:text-emerald-700 shadow-xs border border-neutral-200 cursor-pointer transition"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
              {openMediaPicker && (
                <button
                  type="button"
                  onClick={triggerPicker}
                  title="เลือกจากคลังภาพ"
                  aria-label="เลือกจากคลังภาพ"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white hover:bg-emerald-50 text-neutral-700 hover:text-emerald-700 shadow-xs border border-neutral-200 cursor-pointer transition"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="w-full h-full min-h-[140px] flex flex-col items-center justify-center gap-2.5 bg-neutral-50 border-2 border-dashed border-neutral-300 text-neutral-600 p-4 rounded-2xl">
          <ImageIcon className="w-8 h-8 text-neutral-400 shrink-0" />
          <span className="text-xs font-medium text-center">{placeholderLabel}</span>
          {uploading ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-neutral-800 text-xs font-semibold shadow-sm border border-neutral-200">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
              กำลังอัปโหลด...
            </span>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={triggerUpload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 text-neutral-800 hover:text-emerald-700 text-xs font-semibold shadow-xs border border-neutral-200 cursor-pointer transition"
              >
                <Upload className="w-3.5 h-3.5" />
                อัปโหลด
              </button>
              {openMediaPicker && (
                <button
                  type="button"
                  onClick={triggerPicker}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 text-neutral-800 hover:text-emerald-700 text-xs font-semibold shadow-xs border border-neutral-200 cursor-pointer transition"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  คลังภาพ
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
