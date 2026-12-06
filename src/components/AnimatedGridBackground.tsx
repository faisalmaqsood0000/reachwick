import React from 'react';

interface AnimatedGridBackgroundProps {
  /** Use 'dark' when placed on always-dark obsidian banners (e.g. Case Study Hero) */
  tone?: 'adaptive' | 'dark';
}

/**
 * Architectural blueprint grid boxes with GPU-accelerated glowing lines
 * traveling smoothly along horizontal & vertical grid intersections.
 */
export function AnimatedGridBackground({ tone = 'adaptive' }: AnimatedGridBackgroundProps) {
  const isAlwaysDark = tone === 'dark';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Crisp Architectural Box Grid */}
      <div
        className={`absolute inset-0 ${
          isAlwaysDark ? 'opacity-[0.07] text-white' : 'opacity-[0.045] dark:opacity-[0.07]'
        }`}
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Horizontal Animated Light Beams aligned to 48px grid rows */}
      <div
        className="rw-grid-beam-h absolute left-0 h-[1.5px] w-[220px]"
        style={{
          top: '96px',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,25,53,0.75) 55%, rgba(255,255,255,0.9) 100%)',
          animationDuration: '9.5s',
          animationDelay: '0s',
        }}
      />
      <div
        className="rw-grid-beam-h absolute left-0 h-[1.5px] w-[180px]"
        style={{
          top: '240px',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,25,53,0.55) 60%, rgba(255,25,53,0.95) 100%)',
          animationDuration: '12.5s',
          animationDelay: '-4.2s',
        }}
      />
      <div
        className="rw-grid-beam-h-rev absolute left-0 h-[1.5px] w-[200px]"
        style={{
          top: '384px',
          background:
            'linear-gradient(270deg, transparent 0%, rgba(255,25,53,0.65) 55%, rgba(255,255,255,0.8) 100%)',
          animationDuration: '11s',
          animationDelay: '-2.6s',
        }}
      />

      {/* Vertical Animated Light Beams aligned to 48px grid columns */}
      <div
        className="rw-grid-beam-v absolute top-0 w-[1.5px] h-[150px]"
        style={{
          left: '144px',
          background:
            'linear-gradient(180deg, transparent 0%, rgba(255,25,53,0.6) 60%, rgba(255,255,255,0.85) 100%)',
          animationDuration: '10.5s',
          animationDelay: '-1.5s',
        }}
      />
      <div
        className="rw-grid-beam-v absolute top-0 w-[1.5px] h-[130px]"
        style={{
          left: '528px',
          background:
            'linear-gradient(180deg, transparent 0%, rgba(255,25,53,0.55) 60%, rgba(255,25,53,0.95) 100%)',
          animationDuration: '13s',
          animationDelay: '-6s',
        }}
      />
      <div
        className="rw-grid-beam-v-rev hidden lg:block absolute top-0 w-[1.5px] h-[160px]"
        style={{
          right: '240px',
          background:
            'linear-gradient(0deg, transparent 0%, rgba(255,25,53,0.65) 55%, rgba(255,255,255,0.8) 100%)',
          animationDuration: '11.5s',
          animationDelay: '-3.8s',
        }}
      />
    </div>
  );
}
