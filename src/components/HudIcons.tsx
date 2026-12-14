import React from 'react';

export const TitleEmblemSvg: React.FC = () => (
  <svg
    viewBox="0 0 540 164"
    className="w-full max-w-[460px] h-auto overflow-visible"
    role="img"
    aria-label="Adaptive Alien Invasion"
  >
    {/* Top geometric defense chevron crest */}
    <path
      d="M24 26 L76 12 L106 26 L76 21 Z"
      fill="#00e5ff"
      stroke="#040712"
      strokeWidth="2"
    />
    <path
      d="M116 26 L264 26"
      stroke="#00e5ff"
      strokeOpacity="0.45"
      strokeWidth="2"
    />
    <path
      d="M272 26 L312 26"
      stroke="#ff8a2b"
      strokeWidth="3"
    />

    {/* Primary Title Lockup */}
    <text
      x="22"
      y="76"
      fill="#e6f4ff"
      stroke="#040712"
      strokeWidth="6"
      paintOrder="stroke fill"
      fontFamily="Orbitron, sans-serif"
      fontWeight="900"
      fontSize="40"
      letterSpacing="3"
    >
      ADAPTIVE
    </text>
    <text
      x="22"
      y="124"
      fill="#00e5ff"
      stroke="#040712"
      strokeWidth="6"
      paintOrder="stroke fill"
      fontFamily="Orbitron, sans-serif"
      fontWeight="900"
      fontSize="44"
      letterSpacing="2.5"
    >
      ALIEN INVASION
    </text>

    {/* Underbar accent & year stamp */}
    <path d="M22 144 L424 144 L436 156 L22 156 Z" fill="#0d1c36" stroke="#00e5ff" strokeOpacity="0.45" strokeWidth="1.2" />
    <text
      x="34"
      y="153.5"
      fill="#ffb366"
      fontFamily="JetBrains Mono, monospace"
      fontWeight="700"
      fontSize="10.5"
      letterSpacing="2.1"
    >
      2150 CAMPAIGN · 100 STARFIGHTERS · ALIEN CORE AI
    </text>
  </svg>
);

export const HullPipIcon: React.FC<{ state: 'full' | 'damaged' | 'empty' }> = ({ state }) => {
  const fill = state === 'full' ? '#00e5ff' : state === 'damaged' ? '#ff8a2b' : '#0c1528';
  const stroke = state === 'empty' ? '#2c4268' : '#040712';
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true">
      <polygon
        points="12,2 21,7 19,19 12,22 5,19 3,7"
        fill={fill}
        stroke={stroke}
        strokeWidth="2"
      />
      {state === 'full' && (
        <polygon points="12,5 17,8 16,13 12,11 8,13 7,8" fill="#bff8ff" fillOpacity="0.65" />
      )}
      {state === 'damaged' && (
        <path d="M9 6 L13 12 L10 17" stroke="#040712" strokeWidth="2" fill="none" />
      )}
    </svg>
  );
};

export const ShieldHexIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <polygon
      points="12,2 21,7 21,17 12,22 3,17 3,7"
      fill="#3b82f6"
      fillOpacity="0.35"
      stroke="#38bdf8"
      strokeWidth="2"
    />
    <polygon points="12,6 17,9 17,15 12,18 7,15 7,9" fill="#38bdf8" fillOpacity="0.7" />
  </svg>
);

export const OverdriveBoltIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <polygon
      points="13,2 4,14 11,14 10,22 20,10 13,10"
      fill="#c084fc"
      stroke="#040712"
      strokeWidth="1.6"
    />
  </svg>
);

export const AiCoreIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <polygon
      points="12,2 21,7 21,17 12,22 3,17 3,7"
      fill="#180d2c"
      stroke="#ff8a2b"
      strokeWidth="1.8"
    />
    <circle cx="12" cy="12" r="4" fill="#ff8a2b" />
    <circle cx="12" cy="12" r="1.6" fill="#040712" />
  </svg>
);

export const StarIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" aria-hidden="true">
    <polygon
      points="12,2 15,8.8 22,9.6 16.8,14.4 18.2,21.5 12,18 5.8,21.5 7.2,14.4 2,9.6 9,8.8"
      fill={filled ? '#fbbf24' : '#162847'}
      stroke={filled ? '#f59e0b' : '#2d4770'}
      strokeWidth="1.4"
    />
  </svg>
);

export const LockIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" aria-hidden="true">
    <rect x="5" y="10" width="14" height="11" rx="1.5" fill="#182a4a" stroke="#647fa3" strokeWidth="1.8" />
    <path d="M8 10 V7 A4 4 0 0 1 16 7 V10" fill="none" stroke="#647fa3" strokeWidth="1.8" />
  </svg>
);

export const SoundIcon: React.FC<{ muted: boolean }> = ({ muted }) => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <polygon points="3,9 8,9 14,4 14,20 8,15 3,15" fill="#e6f4ff" />
    {muted ? (
      <path d="M17 9 L22 15 M22 9 L17 15" stroke="#ff6b2b" strokeWidth="2.2" strokeLinecap="round" />
    ) : (
      <path
        d="M17 8.5 C19 10.2 19 13.8 17 15.5 M19.5 6 C22.5 9 22.5 15 19.5 18"
        stroke="#00e5ff"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    )}
  </svg>
);

export const PauseIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <rect x="6" y="4" width="4.5" height="16" rx="1" fill="#e6f4ff" />
    <rect x="13.5" y="4" width="4.5" height="16" rx="1" fill="#e6f4ff" />
  </svg>
);

export const RestartIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <path
      d="M19 12 A7 7 0 1 1 16.5 6.6"
      fill="none"
      stroke="#e6f4ff"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <polygon points="17,2.5 21.5,7.2 15.2,8.4" fill="#00e5ff" />
  </svg>
);

export const BountyIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <circle cx="12" cy="12" r="8" fill="none" stroke="#34d399" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="3.2" fill="#34d399" />
    <path d="M12 2 V6 M12 18 V22 M2 12 H6 M18 12 H22" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
