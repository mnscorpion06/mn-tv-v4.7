import React from 'react';
import { Baby } from 'lucide-react';
import { AvatarTone } from '../types/tv';
import { getAvatarById } from '../data/avatars';
import { AvatarSvg } from './AvatarSvg';

const TONE_GRADIENTS: Record<AvatarTone, string> = {
  none: 'from-slate-600 to-slate-800',
  cobalt: 'from-blue-500 to-indigo-900',
  violet: 'from-violet-500 to-purple-950',
  emerald: 'from-emerald-400 to-teal-900',
  amber: 'from-amber-400 to-orange-900',
  rose: 'from-rose-400 to-pink-950',
};

const TONE_RINGS: Record<AvatarTone, string> = {
  none: 'ring-transparent',
  cobalt: 'ring-blue-400/50',
  violet: 'ring-violet-400/50',
  emerald: 'ring-emerald-400/50',
  amber: 'ring-amber-400/50',
  rose: 'ring-rose-400/50',
};

export function hasProfileAccent(tone: AvatarTone): boolean {
  return tone !== 'none';
}

export function getProfileGradient(tone: AvatarTone): string {
  return TONE_GRADIENTS[tone] ?? TONE_GRADIENTS.cobalt;
}

export function getProfileRing(tone: AvatarTone): string {
  return TONE_RINGS[tone] ?? TONE_RINGS.cobalt;
}

interface ProfileAvatarProps {
  name: string;
  avatarId?: string;
  avatarTone: AvatarTone;
  isKids?: boolean;
  sizeClass?: string;
  textClass?: string;
  className?: string;
}

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  name,
  avatarId,
  avatarTone,
  isKids = false,
  sizeClass = 'w-10 h-10',
  textClass = 'text-[15px]',
  className = '',
}) => {
  const avatar = getAvatarById(avatarId);

  if (avatar) {
    return (
      <div
        role="img"
        aria-label={`${name} avatar (${avatar.name})`}
        className={`relative rounded-full overflow-hidden shrink-0 select-none ${sizeClass} ${className}`}
      >
        <AvatarSvg avatarId={avatar.id} className="w-full h-full block" />
      </div>
    );
  }

  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 bg-gradient-to-br ${getProfileGradient(
        avatarTone
      )} flex items-center justify-center font-semibold text-white shadow-inner select-none ${sizeClass} ${textClass} ${className}`}
    >
      {isKids ? (
        <Baby className="w-[52%] h-[52%]" aria-hidden="true" />
      ) : (
        name.trim().charAt(0).toUpperCase() || 'U'
      )}
    </div>
  );
};
