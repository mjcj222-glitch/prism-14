import { getTileDisplay } from '../engine/tileUtils';
import type { RailSynergy, TileId } from '../engine/types';

interface TileViewProps {
  readonly tileId: TileId;
  readonly isDora?: boolean;
  readonly isGolden?: boolean;
  readonly hidden?: boolean;
  readonly frozen?: boolean;
  readonly dimmed?: boolean;
  readonly highlight?: 'win' | 'tenpai' | 'selected' | 'warning' | 'skill' | null;
  readonly synergy?: RailSynergy;
  readonly size?: 'xs' | 'sm' | 'md' | 'lg';
  readonly isNew?: boolean;
  readonly className?: string;
  readonly onClick?: () => void;
  readonly onMouseEnter?: () => void;
  readonly onMouseLeave?: () => void;
  readonly disabled?: boolean;
}

const SIZE_MAP = {
  xs: 'w-9 h-12 text-xs rounded-md',
  sm: 'w-12 h-[66px] text-sm rounded-lg',
  md: 'w-[56px] h-[78px] text-base rounded-xl',
  lg: 'w-[68px] h-[92px] text-lg rounded-xl',
} as const;

export function TileView({
  tileId,
  isDora = false,
  isGolden = false,
  hidden = false,
  frozen = false,
  dimmed = false,
  highlight = null,
  synergy,
  size = 'md',
  isNew = false,
  className = '',
  onClick,
  onMouseEnter,
  onMouseLeave,
  disabled = false,
}: TileViewProps) {
  if (hidden) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center border border-purple-400/35 bg-slate-900/90 text-purple-300 select-none ${SIZE_MAP[size]}`}
      >
        <span className="font-display text-lg font-black opacity-75">?</span>
        <span className="text-[9px] tracking-wider text-purple-300/60">FOG</span>
      </div>
    );
  }

  const info = getTileDisplay(tileId);
  const borderGlow =
    highlight === 'win'
      ? 'ring-2 ring-amber-300 shadow-[0_0_20px_rgba(245,198,92,0.8)]'
      : highlight === 'tenpai'
        ? 'ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(16,232,138,0.65)]'
        : highlight === 'warning'
          ? 'ring-2 ring-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.65)]'
          : highlight === 'skill'
            ? 'ring-2 ring-cyan-300 shadow-[0_0_18px_rgba(0,210,255,0.75)]'
            : highlight === 'selected'
              ? 'ring-2 ring-white -translate-y-1.5'
              : '';

  const isClickable = Boolean(onClick) && !disabled;

  return (
    <button
      type="button"
      disabled={!isClickable}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`prism-tile relative flex flex-col items-center justify-between p-1 select-none border ${SIZE_MAP[size]} ${borderGlow} ${
        isNew ? 'animate-tile-draw ring-2 ring-cyan-300/90' : ''
      } ${className} ${
        isClickable ? 'cursor-pointer' : 'cursor-default'
      } ${dimmed ? 'opacity-55 hover:opacity-95' : ''}`}
      style={{
        borderColor: isGolden ? '#f5c65c' : `${info.color}99`,
        boxShadow: isDora
          ? `0 0 14px ${info.color}66, inset 0 0 12px rgba(245,198,92,0.35)`
          : `0 4px 12px rgba(0,0,0,0.55), inset 0 0 10px ${info.color}1f`,
      }}
    >
      {/* Top suit symbol + Dora star */}
      <div className="flex w-full items-center justify-between px-0.5 leading-none">
        <span className="text-xs font-bold" style={{ color: info.color }}>
          {info.symbol}
        </span>
        {(isDora || isGolden) && (
          <span
            className="text-xs drop-shadow-[0_0_6px_rgba(245,198,92,0.9)]"
            title={isGolden ? '영구 황금 패 (+300칩)' : '행운 패 도라 (+1판 & +200칩)'}
          >
            {isGolden ? '👑' : '✨'}
          </span>
        )}
      </div>

      {/* Main bold Arabic numeral or Korean honor */}
      <div
        className="font-display font-black leading-none tracking-tight"
        style={{
          color: '#f8fafc',
          textShadow: `0 0 12px ${info.color}bb`,
          fontSize:
            size === 'xs'
              ? '14px'
              : size === 'sm'
                ? '20px'
                : size === 'lg'
                  ? '30px'
                  : '25px',
        }}
      >
        {info.label}
      </div>

      {/* Bottom readable label */}
      <div
        className={`${size === 'xs' ? 'text-[9px]' : 'text-[11px]'} font-bold tracking-wide leading-none opacity-95 truncate max-w-full`}
        style={{ color: info.color }}
      >
        {info.suit === 'wind' || info.suit === 'relic' ? info.subLabel : info.suitName}
      </div>

      {/* Newly drawn tile spark badge */}
      {isNew && !synergy?.badge && (
        <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-cyan-300 px-1.5 py-0.2 text-[9px] font-black text-slate-950 shadow">
          NEW
        </span>
      )}

      {/* Synergy badge */}
      {synergy?.badge && (
        <span
          className={`pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black shadow ${
            synergy.badge === 'win'
              ? 'bg-amber-400 text-slate-950'
              : synergy.badge === 'tenpai'
                ? 'bg-emerald-400 text-slate-950'
                : synergy.badge === 'meld'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-slate-200 text-slate-950'
          }`}
        >
          {synergy.label}
        </span>
      )}

      {/* Frozen overlay (Glacius boss) */}
      {frozen && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-sky-500/35 backdrop-blur-[1px] border border-sky-200/80">
          <span className="text-lg drop-shadow">🧊</span>
          <span className="text-[10px] font-black text-white bg-sky-900/85 px-1.5 rounded">해동 1턴</span>
        </div>
      )}
    </button>
  );
}
