import type { CharacterId, WinRank } from '../engine/types';
import {
  triggerBossGimmickFx,
  triggerBossIntroFx,
  triggerHanTierFinaleFx,
  triggerMicroActionFx,
  triggerSkillActionFx,
  triggerYakuSignatureFx,
  type BeamFx,
  type BossGimmickFxKind,
  type MagicCircleFx,
  type PillarFx,
  type SkillFxType,
  type SpeedlineFx,
  type YakuFxHooks,
} from './yakuVfx';

interface ShockwaveFx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

interface ParticleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  shape: 'spark' | 'star' | 'coin';
}

interface SlashFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  alpha: number;
  width: number;
}

interface ShatterShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  pts: Array<{ x: number; y: number }>;
  color: string;
  alpha: number;
}

export class VfxCanvasEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private shockwaves: ShockwaveFx[] = [];
  private particles: ParticleFx[] = [];
  private slashes: SlashFx[] = [];
  private shards: ShatterShard[] = [];
  private beams: BeamFx[] = [];
  private circles: MagicCircleFx[] = [];
  private speedlines: SpeedlineFx[] = [];
  private pillars: PillarFx[] = [];
  private flashAlpha = 0;
  private flashColor = '#ffffff';

  public attach(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
  }

  public detach(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas = null;
    this.ctx = null;
  }

  public resize(): void {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private ensureLoop(): void {
    if (this.rafId === null) this.rafId = requestAnimationFrame(this.tick);
  }

  private hooks(): YakuFxHooks {
    return {
      spawnShockwave: (c, r, x, y) => this.spawnShockwave(c, r, x, y),
      spawnBurst: (c, n, x, y) => this.spawnBurst(c, n, x, y),
      spawnSlash: (c, cross) => this.spawnSlash(c, cross),
      spawnScreenShatter: (c) => this.spawnScreenShatter(c),
      addBeam: (b) => {
        this.beams.push(b);
        this.ensureLoop();
      },
      addCircle: (c) => {
        this.circles.push(c);
        this.ensureLoop();
      },
      addSpeedlines: (color, count) => {
        for (let i = 0; i < count; i += 1) {
          this.speedlines.push({
            angle: (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14,
            dist: 90 + Math.random() * 140,
            length: 180 + Math.random() * 340,
            color,
            alpha: 0.9,
            width: 1.5 + Math.random() * 3,
          });
        }
        this.ensureLoop();
      },
      addPillar: (p) => {
        this.pillars.push(p);
        this.ensureLoop();
      },
      flash: (color, alpha) => {
        this.flashColor = color;
        this.flashAlpha = Math.max(this.flashAlpha, alpha);
        this.ensureLoop();
      },
    };
  }

  public spawnYakuEffect(vfxId: string): void {
    triggerYakuSignatureFx(vfxId, this.hooks());
  }

  public spawnHanTierFinale(
    rank: WinRank,
    characterId: CharacterId,
    themePrimary: string,
    themeSecondary: string,
  ): void {
    triggerHanTierFinaleFx(rank, characterId, themePrimary, themeSecondary, this.hooks());
  }

  public spawnSkillEffect(skill: SkillFxType): void {
    triggerSkillActionFx(skill, this.hooks());
  }

  public spawnBossIntro(bossId: string, themeColor: string): void {
    triggerBossIntroFx(bossId, themeColor, this.hooks());
  }

  public spawnBossGimmick(kind: BossGimmickFxKind): void {
    triggerBossGimmickFx(kind, this.hooks());
  }

  public spawnMicroAction(kind: 'discard' | 'tenpai_ready', color = '#22d3ee'): void {
    triggerMicroActionFx(kind, color, this.hooks());
  }

  public spawnShockwave(color: string, maxRadius = 520, x?: number, y?: number): void {
    this.shockwaves.push({
      x: x ?? window.innerWidth * 0.5,
      y: y ?? window.innerHeight * 0.5,
      radius: 16,
      maxRadius,
      color,
      alpha: 0.95,
      lineWidth: 10,
    });
    this.ensureLoop();
  }

  public spawnBurst(color: string, count = 42, x?: number, y?: number): void {
    const cx = x ?? window.innerWidth * 0.5;
    const cy = y ?? window.innerHeight * 0.5;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 3 + Math.random() * 11;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 5,
        color,
        alpha: 1,
        decay: 0.018 + Math.random() * 0.02,
        gravity: 0.08,
        shape: i % 3 === 0 ? 'star' : 'spark',
      });
    }
    this.ensureLoop();
  }

  public spawnSlash(color: string, cross = false): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.slashes.push({ x1: w * 0.08, y1: h * 0.85, x2: w * 0.92, y2: h * 0.15, color, alpha: 1, width: 18 });
    if (cross) {
      this.slashes.push({ x1: w * 0.08, y1: h * 0.18, x2: w * 0.92, y2: h * 0.82, color: '#ffffff', alpha: 0.95, width: 14 });
    }
    this.flashColor = color;
    this.flashAlpha = 0.28;
    this.ensureLoop();
  }

  public spawnScreenShatter(color: string): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w * 0.5;
    const cy = h * 0.5;
    this.flashColor = '#ffffff';
    this.flashAlpha = 0.55;
    for (let i = 0; i < 28; i += 1) {
      const ang = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.2;
      const dist = 40 + Math.random() * 240;
      const size = 28 + Math.random() * 58;
      this.shards.push({
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        vx: Math.cos(ang) * (5 + Math.random() * 9),
        vy: Math.sin(ang) * (5 + Math.random() * 9) - 2,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.16,
        pts: [
          { x: -size * 0.6, y: -size * 0.3 },
          { x: size * 0.7, y: -size * 0.4 },
          { x: size * 0.2, y: size * 0.6 },
        ],
        color: i % 2 === 0 ? color : '#f5c65c',
        alpha: 0.92,
      });
    }
    this.spawnShockwave(color, Math.max(w, h) * 0.75);
    this.spawnSlash(color, true);
    this.ensureLoop();
  }

  public spawnCoinFountain(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < 36; i += 1) {
      this.particles.push({
        x: w * 0.5 + (Math.random() - 0.5) * 140,
        y: h * 0.62,
        vx: (Math.random() - 0.5) * 12,
        vy: -9 - Math.random() * 10,
        size: 7 + Math.random() * 4,
        color: '#f5c65c',
        alpha: 1,
        decay: 0.012,
        gravity: 0.38,
        shape: 'coin',
      });
    }
    this.ensureLoop();
  }

  public spawnBossOverkill(overkillVfxId: string): void {
    const map: Record<string, string> = {
      ice_shatter: '#38bdf8',
      mirror_shatter: '#c084fc',
      storm_vortex: '#34d399',
      clock_burst: '#fbbf24',
      dragon_ascend: '#f5c65c',
      void_shatter: '#f43f5e',
    };
    const color = map[overkillVfxId] ?? '#22d3ee';
    this.spawnScreenShatter(color);
    this.spawnBurst(color, 70);
  }

  private readonly tick = (): void => {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) {
      this.rafId = null;
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.clearRect(0, 0, w, h);

    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      this.flashAlpha *= 0.84;
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Sacred vertical light pillars
    this.pillars = this.pillars.filter((p) => p.alpha > 0.02);
    for (const p of this.pillars) {
      p.alpha *= 0.91;
      p.width *= 1.03;
      const grad = ctx.createLinearGradient(p.x - p.width / 2, 0, p.x + p.width / 2, 0);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.5, p.color);
      grad.addColorStop(1, 'transparent');
      ctx.globalAlpha = p.alpha * 0.65;
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - p.width / 2, 0, p.width, h);
    }

    // Rotating arcane magic circles
    this.circles = this.circles.filter((c) => c.alpha > 0.02);
    for (const c of this.circles) {
      c.radius += (c.maxRadius - c.radius) * 0.14;
      c.rot += c.vrot;
      c.alpha *= 0.95;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = c.alpha;
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = c.secondaryColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      // Inscribed star polygon
      ctx.beginPath();
      for (let i = 0; i <= c.spokes; i += 1) {
        const a = (Math.PI * 2 * i) / c.spokes;
        const px = Math.cos(a) * c.radius;
        const py = Math.sin(a) * c.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Radial anime speedlines
    this.speedlines = this.speedlines.filter((s) => s.alpha > 0.02);
    for (const s of this.speedlines) {
      s.dist += 22;
      s.alpha *= 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(s.angle) * s.dist, cy + Math.sin(s.angle) * s.dist);
      ctx.lineTo(cx + Math.cos(s.angle) * (s.dist + s.length), cy + Math.sin(s.angle) * (s.dist + s.length));
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.alpha;
      ctx.lineWidth = s.width;
      ctx.stroke();
    }

    // Beams & lightning bolts
    this.beams = this.beams.filter((b) => b.alpha > 0.02);
    for (const b of this.beams) {
      b.alpha *= 0.89;
      b.width *= 0.95;
      ctx.beginPath();
      if (b.segments && b.segments.length > 1) {
        ctx.moveTo(b.segments[0].x, b.segments[0].y);
        for (let i = 1; i < b.segments.length; i += 1) {
          ctx.lineTo(b.segments[i].x, b.segments[i].y);
        }
      } else {
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
      }
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = b.alpha;
      ctx.lineWidth = Math.max(1.2, b.width);
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Shockwaves
    this.shockwaves = this.shockwaves.filter((s) => s.alpha > 0.02);
    for (const s of this.shockwaves) {
      s.radius += (s.maxRadius - s.radius) * 0.16;
      s.alpha *= 0.9;
      s.lineWidth *= 0.94;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.alpha;
      ctx.lineWidth = Math.max(1.5, s.lineWidth);
      ctx.stroke();
    }

    // Slashes
    this.slashes = this.slashes.filter((sl) => sl.alpha > 0.02);
    for (const sl of this.slashes) {
      sl.alpha *= 0.88;
      sl.width *= 0.92;
      ctx.beginPath();
      ctx.moveTo(sl.x1, sl.y1);
      ctx.lineTo(sl.x2, sl.y2);
      ctx.strokeStyle = sl.color;
      ctx.globalAlpha = sl.alpha;
      ctx.lineWidth = sl.width;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Particles
    this.particles = this.particles.filter((p) => p.alpha > 0.02);
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.alpha -= p.decay;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      if (p.shape === 'coin') {
        ctx.strokeStyle = '#fff7cc';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Shatter shards
    this.shards = this.shards.filter((sh) => sh.alpha > 0.02);
    for (const sh of this.shards) {
      sh.x += sh.vx;
      sh.y += sh.vy;
      sh.vy += 0.25;
      sh.rot += sh.vrot;
      sh.alpha *= 0.955;
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.globalAlpha = sh.alpha;
      ctx.beginPath();
      ctx.moveTo(sh.pts[0].x, sh.pts[0].y);
      ctx.lineTo(sh.pts[1].x, sh.pts[1].y);
      ctx.lineTo(sh.pts[2].x, sh.pts[2].y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = sh.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    const active =
      this.shockwaves.length > 0 ||
      this.particles.length > 0 ||
      this.slashes.length > 0 ||
      this.shards.length > 0 ||
      this.beams.length > 0 ||
      this.circles.length > 0 ||
      this.speedlines.length > 0 ||
      this.pillars.length > 0 ||
      this.flashAlpha > 0.01;
    this.rafId = active ? requestAnimationFrame(this.tick) : null;
  };
}

export const vfxEngine = new VfxCanvasEngine();
