import type { AdaptationStage, AudioSettings, GamePhase, HunterFormationMode, MusicMood } from './types';

export interface MusicMoodInput {
  phase: GamePhase;
  bossActive: boolean;
  overdriveActive: boolean;
  adaptationStage: AdaptationStage;
  hunterFormationMode: HunterFormationMode;
}

/**
 * Pure deterministic soundtrack mood resolver so music reacts cleanly
 * to gameplay intensity, Hunter lock-on strategies, Overdrive, and Boss encounters.
 */
export function resolveMusicMood(input: MusicMoodInput): MusicMood {
  if (input.phase === 'title' || input.phase === 'armory' || input.phase === 'victory' || input.phase === 'gameover') {
    return 'title';
  }
  if (input.bossActive) return 'boss';
  if (input.overdriveActive) return 'overdrive';
  if (
    input.adaptationStage >= 2 ||
    input.hunterFormationMode === 'FLANK_TRAP' ||
    input.hunterFormationMode === 'CONVERGE'
  ) {
    return 'hunter';
  }
  return 'combat';
}

const BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

export const MAIN_MENU_MUSIC_URL = `${BASE_URL}assets/audio/Perimeter_Breached_51ee4be7.mp3`;
export const GAMEPLAY_MUSIC_URL = `${BASE_URL}assets/audio/Ostinato_of_Engagement_4623da2a.mp3`;

/**
 * Pure policy deciding whether the uploaded main-menu theme should play.
 * Strictly plays ONLY on the main menu ('title') and NEVER while playing, paused, or in post-run overlays.
 */
export function shouldPlayMainMenuTrack(params: {
  phase: GamePhase;
  muted: boolean;
  musicEnabled: boolean;
}): boolean {
  return params.phase === 'title' && !params.muted && params.musicEnabled;
}

/**
 * Pure policy deciding whether the uploaded gameplay soundtrack should play.
 * Plays during active gameplay ('playing' and between-wave 'armory') when unmuted,
 * music is enabled, and not paused — and NEVER on the main menu ('title') or post-run screens.
 */
export function shouldPlayGameplayTrack(params: {
  phase: GamePhase;
  muted: boolean;
  musicEnabled: boolean;
  paused: boolean;
}): boolean {
  return (
    (params.phase === 'playing' || params.phase === 'armory') &&
    !params.muted &&
    params.musicEnabled &&
    !params.paused
  );
}

export const MUSIC_MOOD_LABELS: Record<MusicMood, string> = {
  title: 'PERIMETER BREACHED',
  combat: 'OSTINATO OF ENGAGEMENT',
  hunter: 'OSTINATO · HUNTER ALERT',
  overdrive: 'OSTINATO · OVERDRIVE',
  boss: 'OSTINATO · BOSS ENGAGED',
};

interface MoodScorePattern {
  bpm: number;
  bassHz: number[];
  arpHz: number[];
  padChordHz: number[];
  kickSteps: number[];
  snareSteps: number[];
  hatVelocity: number;
}

// D-minor / F-major futuristic sci-fi synthwave harmonic progressions
const MOOD_PATTERNS: Record<MusicMood, MoodScorePattern> = {
  title: {
    bpm: 94,
    bassHz: [73.42, 0, 0, 73.42, 65.41, 0, 0, 65.41, 58.27, 0, 0, 58.27, 65.41, 0, 73.42, 0],
    arpHz: [293.66, 0, 440.0, 0, 523.25, 0, 659.25, 0, 587.33, 0, 440.0, 0, 349.23, 0, 392.0, 0],
    padChordHz: [146.83, 220.0, 261.63, 329.63],
    kickSteps: [0, 8],
    snareSteps: [],
    hatVelocity: 0.03,
  },
  combat: {
    bpm: 122,
    bassHz: [73.42, 73.42, 146.83, 73.42, 65.41, 65.41, 130.81, 65.41, 58.27, 58.27, 116.54, 58.27, 65.41, 73.42, 87.31, 82.41],
    arpHz: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 392.0, 293.66, 349.23, 466.16, 587.33, 523.25, 440.0, 392.0, 329.63],
    padChordHz: [146.83, 220.0, 293.66],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12],
    hatVelocity: 0.065,
  },
  hunter: {
    bpm: 130,
    bassHz: [73.42, 0, 73.42, 146.83, 73.42, 87.31, 82.41, 73.42, 69.3, 0, 69.3, 138.59, 65.41, 73.42, 82.41, 110.0],
    arpHz: [587.33, 440.0, 554.37, 659.25, 587.33, 440.0, 349.23, 440.0, 523.25, 392.0, 493.88, 587.33, 659.25, 587.33, 523.25, 440.0],
    padChordHz: [146.83, 207.65, 293.66],
    kickSteps: [0, 3, 6, 8, 11, 14],
    snareSteps: [4, 12],
    hatVelocity: 0.085,
  },
  overdrive: {
    bpm: 138,
    bassHz: [87.31, 174.61, 87.31, 174.61, 98.0, 196.0, 98.0, 196.0, 110.0, 220.0, 110.0, 220.0, 130.81, 261.63, 146.83, 293.66],
    arpHz: [523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 783.99, 587.33, 739.99, 880.0, 1174.66, 1046.5, 880.0, 783.99, 659.25],
    padChordHz: [174.61, 261.63, 329.63, 392.0],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12, 14],
    hatVelocity: 0.095,
  },
  boss: {
    bpm: 136,
    bassHz: [61.74, 61.74, 123.47, 61.74, 65.41, 61.74, 55.0, 61.74, 58.27, 58.27, 116.54, 58.27, 55.0, 58.27, 65.41, 73.42],
    arpHz: [493.88, 523.25, 493.88, 369.99, 440.0, 493.88, 587.33, 493.88, 466.16, 493.88, 466.16, 349.23, 392.0, 466.16, 523.25, 659.25],
    padChordHz: [123.47, 185.0, 233.08, 293.66],
    kickSteps: [0, 2, 4, 8, 10, 12, 15],
    snareSteps: [4, 12],
    hatVelocity: 0.09,
  },
};

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private musicEnabled = true;
  private musicVolume = 0.56;
  private sfxVolume = 0.78;
  private currentMood: MusicMood = 'title';
  private currentPhase: GamePhase = 'title';

  // Uploaded Main Menu looping music player (strictly active in 'title' phase only)
  private menuAudio: HTMLAudioElement | null = null;
  // Uploaded Gameplay looping music player (active while playing, never in main menu)
  private gameplayAudio: HTMLAudioElement | null = null;

  // Legacy synth sequencer timer reference (kept silenced; replaced by gameplayAudio MP3)
  private musicTimerId: number | null = null;
  private stepIndex = 0;
  private nextNoteTime = 0;
  private paused = false;

  // Continuous Hyper-Ion Laser Beam synth voice
  private laserOscA: OscillatorNode | null = null;
  private laserOscB: OscillatorNode | null = null;
  private laserFilter: BiquadFilterNode | null = null;
  private laserGain: GainNode | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public getSettings(): AudioSettings {
    return {
      muted: this.muted,
      musicEnabled: this.musicEnabled,
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
      currentMood: this.currentMood,
    };
  }

  private syncAudioTrack(
    existing: HTMLAudioElement | null,
    url: string,
    shouldPlay: boolean,
    volume: number,
    resetWhenStopped: boolean,
  ): HTMLAudioElement | null {
    if (!shouldPlay) {
      if (existing) {
        if (!existing.paused) {
          existing.pause();
        }
        if (resetWhenStopped && existing.currentTime > 0) {
          try {
            existing.currentTime = 0;
          } catch {
            // Ignore seek errors before metadata loads
          }
        }
      }
      return existing;
    }

    if (typeof Audio === 'undefined') return existing;
    const el = existing ?? new Audio(url);
    el.loop = true;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    el.volume = Math.max(0, Math.min(1, volume));
    if (el.paused) {
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Browser autoplay policy blocked before user gesture; will retry on unlock()
        });
      }
    }
    return el;
  }

  private syncMusicTracks(): void {
    const playMenu = shouldPlayMainMenuTrack({
      phase: this.currentPhase,
      muted: this.muted,
      musicEnabled: this.musicEnabled,
    });
    this.menuAudio = this.syncAudioTrack(
      this.menuAudio,
      MAIN_MENU_MUSIC_URL,
      playMenu,
      this.musicVolume * 0.85,
      this.currentPhase !== 'title',
    );

    const playGameplay = shouldPlayGameplayTrack({
      phase: this.currentPhase,
      muted: this.muted,
      musicEnabled: this.musicEnabled,
      paused: this.paused,
    });
    const gameplayGain = this.currentPhase === 'armory' ? 0.55 : 0.85;
    const resetGameplay =
      this.currentPhase !== 'playing' &&
      this.currentPhase !== 'armory' &&
      this.currentPhase !== 'paused';
    this.gameplayAudio = this.syncAudioTrack(
      this.gameplayAudio,
      GAMEPLAY_MUSIC_URL,
      playGameplay,
      this.musicVolume * gameplayGain,
      resetGameplay,
    );
  }

  public resetGameplayMusic(): void {
    if (this.gameplayAudio && this.gameplayAudio.currentTime > 0) {
      try {
        this.gameplayAudio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
    this.syncMusicTracks();
  }

  public setPhase(phase: GamePhase): void {
    if (phase === 'playing') {
      this.paused = false;
    }
    if (this.currentPhase === phase) {
      this.syncMusicTracks();
      return;
    }
    this.currentPhase = phase;
    this.syncMusicTracks();
    this.applyBusGains();
  }

  private applyBusGains(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.44, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
    // Keep procedural synth music muted; background music is driven by uploaded MP3 tracks
    this.musicGain.gain.setTargetAtTime(0, now, 0.04);
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.applyBusGains();
    this.syncMusicTracks();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.applyBusGains();
    this.syncMusicTracks();
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    this.applyBusGains();
    this.syncMusicTracks();
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.applyBusGains();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.setLaserBeamAudio(false, 1, false);
    }
    this.applyBusGains();
    this.syncMusicTracks();
  }

  public setMusicMood(mood: MusicMood): void {
    if (this.currentMood === mood) return;
    this.currentMood = mood;
  }

  public unlock(): void {
    try {
      const nav = typeof navigator !== 'undefined'
        ? (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } })
        : null;
      if (nav?.userActivation && !nav.userActivation.hasBeenActive) {
        return;
      }
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();

        this.sfxGain.connect(this.masterGain);
        this.musicGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Pre-compute white noise buffer for percussion & explosions
        const len = Math.floor(this.ctx.sampleRate * 0.45);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = Math.random() * 2 - 1;
        }

        this.applyBusGains();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.gameplayAudio && typeof Audio !== 'undefined') {
        const preloadEl = new Audio(GAMEPLAY_MUSIC_URL);
        preloadEl.loop = true;
        preloadEl.preload = 'auto';
        preloadEl.crossOrigin = 'anonymous';
        this.gameplayAudio = preloadEl;
      }
      this.syncMusicTracks();
    } catch {
      // Audio unavailable in headless or restricted context
    }
  }

  private startSequencer(): void {
    if (!this.ctx || this.musicTimerId !== null) return;
    this.nextNoteTime = this.ctx.currentTime + 0.08;
    this.musicTimerId = window.setInterval(() => this.scheduleMusicSteps(), 45);
  }

  private scheduleMusicSteps(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    if (this.muted || !this.musicEnabled || this.paused || this.currentPhase === 'title') {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
      return;
    }

    const pattern = MOOD_PATTERNS[this.currentMood];
    const stepDuration = 60 / pattern.bpm / 4; // 16th-note step
    const lookahead = 0.14;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const step = this.stepIndex % 16;
      this.triggerMusicStep(step, this.nextNoteTime, stepDuration, pattern);
      this.nextNoteTime += stepDuration;
      this.stepIndex = (this.stepIndex + 1) % 64;
    }
  }

  private triggerMusicStep(
    step: number,
    time: number,
    stepDur: number,
    pattern: MoodScorePattern,
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const bus = this.musicGain;

    // 1. Lush Cosmic Synth Pad on bar downbeat (step 0)
    if (step === 0) {
      const padLen = stepDur * 16;
      for (const freq of pattern.padChordHz) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = this.currentMood === 'boss' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(this.currentMood === 'title' ? 740 : 1150, time);

        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(0.065, time + 0.32);
        gain.gain.exponentialRampToValueAtTime(0.001, time + padLen);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(bus);
        osc.start(time);
        osc.stop(time + padLen + 0.04);
      }
    }

    // 2. Driving Synthwave Sub-Bass pulse
    const bassFreq = pattern.bassHz[step];
    if (bassFreq > 0) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(bassFreq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.currentMood === 'boss' ? 540 : 420, time);
      filter.frequency.exponentialRampToValueAtTime(140, time + stepDur * 0.9);

      gain.gain.setValueAtTime(0.22, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 0.95);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc.start(time);
      osc.stop(time + stepDur);
    }

    // 3. Crystalline Sci-Fi Arpeggiator
    const arpFreq = pattern.arpHz[step];
    if (arpFreq > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = this.currentMood === 'overdrive' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(arpFreq, time);

      const vel = this.currentMood === 'title' ? 0.065 : 0.095;
      gain.gain.setValueAtTime(vel, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 1.35);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(time);
      osc.stop(time + stepDur * 1.4);
    }

    // 4. Punchy Electronic Kick
    if (pattern.kickSteps.includes(step)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.11);
      gain.gain.setValueAtTime(0.32, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(time);
      osc.stop(time + 0.14);
    }

    // 5. Crisp Synth Snare
    if (this.noiseBuffer && pattern.snareSteps.includes(step)) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1400, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(bus);
      src.start(time);
      src.stop(time + 0.12);
    }

    // 6. Hi-hat shimmer on off-beats
    if (this.noiseBuffer && step % 2 === 1 && pattern.hatVelocity > 0) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6800, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(pattern.hatVelocity, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(bus);
      src.start(time);
      src.stop(time + 0.05);
    }
  }

  public dispose(): void {
    for (const track of [this.menuAudio, this.gameplayAudio]) {
      if (track) {
        track.pause();
        track.removeAttribute('src');
        track.load();
      }
    }
    this.menuAudio = null;
    this.gameplayAudio = null;
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted) return null;
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: this.sfxGain };
  }

  public playPlayerLaser(isSpread = false): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isSpread ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime((isSpread ? 920 : 1080) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(220 * jitter, now + 0.09);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playWingmanLaser(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.14;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(360 * jitter, now + 0.065);

    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playOverdriveBeam(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(180, now);
    osc1.frequency.exponentialRampToValueAtTime(640, now + 0.25);
    osc2.frequency.setValueAtTime(360, now);
    osc2.frequency.exponentialRampToValueAtTime(980, now + 0.25);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(out);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.36);
    osc2.stop(now + 0.36);
  }

  public playEnemyHit(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(150 * jitter, now + 0.06);

    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playExplosion(heavy = false): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const duration = heavy ? 0.45 : 0.24;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(heavy ? 125 : 170, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + duration);
    subGain.gain.setValueAtTime(heavy ? 0.42 : 0.26, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + duration + 0.02);

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 480 : 880, now);
    filter.Q.value = 1.2;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(heavy ? 0.32 : 0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(out);
    noise.start(now);
  }

  public playDodgerWhoosh(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playPowerUp(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 987.77];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playPlayerHit(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.25);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playAdaptationPing(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const freqs = [330, 495];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, start);
      osc.frequency.exponentialRampToValueAtTime(f * 1.18, start + 0.22);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playBossTelegraph(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.42);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playVictoryFanfare(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public setLaserBeamAudio(active: boolean, level: number, hittingTarget: boolean): void {
    if (!active || this.muted || this.paused) {
      if (this.ctx && this.laserGain) {
        this.laserGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      }
      return;
    }

    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (!this.laserOscA || !this.laserOscB || !this.laserFilter || !this.laserGain) {
      this.laserOscA = ctx.createOscillator();
      this.laserOscB = ctx.createOscillator();
      this.laserFilter = ctx.createBiquadFilter();
      this.laserGain = ctx.createGain();

      this.laserOscA.type = 'sawtooth';
      this.laserOscB.type = 'triangle';
      this.laserFilter.type = 'bandpass';
      this.laserFilter.Q.setValueAtTime(2.6, now);
      this.laserGain.gain.setValueAtTime(0.0001, now);

      this.laserOscA.connect(this.laserFilter);
      this.laserOscB.connect(this.laserFilter);
      this.laserFilter.connect(this.laserGain);
      this.laserGain.connect(out);

      this.laserOscA.start(now);
      this.laserOscB.start(now);
    }

    const baseFreq = 138 + level * 22 + (hittingTarget ? 54 : 0);
    this.laserOscA.frequency.setTargetAtTime(baseFreq, now, 0.03);
    this.laserOscB.frequency.setTargetAtTime(baseFreq * 1.995, now, 0.03);
    this.laserFilter.frequency.setTargetAtTime(hittingTarget ? 1180 + level * 160 : 680 + level * 95, now, 0.04);
    this.laserGain.gain.setTargetAtTime(hittingTarget ? 0.14 : 0.095, now, 0.03);
  }

  public playAsteroidAlarm(critical: boolean): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (critical) {
      // Urgent dual-tone cockpit proximity klaxon
      const freqs = [920, 1240];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + idx * 0.085;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t + 0.075);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.085);
      });
    } else {
      // Crisp caution radar proximity ping
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.115);
    }
  }

  public playDefeatSting(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [320, 260, 195, 130];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playMissileLock(lockIndex = 1): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const baseFreq = 760 + Math.min(5, Math.max(0, lockIndex - 1)) * 135;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.065);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playMissileLaunch(salvoCount = 1): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const count = Math.min(4, Math.max(1, salvoCount));

    for (let i = 0; i < count; i++) {
      const t = now + i * 0.055;
      // Rocket ignition swoosh (sawtooth pitch sweep)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420 + i * 35, t);
      osc.frequency.exponentialRampToValueAtTime(115, t + 0.24);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.27);

      // Filtered white noise propellant hiss
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1450, t);
        filter.Q.setValueAtTime(1.1, t);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.12, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(out);
        noise.start(t);
        noise.stop(t + 0.3);
      }
    }
  }
}

