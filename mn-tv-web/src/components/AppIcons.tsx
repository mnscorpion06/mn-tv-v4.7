import React from 'react';
import { IconStyle } from '../types/tv';

interface AppIconSvgProps {
  appId: string;
  name?: string;
  iconDataUri?: string;
  accentColor?: string;
  iconStyle?: IconStyle;
  variant?: 'home' | 'grid';
  className?: string;
}

export const AppIconSvg: React.FC<AppIconSvgProps> = ({
  appId,
  name,
  iconDataUri,
  accentColor = '#1E293B',
  iconStyle = 'Brand Cards',
  variant = 'grid',
  className = 'w-full h-full',
}) => {
  const styleClass =
    iconStyle === 'Monochrome'
      ? 'grayscale contrast-125 brightness-95'
      : iconStyle === 'Glass Tiles'
        ? 'opacity-90 saturate-75 brightness-110'
        : '';

  const wrap = (content: React.ReactNode) => (
    <div className={`relative w-full h-full ${styleClass}`}>
      {content}
      {iconStyle === 'Glass Tiles' && (
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 bottom-0 left-0 bg-gradient-to-br from-white/25 via-transparent to-black/30 pointer-events-none"
        />
      )}
    </div>
  );

  switch (appId) {
    case 'nuvio':
      return wrap(
        variant === 'home' ? (
          <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
            <defs>
              <linearGradient id="g-nuvio-home" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#3B2B98" />
                <stop offset="100%" stopColor="#2B52D1" />
              </linearGradient>
            </defs>
            <rect width="160" height="100" fill="url(#g-nuvio-home)" />
            <rect x="60" y="30" width="40" height="40" rx="10" fill="#171A38" />
            <path d="M74 41 L90 50 L74 59 Z" fill="#60A5FA" />
          </svg>
        ) : (
          <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
            <rect width="160" height="100" fill="#1E1B2E" />
            <rect x="60" y="30" width="40" height="40" rx="10" fill="#2E2A4A" />
            <path d="M74 41 L90 50 L74 59 Z" fill="#818CF8" />
          </svg>
        )
      );

    case 'netflix':
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <rect width="160" height="100" fill="#141414" />
          <path d="M62 20 H73 V80 H62 Z" fill="#B1060F" />
          <path d="M87 20 H98 V80 H87 Z" fill="#B1060F" />
          <path d="M62 20 L73 20 L98 80 L87 80 Z" fill="#E50914" />
        </svg>
      );

    case 'smarttube':
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <rect width="160" height="100" fill="#B91C1C" />
          <rect x="58" y="32" width="44" height="32" rx="6" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
          <text x="80" y="54" textAnchor="middle" fill="#FFFFFF" fontFamily="sans-serif" fontWeight="700" fontSize="18">
            S
          </text>
          <line x1="68" y1="70" x2="92" y2="70" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'youtube':
      return wrap(
        variant === 'home' ? (
          <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
            <rect width="160" height="100" fill="#FFFFFF" />
            <rect x="26" y="36" width="32" height="24" rx="6" fill="#EF4444" />
            <path d="M39 42 L49 48 L39 54 Z" fill="#FFFFFF" />
            <text x="64" y="54" fill="#18181B" fontFamily="sans-serif" fontWeight="700" fontSize="16">
              YouTube
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
            <rect width="160" height="100" fill="#DC2626" />
            <rect x="54" y="34" width="52" height="32" rx="8" fill="#FFFFFF" />
            <path d="M75 43 L89 50 L75 57 Z" fill="#DC2626" />
          </svg>
        )
      );

    case 'media-center':
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`g-mc-${variant}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={variant === 'home' ? '#38BDF8' : '#0EA5E9'} />
              <stop offset="100%" stopColor={variant === 'home' ? '#1D4ED8' : '#0284C7'} />
            </linearGradient>
          </defs>
          <rect width="160" height="100" fill={`url(#g-mc-${variant})`} />
          <rect x="60" y="32" width="40" height="36" rx="6" fill="none" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M75 43 L89 50 L75 57 Z" fill="#FFFFFF" />
        </svg>
      );

    case 'vlc':
      return wrap(
        variant === 'home' ? (
          <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
            <rect width="160" height="100" fill="#F97316" />
            <path d="M46 66 L56 32 L64 32 L74 66 Z" fill="#FFFFFF" />
            <path d="M51 50 L69 50 L67 42 L53 42 Z" fill="#F97316" />
            <text x="82" y="57" fill="#FFFFFF" fontFamily="sans-serif" fontWeight="700" fontSize="22">
              VLC
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
            <rect width="160" height="100" fill="#F97316" />
            <path d="M66 68 L76 30 H84 L94 68 Z" fill="#FFFFFF" />
            <path d="M71 50 H89 L87 42 H73 Z" fill="#F97316" />
            <rect x="60" y="66" width="40" height="6" rx="2" fill="#FFFFFF" />
          </svg>
        )
      );

    case 'chrome':
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <rect width="160" height="100" fill="#FFFFFF" />
          <circle cx="80" cy="50" r="24" fill="#FACC15" />
          <path d="M80 26 A24 24 0 0 1 102 40 L80 40 Z" fill="#EF4444" />
          <path d="M58 40 A24 24 0 0 0 80 74 L69 54 Z" fill="#22C55E" />
          <circle cx="80" cy="50" r="10" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="3" />
        </svg>
      );

    case 'dlna':
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <rect width="160" height="100" fill="#1D4ED8" />
          <rect x="64" y="34" width="38" height="28" rx="3" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
          <rect x="54" y="42" width="16" height="26" rx="2" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2.5" />
        </svg>
      );

    case 'play-store':
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <rect width="160" height="100" fill="#FFFFFF" />
          <path d="M62 28 L98 50 L62 72 Z" fill="#38BDF8" />
          <path d="M62 28 L84 50 L62 50 Z" fill="#22C55E" />
          <path d="M62 72 L84 50 L62 50 Z" fill="#EF4444" />
          <path d="M84 50 L98 50 L78 62 Z" fill="#FACC15" />
        </svg>
      );

    case 'wifidisplay':
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <rect width="160" height="100" fill="#0F766E" />
          <line x1="64" y1="50" x2="94" y2="34" stroke="#38BDF8" strokeWidth="3.5" />
          <line x1="64" y1="50" x2="94" y2="66" stroke="#38BDF8" strokeWidth="3.5" />
          <circle cx="64" cy="50" r="7" fill="#38BDF8" />
          <circle cx="94" cy="34" r="7" fill="#38BDF8" />
          <circle cx="94" cy="66" r="7" fill="#38BDF8" />
        </svg>
      );

    case 'appstore':
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <rect width="160" height="100" fill="#0284C7" />
          <path d="M80 24 L56 72 M80 24 L104 72 M63 58 H97" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        </svg>
      );

    default:
      if (iconDataUri) {
        return wrap(
          <div
            className="w-full h-full flex items-center justify-center p-3"
            style={{ background: `linear-gradient(135deg, ${accentColor}40 0%, #1D2027 100%)` }}
          >
            <img
              src={iconDataUri}
              alt={name ?? appId}
              className="w-12 h-12 object-contain rounded-xl drop-shadow-md"
            />
          </div>
        );
      }
      return wrap(
        <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
          <rect width="160" height="100" fill="#272A31" />
          <circle cx="80" cy="50" r="18" fill="#4D8EFF" />
          <text
            x="80"
            y="56"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="sans-serif"
            fontWeight="700"
            fontSize="18"
          >
            {(name ?? appId).charAt(0).toUpperCase()}
          </text>
        </svg>
      );
  }
};

export const UserAvatarSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="avatar-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="55%" stopColor="#1E3A8A" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" fill="url(#avatar-bg)" />
    <circle cx="32" cy="24" r="11" fill="#E2E8F0" />
    <path d="M12 58 C12 44 21 38 32 38 C43 38 52 44 52 58 Z" fill="#CBD5E1" />
  </svg>
);

export const Exit8ArtworkSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 320 180" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="e8-wall" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#D6D3C4" />
        <stop offset="35%" stopColor="#E5E7EB" />
        <stop offset="65%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#94A3B8" />
      </linearGradient>
      <linearGradient id="e8-floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#64748B" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
      <radialGradient id="e8-glow" cx="0.52" cy="0.46" r="0.5">
        <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
        <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="320" height="180" fill="#1E293B" />
    <polygon points="0,0 320,0 205,70 120,70" fill="#F1F5F9" />
    <polygon points="0,0 120,70 120,118 0,180" fill="url(#e8-wall)" />
    <polygon points="320,0 205,70 205,118 320,180" fill="#CBD5E1" />
    <polygon points="0,180 120,118 205,118 320,180" fill="url(#e8-floor)" />
    <rect x="120" y="70" width="85" height="48" fill="#0F172A" />
    <rect x="124" y="73" width="77" height="42" fill="#FEFCE8" opacity="0.22" />
    <polygon points="90,10 230,10 218,20 102,20" fill="#FFFFFF" />
    <polygon points="116,32 204,32 197,40 123,40" fill="#FFFFFF" opacity="0.92" />
    <polygon points="134,52 186,52 181,58 139,58" fill="#FFFFFF" opacity="0.82" />
    <rect x="150" y="22" width="24" height="18" rx="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.5" />
    <text x="162" y="36" textAnchor="middle" fill="#111827" fontFamily="sans-serif" fontWeight="800" fontSize="13">
      8
    </text>
    <polygon points="148,180 158,118 167,118 176,180" fill="#EAB308" opacity="0.85" />
    <circle cx="163" cy="96" r="4" fill="#0F172A" />
    <path d="M158 100 L168 100 L169 116 L157 116 Z" fill="#0F172A" />
    <rect width="320" height="180" fill="url(#e8-glow)" opacity="0.3" />
  </svg>
);
