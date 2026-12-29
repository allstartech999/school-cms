import { useEffect, useState, useCallback, useRef } from 'react';
import { X } from 'lucide-react';

export const INTRO_ANIMATION_STYLES = [
  {
    id: 'none',
    title: 'ไม่มี (ปิดใช้งาน)',
    desc: 'เข้าสู่หน้าแรกทันที ไม่มีหน้าจอเปิดตัว',
    durationMs: 0,
  },
  {
    id: 'curtain',
    title: 'ม่านโรงละคร',
    desc: 'ม่านคู่สีธีมโรงเรียนแหวกออกจากตรงกลาง พร้อมเส้นแสงสีทองเผยโลโก้',
    durationMs: 2600,
  },
  {
    id: 'iris',
    title: 'ช่องแสงวงกลม',
    desc: 'วงแหวนเรขาคณิตหมุนรอบตราโรงเรียน แล้วเปิดช่องแสงวงกลมขยายเต็มจอ',
    durationMs: 2500,
  },
  {
    id: 'prism',
    title: 'ปริซึมคลี่ตัว',
    desc: 'แถบกระจกแนวตั้งไล่เฉดสีสลับสไลด์เปิดฉากแบบจังหวะดนตรี',
    durationMs: 2500,
  },
  {
    id: 'aurora',
    title: 'แสงออโรรา & ดวงดาว',
    desc: 'กลุ่มแสงเหนือสีธีมโรงเรียนหมุนวนพร้อมละอองดาวระยิบระยับ',
    durationMs: 2700,
  },
  {
    id: 'origami',
    title: 'กรอบกระจกเรขาคณิต',
    desc: 'เส้นกรอบ SVG วาดตัวเองรอบชื่อโรงเรียน แล้วบานกระจกกางออกเผยหน้าแรก',
    durationMs: 2600,
  },
  {
    id: 'kinetic',
    title: 'ตัวอักษรทรงพลัง',
    desc: 'ชื่อโรงเรียนเลื่อนขึ้นแบบมาส์กทีละชั้น พร้อมเส้นแสงวิ่งแล้วฉากยกตัวขึ้น',
    durationMs: 2400,
  },
];

const VALID_INTRO_IDS = new Set(INTRO_ANIMATION_STYLES.map((s) => s.id));
const SESSION_KEY = 'school_cms_intro_played';

const AURORA_STARS = [
  { left: '12%', top: '22%', size: 3, delay: '0s', dur: '2.2s' },
  { left: '24%', top: '74%', size: 2, delay: '0.2s', dur: '2.6s' },
  { left: '36%', top: '18%', size: 2.5, delay: '0.4s', dur: '2.1s' },
  { left: '48%', top: '82%', size: 3, delay: '0.1s', dur: '2.4s' },
  { left: '62%', top: '16%', size: 2, delay: '0.5s', dur: '2.5s' },
  { left: '74%', top: '68%', size: 3.5, delay: '0.3s', dur: '2.3s' },
  { left: '84%', top: '28%', size: 2.5, delay: '0.15s', dur: '2.7s' },
  { left: '18%', top: '50%', size: 2, delay: '0.6s', dur: '2.0s' },
  { left: '89%', top: '56%', size: 2, delay: '0.45s', dur: '2.4s' },
  { left: '54%', top: '32%', size: 1.5, delay: '0.35s', dur: '2.2s' },
  { left: '42%', top: '60%', size: 2, delay: '0.25s', dur: '2.5s' },
  { left: '70%', top: '40%', size: 2.5, delay: '0.55s', dur: '2.1s' },
];

export function normalizeIntroAnimation(value) {
  const v = typeof value === 'string' ? value.trim() : '';
  return VALID_INTRO_IDS.has(v) ? v : 'none';
}

export function getIntroDuration(variant) {
  const found = INTRO_ANIMATION_STYLES.find((s) => s.id === variant);
  return found ? found.durationMs : 2500;
}

export default function IntroAnimation({
  variant = 'none',
  siteSettings = {},
  previewMode = false,
  oncePerSession = true,
  onFinish,
}) {
  const normalized = normalizeIntroAnimation(variant);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'playing' | 'exiting' | 'done'
  const finishCalledRef = useRef(false);
  const timersRef = useRef([]);

  const schoolName = siteSettings?.school_name || 'โรงเรียนของเรา';
  const schoolNameEn = siteSettings?.school_name_en || '';
  const schoolSubtitle = siteSettings?.school_motto || siteSettings?.school_subtitle || '';
  const logoUrl = siteSettings?.logo_url || '/images/placeholder-logo.svg';

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const complete = useCallback(() => {
    if (finishCalledRef.current) return;
    finishCalledRef.current = true;
    clearTimers();
    if (!previewMode && oncePerSession) {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }
    setPhase('done');
    if (typeof onFinish === 'function') {
      onFinish();
    }
  }, [clearTimers, onFinish, oncePerSession, previewMode]);

  const handleSkip = useCallback(() => {
    if (phase === 'done' || phase === 'idle') return;
    clearTimers();
    setPhase('exiting');
    const t = window.setTimeout(complete, 220);
    timersRef.current.push(t);
  }, [clearTimers, complete, phase]);

  useEffect(() => {
    finishCalledRef.current = false;
    clearTimers();

    if (normalized === 'none') {
      setPhase('done');
      return undefined;
    }

    if (!previewMode) {
      if (oncePerSession) {
        try {
          if (sessionStorage.getItem(SESSION_KEY) === '1') {
            setPhase('done');
            return undefined;
          }
        } catch {
          // ignore storage errors
        }
      }
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setPhase('done');
        return undefined;
      }
    }

    setPhase('playing');
    const duration = getIntroDuration(normalized);
    const exitLead = 680;
    const tExit = window.setTimeout(() => setPhase('exiting'), Math.max(800, duration - exitLead));
    const tDone = window.setTimeout(complete, duration);
    timersRef.current.push(tExit, tDone);

    return () => {
      clearTimers();
    };
  }, [normalized, previewMode, oncePerSession, clearTimers, complete]);

  useEffect(() => {
    if (phase !== 'playing' && phase !== 'exiting') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleSkip();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [phase, handleSkip]);

  if (normalized === 'none' || phase === 'idle' || phase === 'done') {
    return null;
  }

  const isExiting = phase === 'exiting';

  const brandEmblem = (ringClass = '') => (
    <div className="relative flex flex-col items-center text-center px-6 max-w-xl mx-auto select-none">
      <div className={`relative mb-5 flex items-center justify-center ${ringClass}`}>
        <div
          className="absolute inset-0 rounded-full blur-2xl opacity-55"
          style={{
            background:
              'radial-gradient(circle, var(--color-emerald-400, #34d399) 0%, var(--color-teal-500, #14b8a6) 45%, transparent 72%)',
            transform: 'scale(1.45)',
          }}
        />
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/95 shadow-2xl p-2.5 flex items-center justify-center ring-4 ring-white/25">
          <img
            src={logoUrl}
            alt={schoolName}
            className="w-full h-full object-contain rounded-full"
            onError={(e) => {
              e.currentTarget.src = '/images/placeholder-logo.svg';
            }}
          />
        </div>
      </div>
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)] leading-snug">
        {schoolName}
      </h2>
      {schoolNameEn && (
        <p className="mt-1.5 text-xs sm:text-sm uppercase tracking-[0.26em] text-emerald-100/90 font-medium">
          {schoolNameEn}
        </p>
      )}
      {schoolSubtitle && (
        <p className="mt-2.5 text-sm sm:text-base text-white/80 font-light line-clamp-2 max-w-md">
          {schoolSubtitle}
        </p>
      )}
    </div>
  );

  return (
    <div
      className={`fixed inset-0 h-[100dvh] w-full z-[120] overflow-hidden overscroll-none flex items-center justify-center transition-opacity duration-300 ${
        isExiting ? 'pointer-events-none' : ''
      }`}
      data-testid="intro-animation-overlay"
      data-intro-variant={normalized}
      data-intro-phase={phase}
      role="presentation"
      aria-hidden="false"
    >
      {/* Skip button */}
      <button
        type="button"
        onClick={handleSkip}
        className={`fixed z-[130] top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium text-white/90 hover:text-white bg-black/35 hover:bg-black/55 backdrop-blur-md border border-white/25 transition cursor-pointer ${
          isExiting ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <span>{previewMode ? 'ปิดตัวอย่าง' : 'ข้าม'}</span>
        <X className="w-3.5 h-3.5" />
      </button>

      {/* ============================================================
          1. GRAND CURTAIN (ม่านโรงละคร)
          ============================================================ */}
      {normalized === 'curtain' && (
        <>
          <div
            className={`absolute inset-y-0 left-0 w-1/2 intro-curtain-left ${isExiting ? 'is-exit' : ''}`}
            style={{
              background:
                'linear-gradient(105deg, var(--color-emerald-950, #022c22) 0%, var(--color-emerald-800, #065f46) 55%, var(--color-emerald-900, #064e3b) 100%)',
              boxShadow: 'inset -18px 0 40px rgba(0,0,0,0.42)',
            }}
          >
            <div className="absolute inset-0 opacity-25 intro-curtain-folds" />
            <div className="absolute inset-y-0 right-0 w-[3px] bg-gradient-to-b from-amber-200/20 via-amber-300/90 to-amber-200/20 shadow-[0_0_24px_rgba(252,211,77,0.8)]" />
          </div>
          <div
            className={`absolute inset-y-0 right-0 w-1/2 intro-curtain-right ${isExiting ? 'is-exit' : ''}`}
            style={{
              background:
                'linear-gradient(255deg, var(--color-emerald-950, #022c22) 0%, var(--color-emerald-800, #065f46) 55%, var(--color-emerald-900, #064e3b) 100%)',
              boxShadow: 'inset 18px 0 40px rgba(0,0,0,0.42)',
            }}
          >
            <div className="absolute inset-0 opacity-25 intro-curtain-folds" />
            <div className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-amber-200/20 via-amber-300/90 to-amber-200/20 shadow-[0_0_24px_rgba(252,211,77,0.8)]" />
          </div>
          <div
            className={`relative z-10 intro-brand-pop ${isExiting ? 'is-exit' : ''}`}
          >
            {brandEmblem('intro-logo-rise')}
          </div>
        </>
      )}

      {/* ============================================================
          2. CINEMATIC IRIS (ช่องแสงวงกลม)
          ============================================================ */}
      {normalized === 'iris' && (
        <div
          className={`absolute inset-0 flex items-center justify-center intro-iris-mask ${isExiting ? 'is-exit' : ''}`}
          style={{
            background:
              'radial-gradient(circle at center, var(--color-emerald-800, #065f46) 0%, var(--color-emerald-950, #022c22) 72%, #020617 100%)',
          }}
        >
          {/* Orbiting concentric rings */}
          <div className="absolute w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full border border-emerald-300/20 intro-ring-spin" />
          <div className="absolute w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] rounded-full border border-dashed border-white/25 intro-ring-spin-reverse" />
          <div className="absolute w-[180px] h-[180px] sm:w-[220px] sm:h-[220px] rounded-full border-2 border-emerald-300/40 intro-ring-pulse" />
          <div className={`relative z-10 intro-brand-pop ${isExiting ? 'is-exit' : ''}`}>
            {brandEmblem()}
          </div>
        </div>
      )}

      {/* ============================================================
          3. PRISM SLICES (ปริซึมคลี่ตัว)
          ============================================================ */}
      {normalized === 'prism' && (
        <>
          <div className="absolute inset-0 flex">
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
              const isEven = idx % 2 === 0;
              return (
                <div
                  key={idx}
                  className={`flex-1 h-full intro-prism-slice ${
                    isEven ? 'intro-prism-up' : 'intro-prism-down'
                  } ${isExiting ? 'is-exit' : ''}`}
                  style={{
                    transitionDelay: `${idx * 55}ms`,
                    animationDelay: `${idx * 45}ms`,
                    background: `linear-gradient(180deg, var(--color-emerald-950, #022c22) 0%, ${
                      isEven ? 'var(--color-emerald-800, #065f46)' : 'var(--color-teal-700, #0f766e)'
                    } 52%, var(--color-emerald-950, #022c22) 100%)`,
                    borderRight: idx < 6 ? '1px solid rgba(255,255,255,0.08)' : 'none',
                  }}
                />
              );
            })}
          </div>
          <div className={`relative z-10 intro-brand-pop ${isExiting ? 'is-exit' : ''}`}>
            {brandEmblem()}
          </div>
        </>
      )}

      {/* ============================================================
          4. AURORA BLOOM (แสงออโรรา & ดวงดาว)
          ============================================================ */}
      {normalized === 'aurora' && (
        <div
          className={`absolute inset-0 flex items-center justify-center bg-[#040d12] intro-aurora-fade ${
            isExiting ? 'is-exit' : ''
          }`}
        >
          <div
            className="absolute -top-1/3 -left-1/4 w-[80vw] h-[80vw] max-w-[900px] max-h-[900px] rounded-full blur-[90px] opacity-60 intro-aurora-blob-1"
            style={{ background: 'var(--color-emerald-500, #10b981)' }}
          />
          <div
            className="absolute -bottom-1/3 -right-1/4 w-[75vw] h-[75vw] max-w-[850px] max-h-[850px] rounded-full blur-[100px] opacity-55 intro-aurora-blob-2"
            style={{ background: 'var(--color-teal-400, #2dd4bf)' }}
          />
          <div
            className="absolute top-1/4 right-1/4 w-[45vw] h-[45vw] max-w-[520px] max-h-[520px] rounded-full blur-[80px] opacity-35 intro-aurora-blob-3"
            style={{ background: 'var(--color-emerald-300, #6ee7b7)' }}
          />
          {/* Floating stars */}
          {AURORA_STARS.map((star, idx) => (
            <span
              key={idx}
              className="absolute rounded-full bg-white intro-star-float"
              style={{
                left: star.left,
                top: star.top,
                width: star.size,
                height: star.size,
                animationDelay: star.delay,
                animationDuration: star.dur,
                boxShadow: '0 0 10px rgba(255,255,255,0.9)',
              }}
            />
          ))}
          <div className={`relative z-10 intro-brand-pop ${isExiting ? 'is-exit' : ''}`}>
            {brandEmblem()}
          </div>
        </div>
      )}

      {/* ============================================================
          5. GLASS SHUTTERS / ORIGAMI (กรอบกระจกเรขาคณิต)
          ============================================================ */}
      {normalized === 'origami' && (
        <div
          className={`absolute inset-0 flex items-center justify-center intro-origami-bg ${
            isExiting ? 'is-exit' : ''
          }`}
          style={{
            background:
              'linear-gradient(135deg, var(--color-emerald-950, #022c22) 0%, var(--color-emerald-900, #064e3b) 50%, var(--color-teal-900, #134e4a) 100%)',
          }}
        >
          {/* Decorative diamond backdrop */}
          <div
            className={`absolute w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] border border-white/15 bg-white/[0.04] backdrop-blur-sm intro-diamond ${
              isExiting ? 'is-exit' : ''
            }`}
          />
          <div className={`relative z-10 w-[min(92vw,520px)] px-6 py-10 sm:py-12 intro-brand-pop ${isExiting ? 'is-exit' : ''}`}>
            {/* Animated SVG frame */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 520 320"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <rect
                x="6"
                y="6"
                width="508"
                height="308"
                rx="22"
                fill="none"
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="2"
                className="intro-svg-stroke"
              />
              <rect
                x="14"
                y="14"
                width="492"
                height="292"
                rx="16"
                fill="none"
                stroke="var(--color-emerald-300, #6ee7b7)"
                strokeWidth="1"
                strokeOpacity="0.65"
                className="intro-svg-stroke-delayed"
              />
            </svg>
            {brandEmblem()}
          </div>
        </div>
      )}

      {/* ============================================================
          6. KINETIC REVEAL (ตัวอักษรทรงพลัง)
          ============================================================ */}
      {normalized === 'kinetic' && (
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center px-6 intro-kinetic-sheet ${
            isExiting ? 'is-exit' : ''
          }`}
          style={{
            background:
              'linear-gradient(160deg, #071412 0%, var(--color-emerald-950, #022c22) 55%, var(--color-emerald-900, #064e3b) 100%)',
          }}
        >
          <div className="max-w-2xl w-full flex flex-col items-center text-center">
            <div className="overflow-hidden mb-4">
              <div className="intro-kinetic-item" style={{ animationDelay: '0.05s' }}>
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/95 p-2 shadow-2xl mx-auto ring-2 ring-emerald-300/40">
                  <img
                    src={logoUrl}
                    alt={schoolName}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.src = '/images/placeholder-logo.svg';
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="overflow-hidden">
              <h2
                className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-tight intro-kinetic-item"
                style={{ animationDelay: '0.18s' }}
              >
                {schoolName}
              </h2>
            </div>
            {schoolNameEn && (
              <div className="overflow-hidden mt-2">
                <p
                  className="text-xs sm:text-sm uppercase tracking-[0.3em] text-emerald-300 font-semibold intro-kinetic-item"
                  style={{ animationDelay: '0.32s' }}
                >
                  {schoolNameEn}
                </p>
              </div>
            )}
            {/* Progress / light sweep line */}
            <div className="mt-7 w-48 sm:w-64 h-[2px] bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full intro-kinetic-bar"
                style={{
                  background:
                    'linear-gradient(90deg, var(--color-emerald-400, #34d399), #ffffff, var(--color-teal-300, #5eead4))',
                }}
              />
            </div>
            {schoolSubtitle && (
              <div className="overflow-hidden mt-4">
                <p
                  className="text-sm text-white/75 line-clamp-1 intro-kinetic-item"
                  style={{ animationDelay: '0.45s' }}
                >
                  {schoolSubtitle}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
