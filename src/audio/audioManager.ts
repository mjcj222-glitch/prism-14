import type { CharacterId, WinRank } from '../engine/types';
import { SoundSynth } from './soundSynth';

export type SoundEventName =
  | 'hover'
  | 'pick'
  | 'discard'
  | 'reroll'
  | 'shift'
  | 'call'
  | 'riichi'
  | 'tsumo'
  | 'ron'
  | 'ura_hit'
  | 'riser'
  | 'shatter'
  | 'coin'
  | 'victory';

class AudioManager {
  private readonly synth = new SoundSynth();
  private readonly externalCache = new Map<string, HTMLAudioElement | null>();

  public setMuted(muted: boolean): void {
    this.synth.setMuted(muted);
  }

  public isMuted(): boolean {
    return this.synth.isMuted();
  }

  public duck(seconds = 0.6): void {
    this.synth.duck(seconds);
  }

  public tryExternal(key: string): boolean {
    if (this.synth.isMuted() || typeof Audio === 'undefined') return false;
    const cached = this.externalCache.get(key);
    if (cached) {
      cached.currentTime = 0;
      void cached.play().catch(() => undefined);
      return true;
    }
    return false;
  }

  public play(event: SoundEventName): void {
    if (this.tryExternal(event)) return;
    switch (event) {
      case 'hover':
        this.synth.playHover();
        break;
      case 'pick':
        this.synth.playPick();
        break;
      case 'discard':
        this.synth.playDiscard();
        break;
      case 'reroll':
        this.synth.playReroll();
        break;
      case 'shift':
        this.synth.playShift();
        break;
      case 'call':
        this.synth.playCall();
        break;
      case 'riichi':
        this.synth.playRiichi();
        break;
      case 'tsumo':
        this.synth.playTsumo();
        break;
      case 'ron':
        this.synth.playRon();
        break;
      case 'ura_hit':
        this.synth.playUraHit();
        break;
      case 'riser':
        this.synth.playRiser();
        break;
      case 'shatter':
        this.synth.playShatter();
        break;
      case 'coin':
        this.synth.playCoinFountain();
        break;
      case 'victory':
        this.synth.playVictory();
        break;
    }
  }

  public playYakuBell(stepIndex: number): void {
    this.synth.playYakuBell(stepIndex);
  }

  public playBurst(rank: WinRank): void {
    this.synth.playBurst(rank);
  }

  public playCharacterSignature(charId: CharacterId): void {
    this.synth.playCharacterSignature(charId);
  }
}

export const audioManager = new AudioManager();
