import React, { useState } from 'react';
import { Video, Pencil, Check, X, Trash2 } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';

function getEmbedInfo(url = '') {
  const trimmed = String(url).trim();
  if (!trimmed) return { kind: 'empty', src: '' };

  // YouTube
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  if (ytMatch) {
    return { kind: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch) {
    return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  // Facebook video plugin
  if (/facebook\.com|fb\.watch/i.test(trimmed) && /^https?:\/\//i.test(trimmed)) {
    return {
      kind: 'iframe',
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        trimmed
      )}&show_text=false`,
    };
  }

  // Direct MP4/WebM
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed) && /^(https?:\/\/|\/)/i.test(trimmed)) {
    return { kind: 'video', src: trimmed };
  }

  return { kind: 'unsupported', src: trimmed };
}

export default function VideoEmbedBlock({
  title = '',
  subtitle = '',
  url = '',
  caption = '',
  aspectRatio = '16/9', // '16/9' | '4/3'
  editable = false,
  onPatchProps,
}) {
  const [editingUrl, setEditingUrl] = useState(false);
  const [draftUrl, setDraftUrl] = useState('');

  const embed = getEmbedInfo(url);
  const ratioCls = aspectRatio === '4/3' ? 'aspect-4/3' : 'aspect-video';

  const openEditor = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setDraftUrl(url || '');
    setEditingUrl(true);
  };

  const handleSave = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    onPatchProps?.({ url: draftUrl.trim() });
    setEditingUrl(false);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle || editable) && (
        <div className="text-center max-w-2xl mx-auto mb-6 space-y-2">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              <InlineText
                editable={editable}
                value={title}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="หัวข้อวิดีโอ..."
              />
            </h2>
          )}
          {(subtitle || editable) && (
            <p className="text-sm sm:text-base text-slate-600">
              <InlineText
                editable={editable}
                value={subtitle}
                onChange={(val) => onPatchProps?.({ subtitle: val })}
                placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
              />
            </p>
          )}
        </div>
      )}

      <div className="relative bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {editable && editingUrl ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${ratioCls} bg-white flex flex-col items-center justify-center p-6 sm:p-8 gap-4`}
          >
            <div className="w-full max-w-lg space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <Video className="w-4 h-4 text-emerald-600" />
                  <span>ตั้งค่าลิงก์วิดีโอ</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingUrl(false);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  title="ปิด"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ลิงก์ YouTube, Facebook, Vimeo หรือไฟล์ .mp4 / .webm
                </label>
                <input
                  type="text"
                  value={draftUrl}
                  onChange={(e) => setDraftUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave(e);
                    if (e.key === 'Escape') setEditingUrl(false);
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  autoFocus
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none font-mono"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>ใช้วิดีโอนี้</span>
                </button>
                {url && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPatchProps?.({ url: '' });
                      setDraftUrl('');
                      setEditingUrl(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-sm font-medium transition cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>ลบวิดีโอ</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : embed.kind === 'iframe' ? (
          <div className={`relative w-full ${ratioCls} bg-slate-950`}>
            <iframe
              src={embed.src}
              title={title || 'Embedded video'}
              className={`w-full h-full border-0 ${editable ? 'pointer-events-none' : ''}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            {editable && (
              <button
                type="button"
                onClick={openEditor}
                className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 hover:bg-emerald-50 text-slate-800 hover:text-emerald-700 border border-slate-200 shadow-sm text-xs font-semibold transition cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>เปลี่ยนลิงก์วิดีโอ</span>
              </button>
            )}
          </div>
        ) : embed.kind === 'video' ? (
          <div className={`relative w-full ${ratioCls} bg-slate-950`}>
            <video src={embed.src} controls className="w-full h-full object-contain" />
            {editable && (
              <button
                type="button"
                onClick={openEditor}
                className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 hover:bg-emerald-50 text-slate-800 hover:text-emerald-700 border border-slate-200 shadow-sm text-xs font-semibold transition cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>เปลี่ยนลิงก์วิดีโอ</span>
              </button>
            )}
          </div>
        ) : (
          <div
            onClick={editable ? openEditor : undefined}
            className={`w-full ${ratioCls} bg-slate-50 flex flex-col items-center justify-center text-slate-500 p-6 text-center gap-3 ${
              editable
                ? 'border-2 border-dashed border-slate-300 cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition'
                : ''
            }`}
          >
            <Video className="w-10 h-10 opacity-60 text-emerald-600" />
            <p className="text-sm font-medium max-w-md">
              {embed.kind === 'empty'
                ? 'ยังไม่ได้กำหนดลิงก์วิดีโอ (รองรับ YouTube, Facebook, Vimeo หรือไฟล์ .mp4)'
                : 'รูปแบบลิงก์วิดีโอยังไม่รองรับการฝังอัตโนมัติ'}
            </p>
            {editable && (
              <button
                type="button"
                onClick={openEditor}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer shadow-2xs"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>ใส่ลิงก์วิดีโอ</span>
              </button>
            )}
          </div>
        )}
        {(caption || editable) && (
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 text-xs sm:text-sm text-slate-600 text-center">
            <InlineText
              editable={editable}
              value={caption}
              onChange={(val) => onPatchProps?.({ caption: val })}
              placeholder="คำบรรยายใต้วิดีโอ (ไม่บังคับ)"
            />
          </div>
        )}
      </div>
    </section>
  );
}
