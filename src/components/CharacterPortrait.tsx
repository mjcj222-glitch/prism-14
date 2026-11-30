import { useState } from 'react';
import { getCharacterDef } from '../engine/dataLoader';
import type { CharacterId } from '../engine/types';

export type PortraitSlot = 'sd' | 'eye' | 'awaken' | 'victory';

interface CharacterPortraitProps {
  readonly characterId: CharacterId;
  readonly slot: PortraitSlot;
  readonly className?: string;
  readonly locked?: boolean;
  readonly mood?: 'idle' | 'thinking' | 'tenpai';
}

export function CharacterPortrait({
  characterId,
  slot,
  className = '',
  locked = false,
  mood = 'idle',
}: CharacterPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const charDef = getCharacterDef(characterId);
  const src = charDef.cutinAssets[slot];

  if (imgFailed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border ${className}`}
        style={{
          background: `radial-gradient(circle at 50% 35%, ${charDef.themePrimary}33, #070912 80%)`,
          borderColor: `${charDef.themePrimary}66`,
        }}
      >
        <div
          className="text-4xl drop-shadow-[0_0_16px_rgba(255,255,255,0.45)]"
          style={{ filter: locked ? 'brightness(0) opacity(0.55)' : undefined }}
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
      className={`relative overflow-hidden ${className}`}
      style={{
        boxShadow:
          mood === 'tenpai'
            ? `0 0 22px ${charDef.themePrimary}88, inset 0 0 12px ${charDef.themeSecondary}55`
            : undefined,
      }}
    >
      <img
        src={src}
        alt={`${charDef.name} ${slot}`}
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover transition-all duration-300 ${
          locked ? 'brightness-0 contrast-150 opacity-50 scale-105' : ''
        } ${mood === 'tenpai' ? 'scale-105 brightness-110' : ''}`}
      />
      {mood === 'tenpai' && !locked && (
        <div
          className="pointer-events-none absolute inset-0 animate-pulse border-2 rounded-inherit"
          style={{ borderColor: charDef.themeSecondary }}
        />
      )}
    </div>
  );
}
