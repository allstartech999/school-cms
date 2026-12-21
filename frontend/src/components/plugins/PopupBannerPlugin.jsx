import { useEffect, useMemo, useState } from 'react';
import { X, ExternalLink, Megaphone } from 'lucide-react';

function getTodayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashSignature(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}

function isDismissed(storageKey, frequency, todayISO) {
  if (frequency === 'always') return false;
  try {
    if (frequency === 'once_per_day') {
      return localStorage.getItem(storageKey) === todayISO;
    }
    return sessionStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

export default function PopupBannerPlugin({ config = {}, isHome = false }) {
  const title = (config.title || 'ประกาศสำคัญโรงเรียน').trim();
  const imageUrl = (config.image_url || '').trim();
  const message = (config.message || '').trim();
  const linkUrl = (config.link_url || '').trim();
  const linkLabel = (config.link_label || 'ดูรายละเอียดเพิ่มเติม').trim();
  const closeLabel = (config.close_label || 'ปิดหน้าต่าง').trim();
  const startDate = (config.start_date || '').trim();
  const endDate = (config.end_date || '').trim();
  const frequency = config.frequency || 'per_session';

  const hasContent = Boolean(imageUrl || message);
  const todayISO = getTodayLocalISO();
  const inDateWindow = (!startDate || todayISO >= startDate) && (!endDate || todayISO <= endDate);

  const storageKey = useMemo(
    () => `ppk_popup_dismissed_${hashSignature(`${title}|${imageUrl}|${message}|${linkUrl}`)}`,
    [title, imageUrl, message, linkUrl]
  );

  const [dismissed, setDismissed] = useState(() => isDismissed(storageKey, frequency, todayISO));
  const [imgFailed, setImgFailed] = useState(false);

  const isVisible = isHome && hasContent && inDateWindow && !dismissed;

  const handleClose = () => {
    setDismissed(true);
    try {
      if (frequency === 'once_per_day') {
        localStorage.setItem(storageKey, todayISO);
      } else if (frequency !== 'always') {
        sessionStorage.setItem(storageKey, '1');
      }
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!isVisible) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isVisible) return null;

  const isExternalLink = /^https?:\/\//i.test(linkUrl);

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-emerald-100 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="w-4 h-4 shrink-0" />
            <h3 className="text-sm font-bold text-white truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label={closeLabel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {imageUrl && !imgFailed && (
            <div className="bg-slate-50 flex items-center justify-center">
              <img
                src={imageUrl}
                alt={title}
                onError={() => setImgFailed(true)}
                className="w-full max-h-[58vh] object-contain"
              />
            </div>
          )}

          {message && (
            <div className="p-5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {message}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          {linkUrl && (
            <a
              href={linkUrl}
              target={isExternalLink ? '_blank' : undefined}
              rel={isExternalLink ? 'noopener noreferrer' : undefined}
              onClick={handleClose}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition shadow-xs"
            >
              <span>{linkLabel}</span>
              {isExternalLink && <ExternalLink className="w-3.5 h-3.5" />}
            </a>
          )}
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl bg-slate-200/80 hover:bg-slate-300/80 text-slate-800 text-xs font-semibold transition cursor-pointer"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
