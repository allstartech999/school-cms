import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { HERO_CHIP_ICON_OPTIONS, resolveHeroChipIconKey } from '../../home/heroChipIcons';

export default function IconPicker({
  value,
  onChange,
  fallbackKey = 'sparkles',
  ariaLabel = 'เลือกไอคอน',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedKey = resolveHeroChipIconKey(value, fallbackKey);
  const SelectedIcon =
    HERO_CHIP_ICON_OPTIONS.find((opt) => opt.key === selectedKey)?.Icon ||
    HERO_CHIP_ICON_OPTIONS[0].Icon;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`h-9 px-2 rounded-lg border flex items-center gap-1 transition cursor-pointer ${
          open
            ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-700'
            : 'bg-neutral-50 border-neutral-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-emerald-700'
        }`}
      >
        <SelectedIcon className="w-4 h-4" />
        <ChevronDown
          className={`w-3 h-3 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 top-full mt-1.5 z-40 p-2 rounded-xl bg-white border border-neutral-200 shadow-xl w-[184px] animate-in fade-in zoom-in-95 duration-100"
        >
          <div className="grid grid-cols-4 gap-1.5">
            {HERO_CHIP_ICON_OPTIONS.map(({ key, label, Icon }) => {
              const isSelected = key === selectedKey;
              return (
                <button
                  key={key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  aria-label={label}
                  title={label}
                  onClick={() => {
                    onChange?.(key);
                    setOpen(false);
                  }}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30'
                      : 'bg-neutral-50 text-neutral-700 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
