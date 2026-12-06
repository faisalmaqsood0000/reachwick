import React, { useCallback, useRef, useState } from 'react';
import { Columns2, MoveHorizontal } from 'lucide-react';
import { MediaImage } from './MediaImage';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  title?: string;
  subtitle?: string;
}

export function BeforeAfterSlider({
  beforeImage,
  afterImage,
  beforeLabel = 'Before',
  afterLabel = 'After ReachWick',
  title = 'Interactive Before & After Drag View',
  subtitle = 'Drag the handle horizontally to inspect every detail of the transformation.',
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(52);
  const [mode, setMode] = useState<'slider' | 'split'>('slider');
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
            Interactive Comparison
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0E1015] dark:text-white mt-1.5">
            {title}
          </h3>
          {subtitle && (
            <p className="text-sm text-[#586070] dark:text-white/65 mt-1">{subtitle}</p>
          )}
        </div>
        <div className="inline-flex items-center p-1 bg-[#F1F3F7] dark:bg-white/5 border border-[#E3E6EC] dark:border-white/10 rounded-xl">
          <button
            type="button"
            onClick={() => setMode('slider')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'slider'
                ? 'bg-[#0B0D12] dark:bg-[#FF1935] text-white shadow-sm'
                : 'text-[#586070] dark:text-white/65 hover:text-[#0E1015] dark:hover:text-white'
            }`}
          >
            <MoveHorizontal className="w-3.5 h-3.5" />
            Drag Compare
          </button>
          <button
            type="button"
            onClick={() => setMode('split')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'split'
                ? 'bg-[#0B0D12] dark:bg-[#FF1935] text-white shadow-sm'
                : 'text-[#586070] dark:text-white/65 hover:text-[#0E1015] dark:hover:text-white'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Side by Side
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
          aria-label="Before and after comparison slider"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(position)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setPosition((p) => Math.max(4, p - 4));
            if (e.key === 'ArrowRight') setPosition((p) => Math.min(96, p + 4));
          }}
          className="relative aspect-[16/9] w-full overflow-hidden rounded-3xl border border-[#E3E6EC] dark:border-white/15 bg-[#0B0D12] select-none touch-none cursor-ew-resize shadow-2xl"
        >
          {/* After image (full background) */}
          <MediaImage
            src={afterImage}
            alt={afterLabel}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Before image clipped cleanly using clip-path */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <MediaImage
              src={beforeImage}
              alt={beforeLabel}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Vertical divider + crimson-ringed handle */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_16px_rgba(0,0,0,0.65)] pointer-events-none"
            style={{ left: `${position}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#0B0D12] text-white border-2 border-[#FF1935] shadow-2xl flex items-center justify-center">
              <MoveHorizontal className="w-5 h-5" />
            </div>
          </div>

          {/* Corner Labels */}
          <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#0B0D12]/85 border border-white/15 text-white text-xs font-bold tracking-wide pointer-events-none">
            {beforeLabel}
          </span>
          <span className="absolute top-4 right-4 px-3.5 py-1.5 rounded-full bg-[#FF1935] text-white text-xs font-bold tracking-wide shadow-lg pointer-events-none">
            {afterLabel}
          </span>

          {/* Bottom helper hint */}
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[#0B0D12]/80 border border-white/15 text-[11px] font-semibold text-white/85 pointer-events-none hidden sm:inline-flex items-center gap-1.5">
            <MoveHorizontal className="w-3.5 h-3.5 text-[#FF1935]" />
            Drag left or right ({Math.round(position)}%)
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="relative aspect-[16/10] rounded-3xl overflow-hidden border border-[#E3E6EC] dark:border-white/15 bg-[#0B0D12]">
            <MediaImage src={beforeImage} alt={beforeLabel} className="w-full h-full object-cover" />
            <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#0B0D12]/85 border border-white/15 text-white text-xs font-bold">
              {beforeLabel}
            </span>
          </div>
          <div className="relative aspect-[16/10] rounded-3xl overflow-hidden border border-[#E3E6EC] dark:border-white/15 bg-[#0B0D12]">
            <MediaImage src={afterImage} alt={afterLabel} className="w-full h-full object-cover" />
            <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#FF1935] text-white text-xs font-bold">
              {afterLabel}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
