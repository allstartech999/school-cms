import React from 'react';
import { Check, Copy, FileText, Puzzle, Trash2, Upload } from 'lucide-react';
import { MediaGridSkeleton } from '../../skeleton';

export default function MediaTab({
  loading,
  mediaList,
  uploadFile,
  setUploadFile,
  uploadAlt,
  setUploadAlt,
  uploading,
  copiedMediaId,
  onUploadMedia,
  onCopyToClipboard,
  onDeleteMedia,
  onOpenExtensions,
}) {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Storage Provider Status Banner */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Puzzle className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">ที่เก็บไฟล์และส่วนเสริมหน้าเว็บ</h4>
            <p className="text-xs text-neutral-300 mt-0.5">
              เชื่อมต่อพื้นที่เก็บไฟล์เพิ่มเติมหรือจัดการส่วนเสริมของเว็บไซต์โรงเรียนได้ที่นี่
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenExtensions}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none"
        >
          <span>ตั้งค่าส่วนเสริม</span>
          <span>→</span>
        </button>
      </div>

      {/* Upload Box */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
        <h3 className="text-base font-bold text-neutral-900 mb-1">อัปโหลดรูปภาพหรือเอกสารใหม่</h3>
        <p className="text-xs sm:text-sm text-neutral-500 mb-4">
          ไฟล์ที่อัปโหลดจะถูกจัดเก็บในคลังสื่อของโรงเรียน พร้อมนำไปใช้ในข่าวสารและหน้าเพจได้ทันที
        </p>

        <form onSubmit={onUploadMedia} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-1.5">เลือกไฟล์รูปภาพหรือเอกสาร</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setUploadFile(e.target.files[0])}
                className="w-full text-sm text-neutral-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-1.5">คำอธิบายภาพ (ไม่บังคับ)</label>
              <input
                type="text"
                value={uploadAlt}
                onChange={(e) => setUploadAlt(e.target.value)}
                placeholder="เช่น บรรยากาศกิจกรรมวันไหว้ครู 2569"
                className="w-full py-2.5 px-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={uploading || !uploadFile}
              className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
            >
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'กำลังอัปโหลด...' : 'อัปโหลดไฟล์'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Media Grid */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <h3 className="text-base font-bold text-neutral-900">คลังสื่อในระบบ ({mediaList.length} รายการ)</h3>
          <span className="text-xs sm:text-sm text-neutral-500">กดปุ่มคัดลอกเพื่อนำลิงก์ไปใช้ในเนื้อหา</span>
        </div>

        {loading ? (
          <MediaGridSkeleton count={12} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-4">
            {mediaList.map((media) => (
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

            {mediaList.length === 0 && (
              <div className="col-span-full py-12 text-center text-sm text-neutral-400">
                ยังไม่มีรูปภาพในคลังสื่อ กรุณาอัปโหลดรูปภาพใหม่
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
