import { useState } from 'react';
import { BACKGROUND_ASSETS, type BackgroundVariant } from '../../assets';

interface GlassBackgroundProps {
  variant: BackgroundVariant;
  opacity?: number;
  blurPx?: number;
  showOrbs?: boolean;
}

const FALLBACK_CLASSES: Record<BackgroundVariant, string> = {
  hero: 'mesh-fallback-hero',
  student: 'mesh-fallback-student',
  faculty: 'mesh-fallback-faculty',
  'lost-found': 'mesh-fallback-lost-found',
  auth: 'mesh-fallback-auth',
};

export function GlassBackground({
  variant,
  opacity = 0.72,
  blurPx = 2,
  showOrbs = true,
}: GlassBackgroundProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = BACKGROUND_ASSETS[variant];
  const hasFailed = failedSrc === src;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden ${FALLBACK_CLASSES[variant]}`}
    >
      {!hasFailed && (
        <img
          src={src}
          alt=""
          onError={() => setFailedSrc(src)}
          className="h-full w-full scale-105 object-cover object-center transition-opacity duration-700"
          style={{
            opacity,
            filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
          }}
        />
      )}

      {/* Subtle ambient glow orbs (animated gently unless reduced motion is set) */}
      {showOrbs && (
        <>
          <div className="animate-float-slow absolute -left-24 top-12 h-80 w-80 rounded-full bg-cyan-500/18 blur-[110px]" />
          <div
            className="animate-float-slow absolute -right-20 top-1/3 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]"
            style={{ animationDelay: '-3s' }}
          />
          <div
            className="animate-pulse-soft absolute bottom-0 left-1/3 h-72 w-96 rounded-full bg-fuchsia-500/14 blur-[115px]"
          />
        </>
      )}

      {/* Layered directional gradient scrim for crisp WCAG text contrast in both dark & light themes */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, var(--scrim-start) 0%, var(--scrim-mid) 52%, var(--scrim-end) 100%)',
        }}
      />

      {/* Ultra-fine micro noise texture simulated via repeating radial dot matrix */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
    </div>
  );
}
