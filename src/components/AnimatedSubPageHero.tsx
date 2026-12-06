import React from 'react';
import { FuturisticHeroCanvas } from './FuturisticHeroCanvas';

interface AnimatedSubPageHeroProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}

export function AnimatedSubPageHero({
  children,
  className = '',
  innerClassName = 'w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-14 lg:py-20',
}: AnimatedSubPageHeroProps) {
  return (
    <section
      className={`relative overflow-hidden bg-[#07080C] text-white border-b border-white/10 ${className}`}
      style={{ contain: 'layout paint' }}
    >
      {/* Shared Animated Three.js WebGL Background */}
      <FuturisticHeroCanvas variant="subpage" />

      {/* Measured contrast scrim so headlines & controls remain crisp over the 3D canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(96deg, rgba(7,8,12,0.94) 0%, rgba(7,8,12,0.78) 54%, rgba(7,8,12,0.34) 100%)',
        }}
      />

      {/* Top crimson hairline accent */}
      <div className="relative z-10 h-1 w-full bg-gradient-to-r from-[#FF1935] via-[#FF1935]/40 to-transparent" />

      <div className={`relative z-10 ${innerClassName}`}>{children}</div>
    </section>
  );
}
