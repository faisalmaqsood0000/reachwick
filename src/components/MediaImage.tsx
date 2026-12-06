import React, { useState } from 'react';
import { BRAND_ASSETS } from '../data/agencyData';

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
  eager?: boolean;
}

export function MediaImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackSrc = BRAND_ASSETS.heroStudio,
  eager = false,
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);
  const activeSrc = !src || failed ? fallbackSrc : src;

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (!failed) {
          setFailed(true);
        }
      }}
      className={className}
    />
  );
}
