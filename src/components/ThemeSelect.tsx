import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface ThemeSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  disabled?: boolean;
}

interface ThemeSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: ThemeSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  /** 'auto' adapts to site light/dark theme; 'dark' forces obsidian style (e.g. AI widget); 'light' forces clean admin card style */
  variant?: 'auto' | 'dark' | 'light';
  size?: 'sm' | 'md';
  className?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpwards: boolean;
}

export function ThemeSelect({
  value,
  onChange,
  options,
  placeholder = 'Select option...',
  disabled = false,
  ariaLabel,
  variant = 'auto',
  size = 'md',
  className = '',
}: ThemeSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const computeCoords = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 6;
    const margin = 12;
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpwards = spaceBelow < 220 && spaceAbove > spaceBelow;
    const availHeight = openUpwards ? spaceAbove - gap : spaceBelow - gap;
    const maxHeight = Math.max(140, Math.min(264, availHeight));
    const width = Math.max(rect.width, 190);
    const maxLeft = window.innerWidth - width - margin;
    const left = Math.max(margin, Math.min(rect.left, maxLeft));
    const top = openUpwards ? rect.top - gap : rect.bottom + gap;

    setCoords({ top, left, width, maxHeight, openUpwards });
  }, []);

  // Keep portal position synced with scroll/resize & close on outside click/Escape
  useEffect(() => {
    if (!open) return;
    computeCoords();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleReposition = () => computeCoords();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, computeCoords]);

  const toggleOpen = () => {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        computeCoords();
        const currentIdx = options.findIndex((o) => o.value === value);
        setActiveIndex(currentIdx >= 0 ? currentIdx : 0);
      }
      return next;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        toggleOpen();
        return;
      }
      setActiveIndex((idx) => {
        for (let step = 1; step <= options.length; step += 1) {
          const candidate = (idx + step) % options.length;
          if (!options[candidate]?.disabled) return candidate;
        }
        return idx;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        toggleOpen();
        return;
      }
      setActiveIndex((idx) => {
        for (let step = 1; step <= options.length; step += 1) {
          const candidate = (idx - step + options.length) % options.length;
          if (!options[candidate]?.disabled) return candidate;
        }
        return idx;
      });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        toggleOpen();
      } else if (activeIndex >= 0 && options[activeIndex] && !options[activeIndex].disabled) {
        onChange(options[activeIndex].value);
        setOpen(false);
      }
    }
  };

  // Detect live dark mode for portaled auto-variant menu
  const isDocDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const resolvedDark = variant === 'dark' || (variant === 'auto' && isDocDark);

  const triggerColors =
    variant === 'dark'
      ? 'bg-[#121622] text-white border-white/15 hover:border-[#FF1935]/55 focus-visible:border-[#FF1935]'
      : variant === 'light'
      ? 'bg-[#F8F9FB] text-[#101114] border-[#E3E6EC] hover:border-[#FF1935]/45 focus-visible:border-[#FF1935]'
      : 'bg-[#F8F9FB] dark:bg-[#131722] text-[#0E1015] dark:text-white border-[#E3E6EC] dark:border-white/12 hover:border-[#FF1935]/45 focus-visible:border-[#FF1935]';

  const menuSurface = resolvedDark
    ? 'bg-[#0D1018]/98 border-white/15 text-white shadow-[0_24px_64px_-12px_rgba(0,0,0,0.88)]'
    : 'bg-white/98 border-[#E3E6EC] text-[#0E1015] shadow-[0_24px_56px_-14px_rgba(11,13,18,0.26)]';

  const sizePad = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2.5 text-sm';

  const menuPortal =
    open && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            data-lenis-prevent
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              width: `${coords.width}px`,
              transform: coords.openUpwards ? 'translateY(-100%)' : 'none',
            }}
            className={`z-[9999] rounded-2xl border backdrop-blur-xl overflow-hidden ${menuSurface}`}
          >
            {/* ReachWick Crimson Top Accent Hairline */}
            <div className="h-[2px] w-full bg-gradient-to-r from-[#FF1935] via-[#FF1935]/60 to-transparent" />
            <div
              style={{ maxHeight: `${coords.maxHeight}px` }}
              className="rw-no-scrollbar overflow-y-auto p-1.5 space-y-0.5"
            >
              {options.length === 0 ? (
                <div className="px-3 py-2.5 text-xs opacity-60">No options available</div>
              ) : (
                options.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isHighlighted = idx === activeIndex;
                  const itemStyle = opt.disabled
                    ? 'opacity-40 cursor-not-allowed'
                    : isSelected
                    ? 'bg-[#FF1935] text-white shadow-sm shadow-[#FF1935]/25'
                    : resolvedDark
                    ? isHighlighted
                      ? 'bg-white/10 text-white'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                    : isHighlighted
                    ? 'bg-[#F4F5F8] text-[#0E1015]'
                    : 'text-[#0E1015] hover:bg-[#F4F5F8]';

                  return (
                    <button
                      key={`${opt.value}_${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        if (opt.disabled) return;
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${itemStyle}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate">{opt.label}</span>
                        {opt.sublabel && (
                          <span
                            className={`block text-[10px] truncate mt-0.5 ${
                              isSelected ? 'text-white/80' : 'opacity-60'
                            }`}
                          >
                            {opt.sublabel}
                          </span>
                        )}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between gap-2.5 rounded-xl border font-semibold text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935]/30 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${sizePad} ${triggerColors} ${
          open ? 'border-[#FF1935] ring-2 ring-[#FF1935]/20' : ''
        }`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#FF1935]' : 'opacity-60'
          }`}
        />
      </button>
      {menuPortal}
    </div>
  );
}
