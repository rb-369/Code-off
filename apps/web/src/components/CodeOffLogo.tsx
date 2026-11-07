'use client';

import React, { useId } from 'react';

export interface CodeOffLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  showWordmark?: boolean;
  wordmarkOnly?: boolean;
  withPlate?: boolean;
  subtitle?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 22, text: 'text-xs', markGap: 'gap-1.5', subText: 'text-[11px]' },
  sm: { box: 28, text: 'text-sm', markGap: 'gap-2', subText: 'text-xs' },
  md: { box: 36, text: 'text-base', markGap: 'gap-2.5', subText: 'text-xs' },
  lg: { box: 48, text: 'text-xl', markGap: 'gap-3', subText: 'text-xs' },
  xl: { box: 64, text: 'text-2xl', markGap: 'gap-3.5', subText: 'text-sm' },
};

export const CodeOffLogo: React.FC<CodeOffLogoProps> = ({
  size = 'md',
  showWordmark = false,
  wordmarkOnly = false,
  withPlate = true,
  subtitle,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '_');

  const resolved = typeof size === 'number'
    ? { box: size, text: size >= 40 ? 'text-xl' : size >= 30 ? 'text-base' : 'text-sm', markGap: 'gap-2', subText: 'text-xs' }
    : SIZE_MAP[size] || SIZE_MAP.md;

  const bgGradId = `co_bg_${uid}`;

  const renderIcon = () => (
    <div
      style={{ width: resolved.box, height: resolved.box }}
      className="relative shrink-0 flex items-center justify-center select-none"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id={bgGradId} x1="32" y1="0" x2="32" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--color-paper-2)" />
            <stop offset="100%" stopColor="var(--color-paper)" />
          </linearGradient>
        </defs>

        {withPlate && (
          <rect
            width="60"
            height="60"
            x="2"
            y="2"
            rx="2"
            fill={`url(#${bgGradId})`}
            stroke="var(--color-rule)"
            strokeWidth="1.5"
          />
        )}

        {/* Left Player Blade (<) — Solar Blaze Orange */}
        <path
          d="M 25 20 L 14 32 L 25 44"
          stroke="var(--color-accent)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Center Clash Saber (/) — Titanium Ink */}
        <path
          d="M 36 15 L 28 49"
          stroke="var(--color-ink)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Right Player Blade (>) — Electric Sky Ion */}
        <path
          d="M 39 20 L 50 32 L 39 44"
          stroke="var(--color-accent-2)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );

  const renderWordmark = () => (
    <div className="flex flex-col select-none leading-none">
      <div className={`hud-display flex items-center tracking-tight font-extrabold ${resolved.text}`}>
        <span className="text-ink">Code</span>
        <span className="text-accent ml-0.5">Off</span>
      </div>
      {subtitle && (
        <span className="text-ink-muted text-xs font-normal mt-0.5">
          {subtitle}
        </span>
      )}
    </div>
  );

  if (wordmarkOnly) {
    return <div className={`inline-flex items-center ${className}`}>{renderWordmark()}</div>;
  }

  if (!showWordmark) {
    return <div className={`inline-flex items-center ${className}`}>{renderIcon()}</div>;
  }

  return (
    <div className={`inline-flex items-center ${resolved.markGap} ${className}`}>
      {renderIcon()}
      {renderWordmark()}
    </div>
  );
};