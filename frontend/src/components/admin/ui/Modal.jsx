import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

let activeModalLocks = 0;
let savedBodyOverflow = '';
let savedBodyPaddingRight = '';

function lockBodyScroll() {
  if (activeModalLocks === 0) {
    savedBodyOverflow = document.body.style.overflow;
    savedBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      const currentPaddingRight = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPaddingRight + scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';
  }
  activeModalLocks += 1;
}

function unlockBodyScroll() {
  activeModalLocks = Math.max(0, activeModalLocks - 1);
  if (activeModalLocks === 0) {
    document.body.style.overflow = savedBodyOverflow;
    document.body.style.paddingRight = savedBodyPaddingRight;
  }
}

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-lg',
  fullScreen = false,
  closeOnBackdrop = true,
  headerActions = null,
  children,
  footer = null,
  ariaLabel,
  zIndexClass = 'z-50',
  bodyClassName = 'flex-1 overflow-y-auto',
}) {
  const containerRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement;
    lockBodyScroll();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onCloseRef.current) {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && containerRef.current) {
        const focusableEls = Array.from(
          containerRef.current.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);

        if (focusableEls.length === 0) {
          e.preventDefault();
          containerRef.current.focus();
          return;
        }

        const first = focusableEls[0];
        const last = focusableEls[focusableEls.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || active === containerRef.current || !containerRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (active === last || !containerRef.current.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // Move focus inside dialog
    const timer = requestAnimationFrame(() => {
      if (containerRef.current) {
        const focusable = containerRef.current.querySelector(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable && typeof focusable.focus === 'function') {
          focusable.focus();
        } else {
          containerRef.current.focus();
        }
      }
    });

    return () => {
      cancelAnimationFrame(timer);
      window.removeEventListener('keydown', handleKeyDown);
      unlockBodyScroll();
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  if (fullScreen) {
    return (
      <div
        className={`fixed inset-0 ${zIndexClass} bg-neutral-100 flex flex-col`}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel || title || 'หน้าต่างแก้ไข'}
      >
        <div
          ref={containerRef}
          tabIndex={-1}
          className="flex flex-col w-full h-full outline-none overflow-hidden"
        >
          {(title || onClose || headerActions) && (
            <div className="sticky top-0 z-20 bg-white border-b border-neutral-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-3 shrink-0 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                {icon && <div className="shrink-0">{icon}</div>}
                <div className="min-w-0">
                  {title && (
                    <h2 className="text-base sm:text-lg font-bold text-neutral-900 truncate">
                      {title}
                    </h2>
                  )}
                  {subtitle && (
                    <p className="text-xs text-neutral-500 truncate hidden sm:block">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {headerActions}
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="ปิดหน้าต่าง"
                    className="w-9 h-9 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className={bodyClassName}>
            {children}
          </div>

          {footer && (
            <div className="sticky bottom-0 z-20 bg-white border-t border-neutral-200 px-4 sm:px-6 py-3 shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto`}
      onClick={() => {
        if (closeOnBackdrop && onClose) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel || title || 'หน้าต่างโต้ตอบ'}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        className={`bg-white rounded-2xl sm:rounded-3xl ${maxWidthClass} w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-neutral-200 relative my-auto p-5 sm:p-6 outline-none`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-neutral-100 mb-4">
            <div className="flex items-start gap-2.5 min-w-0">
              {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
              <div className="min-w-0">
                {title && (
                  <h3 className="text-base font-bold text-neutral-900">
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        {children}
        {footer && (
          <div className="pt-4 mt-4 border-t border-neutral-100">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
