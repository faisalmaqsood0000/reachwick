import React, { useCallback, useRef, useState } from 'react';
import { Columns2, MoveHorizontal } from 'lucide-react';
import { MediaImage } from './MediaImage';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  interactionLabel?: string;
  conceptBadge?: string;
  title?: string;
  subtitle?: string;
  footnote?: string;
}

export function BeforeAfterSlider({
  beforeImage,
  afterImage,
  beforeLabel = 'Unbranded Vehicle',
  afterLabel = 'Branded Vehicle',
  interactionLabel = 'Drag to Compare',
  conceptBadge,
  title = 'Interactive Before & After Comparison',
  subtitle = 'Drag the handle horizontally to compare the unbranded vehicle against the branded concept.',
  footnote,
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);
  const [mode, setMode] = useState<'slider' | 'split'>('slider');
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, pct)));
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = () => {
    setDragging(false);
  };

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B0D12]';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
              {interactionLabel}
            </p>
            {conceptBadge && (
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#586070] dark:text-white/60 border border-[#E3E6EC] dark:border-white/15 px-2.5 py-0.5 rounded">
                {conceptBadge}
              </span>
            )}
          </div>
          {title && (
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#0E1015] dark:text-white">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-sm text-[#586070] dark:text-white/65 max-w-2xl">{subtitle}</p>
          )}
        </div>

        <div
          role="group"
          aria-label="Comparison view mode"
          className="inline-flex items-center p-1 bg-[#F1F3F7] dark:bg-white/5 border border-[#E3E6EC] dark:border-white/10 rounded-xl"
        >
          <button
            type="button"
            onClick={() => setMode('slider')}
            aria-pressed={mode === 'slider'}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${focusRing} ${
              mode === 'slider'
                ? 'bg-[#0B0D12] dark:bg-[#FF1935] text-white shadow-sm'
                : 'text-[#586070] dark:text-white/70 hover:text-[#0E1015] dark:hover:text-white'
            }`}
          >
            <MoveHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{interactionLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('split')}
            aria-pressed={mode === 'split'}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${focusRing} ${
              mode === 'split'
                ? 'bg-[#0B0D12] dark:bg-[#FF1935] text-white shadow-sm'
                : 'text-[#586070] dark:text-white/70 hover:text-[#0E1015] dark:hover:text-white'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Side by Side</span>
          </button>
        </div>
      </div>

      {mode === 'slider' ? (
        <div
          ref={containerRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="slider"
          tabIndex={0}
          aria-label={`${beforeLabel} versus ${afterLabel} comparison slider`}
          aria-valuemin={4}
          aria-valuemax={96}
          aria-valuenow={Math.round(position)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setPosition((p) => Math.max(4, p - 4));
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              setPosition((p) => Math.min(96, p + 4));
            } else if (e.key === 'Home') {
              e.preventDefault();
              setPosition(4);
            } else if (e.key === 'End') {
              e.preventDefault();
              setPosition(96);
            }
          }}
          className={`relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#E3E6EC] dark:border-white/15 bg-[#0B0D12] select-none touch-none cursor-ew-resize shadow-lg ${focusRing}`}
        >
          {/* After image (full background) */}
          <MediaImage
            src={afterImage}
            alt={`${afterLabel} — commercial vehicle wrap design concept`}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Before image clipped cleanly */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <MediaImage
              src={beforeImage}
              alt={`${beforeLabel} — standard plain commercial van`}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Vertical divider + handle */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_14px_rgba(0,0,0,0.65)] pointer-events-none"
            style={{ left: `${position}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#0B0D12] text-white border-2 border-[#FF1935] shadow-xl flex items-center justify-center">
              <MoveHorizontal className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>

          {/* Corner Labels */}
          <span className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-md bg-[#0B0D12]/85 border border-white/15 text-white text-xs font-bold tracking-wide pointer-events-none">
            {beforeLabel}
          </span>
          <span className="absolute top-3.5 right-3.5 px-3 py-1.5 rounded-md bg-[#FF1935] text-white text-xs font-bold tracking-wide shadow-md pointer-events-none">
            {afterLabel}
          </span>

          {/* Bottom helper hint */}
          <span className="absolute bottom-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-md bg-[#0B0D12]/85 border border-white/15 text-[11px] font-semibold text-white/90 pointer-events-none hidden sm:inline-flex items-center gap-1.5">
            <MoveHorizontal className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
            <span>
              {interactionLabel} · Use mouse, touch or arrow keys ({Math.round(position)}%)
            </span>
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <figure className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-[#E3E6EC] dark:border-white/15 bg-[#0B0D12]">
            <MediaImage
              src={beforeImage}
              alt={`${beforeLabel} — standard plain commercial van`}
              className="w-full h-full object-cover"
            />
            <figcaption className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-md bg-[#0B0D12]/85 border border-white/15 text-white text-xs font-bold">
              {beforeLabel}
            </figcaption>
          </figure>
          <figure className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-[#E3E6EC] dark:border-white/15 bg-[#0B0D12]">
            <MediaImage
              src={afterImage}
              alt={`${afterLabel} — commercial vehicle wrap design concept`}
              className="w-full h-full object-cover"
            />
            <figcaption className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-md bg-[#FF1935] text-white text-xs font-bold">
              {afterLabel}
            </figcaption>
          </figure>
        </div>
      )}

      {footnote && (
        <p className="text-xs text-[#586070] dark:text-white/55 leading-relaxed">{footnote}</p>
      )}
    </div>
  );
}
