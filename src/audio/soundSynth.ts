import type { CharacterId, WinRank } from '../engine/types';

export class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.45;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public duck(seconds: number): void {
    if (!this.masterGain || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.volume * 0.25, now, 0.03);
    this.masterGain.gain.setTargetAtTime(this.volume, now + seconds, 0.12);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.25,
    endFreq?: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, gainPeak = 0.25, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-i / sampleCount) * 4);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playHover(): void {
    this.playTone(980, 0.04, 'sine', 0.06, 1280);
  }

  public playPick(): void {
    this.playTone(540, 0.07, 'triangle', 0.18, 920);
    this.playNoise(0.03, 3200, 0.08);
  }

  public playDiscard(): void {
    this.playNoise(0.05, 1900, 0.22);
    this.playTone(320, 0.06, 'triangle', 0.18, 160);
  }

  public playReroll(): void {
    [523, 659, 784, 1046].forEach((f, idx) => {
      this.playTone(f, 0.11, 'sine', 0.14, f * 1.12, idx * 0.035);
    });
  }

  public playShift(): void {
    this.playTone(440, 0.16, 'triangle', 0.18, 880);
  }

  public playCall(): void {
    this.playNoise(0.09, 2400, 0.26);
    this.playTone(220, 0.16, 'sawtooth', 0.2, 85);
    this.playTone(880, 0.18, 'triangle', 0.22, 1320, 0.03);
  }

  public playRiichi(): void {
    this.playNoise(0.18, 4200, 0.28);
    this.playTone(180, 0.35, 'sawtooth', 0.26, 55);
    this.playTone(740, 0.25, 'square', 0.15, 1480, 0.04);
    this.playTone(1108, 0.32, 'sine', 0.2, 1480, 0.09);
  }

  public playTsumo(): void {
    this.playNoise(0.07, 2600, 0.3);
    this.playTone(523.25, 0.26, 'triangle', 0.24);
    this.playTone(783.99, 0.3, 'sine', 0.22, undefined, 0.05);
    this.playTone(1046.5, 0.38, 'sine', 0.22, undefined, 0.1);
  }

  public playRon(): void {
    this.playNoise(0.16, 3600, 0.35);
    this.playTone(140, 0.3, 'sawtooth', 0.3, 48);
    this.playTone(932.33, 0.28, 'triangle', 0.24, 1396.9, 0.04);
  }

  public playYakuBell(stepIndex: number): void {
    const base = 587.33 * Math.pow(1.059463, Math.min(18, stepIndex));
    this.playTone(base, 0.22, 'sine', 0.22);
    this.playTone(base * 2, 0.16, 'triangle', 0.09);
  }

  public playUraHit(): void {
    this.playTone(1174.66, 0.22, 'triangle', 0.24);
    this.playTone(1567.98, 0.28, 'sine', 0.24, undefined, 0.05);
  }

  public playRiser(): void {
    this.playTone(220, 0.28, 'sawtooth', 0.14, 1180);
  }

  public playBurst(rank: WinRank): void {
    const power = rank === 'yakuman' ? 0.42 : rank === 'baiman' || rank === 'sanbaiman' ? 0.34 : 0.26;
    this.playTone(130, 0.55, 'sawtooth', power, 36);
    this.playNoise(0.32, rank === 'yakuman' ? 1400 : 2100, power * 0.9);
    if (rank === 'yakuman') {
      this.playShatter();
    }
  }

  public playShatter(): void {
    this.playNoise(0.35, 5200, 0.32);
    [2200, 1780, 2650, 1450].forEach((f, idx) => {
      this.playTone(f, 0.12, 'triangle', 0.12, f * 0.7, idx * 0.03);
    });
  }

  public playCoinFountain(): void {
    [1318, 1568, 1760, 2093, 2637].forEach((f, idx) => {
      this.playTone(f, 0.14, 'sine', 0.14, f * 1.04, idx * 0.055);
    });
  }

  public playCharacterSignature(charId: CharacterId): void {
    if (charId === 'luna') {
      [659, 880, 1175, 1568].forEach((f, i) => this.playTone(f, 0.22, 'sine', 0.15, undefined, i * 0.045));
    } else if (charId === 'kohaku') {
      this.playNoise(0.14, 3800, 0.26);
      this.playTone(440, 0.18, 'sawtooth', 0.18, 1200);
    } else {
      this.playTone(880, 0.05, 'square', 0.12);
      this.playTone(1174, 0.16, 'triangle', 0.18, 1760, 0.06);
    }
  }

  public playVictory(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, 0.34, 'triangle', 0.2, undefined, idx * 0.08);
    });
  }
}
