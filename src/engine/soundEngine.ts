import { AUDIO_REGISTRY } from '../assets/registry';

export type SoundEffectName =
  | 'introDrop'
  | 'introWhoosh'
  | 'introBassHit'
  | 'introShatter'
  | 'introReveal'
  | 'uiHover'
  | 'uiClick'
  | 'uiEquip'
  | 'uiReady'
  | 'matchFound'
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promotion'
  | 'victory'
  | 'defeat'
  | 'draw'
  | 'lowTimeTick';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private introAudioEl: HTMLAudioElement | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Autoplay policy may block until first user gesture; ignore safely
      });
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && this.introAudioEl) {
      this.introAudioEl.pause();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playIntroTrackIfConfigured(): void {
    if (this.muted || !AUDIO_REGISTRY.introTrackUrl) return;
    try {
      this.stopIntroTrack();
      const audio = new Audio(AUDIO_REGISTRY.introTrackUrl);
      audio.volume = 0.55;
      this.introAudioEl = audio;
      void audio.play().catch(() => {
        // Ignore autoplay restrictions
      });
    } catch {
      // Fallback silently to procedural SFX
    }
  }

  public stopIntroTrack(): void {
    if (this.introAudioEl) {
      this.introAudioEl.pause();
      this.introAudioEl.currentTime = 0;
      this.introAudioEl = null;
    }
  }

  public play(name: SoundEffectName): void {
    if (this.muted) return;

    const customUrl = AUDIO_REGISTRY.sfxOverrides?.[name];
    if (customUrl) {
      try {
        const audio = new Audio(customUrl);
        audio.volume = 0.65;
        void audio.play().catch(() => {});
        return;
      } catch {
        // Fall through to Web Audio synthesis
      }
    }

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    switch (name) {
      case 'introBassHit':
        this.playSubImpact(ctx, now, 130, 34, 0.55, 0.45);
        break;
      case 'introWhoosh':
        this.playNoiseSweep(ctx, now, 220, 2200, 0.32, 0.22);
        break;
      case 'introDrop':
        this.playSubImpact(ctx, now, 180, 28, 0.72, 0.55);
        this.playTone(ctx, now, 'sawtooth', 92, 46, 0.42, 0.16);
        break;
      case 'introShatter':
        this.playSubImpact(ctx, now, 150, 36, 0.5, 0.48);
        this.playNoiseSweep(ctx, now, 3200, 480, 0.36, 0.28);
        this.playTone(ctx, now + 0.03, 'triangle', 980, 240, 0.28, 0.14);
        break;
      case 'introReveal':
        this.playSubImpact(ctx, now, 110, 30, 0.9, 0.5);
        [220, 277.18, 329.63, 440, 659.25].forEach((freq, idx) => {
          this.playTone(ctx, now + idx * 0.03, 'triangle', freq, freq * 1.005, 0.85, 0.11);
        });
        break;
      case 'uiHover':
        this.playTone(ctx, now, 'sine', 640, 740, 0.045, 0.04);
        break;
      case 'uiClick':
        this.playTone(ctx, now, 'triangle', 520, 780, 0.07, 0.09);
        break;
      case 'uiEquip':
        this.playTone(ctx, now, 'triangle', 440, 660, 0.09, 0.12);
        this.playTone(ctx, now + 0.07, 'sine', 660, 990, 0.14, 0.12);
        break;
      case 'uiReady':
        this.playTone(ctx, now, 'sawtooth', 330, 440, 0.12, 0.1);
        this.playTone(ctx, now + 0.09, 'triangle', 554.37, 880, 0.25, 0.15);
        break;
      case 'matchFound':
        [440, 554.37, 659.25, 880].forEach((freq, i) => {
          this.playTone(ctx, now + i * 0.08, 'triangle', freq, freq, 0.28, 0.14);
        });
        this.playSubImpact(ctx, now + 0.24, 120, 42, 0.45, 0.3);
        break;
      case 'move':
        this.playTone(ctx, now, 'sine', 240, 140, 0.085, 0.16);
        this.playNoiseSweep(ctx, now, 900, 320, 0.05, 0.08);
        break;
      case 'capture':
        this.playSubImpact(ctx, now, 175, 38, 0.48, 0.46);
        this.playNoiseSweep(ctx, now, 2600, 360, 0.26, 0.24);
        this.playTone(ctx, now + 0.02, 'sawtooth', 310, 110, 0.24, 0.14);
        break;
      case 'check':
        this.playTone(ctx, now, 'sawtooth', 587.33, 523.25, 0.18, 0.15);
        this.playTone(ctx, now + 0.12, 'sawtooth', 880, 659.25, 0.24, 0.16);
        this.playSubImpact(ctx, now, 140, 48, 0.32, 0.26);
        break;
      case 'castle':
        this.playTone(ctx, now, 'triangle', 260, 190, 0.09, 0.14);
        this.playTone(ctx, now + 0.1, 'triangle', 340, 240, 0.11, 0.15);
        this.playTone(ctx, now + 0.18, 'sine', 523.25, 659.25, 0.18, 0.1);
        break;
      case 'promotion':
        [392, 493.88, 587.33, 783.99, 1046.5].forEach((freq, i) => {
          this.playTone(ctx, now + i * 0.06, 'triangle', freq, freq * 1.01, 0.26, 0.13);
        });
        break;
      case 'victory':
        this.playSubImpact(ctx, now, 140, 34, 0.65, 0.35);
        [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((freq, i) => {
          this.playTone(ctx, now + i * 0.09, 'triangle', freq, freq, 0.55, 0.14);
        });
        break;
      case 'defeat':
        [392, 349.23, 311.13, 261.63].forEach((freq, i) => {
          this.playTone(ctx, now + i * 0.14, 'sawtooth', freq, freq * 0.94, 0.34, 0.11);
        });
        break;
      case 'draw':
        this.playTone(ctx, now, 'sine', 440, 440, 0.2, 0.1);
        this.playTone(ctx, now + 0.18, 'sine', 392, 392, 0.28, 0.1);
        break;
      case 'lowTimeTick':
        this.playTone(ctx, now, 'square', 920, 880, 0.04, 0.055);
        break;
    }
  }

  private playTone(
    ctx: AudioContext,
    startTime: number,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playSubImpact(
    ctx: AudioContext,
    startTime: number,
    startFreq: number,
    endFreq: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playNoiseSweep(
    ctx: AudioContext,
    startTime: number,
    startCutoff: number,
    endCutoff: number,
    duration: number,
    peakGain: number,
  ): void {
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.6, startTime);
    filter.frequency.setValueAtTime(startCutoff, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endCutoff), startTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + duration * 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(startTime);
    noise.stop(startTime + duration + 0.02);
  }
}

export const soundEngine = new SoundEngine();
