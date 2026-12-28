import React from 'react';
import { Video } from 'lucide-react';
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
  const embed = getEmbedInfo(url);
  const ratioCls = aspectRatio === '4/3' ? 'aspect-4/3' : 'aspect-video';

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

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {embed.kind === 'iframe' ? (
          <div className={`w-full ${ratioCls} bg-slate-950`}>
            <iframe
              src={embed.src}
              title={title || 'Embedded video'}
              className={`w-full h-full border-0 ${editable ? 'pointer-events-none' : ''}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : embed.kind === 'video' ? (
          <div className={`w-full ${ratioCls} bg-slate-950`}>
            <video src={embed.src} controls className="w-full h-full object-contain" />
          </div>
        ) : (
          <div className={`w-full ${ratioCls} bg-slate-100 flex flex-col items-center justify-center text-slate-400 p-6 text-center`}>
            <Video className="w-10 h-10 mb-2 opacity-60" />
            <p className="text-xs sm:text-sm font-medium">
              {embed.kind === 'empty'
                ? 'วางลิงก์ YouTube, Facebook, Vimeo หรือไฟล์ .mp4 ในแถบตั้งค่าด้านขวา'
                : 'รูปแบบลิงก์วิดีโอยังไม่รองรับการฝังอัตโนมัติ'}
            </p>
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
