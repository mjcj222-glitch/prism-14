import type { CharacterId, WinRank } from '../engine/types';

export interface BeamFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  alpha: number;
  width: number;
  segments?: Array<{ x: number; y: number }>;
}

export interface MagicCircleFx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  rot: number;
  vrot: number;
  color: string;
  secondaryColor: string;
  alpha: number;
  spokes: number;
}

export interface SpeedlineFx {
  angle: number;
  dist: number;
  length: number;
  color: string;
  alpha: number;
  width: number;
}

export interface PillarFx {
  x: number;
  width: number;
  color: string;
  alpha: number;
}

export interface YakuFxHooks {
  spawnShockwave: (color: string, maxRadius?: number, x?: number, y?: number) => void;
  spawnBurst: (color: string, count?: number, x?: number, y?: number) => void;
  spawnSlash: (color: string, cross?: boolean) => void;
  spawnScreenShatter: (color: string) => void;
  addBeam: (beam: BeamFx) => void;
  addCircle: (circle: MagicCircleFx) => void;
  addSpeedlines: (color: string, count: number) => void;
  addPillar: (pillar: PillarFx) => void;
  flash: (color: string, alpha: number) => void;
}

function makeLightningPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  steps = 10,
  jitter = 36,
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    pts.push({
      x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
      y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter,
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

export function triggerYakuSignatureFx(vfxId: string, h: YakuFxHooks): void {
  const w = window.innerWidth;
  const hh = window.innerHeight;
  const cx = w * 0.5;
  const cy = hh * 0.5;

  switch (vfxId) {
    case 'riichi_bolt':
    case 'ippatsu_flash': {
      // Electric cyan-gold lightning arcs cracking across screen
      for (let i = 0; i < 3; i += 1) {
        const yOff = (i - 1) * 90;
        h.addBeam({
          x1: w * 0.05,
          y1: cy + yOff,
          x2: w * 0.95,
          y2: cy - yOff * 0.6,
          color: i === 1 ? '#f5c65c' : '#22d3ee',
          alpha: 1,
          width: i === 1 ? 5 : 3.5,
          segments: makeLightningPoints(w * 0.05, cy + yOff, w * 0.95, cy - yOff * 0.6, 12, 42),
        });
      }
      h.flash('#22d3ee', 0.18);
      break;
    }

    case 'stream':
    case 'twin_stream': {
      // Smooth flowing neon stream ribbons
      const lanes = vfxId === 'twin_stream' ? [-70, 70] : [0];
      for (const dy of lanes) {
        h.addBeam({
          x1: 0,
          y1: cy + dy,
          x2: w,
          y2: cy + dy - 35,
          color: '#10e88a',
          alpha: 0.9,
          width: 10,
        });
        h.spawnBurst('#22d3ee', 18, cx, cy + dy);
      }
      break;
    }

    case 'seven_pairs': {
      // 7 glowing diamond constellation bursts in a heptagon
      h.addCircle({
        x: cx,
        y: cy,
        radius: 60,
        maxRadius: 230,
        rot: 0,
        vrot: 0.03,
        color: '#a78bfa',
        secondaryColor: '#f5c65c',
        alpha: 0.95,
        spokes: 7,
      });
      for (let i = 0; i < 7; i += 1) {
        const ang = (Math.PI * 2 * i) / 7 - Math.PI / 2;
        h.spawnBurst('#f5c65c', 10, cx + Math.cos(ang) * 185, cy + Math.sin(ang) * 145);
      }
      break;
    }

    case 'center_break': {
      // Tanyao crimson-emerald radial core burst
      h.spawnShockwave('#10e88a', 340, cx, cy);
      h.spawnBurst('#ff4778', 28, cx, cy);
      break;
    }

    case 'sacred_glow': {
      // Ascending golden sacred light pillars (White/Green/Red Dragon)
      const cols = [0.28, 0.5, 0.72];
      for (const ratio of cols) {
        h.addPillar({ x: w * ratio, width: 54, color: '#f5c65c', alpha: 0.85 });
      }
      h.spawnBurst('#fde047', 26, cx, cy);
      break;
    }

    case 'wind_gale': {
      // Swirling violet gale vortex rings
      h.addCircle({
        x: cx,
        y: cy,
        radius: 40,
        maxRadius: 310,
        rot: 0,
        vrot: 0.09,
        color: '#a78bfa',
        secondaryColor: '#22d3ee',
        alpha: 0.9,
        spokes: 4,
      });
      h.addSpeedlines('#a78bfa', 18);
      break;
    }

    case 'triple_surge': {
      // Toitoi: 3 concentric power shockwaves
      h.spawnShockwave('#ff4778', 260);
      h.spawnShockwave('#f5c65c', 380);
      h.spawnShockwave('#22d3ee', 490);
      h.spawnBurst('#ff4778', 36);
      break;
    }

    case 'tricolor_sync':
    case 'tricolor_prism': {
      // Ruby + Cobalt + Emerald 3-color intersecting prism laser beams!
      const colors = ['#ff4778', '#22d3ee', '#10e88a'];
      colors.forEach((col, i) => {
        const y1 = hh * (0.25 + i * 0.25);
        const y2 = hh * (0.75 - i * 0.25);
        h.addBeam({ x1: 0, y1, x2: w, y2, color: col, alpha: 0.95, width: 12 });
      });
      h.spawnBurst('#ffffff', 30);
      break;
    }

    case 'straight_beam': {
      // 1~9 Straight: blazing 9-node railgun beam left-to-right!
      h.addBeam({ x1: 0, y1: cy, x2: w, y2: cy, color: '#22d3ee', alpha: 1, width: 22 });
      h.addBeam({ x1: 0, y1: cy, x2: w, y2: cy, color: '#ffffff', alpha: 0.95, width: 8 });
      for (let i = 1; i <= 9; i += 1) {
        h.spawnBurst('#f5c65c', 7, (w * i) / 10, cy);
      }
      break;
    }

    case 'mono_resonance':
    case 'pure_prism': {
      // Honitsu / Chinitsu: deep prism wave + crystalline shower
      const color = vfxId === 'pure_prism' ? '#f5c65c' : '#22d3ee';
      h.addCircle({
        x: cx,
        y: cy,
        radius: 50,
        maxRadius: Math.max(w, hh) * 0.45,
        rot: 0,
        vrot: 0.04,
        color,
        secondaryColor: '#a78bfa',
        alpha: 0.95,
        spokes: 6,
      });
      h.spawnBurst(color, vfxId === 'pure_prism' ? 56 : 36);
      h.flash(color, 0.2);
      break;
    }

    case 'apex_burst': {
      // Honroutou: twin gold pillars + shockwave
      h.addPillar({ x: cx, width: 96, color: '#f5c65c', alpha: 0.9 });
      h.spawnShockwave('#f5c65c', 480);
      h.spawnBurst('#fde047', 42);
      break;
    }

    case 'hyper_speed': {
      // Speed Resonance: hyperspace radial speedlines!
      h.addSpeedlines('#22d3ee', 38);
      h.spawnShockwave('#22d3ee', 520);
      break;
    }

    case 'last_spark': {
      // Last Spark: dramatic crimson-gold supernova flare!
      h.flash('#f5c65c', 0.28);
      h.spawnBurst('#ff4778', 48);
      h.spawnShockwave('#f5c65c', 560);
      break;
    }

    case 'yakuman_shatter': {
      h.addCircle({
        x: cx,
        y: cy,
        radius: 80,
        maxRadius: Math.max(w, hh) * 0.55,
        rot: 0,
        vrot: 0.05,
        color: '#f5c65c',
        secondaryColor: '#ff4778',
        alpha: 1,
        spokes: 12,
      });
      h.spawnScreenShatter('#f5c65c');
      break;
    }

    default:
      h.spawnShockwave('#22d3ee', 300);
      h.spawnBurst('#a78bfa', 18);
      break;
  }
}

export function triggerHanTierFinaleFx(
  rank: WinRank,
  characterId: CharacterId,
  themePrimary: string,
  themeSecondary: string,
  h: YakuFxHooks,
): void {
  const w = window.innerWidth;
  const hh = window.innerHeight;
  const cx = w * 0.5;
  const cy = hh * 0.5;

  if (rank === 'normal') {
    h.spawnShockwave(themePrimary, 420);
    h.spawnBurst(themeSecondary, 28);
    return;
  }

  if (rank === 'mangan') {
    // Tier 2 (4~5 Han): Awakening Beam + Burst
    h.spawnSlash(themePrimary, false);
    h.spawnShockwave(themeSecondary, 560);
    h.spawnBurst(themePrimary, 46);
    h.flash(themePrimary, 0.22);
    return;
  }

  if (rank === 'haneman') {
    // Tier 3 (6~7 Han): Rotating Arcane Circle + Dual Slash + Speedlines
    h.addCircle({
      x: cx,
      y: cy,
      radius: 60,
      maxRadius: Math.min(w, hh) * 0.44,
      rot: 0,
      vrot: 0.035,
      color: themePrimary,
      secondaryColor: themeSecondary,
      alpha: 0.95,
      spokes: 6,
    });
    h.spawnSlash(themePrimary, true);
    h.addSpeedlines(themeSecondary, 28);
    h.spawnBurst(themeSecondary, 60);
    h.flash(themePrimary, 0.28);
    return;
  }

  if (rank === 'baiman') {
    // Tier 4 (8~10 Han): Character Signature Finisher + Full Speedlines + Pillars
    h.addSpeedlines(themePrimary, 46);
    h.addCircle({
      x: cx,
      y: cy,
      radius: 70,
      maxRadius: Math.min(w, hh) * 0.52,
      rot: 0,
      vrot: 0.05,
      color: themePrimary,
      secondaryColor: '#f5c65c',
      alpha: 1,
      spokes: 8,
    });
    if (characterId === 'luna') {
      // Astral meteor shower
      for (let i = 0; i < 5; i += 1) {
        h.addBeam({
          x1: w * (0.1 + i * 0.18),
          y1: 0,
          x2: w * (0.3 + i * 0.16),
          y2: hh,
          color: i % 2 === 0 ? '#22d3ee' : '#f5c65c',
          alpha: 0.95,
          width: 11,
        });
      }
    } else if (characterId === 'kohaku') {
      // Crimson Nine-Tail Cross Slash
      h.spawnSlash('#ff4778', true);
      h.addBeam({ x1: 0, y1: cy, x2: w, y2: cy, color: '#ff6be6', alpha: 1, width: 20 });
    } else if (characterId === 'noa') {
      // Noa Astral Void Singularity: counter-rotating twin circles + silver-violet cross beams
      h.addCircle({
        x: cx,
        y: cy,
        radius: 40,
        maxRadius: Math.min(w, hh) * 0.36,
        rot: 0,
        vrot: -0.07,
        color: '#f5c65c',
        secondaryColor: '#a78bfa',
        alpha: 1,
        spokes: 12,
      });
      h.addBeam({ x1: w * 0.1, y1: hh * 0.15, x2: w * 0.9, y2: hh * 0.85, color: '#a78bfa', alpha: 1, width: 18 });
      h.addBeam({ x1: w * 0.9, y1: hh * 0.15, x2: w * 0.1, y2: hh * 0.85, color: '#f5c65c', alpha: 0.95, width: 14 });
    } else {
      // Miro Emerald Railgun Refraction
      h.addBeam({ x1: 0, y1: cy, x2: w, y2: cy, color: '#10e88a', alpha: 1, width: 24 });
      h.addBeam({ x1: cx, y1: 0, x2: cx, y2: hh, color: '#a78bfa', alpha: 0.95, width: 16 });
    }
    h.spawnBurst(themeSecondary, 74);
    h.flash('#ffffff', 0.35);
    return;
  }

  if (rank === 'sanbaiman') {
    // Tier 5 (11~12 Han): Tri-Color Prism Cross + Twin Magic Circles + Pillar Storm
    h.addSpeedlines('#f5c65c', 60);
    h.addCircle({
      x: cx,
      y: cy,
      radius: 60,
      maxRadius: Math.min(w, hh) * 0.56,
      rot: 0,
      vrot: 0.06,
      color: '#f5c65c',
      secondaryColor: themePrimary,
      alpha: 1,
      spokes: 10,
    });
    h.addPillar({ x: w * 0.25, width: 64, color: '#22d3ee', alpha: 0.9 });
    h.addPillar({ x: w * 0.5, width: 88, color: '#f5c65c', alpha: 0.95 });
    h.addPillar({ x: w * 0.75, width: 64, color: '#ff4778', alpha: 0.9 });
    h.spawnSlash(themePrimary, true);
    h.spawnBurst('#f5c65c', 90);
    h.flash('#ffffff', 0.45);
    return;
  }

  // Tier 6 (13+ Han — YAKUMAN): Full Celestial Magic Circle + Hyper Speedlines + Screen Shatter!
  h.addSpeedlines('#f5c65c', 76);
  h.addCircle({
    x: cx,
    y: cy,
    radius: 50,
    maxRadius: Math.max(w, hh) * 0.62,
    rot: 0,
    vrot: 0.04,
    color: '#f5c65c',
    secondaryColor: themePrimary,
    alpha: 1,
    spokes: 12,
  });
  h.addPillar({ x: cx, width: 120, color: themePrimary, alpha: 0.95 });
  h.spawnScreenShatter(themePrimary);
  h.spawnBurst('#f5c65c', 110);
}

export type SkillFxType =
  | 'reroll_rail'
  | 'shift_number'
  | 'add_dora'
  | 'starlight_peek'
  | 'foxfire_snatch'
  | 'fate_transmute'
  | 'void_scribe'
  | 'riichi'
  | 'kan';

export function triggerSkillActionFx(skill: SkillFxType, h: YakuFxHooks): void {
  const w = window.innerWidth;
  const hh = window.innerHeight;
  const cx = w * 0.56;
  const cy = hh * 0.52;

  switch (skill) {
    case 'reroll_rail':
      h.spawnShockwave('#38bdf8', 320, cx, cy);
      h.addBeam({ x1: w * 0.24, y1: cy, x2: w * 0.92, y2: cy, color: '#38bdf8', alpha: 0.75, width: 10 });
      h.spawnBurst('#38bdf8', 22, cx, cy);
      break;
    case 'shift_number':
      h.spawnShockwave('#10e88a', 260, cx, hh * 0.8);
      h.spawnBurst('#34d399', 20, cx, hh * 0.8);
      break;
    case 'add_dora':
      h.addPillar({ x: cx, width: 58, color: '#f5c65c', alpha: 0.75 });
      h.spawnBurst('#f5c65c', 26, cx, hh * 0.24);
      break;
    case 'starlight_peek':
      h.addCircle({
        x: cx,
        y: cy,
        radius: 30,
        maxRadius: 210,
        rot: 0,
        vrot: 0.05,
        color: '#22d3ee',
        secondaryColor: '#f5c65c',
        alpha: 0.85,
        spokes: 5,
      });
      h.spawnBurst('#22d3ee', 24, cx, cy);
      break;
    case 'foxfire_snatch':
      h.spawnSlash('#ff4778', false);
      h.spawnBurst('#ff4fd8', 26, cx, hh * 0.26);
      break;
    case 'fate_transmute':
      h.addCircle({
        x: cx,
        y: hh * 0.8,
        radius: 26,
        maxRadius: 200,
        rot: 0,
        vrot: 0.06,
        color: '#10e88a',
        secondaryColor: '#f5c65c',
        alpha: 0.9,
        spokes: 6,
      });
      h.spawnBurst('#f5c65c', 30, cx, hh * 0.8);
      break;
    case 'void_scribe':
      h.addCircle({
        x: cx,
        y: hh * 0.8,
        radius: 28,
        maxRadius: 220,
        rot: 0,
        vrot: -0.055,
        color: '#a78bfa',
        secondaryColor: '#f5c65c',
        alpha: 0.95,
        spokes: 8,
      });
      h.addPillar({ x: cx, width: 54, color: '#a78bfa', alpha: 0.8 });
      h.spawnBurst('#a78bfa', 32, cx, hh * 0.8);
      break;
    case 'riichi':
      h.flash('#f5c65c', 0.22);
      h.addSpeedlines('#ff4778', 26);
      h.spawnShockwave('#f5c65c', 440, w * 0.5, hh * 0.5);
      break;
    case 'kan':
      h.spawnShockwave('#f5c65c', 360, cx, hh * 0.78);
      h.addPillar({ x: cx, width: 64, color: '#f5c65c', alpha: 0.8 });
      h.spawnBurst('#f5c65c', 30, cx, hh * 0.78);
      break;
  }
}

export function triggerBossIntroFx(bossId: string, themeColor: string, h: YakuFxHooks): void {
  const w = window.innerWidth;
  const hh = window.innerHeight;
  const cx = w * 0.5;
  const cy = hh * 0.5;

  h.flash(themeColor, 0.28);
  h.spawnShockwave(themeColor, Math.max(w, hh) * 0.55, cx, cy);

  switch (bossId) {
    case 'B1A': // Glacius: Frost cross-slash + ice crystal burst
      h.spawnSlash('#38bdf8', true);
      h.addSpeedlines('#bae6fd', 32);
      h.spawnBurst('#38bdf8', 48, cx, cy);
      break;
    case 'B1B': // Mirage: Twin illusion circles + shimmering magenta burst
      h.addCircle({
        x: cx,
        y: cy,
        radius: 40,
        maxRadius: Math.min(w, hh) * 0.44,
        rot: 0,
        vrot: 0.045,
        color: '#c084fc',
        secondaryColor: '#f472b6',
        alpha: 0.95,
        spokes: 7,
      });
      h.addCircle({
        x: cx,
        y: cy,
        radius: 60,
        maxRadius: Math.min(w, hh) * 0.3,
        rot: 0.4,
        vrot: -0.055,
        color: '#f472b6',
        secondaryColor: '#c084fc',
        alpha: 0.9,
        spokes: 5,
      });
      h.spawnBurst('#c084fc', 44, cx, cy);
      break;
    case 'B2A': // Tempest: Hurricane speedlines + diagonal gale lightning
      h.addSpeedlines('#34d399', 48);
      h.addBeam({ x1: 0, y1: hh * 0.25, x2: w, y2: hh * 0.75, color: '#34d399', alpha: 0.95, width: 14 });
      h.addBeam({ x1: w, y1: hh * 0.25, x2: 0, y2: hh * 0.75, color: '#22d3ee', alpha: 0.9, width: 12 });
      h.spawnBurst('#34d399', 52, cx, cy);
      break;
    case 'B2B': // Chronos: Giant 12-spoke golden clockwork astrolabe + twin pillars
      h.addCircle({
        x: cx,
        y: cy,
        radius: 50,
        maxRadius: Math.min(w, hh) * 0.52,
        rot: 0,
        vrot: 0.03,
        color: '#fbbf24',
        secondaryColor: '#fde68a',
        alpha: 1,
        spokes: 12,
      });
      h.addPillar({ x: w * 0.22, width: 58, color: '#fbbf24', alpha: 0.8 });
      h.addPillar({ x: w * 0.78, width: 58, color: '#fbbf24', alpha: 0.8 });
      h.spawnBurst('#fbbf24', 50, cx, cy);
      break;
    case 'B3A': // Aureus: Imperial triple golden pillars + cross slash + solar explosion
      h.addPillar({ x: w * 0.28, width: 68, color: '#f5c65c', alpha: 0.9 });
      h.addPillar({ x: cx, width: 100, color: '#fde047', alpha: 0.95 });
      h.addPillar({ x: w * 0.72, width: 68, color: '#fb923c', alpha: 0.9 });
      h.spawnSlash('#f5c65c', true);
      h.addSpeedlines('#f5c65c', 56);
      h.spawnBurst('#f5c65c', 74, cx, cy);
      break;
    case 'B3B': // Akashic: Eclipse double magic circles + crimson hyper speedlines + void cross
      h.addCircle({
        x: cx,
        y: cy,
        radius: 55,
        maxRadius: Math.min(w, hh) * 0.56,
        rot: 0,
        vrot: 0.045,
        color: '#f43f5e',
        secondaryColor: '#a78bfa',
        alpha: 1,
        spokes: 12,
      });
      h.addCircle({
        x: cx,
        y: cy,
        radius: 35,
        maxRadius: Math.min(w, hh) * 0.36,
        rot: 0,
        vrot: -0.07,
        color: '#f5c65c',
        secondaryColor: '#f43f5e',
        alpha: 0.95,
        spokes: 8,
      });
      h.addSpeedlines('#f43f5e', 64);
      h.spawnSlash('#f43f5e', true);
      h.spawnBurst('#f43f5e', 80, cx, cy);
      break;
    default:
      h.addSpeedlines(themeColor, 36);
      h.spawnBurst(themeColor, 46, cx, cy);
      break;
  }
}

export type BossGimmickFxKind = 'freeze' | 'time_shift' | 'boss_strike';

export function triggerBossGimmickFx(kind: BossGimmickFxKind, h: YakuFxHooks): void {
  const w = window.innerWidth;
  const hh = window.innerHeight;
  const cx = w * 0.58;
  const cy = hh * 0.52;

  if (kind === 'freeze') {
    h.flash('#38bdf8', 0.2);
    h.spawnSlash('#38bdf8', false);
    h.spawnShockwave('#38bdf8', 360, cx, cy);
    h.spawnBurst('#bae6fd', 32, cx, cy);
  } else if (kind === 'time_shift') {
    h.flash('#fbbf24', 0.16);
    h.addCircle({
      x: cx,
      y: cy,
      radius: 34,
      maxRadius: 240,
      rot: 0,
      vrot: 0.06,
      color: '#fbbf24',
      secondaryColor: '#fde68a',
      alpha: 0.9,
      spokes: 12,
    });
    h.spawnBurst('#fbbf24', 28, cx, cy);
  } else {
    h.flash('#f43f5e', 0.3);
    h.spawnSlash('#f43f5e', true);
    h.spawnShockwave('#f43f5e', 480, w * 0.5, hh * 0.5);
    h.addSpeedlines('#f43f5e', 34);
    h.spawnBurst('#f43f5e', 46, w * 0.5, hh * 0.5);
  }
}

export function triggerMicroActionFx(
  kind: 'discard' | 'tenpai_ready',
  color: string,
  h: YakuFxHooks,
): void {
  const w = window.innerWidth;
  const hh = window.innerHeight;
  if (kind === 'discard') {
    h.spawnBurst(color, 10, w * 0.56, hh * 0.84);
  } else {
    h.spawnShockwave('#10e88a', 320, w * 0.54, hh * 0.82);
    h.spawnBurst('#10e88a', 26, w * 0.54, hh * 0.82);
    h.spawnBurst('#f5c65c', 14, w * 0.54, hh * 0.82);
  }
}
