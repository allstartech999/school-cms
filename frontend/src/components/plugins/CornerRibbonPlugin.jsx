export default function CornerRibbonPlugin({ config = {} }) {
  const preset = config.style_preset || 'black_bow';
  const imageUrl = (config.image_url || '').trim();
  const label = (config.label || '').trim();
  const position = config.position === 'top_left' ? 'top_left' : 'top_right';
  const linkUrl = (config.link_url || '').trim();

  const isLeft = position === 'top_left';
  const cornerClass = isLeft ? 'top-0 left-0' : 'top-0 right-0';

  let inner = null;

  if (preset === 'custom_image' && imageUrl) {
    inner = (
      <img
        src={imageUrl}
        alt={label || 'ribbon'}
        className="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-md select-none"
      />
    );
  } else if (preset === 'gold_banner' || preset === 'emerald_badge') {
    const bgClass =
      preset === 'gold_banner'
        ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-amber-950 border-amber-300'
        : 'bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 text-white border-emerald-300';
    const rotateClass = isLeft
      ? '-rotate-45 -translate-x-8 translate-y-6'
      : 'rotate-45 translate-x-8 translate-y-6';

    inner = (
      <div className={`w-40 py-1.5 text-center text-[11px] font-bold shadow-lg border-y ${bgClass} ${rotateClass}`}>
        {label || (preset === 'gold_banner' ? 'ทรงพระเจริญ' : 'ยินดีต้อนรับ')}
      </div>
    );
  } else {
    // Crisp SVG black mourning bow ribbon
    inner = (
      <svg
        width="76"
        height="76"
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md ${isLeft ? '-scale-x-100' : ''}`}
        aria-label={label || 'ริบบิ้นไว้อาลัย'}
      >
        <path d="M52 24 C66 8, 76 16, 62 32 C56 38, 46 34, 42 30 Z" fill="#171717" />
        <path d="M40 28 C26 14, 16 24, 30 38 C36 44, 44 38, 46 32 Z" fill="#262626" />
        <path d="M42 32 L54 68 L44 62 L38 40 Z" fill="#171717" />
        <path d="M48 30 L72 56 L61 55 L44 36 Z" fill="#0a0a0a" />
        <circle cx="44" cy="31" r="6" fill="#0a0a0a" stroke="#404040" strokeWidth="1.5" />
      </svg>
    );
  }

  return (
    <div className={`fixed ${cornerClass} z-45 pointer-events-none print:hidden overflow-hidden`}>
      {linkUrl ? (
        <a
          href={linkUrl}
          target={/^https?:\/\//i.test(linkUrl) ? '_blank' : undefined}
          rel={/^https?:\/\//i.test(linkUrl) ? 'noopener noreferrer' : undefined}
          className="block pointer-events-auto"
        >
          {inner}
        </a>
      ) : (
        inner
      )}
    </div>
  );
}
