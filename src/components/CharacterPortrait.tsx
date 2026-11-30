import { useEffect, useState } from 'react';
import { getCharacterDef } from '../engine/dataLoader';
import type { CharacterId } from '../engine/types';

export type PortraitSlot = 'sd' | 'think' | 'excited' | 'eye' | 'awaken' | 'victory';
export type PortraitMotion = 'none' | 'idle' | 'thinking' | 'tenpai' | 'hero';

interface CharacterPortraitProps {
  readonly characterId: CharacterId;
  readonly slot: PortraitSlot;
  readonly className?: string;
  readonly locked?: boolean;
  readonly mood?: PortraitMotion;
  readonly reactionKey?: number;
  readonly onClick?: () => void;
}

const MOTION_CLASS: Record<PortraitMotion, string> = {
  none: '',
  idle: 'animate-char-breathe',
  thinking: 'animate-char-tilt',
  tenpai: 'animate-char-excited',
  hero: 'animate-char-hero',
};

export function CharacterPortrait({
  characterId,
  slot,
  className = '',
  locked = false,
  mood = 'none',
  reactionKey = 0,
  onClick,
}: CharacterPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const charDef = getCharacterDef(characterId);
  const rawSrc = charDef.cutinAssets[slot] ?? charDef.cutinAssets.sd;
  const src = `${rawSrc}?v=3`;
  const motionCls = locked ? '' : MOTION_CLASS[mood];

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  if (imgFailed) {
    return (
      <div
        onClick={onClick}
        className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border ${className} ${
          onClick ? 'cursor-pointer' : ''
        }`}
        style={{
          background: `radial-gradient(circle at 50% 35%, ${charDef.themePrimary}28, #080b14 82%)`,
          borderColor: `${charDef.themePrimary}55`,
        }}
      >
        <div
          className={`text-4xl ${motionCls}`}
          style={{ filter: locked ? 'brightness(0) opacity(0.5)' : undefined }}
        >
          {charDef.icon}
        </div>
        <span className="mt-1 text-xs font-bold tracking-wider text-slate-200">
          {locked ? 'LOCKED' : charDef.name}
        </span>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden ${className} ${onClick ? 'cursor-pointer' : ''}`}
      style={{
        boxShadow:
          mood === 'tenpai' && !locked
            ? `0 0 20px ${charDef.themePrimary}55, inset 0 0 14px ${charDef.themeSecondary}35`
            : undefined,
      }}
    >
      {!locked && (mood === 'hero' || mood === 'tenpai' || mood === 'idle') && (
        <div
          className="pointer-events-none absolute inset-0 opacity-35 transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle at 50% 40%, ${charDef.themePrimary}55, transparent 72%)`,
          }}
        />
      )}

      <div key={reactionKey} className={`h-full w-full ${reactionKey > 0 ? 'animate-char-hop' : ''}`}>
        <img
          src={src}
          alt={`${charDef.name} ${slot}`}
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover object-top transition-all duration-300 will-change-transform ${motionCls} ${
            locked ? 'brightness-0 contrast-150 opacity-45 scale-105' : ''
          }`}
        />
      </div>

      {mood === 'tenpai' && !locked && (
        <div
          className="pointer-events-none absolute inset-0 rounded-inherit border-2 opacity-80"
          style={{ borderColor: charDef.themeSecondary }}
        />
      )}
    </div>
  );
}
