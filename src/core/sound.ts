/**
 * Procedural Web Audio synthesizer for sound effects and theme-aware
 * background music. Zero external audio files required and safe in Node tests.
 */

export type MusicMood = 'menu' | 'meadow' | 'dusk' | 'forest' | 'castle' | 'winter';

interface NoteStep {
  freq: number;
  dur: number;
}

const MOODS: Record<MusicMood, { tempoMs: number; wave: OscillatorType; vol: number; notes: number[] }> = {
  menu: {
    tempoMs: 260,
    wave: 'triangle',
    vol: 0.045,
    notes: [392, 440, 493.88, 587.33, 523.25, 493.88, 440, 392],
  },
  meadow: {
    tempoMs: 220,
    wave: 'triangle',
    vol: 0.045,
    notes: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392],
  },
  dusk: {
    tempoMs: 240,
    wave: 'sine',
    vol: 0.05,
    notes: [329.63, 392, 493.88, 440, 392, 349.23, 329.63, 293.66],
  },
  forest: {
    tempoMs: 270,
    wave: 'triangle',
    vol: 0.045,
    notes: [293.66, 349.23, 440, 523.25, 440, 392, 349.23, 329.63],
  },
  castle: {
    tempoMs: 300,
    wave: 'sawtooth',
    vol: 0.028,
    notes: [220, 233.08, 261.63, 220, 196, 220, 293.66, 261.63],
  },
  winter: {
    tempoMs: 250,
    wave: 'sine',
    vol: 0.045,
    notes: [659.25, 783.99, 987.77, 880, 783.99, 659.25, 587.33, 659.25],
  },
};

class SoundEngine {
  private ctx?: AudioContext;
  private muted = false;
  private musicTimer?: ReturnType<typeof setInterval>;
  private currentMood?: MusicMood;
  private stepIndex = 0;

  constructor() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this.ensureCtx()?.resume().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private ensureCtx(): AudioContext | undefined {
    if (typeof window === 'undefined') return undefined;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return undefined;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    endFreq?: number,
    delaySec = 0,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  /* --------------------------------------------------------- music loop */

  playMusic(mood: MusicMood): void {
    if (this.currentMood === mood && this.musicTimer) return;
    this.stopMusic();
    this.currentMood = mood;
    this.stepIndex = 0;
    if (typeof window === 'undefined') return;

    const cfg = MOODS[mood];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const freq = cfg.notes[this.stepIndex % cfg.notes.length];
      this.stepIndex += 1;
      this.tone(freq, (cfg.tempoMs / 1000) * 0.85, cfg.wave, cfg.vol);
    }, cfg.tempoMs);
  }

  stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = undefined;
    }
    this.currentMood = undefined;
  }

  /* --------------------------------------------------------- sound fx */

  jump(): void {
    this.tone(240, 0.14, 'square', 0.06, 520);
  }

  spring(): void {
    this.tone(280, 0.22, 'triangle', 0.09, 860);
  }

  coin(): void {
    this.tone(987.77, 0.07, 'square', 0.06);
    this.tone(1318.51, 0.14, 'square', 0.06, undefined, 0.065);
  }

  ammo(): void {
    this.tone(440, 0.05, 'triangle', 0.07, 660);
    this.tone(660, 0.08, 'triangle', 0.07, 880, 0.05);
  }

  heart(): void {
    this.sequence([
      { freq: 523.25, dur: 0.08 },
      { freq: 659.25, dur: 0.08 },
      { freq: 783.99, dur: 0.16 },
    ], 'triangle', 0.08);
  }

  shoot(): void {
    this.tone(720, 0.09, 'sawtooth', 0.06, 180);
  }

  stomp(): void {
    this.tone(190, 0.12, 'square', 0.08, 70);
  }

  hit(): void {
    this.tone(320, 0.07, 'sawtooth', 0.06, 140);
  }

  hurt(): void {
    this.tone(180, 0.22, 'sawtooth', 0.09, 65);
  }

  meteor(): void {
    this.tone(120, 0.28, 'sawtooth', 0.07, 42);
  }

  boxOpen(): void {
    this.sequence([
      { freq: 440, dur: 0.08 },
      { freq: 554.37, dur: 0.08 },
      { freq: 659.25, dur: 0.14 },
    ], 'sine', 0.08);
  }

  puzzleFail(): void {
    this.tone(240, 0.14, 'sawtooth', 0.07, 150);
    this.tone(150, 0.22, 'sawtooth', 0.07, 90, 0.12);
  }

  levelComplete(): void {
    this.sequence([
      { freq: 523.25, dur: 0.09 },
      { freq: 659.25, dur: 0.09 },
      { freq: 783.99, dur: 0.09 },
      { freq: 1046.5, dur: 0.24 },
    ], 'triangle', 0.09);
  }

  uiClick(): void {
    this.tone(620, 0.05, 'triangle', 0.05, 740);
  }

  private sequence(steps: NoteStep[], wave: OscillatorType, volume: number): void {
    let offset = 0;
    for (const s of steps) {
      this.tone(s.freq, s.dur, wave, volume, undefined, offset);
      offset += s.dur * 0.85;
    }
  }
}

export const sound = new SoundEngine();
