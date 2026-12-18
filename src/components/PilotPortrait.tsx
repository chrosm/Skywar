import { useState } from 'react';
import { Shield, Crosshair, Skull } from 'lucide-react';
import { CharacterId, PORTRAITS } from '../game/types';

interface PilotPortraitProps {
  character: CharacterId;
  alt: string;
  className?: string;
}

export function PilotPortrait({ character, alt, className = 'w-16 h-16' }: PilotPortraitProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    const fallbackBg =
      character === 'ved'
        ? 'bg-blue-950 text-sky-300 border-sky-500/40'
        : character === 'dhairya'
          ? 'bg-amber-950 text-amber-300 border-amber-500/40'
          : 'bg-red-950 text-red-300 border-red-500/40';

    const Icon = character === 'ved' ? Crosshair : character === 'dhairya' ? Shield : Skull;

    return (
      <div
        className={`flex items-center justify-center rounded-lg border ${fallbackBg} ${className}`}
        aria-label={alt}
      >
        <Icon className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={PORTRAITS[character]}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover rounded-lg border border-slate-700/80 bg-slate-900 ${className}`}
    />
  );
}
