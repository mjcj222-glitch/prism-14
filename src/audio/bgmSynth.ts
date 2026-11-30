export type BgmMood = 'idle' | 'battle' | 'boss';

const NORMAL_ARP = [220, 261.63, 329.63, 392.0, 440, 392.0, 329.63, 293.66] as const;
const BOSS_ARP = [220, 246.94, 329.63, 349.23, 440, 493.88, 349.23, 329.63] as const;
const BASS_NOTES = [110, 110, 87.31, 98.0] as const;

export class BgmSynth {
  private ctx: AudioContext | null = null;
  private busGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private enabled = true;
  private muted = false;
  private mood: BgmMood = 'idle';
  private baseVolume = 0.11;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.busGain = this.ctx.createGain();
      this.busGain.gain.value = this.effectiveVolume();
      this.busGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private effectiveVolume(): number {
    return this.enabled && !this.muted ? this.baseVolume : 0;
  }

  public start(): void {
    if (!this.enabled || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.timerId !== null) return;
    this.scheduleNextTick();
  }

  public stop(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.busGain && this.ctx) {
      this.busGain.gain.setTargetAtTime(this.effectiveVolume(), this.ctx.currentTime, 0.06);
    }
    if (!enabled) this.stop();
    else this.start();
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.busGain && this.ctx) {
      this.busGain.gain.setTargetAtTime(this.effectiveVolume(), this.ctx.currentTime, 0.04);
    }
    if (muted) this.stop();
    else if (this.enabled) this.start();
  }

  public setMood(mood: BgmMood): void {
    this.mood = mood;
  }

  public duck(seconds: number): void {
    if (!this.busGain || !this.ctx || !this.enabled || this.muted) return;
    const now = this.ctx.currentTime;
    this.busGain.gain.cancelScheduledValues(now);
    // -12 dB attenuation (~0.25 amplitude)
    this.busGain.gain.setTargetAtTime(this.baseVolume * 0.25, now, 0.04);
    this.busGain.gain.setTargetAtTime(this.baseVolume, now + seconds, 0.25);
  }

  private scheduleNextTick(): void {
    const intervalMs = this.mood === 'boss' ? 235 : this.mood === 'battle' ? 270 : 320;
    this.timerId = window.setTimeout(() => {
      this.playBeatStep();
      if (this.enabled && !this.muted) {
        this.scheduleNextTick();
      } else {
        this.timerId = null;
      }
    }, intervalMs);
  }

  private playBeatStep(): void {
    const ctx = this.ctx;
    if (!ctx || !this.busGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const arp = this.mood === 'boss' ? BOSS_ARP : NORMAL_ARP;
    const freq = arp[this.step % arp.length];

    // Soft filtered triangle arpeggio note
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = this.mood === 'boss' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.mood === 'boss' ? 1400 : 950, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.busGain);
    osc.start(now);
    osc.stop(now + 0.26);

    // Deep sub-bass pulse every 4 steps
    if (this.step % 4 === 0) {
      const bassFreq = BASS_NOTES[Math.floor(this.step / 4) % BASS_NOTES.length];
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(bassFreq, now);
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.linearRampToValueAtTime(0.32, now + 0.03);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      bOsc.connect(bGain);
      bGain.connect(this.busGain);
      bOsc.start(now);
      bOsc.stop(now + 0.75);
    }

    this.step = (this.step + 1) % 32;
  }
}
