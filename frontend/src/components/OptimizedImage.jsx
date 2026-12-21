import React, { useState } from 'react';
import { FileText, Trophy, ImageIcon } from 'lucide-react';

const PLACEHOLDER_META = {
  '/images/placeholder-news.svg': {
    Icon: FileText,
    title: 'ข่าวสารและประชาสัมพันธ์',
    gradient: 'from-emerald-900 via-emerald-700 to-teal-700',
  },
  '/images/placeholder-award.svg': {
    Icon: Trophy,
    title: 'ผลงานและความภาคภูมิใจ',
    gradient: 'from-emerald-950 via-emerald-800 to-teal-800',
  },
  '/images/placeholder-gallery.svg': {
    Icon: ImageIcon,
    title: 'ภาพกิจกรรมโรงเรียน',
    gradient: 'from-emerald-800 via-teal-700 to-emerald-900',
  },
};

/**
 * Generate an optimized image URL similar to Next.js /_next/image
 * @param {string} src - The original image source path (e.g. /uploads/... or /images/...)
 * @param {Object} options - Optimization options
 * @param {number} [options.width] - Target width in pixels
 * @param {number} [options.quality=75] - Compression quality (10-100)
 * @param {string} [options.format] - Explicit format (webp, jpeg, png)
 * @returns {string} Optimized image URL
 */
export function getOptimizedImageUrl(src, options = {}) {
  if (!src || typeof src !== 'string') return '';

  // If already a full external URL (http/https) not belonging to our domain, return as-is
  if (src.startsWith('http://') || src.startsWith('https://')) {
    // If it's a URL on the current host, strip origin
    try {
      const parsed = new URL(src);
      if (typeof window !== 'undefined' && parsed.host === window.location.host) {
        src = parsed.pathname;
      } else {
        return src;
      }
    } catch {
      return src;
    }
  }

  // SVGs or data URIs should not be raster-optimized
  if (src.endsWith('.svg') || src.startsWith('data:')) {
    return src;
  }

  const { width, quality = 75, format } = options;

  // Next.js style query parameters on /api/v1/images
  const params = new URLSearchParams();
  params.set('url', src);
  if (width && width > 0) {
    params.set('w', String(Math.round(width)));
  }
  if (quality && quality > 0) {
    params.set('q', String(quality));
  }
  if (format) {
    params.set('format', format);
  }

  return `/api/v1/images?${params.toString()}`;
}

/**
 * Generate a responsive srcSet string
 * @param {string} src - Image source
 * @param {number[]} widths - Array of widths
 * @param {number} quality - Quality level
 * @returns {string} srcSet string
 */
export function getOptimizedSrcSet(src, widths = [384, 640, 750, 1080, 1200], quality = 75) {
  if (!src || src.endsWith('.svg') || src.startsWith('data:')) return '';
  return widths
    .map(w => `${getOptimizedImageUrl(src, { width: w, quality })} ${w}w`)
    .join(', ');
}

/**
 * OptimizedImage Component
 * Drop-in high-performance image component inspired by Next.js <Image />
 */
export default function OptimizedImage({
  src,
  alt = '',
  width,
  height,
  className = '',
  priority = false,
  quality = 75,
  sizes,
  fallbackSrc = '/images/placeholder-news.svg',
  responsive = false,
  style,
  onLoad,
  wrapperClassName = '',
  ...rest
}) {
  const [imgSrc, setImgSrc] = useState(() => {
    if (!src) return fallbackSrc;
    return getOptimizedImageUrl(src, { width, quality });
  });
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = React.useRef(null);

  // Update src when prop changes
  React.useEffect(() => {
    if (!src) {
      setImgSrc(fallbackSrc);
      return;
    }
    setHasError(false);
    setIsLoaded(false);
    setImgSrc(getOptimizedImageUrl(src, { width, quality }));
  }, [src, width, quality, fallbackSrc]);

  // Handle cached images that are already complete on mount
  React.useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [imgSrc]);

  const handleError = (e) => {
    if (!hasError && fallbackSrc && imgSrc !== fallbackSrc) {
      setHasError(true);
      setImgSrc(fallbackSrc);
    } else {
      setIsLoaded(true);
    }
  };

  const handleLoad = (e) => {
    setIsLoaded(true);
    if (onLoad) onLoad(e);
  };

  const srcSet = responsive && !hasError ? getOptimizedSrcSet(src, [384, 640, 750, 1080, 1200], quality) : undefined;

  const isFullWidth = className.includes('w-full');
  const isFullHeight = className.includes('h-full');
  const roundedMatch = className.match(/\brounded(?:-[a-z0-9]+)?\b/g);
  const roundedClass = roundedMatch ? roundedMatch.join(' ') : '';

  const placeholderMeta = PLACEHOLDER_META[imgSrc];
  if (placeholderMeta) {
    const { Icon, title, gradient } = placeholderMeta;
    return (
      <div
        className={`relative overflow-hidden flex flex-col items-center justify-center bg-gradient-to-br ${gradient} text-white select-none ${isFullWidth ? 'w-full' : ''} ${isFullHeight ? 'h-full' : ''} ${roundedClass} ${wrapperClassName}`}
        style={{
          aspectRatio: !isFullHeight && width && height ? `${width} / ${height}` : undefined,
          ...style,
        }}
        role="img"
        aria-label={alt || title}
      >
        <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full border border-white/15" />
        <div className="pointer-events-none absolute -bottom-12 -left-10 w-40 h-40 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border border-white/10" />
        <div className="relative z-10 w-11 h-11 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-xs flex items-center justify-center mb-2 shadow-sm">
          <Icon className="w-5 h-5 text-white/95" />
        </div>
        <span className="relative z-10 text-[11px] sm:text-xs font-bold text-white/95 tracking-wide px-3 text-center line-clamp-1">
          {title}
        </span>
      </div>
    );
  }

  return (
    <div 
      className={`relative overflow-hidden ${isFullWidth ? 'w-full' : ''} ${isFullHeight ? 'h-full' : ''} ${roundedClass} ${wrapperClassName}`}
      style={{
        aspectRatio: !isFullHeight && width && height ? `${width} / ${height}` : undefined,
        ...style
      }}
    >
      {/* Skeleton Shimmer Loading Placeholder (smooth cross-fade on load) */}
      <div 
        className={`absolute inset-0 skeleton-shimmer z-10 pointer-events-none transition-opacity duration-300 ${
          isLoaded ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      />

      <img
        ref={imgRef}
        src={imgSrc}
        alt={alt}
        width={width}
        height={height}
        className={`${className} transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        sizes={sizes || (responsive ? '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw' : undefined)}
        srcSet={srcSet}
        onError={handleError}
        onLoad={handleLoad}
        {...rest}
      />
    </div>
  );
}
