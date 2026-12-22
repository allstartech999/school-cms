import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Puzzle,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MediaGridSkeleton } from '../../skeleton';

const ITEMS_PER_PAGE = 24;

function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaTab({
  loading,
  isAdmin = true,
  mediaList,
  uploadAlt,
  setUploadAlt,
  uploading,
  uploadProgress,
  copiedMediaId,
  onUploadMultipleMedia,
  onCopyToClipboard,
  onDeleteMedia,
  onOpenExtensions,
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | image | pdf
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]); // Array<{ id, file, previewUrl, isPdf }>
  const [currentPage, setCurrentPage] = useState(1);
  const fileInputRef = useRef(null);
  const selectedFilesRef = useRef(selectedFiles);
  selectedFilesRef.current = selectedFiles;

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      selectedFilesRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []).filter(
      (file) =>
        file.type.startsWith('image/') ||
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf')
    );
    if (incoming.length === 0) return;

    const mapped = incoming.map((file) => {
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      return {
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        isPdf,
        previewUrl: isPdf ? null : URL.createObjectURL(file),
      };
    });
    setSelectedFiles((prev) => [...prev, ...mapped]);
  };

  const removeSelectedFile = (id) => {
    setSelectedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const clearSelectedFiles = () => {
    selectedFiles.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setSelectedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    addFiles(e.dataTransfer?.files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0 || !onUploadMultipleMedia) return;
    const filesToUpload = selectedFiles.map((item) => item.file);
    const ok = await onUploadMultipleMedia(filesToUpload, uploadAlt);
    if (ok) {
      clearSelectedFiles();
      setCurrentPage(1);
    }
  };

  const filteredMedia = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaList.filter((m) => {
      const isPdf = m.mime_type?.includes('pdf') || m.url?.toLowerCase().includes('.pdf');
      if (typeFilter === 'image' && isPdf) return false;
      if (typeFilter === 'pdf' && !isPdf) return false;
      if (!q) return true;
      return (
        (m.original_name || '').toLowerCase().includes(q) ||
        (m.alt_text || '').toLowerCase().includes(q)
      );
    });
  }, [mediaList, search, typeFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMedia.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMedia = filteredMedia.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Subtle Storage Provider Banner (Admin only) */}
      {isAdmin && (
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
              <Puzzle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-neutral-900">ที่เก็บไฟล์เพิ่มเติม</h4>
              <p className="text-xs text-neutral-600 mt-0.5">
                เชื่อมต่อพื้นที่เก็บไฟล์เพิ่มเติม เช่น Google Drive ได้จากหน้าส่วนเสริม
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenExtensions}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-100/70 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
          >
            <span>ตั้งค่าส่วนเสริม</span>
            <span>→</span>
          </button>
        </div>
      )}

      {/* Multi-File Upload Box with Drag & Drop + Preview */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl p-4 sm:p-6 border-2 transition shadow-xs ${
          isDragging
            ? 'bg-emerald-50 border-emerald-500 border-dashed'
            : 'bg-white border-neutral-200/80 border-solid'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-base font-bold text-neutral-900">อัปโหลดรูปภาพหรือเอกสารใหม่</h3>
            <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
              ลากไฟล์หลายไฟล์มาวางพร้อมกัน หรือกดเลือกจากเครื่อง รองรับรูปภาพและเอกสาร PDF
            </p>
          </div>
          {selectedFiles.length > 0 && !uploading && (
            <button
              type="button"
              onClick={clearSelectedFiles}
              className="text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
            >
              ล้างรายการ ({selectedFiles.length})
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-semibold text-neutral-700 mb-1.5">
                เลือกไฟล์รูปภาพหรือเอกสาร (เลือกได้หลายไฟล์)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf"
                onChange={(e) => addFiles(e.target.files)}
                className="w-full text-sm text-neutral-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-neutral-700 mb-1.5">
                คำอธิบายภาพ (ไม่บังคับ)
              </label>
              <input
                type="text"
                value={uploadAlt}
                onChange={(e) => setUploadAlt(e.target.value)}
                placeholder="เช่น บรรยากาศกิจกรรมวันไหว้ครู 2569"
                className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>
          </div>

          {/* Selected Files Preview Grid */}
          {selectedFiles.length > 0 && (
            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2.5">
              <div className="text-xs font-semibold text-neutral-700">
                ไฟล์ที่เลือกไว้ {selectedFiles.length} ไฟล์
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {selectedFiles.map((item) => (
                  <div
                    key={item.id}
                    className="relative group rounded-xl border border-neutral-200 bg-white overflow-hidden"
                  >
                    <div className="aspect-square bg-neutral-100 flex items-center justify-center overflow-hidden">
                      {item.isPdf ? (
                        <div className="flex flex-col items-center text-red-600 p-2 text-center">
                          <FileText className="w-7 h-7 mb-1" />
                          <span className="text-[11px] font-bold">PDF</span>
                        </div>
                      ) : (
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    {!uploading && (
                      <button
                        type="button"
                        onClick={() => removeSelectedFile(item.id)}
                        aria-label={`เอาไฟล์ ${item.file.name} ออก`}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/60 hover:bg-red-600 text-white transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div className="p-1.5 bg-white">
                      <div className="text-[11px] font-medium text-neutral-800 truncate" title={item.file.name}>
                        {item.file.name}
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        {formatFileSize(item.file.size)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload Progress Bar */}
          {uploading && uploadProgress && uploadProgress.total > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
                <span>
                  กำลังอัปโหลดไฟล์ {uploadProgress.current} / {uploadProgress.total}...
                </span>
                <span>
                  {Math.round((uploadProgress.current / uploadProgress.total) * 100)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-emerald-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-200"
                  style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={uploading || selectedFiles.length === 0}
              className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
            >
              <Upload className="w-4 h-4" />
              <span>
                {uploading
                  ? `กำลังอัปโหลด${uploadProgress?.total ? ` (${uploadProgress.current}/${uploadProgress.total})` : '...'}`
                  : selectedFiles.length > 1
                  ? `อัปโหลดทั้งหมด (${selectedFiles.length} ไฟล์)`
                  : 'อัปโหลดไฟล์'}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Media Grid */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-neutral-900">
            คลังสื่อในระบบ ({filteredMedia.length}{filteredMedia.length !== mediaList.length ? ` / ${mediaList.length}` : ''} รายการ)
          </h3>
          <span className="text-xs sm:text-sm text-neutral-500">กดปุ่มคัดลอกเพื่อนำลิงก์ไปใช้ในเนื้อหา</span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อไฟล์หรือคำอธิบายภาพ..."
              className="w-full pl-9 pr-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'image', label: 'รูปภาพ' },
              { id: 'pdf', label: 'เอกสาร PDF' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
                  typeFilter === opt.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <MediaGridSkeleton count={12} />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-4">
              {paginatedMedia.map((media) => (
                <div
                  key={media.id}
                  className="group rounded-xl border border-neutral-200 bg-neutral-50 overflow-hidden relative flex flex-col justify-between hover:shadow-md transition"
                >
                  <div className="aspect-square bg-neutral-200/60 overflow-hidden relative flex items-center justify-center">
                    {media.mime_type?.includes('pdf') || media.url?.toLowerCase().includes('.pdf') ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 text-red-600 p-2 text-center group-hover:bg-red-100/70 transition">
                        <FileText className="w-9 h-9 mb-1" />
                        <span className="text-xs font-bold tracking-wider uppercase text-red-700">เอกสาร PDF</span>
                      </div>
                    ) : (
                      <img
                        src={media.url}
                        alt={media.alt_text || ''}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                        loading="lazy"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = '/images/placeholder-logo.svg';
                        }}
                      />
                    )}
                  </div>

                  <div className="p-2 text-xs space-y-1.5 bg-white">
                    <div className="truncate font-medium text-neutral-800" title={media.original_name}>
                      {media.original_name}
                    </div>
                    <div className="flex items-center gap-1 pt-0.5">
                      <button
                        onClick={() => onCopyToClipboard(media.url, media.id)}
                        className={`flex-1 py-1.5 px-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer truncate ${
                          copiedMediaId === media.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        {copiedMediaId === media.id ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                        <span className="truncate">{copiedMediaId === media.id ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
                      </button>

                      <button
                        onClick={() => onDeleteMedia(media.id)}
                        className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition cursor-pointer shrink-0"
                        title="ลบรูปภาพนี้"
                        aria-label={`ลบ ${media.original_name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {filteredMedia.length === 0 && (
                <div className="col-span-full py-12 text-center text-sm text-neutral-400">
                  {mediaList.length === 0 ? 'ยังไม่มีรูปภาพในคลังสื่อ กรุณาอัปโหลดรูปภาพใหม่' : 'ไม่พบไฟล์ที่ตรงกับการค้นหา'}
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="pt-4 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="text-neutral-500">
                  แสดง{' '}
                  <span className="font-semibold text-neutral-800">
                    {(safePage - 1) * ITEMS_PER_PAGE + 1}
                  </span>{' '}
                  ถึง{' '}
                  <span className="font-semibold text-neutral-800">
                    {Math.min(safePage * ITEMS_PER_PAGE, filteredMedia.length)}
                  </span>{' '}
                  จาก{' '}
                  <span className="font-semibold text-neutral-800">{filteredMedia.length}</span>{' '}
                  รายการ
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-medium flex items-center gap-1 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>ก่อนหน้า</span>
                  </button>
                  <span className="px-2.5 text-neutral-600 font-medium">
                    หน้า {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-medium flex items-center gap-1 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span>ถัดไป</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
