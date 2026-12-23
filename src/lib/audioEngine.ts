// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai

export type MusicMood = 'Cinematic' | 'Happy' | 'Scary' | 'Warm' | 'Tender';

interface MoodConfig {
  bpm: number;
  chords: number[][];
  melody: number[];
  padCutoff: number;
  pluckBright: number;
  percussion: number;
  gain: number;
}

const MOOD_CONFIGS: Record<MusicMood, MoodConfig> = {
  Cinematic: {
    bpm: 92,
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [220.0, 261.63, 329.63, 392.0],
      [164.81, 246.94, 293.66, 392.0],
      [146.83, 220.0, 293.66, 369.99],
    ],
    melody: [587.33, 659.25, 739.99, 587.33, 493.88, 587.33, 440.0, 493.88],
    padCutoff: 780,
    pluckBright: 1700,
    percussion: 0.45,
    gain: 0.24,
  },
  Scary: {
    bpm: 72,
    chords: [
      [146.83, 174.61, 220.0, 277.18],
      [138.59, 164.81, 207.65, 261.63],
      [130.81, 155.56, 196.0, 246.94],
      [146.83, 174.61, 207.65, 261.63],
    ],
    melody: [329.63, 311.13, 293.66, 261.63, 277.18, 246.94, 220.0, 233.08],
    padCutoff: 440,
    pluckBright: 980,
    percussion: 0.28,
    gain: 0.21,
  },
  Warm: {
    bpm: 88,
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 329.63],
      [220.0, 261.63, 329.63, 392.0],
    ],
    melody: [523.25, 587.33, 659.25, 523.25, 440.0, 523.25, 392.0, 440.0],
    padCutoff: 840,
    pluckBright: 1850,
    percussion: 0.38,
    gain: 0.22,
  },
  Happy: {
    bpm: 108,
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [196.0, 246.94, 293.66, 392.0],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
    ],
    melody: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33],
    padCutoff: 1120,
    pluckBright: 2400,
    percussion: 0.72,
    gain: 0.26,
  },
  Tender: {
    bpm: 74,
    chords: [
      [174.61, 261.63, 329.63, 440.0],
      [220.0, 261.63, 329.63, 392.0],
      [196.0, 246.94, 329.63, 392.0],
      [130.81, 196.0, 261.63, 329.63],
    ],
    melody: [659.25, 587.33, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25],
    padCutoff: 900,
    pluckBright: 1600,
    percussion: 0.16,
    gain: 0.24,
  },
};

function scheduleWarmStep(
  ctx: BaseAudioContext,
  destination: AudioNode,
  cfg: MoodConfig,
  stepIndex: number,
  time: number,
  stepDuration: number
) {
  const barIndex = Math.floor(stepIndex / 8) % cfg.chords.length;
  const beatInBar = stepIndex % 8;
  const chord = cfg.chords[barIndex];

  if (beatInBar === 0) {
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(cfg.padCutoff, time);

    const padGain = ctx.createGain();
    const chordDur = stepDuration * 8;
    padGain.gain.setValueAtTime(0.0001, time);
    padGain.gain.exponentialRampToValueAtTime(0.075, time + 0.35);
    padGain.gain.setValueAtTime(0.06, time + chordDur * 0.72);
    padGain.gain.exponentialRampToValueAtTime(0.0001, time + chordDur + 0.2);

    padFilter.connect(padGain);
    padGain.connect(destination);

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * (idx === 0 ? 0.5 : 1), time);
      osc.detune.setValueAtTime((idx - 1.5) * 4, time);
      osc.connect(padFilter);
      osc.start(time);
      osc.stop(time + chordDur + 0.25);
    });
  }

  const melodyPattern = [0, 2, 3, 5, 6, 7];
  if (melodyPattern.includes(beatInBar) || (cfg.bpm > 100 && beatInBar === 4)) {
    const noteFreq = cfg.melody[(stepIndex + barIndex) % cfg.melody.length];
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(noteFreq, time);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(noteFreq * 2, time);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cfg.pluckBright, time);
    filter.frequency.exponentialRampToValueAtTime(420, time + stepDuration * 1.8);

    const peak = beatInBar === 0 ? 0.13 : 0.085;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + stepDuration * 2.2);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + stepDuration * 2.4);
    overtone.stop(time + stepDuration * 2.4);
  }

  if (cfg.percussion > 0.15 && (beatInBar === 0 || beatInBar === 4 || (cfg.percussion > 0.6 && beatInBar === 6))) {
    const kick = ctx.createOscillator();
    const kGain = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(beatInBar === 0 ? 118 : 96, time);
    kick.frequency.exponentialRampToValueAtTime(48, time + 0.16);
    kGain.gain.setValueAtTime(0.13 * cfg.percussion, time);
    kGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
    kick.connect(kGain);
    kGain.connect(destination);
    kick.start(time);
    kick.stop(time + 0.26);
  }

  if (beatInBar % 2 === 1) {
    const arpFreq = chord[(beatInBar + barIndex) % chord.length] * 2;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(arpFreq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.035, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + stepDuration * 1.4);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(time);
    osc.stop(time + stepDuration * 1.5);
  }
}

export class MarketAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private timer: number | null = null;
  private previewTimer: number | null = null;
  private mood: MusicMood = 'Cinematic';
  private stepIndex = 0;
  private muted = false;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : MOOD_CONFIGS[this.mood].gain;
      this.masterGain.connect(this.ctx.destination);
      try {
        this.streamDest = this.ctx.createMediaStreamDestination();
        this.masterGain.connect(this.streamDest);
      } catch {
        this.streamDest = null;
      }
    }
    return this.ctx;
  }

  public start(mood?: MusicMood) {
    if (mood) this.mood = mood;
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    this.masterGain.gain.setTargetAtTime(MOOD_CONFIGS[this.mood].gain, ctx.currentTime, 0.12);
    if (this.playing) return;
    this.playing = true;
    this.scheduleLoop();
  }

  public preview(mood: MusicMood, durationMs = 3000) {
    if (this.muted) return;
    if (this.previewTimer !== null) {
      window.clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
    this.mood = mood;
    this.start(mood);
    this.previewTimer = window.setTimeout(() => {
      this.stop();
      this.previewTimer = null;
    }, durationMs);
  }

  private scheduleLoop() {
    if (!this.playing || !this.ctx || !this.masterGain) return;
    const cfg = MOOD_CONFIGS[this.mood];
    const stepMs = (60 / cfg.bpm / 2) * 1000;
    const stepSec = stepMs / 1000;

    scheduleWarmStep(
      this.ctx,
      this.masterGain,
      cfg,
      this.stepIndex,
      this.ctx.currentTime + 0.03,
      stepSec
    );
    this.stepIndex = (this.stepIndex + 1) % 64;

    this.timer = window.setTimeout(() => this.scheduleLoop(), stepMs);
  }

  public setMood(mood: MusicMood) {
    this.mood = mood;
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(MOOD_CONFIGS[mood].gain, this.ctx.currentTime, 0.18);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stop();
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : MOOD_CONFIGS[this.mood].gain,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public isMuted() {
    return this.muted;
  }

  public getMediaStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest ? this.streamDest.stream : null;
  }

  public playChime(type: 'lantern' | 'unlock' | 'choice' = 'lantern') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const notes =
      type === 'unlock'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'choice'
          ? [392.0, 493.88, 587.33, 783.99]
          : [587.33, 783.99];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (this.streamDest) gain.connect(this.streamDest);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  public stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.previewTimer !== null) {
      window.clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
  }

  public dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.streamDest = null;
    }
  }
}

/** Reusable factory function for future projects: makeMusic('Cinematic' | 'Happy' | 'Scary' | 'Warm' | 'Tender') */
export function makeMusic(mood: MusicMood = 'Warm') {
  const engine = new MarketAudioEngine();
  return {
    play: () => engine.start(mood),
    preview: (ms = 3000) => engine.preview(mood, ms),
    stop: () => engine.stop(),
    setMood: (next: MusicMood) => engine.setMood(next),
    setMuted: (m: boolean) => engine.setMuted(m),
    engine,
  };
}

function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function renderMusicWavBlob(mood: MusicMood, durationSeconds = 15): Promise<Blob> {
  const sampleRate = 44100;
  const length = Math.ceil(sampleRate * durationSeconds);
  const offline = new OfflineAudioContext(2, length, sampleRate);
  const master = offline.createGain();
  const cfg = MOOD_CONFIGS[mood];

  master.gain.setValueAtTime(0.001, 0);
  master.gain.linearRampToValueAtTime(0.9, 0.35);
  master.gain.setValueAtTime(0.9, Math.max(0.5, durationSeconds - 1.2));
  master.gain.exponentialRampToValueAtTime(0.001, durationSeconds);
  master.connect(offline.destination);

  const stepSec = 60 / cfg.bpm / 2;
  const totalSteps = Math.floor(durationSeconds / stepSec);
  for (let s = 0; s < totalSteps; s++) {
    scheduleWarmStep(offline, master, cfg, s, s * stepSec, stepSec);
  }

  const rendered = await offline.startRendering();
  return encodeWavFromAudioBuffer(rendered);
}
