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
  xs: { box: 20, text: 'text-xs', markGap: 'gap-1.5', subText: 'text-[9px]' },
  sm: { box: 28, text: 'text-sm', markGap: 'gap-2.5', subText: 'text-[10px]' },
  md: { box: 36, text: 'text-base', markGap: 'gap-3', subText: 'text-[11px]' },
  lg: { box: 48, text: 'text-xl', markGap: 'gap-3.5', subText: 'text-xs' },
  xl: { box: 64, text: 'text-2xl', markGap: 'gap-4', subText: 'text-xs' },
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
    ? { box: size, text: size >= 40 ? 'text-xl' : size >= 30 ? 'text-base' : 'text-sm', markGap: 'gap-2.5', subText: 'text-[10px]' }
    : SIZE_MAP[size] || SIZE_MAP.md;

  const bgGradId = `co_bg_${uid}`;
  const rimGradId = `co_rim_${uid}`;
  const cyanBladeId = `co_cyan_${uid}`;
  const slashBladeId = `co_slash_${uid}`;
  const rightBladeId = `co_right_${uid}`;
  const glowFilterId = `co_glow_${uid}`;

  const renderIcon = () => (
    <div
      style={{ width: resolved.box, height: resolved.box }}
      className="relative shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-[0_2px_10px_rgba(56,189,248,0.2)]"
      >
        <defs>
          {/* Card Surface Gradient */}
          <linearGradient id={bgGradId} x1="32" y1="0" x2="32" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#141926" />
            <stop offset="100%" stopColor="#080A0F" />
          </linearGradient>

          {/* Specular Hairline Rim */}
          <linearGradient id={rimGradId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.32)" />
            <stop offset="50%" stopColor="rgba(255, 255, 255, 0.08)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0.25)" />
          </linearGradient>

          {/* Left Cyan Blade */}
          <linearGradient id={cyanBladeId} x1="16" y1="18" x2="28" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>

          {/* Center Dueling Saber */}
          <linearGradient id={slashBladeId} x1="38" y1="12" x2="26" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>

          {/* Right Platinum Blade */}
          <linearGradient id={rightBladeId} x1="48" y1="18" x2="36" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>

          {/* Glow Filter */}
          <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Squircle Plate */}
        {withPlate && (
          <>
            <rect
              width="64"
              height="64"
              rx="16"
              fill={`url(#${bgGradId})`}
              stroke={`url(#${rimGradId})`}
              strokeWidth="1.5"
            />
            {/* Core Ambient Bloom */}
            <circle
              cx="32"
              cy="32"
              r="14"
              fill="#38BDF8"
              opacity="0.14"
              filter={`url(#${glowFilterId})`}
            />
          </>
        )}

        {/* Left Code Bracket (<) */}
        <path
          d="M 26 20 L 15 32 L 26 44"
          stroke={`url(#${cyanBladeId})`}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-300 group-hover:brightness-110"
        />

        {/* Center Dueling Saber Slash (/) */}
        <path
          d="M 37 14 L 27 50"
          stroke={`url(#${slashBladeId})`}
          strokeWidth="4.5"
          strokeLinecap="round"
          className="transition-all duration-300 group-hover:brightness-125"
        />

        {/* Right Code Bracket (>) */}
        <path
          d="M 38 20 L 49 32 L 38 44"
          stroke={`url(#${rightBladeId})`}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-300 group-hover:brightness-110"
        />
      </svg>
    </div>
  );

  const renderWordmark = () => (
    <div className="flex flex-col select-none leading-none">
      <div className={`font-bold tracking-tight text-white flex items-center ${resolved.text}`}>
        <span>Code</span>
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-cyan-300 font-extrabold ml-[1px]">
          Off
        </span>
      </div>
      {subtitle && (
        <span className={`font-mono uppercase tracking-widest text-slate-500 font-semibold mt-0.5 ${resolved.subText}`}>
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
