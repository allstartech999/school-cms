import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

function clamp(num, min, max) {
  return Math.min(Math.max(num, min), max);
}

function isValidHex(hex) {
  return /^#[0-9a-fA-F]{6}$/.test((hex || '').trim());
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  const toHex = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

function hsvToRgb(h, s, v) {
  const c = v * s;
  const hh = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = v - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hh < 1) [r1, g1, b1] = [c, x, 0];
  else if (hh < 2) [r1, g1, b1] = [x, c, 0];
  else if (hh < 3) [r1, g1, b1] = [0, c, x];
  else if (hh < 4) [r1, g1, b1] = [0, x, c];
  else if (hh < 5) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: (r1 + m) * 255,
    g: (g1 + m) * 255,
    b: (b1 + m) * 255,
  };
}

function hsvToHex(h, s, v) {
  const { r, g, b } = hsvToRgb(h, s, v);
  return rgbToHex(r, g, b);
}

export default function ColorPicker({
  id,
  label,
  value = '#059669',
  onChange,
  fallback = '#059669',
}) {
  const safeHex = isValidHex(value) ? value.trim().toUpperCase() : fallback;
  const [hsv, setHsv] = useState(() => {
    const { r, g, b } = hexToRgb(safeHex);
    return rgbToHsv(r, g, b);
  });
  const [hexInput, setHexInput] = useState(value || fallback);
  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState(null);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const lastEmittedRef = useRef(safeHex);
  const areaRef = useRef(null);
  const hueRef = useRef(null);

  const updatePopoverPosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const margin = 12;
    const popW = Math.min(320, window.innerWidth - margin * 2);
    const estH = 345;
    let left = rect.left;
    if (left + popW > window.innerWidth - margin) {
      left = Math.max(margin, rect.right - popW);
    }
    let top = rect.bottom + 8;
    if (top + estH > window.innerHeight - margin && rect.top - estH - 8 >= margin) {
      top = rect.top - estH - 8;
    } else if (top + estH > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - estH - margin);
    }
    setPopoverStyle({
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      width: `${Math.round(popW)}px`,
      maxHeight: `${Math.max(240, window.innerHeight - margin * 2)}px`,
      overflowY: 'auto',
      zIndex: 70,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePopoverPosition();
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updatePopoverPosition();
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePopoverPosition]);

  // Sync internal HSV when parent updates value externally (e.g. clicking a preset or reset)
  useEffect(() => {
    setHexInput(value || fallback);
    if (isValidHex(value)) {
      const normalized = value.trim().toUpperCase();
      if (normalized !== lastEmittedRef.current) {
        lastEmittedRef.current = normalized;
        const { r, g, b } = hexToRgb(normalized);
        const next = rgbToHsv(r, g, b);
        setHsv((prev) => ({
          h: next.s === 0 ? prev.h : next.h,
          s: next.s,
          v: next.v,
        }));
      }
    }
  }, [value, fallback]);

  const emitHsv = useCallback(
    (nextHsv) => {
      setHsv(nextHsv);
      const hex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
      lastEmittedRef.current = hex;
      setHexInput(hex);
      onChange?.(hex);
    },
    [onChange]
  );

  const updateAreaFromPointer = useCallback(
    (clientX, clientY) => {
      const rect = areaRef.current?.getBoundingClientRect();
      if (!rect) return;
      const s = clamp((clientX - rect.left) / rect.width, 0, 1);
      const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
      emitHsv({ ...hsv, s, v });
    },
    [hsv, emitHsv]
  );

  const updateHueFromPointer = useCallback(
    (clientX) => {
      const rect = hueRef.current?.getBoundingClientRect();
      if (!rect) return;
      const h = clamp((clientX - rect.left) / rect.width, 0, 1) * 360;
      emitHsv({ ...hsv, h });
    },
    [hsv, emitHsv]
  );

  const handleAreaPointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    updateAreaFromPointer(e.clientX, e.clientY);
  };

  const handleAreaPointerMove = (e) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    updateAreaFromPointer(e.clientX, e.clientY);
  };

  const handleHuePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    updateHueFromPointer(e.clientX);
  };

  const handleHuePointerMove = (e) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    updateHueFromPointer(e.clientX);
  };

  const currentHex = useMemo(() => hsvToHex(hsv.h, hsv.s, hsv.v), [hsv]);
  const hueColor = useMemo(() => hsvToHex(hsv.h, 1, 1), [hsv.h]);

  // Quick light -> dark shade strip for the active hue
  const shadeSteps = useMemo(
    () => [
      { s: 0.25, v: 0.98, title: 'สว่างมาก' },
      { s: 0.55, v: 0.92, title: 'สว่าง' },
      { s: 0.85, v: 0.78, title: 'ปานกลาง' },
      { s: 0.9, v: 0.58, title: 'เข้ม' },
      { s: 0.95, v: 0.36, title: 'เข้มมาก' },
    ].map((step) => ({ ...step, hex: hsvToHex(hsv.h, step.s, step.v) })),
    [hsv.h]
  );

  const handleHexInputChange = (e) => {
    const raw = e.target.value;
    setHexInput(raw);
    const trimmed = raw.trim();
    if (isValidHex(trimmed)) {
      const normalized = trimmed.toUpperCase();
      lastEmittedRef.current = normalized;
      const { r, g, b } = hexToRgb(normalized);
      const next = rgbToHsv(r, g, b);
      setHsv((prev) => ({
        h: next.s === 0 ? prev.h : next.h,
        s: next.s,
        v: next.v,
      }));
      onChange?.(normalized);
    } else {
      onChange?.(raw);
    }
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold text-neutral-800">
          {label}
        </label>
      )}

      {/* Compact Dropdown Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`w-full px-3 py-2.5 rounded-xl bg-white border flex items-center justify-between gap-2.5 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none ${
          open
            ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
            : 'border-neutral-200 hover:border-neutral-300'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-7 h-7 rounded-lg border border-black/15 shrink-0 shadow-inner"
            style={{ backgroundColor: currentHex }}
          />
          <span className="text-sm font-mono font-semibold text-neutral-800 truncate">
            {currentHex}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform ${open ? 'rotate-180 text-emerald-600' : ''}`}
        />
      </button>

      {/* Dropdown Popover (Canva-style Picker) */}
      {open && (
        <div
          role="dialog"
          aria-label={`เลือก${label || 'สี'}`}
          style={popoverStyle || { zIndex: 70 }}
          className="fixed bg-white rounded-2xl border border-neutral-200 p-3.5 space-y-3 shadow-2xl"
        >
          {/* 2D Saturation / Brightness Canvas (Canva-style) */}
          <div
            ref={areaRef}
            role="application"
            aria-label={`เลือกความเข้มและความสว่างของ${label || 'สี'}`}
            onPointerDown={handleAreaPointerDown}
            onPointerMove={handleAreaPointerMove}
            className="relative w-full h-44 rounded-xl overflow-hidden cursor-crosshair touch-none select-none border border-black/10"
            style={{
              backgroundColor: hueColor,
              backgroundImage:
                'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
            }}
          >
            <div
              className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45),0_2px_6px_rgba(0,0,0,0.35)] pointer-events-none"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: currentHex,
              }}
            />
          </div>

          {/* Smooth Rainbow Hue Slider */}
          <div className="space-y-1.5">
            <div
              ref={hueRef}
              role="slider"
              aria-label={`เลื่อนเปลี่ยนโทนสี${label || ''}`}
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(hsv.h)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  emitHsv({ ...hsv, h: (hsv.h + 5) % 360 });
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  emitHsv({ ...hsv, h: (hsv.h + 355) % 360 });
                }
              }}
              onPointerDown={handleHuePointerDown}
              onPointerMove={handleHuePointerMove}
              className="relative w-full h-4 rounded-full cursor-pointer touch-none select-none border border-black/10 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
              style={{
                background:
                  'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
              }}
            >
              <div
                className="absolute top-1/2 w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4),0_2px_4px_rgba(0,0,0,0.3)] pointer-events-none"
                style={{
                  left: `${(hsv.h / 360) * 100}%`,
                  backgroundColor: hueColor,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-500">
              <span>เลื่อนแถบเพื่อเปลี่ยนโทนสี</span>
              <span>ลากจุดด้านบนปรับมืด–สว่าง</span>
            </div>
          </div>

          {/* Quick Light-to-Dark Shade Strip */}
          <div className="grid grid-cols-5 gap-1.5" aria-label="เฉดสีสว่างถึงเข้ม">
            {shadeSteps.map((step) => {
              const active = step.hex === currentHex;
              return (
                <button
                  key={step.title}
                  type="button"
                  title={`${step.title} (${step.hex})`}
                  onClick={() => emitHsv({ h: hsv.h, s: step.s, v: step.v })}
                  className={`h-7 rounded-lg border transition cursor-pointer ${
                    active
                      ? 'border-neutral-900 ring-2 ring-neutral-900/20 scale-[1.03]'
                      : 'border-black/10 hover:scale-[1.03]'
                  }`}
                  style={{ backgroundColor: step.hex }}
                />
              );
            })}
          </div>

          {/* Preview Swatch + Hex Input + Done Button */}
          <div className="flex items-center gap-2 pt-1">
            <div
              className="w-9 h-9 rounded-xl border border-black/10 shrink-0 shadow-inner"
              style={{ backgroundColor: currentHex }}
            />
            <input
              id={id}
              type="text"
              value={hexInput}
              placeholder={fallback}
              onChange={handleHexInputChange}
              className="flex-1 min-w-0 py-2 px-2.5 bg-neutral-50 focus:bg-white rounded-xl border border-neutral-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-mono outline-none"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shrink-0 transition"
            >
              เสร็จ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
