import { useEffect, useState } from 'react';
import { MessageCircle, Phone, ArrowUp } from 'lucide-react';

export default function FloatingChatPlugin({ config = {} }) {
  const lineUrl = (config.line_url || '').trim();
  const messengerUrl = (config.messenger_url || '').trim();
  const phoneNumber = (config.phone_number || '').trim();
  const showBackToTop = config.show_back_to_top === true || config.show_back_to_top === 'true';
  const position = config.position === 'left' ? 'left' : 'right';
  const tooltipText = (config.tooltip_text || 'ติดต่อสอบถาม').trim();

  const [showScrollBtn, setShowScrollBtn] = useState(false);

  useEffect(() => {
    if (!showBackToTop) return;
    const onScroll = () => setShowScrollBtn(window.scrollY > 300);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [showBackToTop]);

  const hasAnyButton = Boolean(lineUrl || messengerUrl || phoneNumber || (showBackToTop && showScrollBtn));
  if (!hasAnyButton) return null;

  // Avoid overlap with AdaptiveModeSwitcher (bottom-6 right-6 desktop / bottom-20 right-3 mobile)
  const positionClass =
    position === 'left'
      ? 'bottom-20 left-3 md:bottom-6 md:left-6'
      : 'bottom-36 right-3 md:bottom-22 md:right-6';

  const sanitizedPhone = phoneNumber.replace(/[^0-9+]/g, '');

  return (
    <div className={`fixed z-40 print:hidden flex flex-col gap-2.5 items-center ${positionClass}`}>
      {showBackToTop && showScrollBtn && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          title="กลับขึ้นด้านบน"
          aria-label="กลับขึ้นด้านบน"
          className="w-11 h-11 rounded-full bg-slate-800/90 hover:bg-slate-900 text-white shadow-lg border border-white/15 flex items-center justify-center transition transform hover:scale-105 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {phoneNumber && sanitizedPhone && (
        <a
          href={`tel:${sanitizedPhone}`}
          title={`โทร ${phoneNumber}`}
          aria-label={`โทร ${phoneNumber}`}
          className="w-11 h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center transition transform hover:scale-105"
        >
          <Phone className="w-4 h-4" />
        </a>
      )}

      {messengerUrl && (
        <a
          href={messengerUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`${tooltipText} (Messenger)`}
          aria-label="ติดต่อผ่าน Messenger"
          className="w-11 h-11 rounded-full bg-[#0084FF] hover:bg-[#0073E6] text-white shadow-lg shadow-blue-500/30 flex items-center justify-center transition transform hover:scale-105"
        >
          <MessageCircle className="w-5 h-5" />
        </a>
      )}

      {lineUrl && (
        <a
          href={lineUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`${tooltipText} (LINE)`}
          aria-label="ติดต่อผ่าน LINE"
          className="w-11 h-11 rounded-full bg-[#06C755] hover:bg-[#05B34C] text-white shadow-lg shadow-green-500/30 flex items-center justify-center font-extrabold text-[11px] tracking-tight transition transform hover:scale-105"
        >
          LINE
        </a>
      )}
    </div>
  );
}
