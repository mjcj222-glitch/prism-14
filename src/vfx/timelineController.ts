import type { WinRank } from '../engine/types';

export type TimelinePhase = 'A_EYE' | 'B_COUNTUP' | 'B_URA' | 'C_AWAKEN' | 'D_FINISH';

export interface RankIntensity {
  readonly hitstopMs: number;
  readonly impactInvertMs: number;
  readonly shakePx: number;
  readonly showAwakenCutin: boolean;
  readonly screenShatter: boolean;
}

export function getRankIntensity(rank: WinRank): RankIntensity {
  switch (rank) {
    case 'yakuman':
      return {
        hitstopMs: 150,
        impactInvertMs: 90,
        shakePx: 30,
        showAwakenCutin: true,
        screenShatter: true,
      };
    case 'baiman':
    case 'sanbaiman':
      return {
        hitstopMs: 110,
        impactInvertMs: 60,
        shakePx: 22,
        showAwakenCutin: true,
        screenShatter: false,
      };
    case 'mangan':
    case 'haneman':
      return {
        hitstopMs: 80,
        impactInvertMs: 40,
        shakePx: 14,
        showAwakenCutin: true,
        screenShatter: false,
      };
    default:
      return {
        hitstopMs: 50,
        impactInvertMs: 0,
        shakePx: 6,
        showAwakenCutin: false,
        screenShatter: false,
      };
  }
}

export interface TimelineSchedule {
  readonly phaseAEndMs: number;
  readonly phaseBEndMs: number;
  readonly phaseBPlusEndMs: number;
  readonly phaseCEndMs: number;
  readonly totalMs: number;
}

export function buildTimelineSchedule(hasUraDora: boolean, speed2x: boolean): TimelineSchedule {
  const s = speed2x ? 0.52 : 1;
  const phaseAEndMs = Math.round(380 * s);
  const phaseBEndMs = Math.round(1450 * s);
  const phaseBPlusEndMs = hasUraDora ? Math.round(1950 * s) : phaseBEndMs;
  const phaseCEndMs = phaseBPlusEndMs + Math.round(1150 * s);
  const totalMs = phaseCEndMs + Math.round(1100 * s);
  return { phaseAEndMs, phaseBEndMs, phaseBPlusEndMs, phaseCEndMs, totalMs };
}
