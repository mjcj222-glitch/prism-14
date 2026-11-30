import { useEffect, useState } from 'react';
import type { BossDef } from '../engine/types';

interface BossPortraitProps {
  readonly boss: BossDef;
  readonly className?: string;
  readonly motion?: 'none' | 'idle' | 'zoom';
}

export function BossPortrait({
  boss,
  className = '',
  motion = 'none',
}: BossPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const rawSrc = boss.portraitAsset ?? `./assets/bosses/${boss.id}.png`;
  const src = `${rawSrc}?v=1`;

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const motionClass =
    motion === 'zoom'
      ? 'animate-awaken-zoom'
      : motion === 'idle'
        ? 'animate-char-breathe'
        : '';

  if (imgFailed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden ${className}`}
        style={{
          background: `radial-gradient(circle at 50% 40%, ${boss.themeColor}38, #070912 85%)`,
        }}
      >
        <span className="text-5xl drop-shadow-[0_0_16px_rgba(0,0,0,0.9)]">{boss.icon}</span>
        <span className="mt-1 text-xs font-black tracking-wider text-slate-200">{boss.name}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#070912] ${className}`}>
      <img
        src={src}
        alt={`${boss.name} — ${boss.title}`}
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover object-center will-change-transform ${motionClass}`}
      />
    </div>
  );
}
