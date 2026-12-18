// Web Audio API Epic Synthwave + Chiptune Flight Simulator Soundtrack & Avionics SFX Engine

export type MusicTrack = 'none' | 'title' | 'stage' | 'boss' | 'victory' | 'gameover';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const _ = 0;
const C2 = 36, D2 = 38, Eb2 = 39, E2 = 40, F2 = 41, Fs2 = 42, G2 = 43, Ab2 = 44, A2 = 45, Bb2 = 46, B2 = 47;
const C3 = 48, Cs3 = 49, D3 = 50, Eb3 = 51, E3 = 52, F3 = 53, Fs3 = 54, G3 = 55, Ab3 = 56, A3 = 57, Bb3 = 58, B3 = 59;
const C4 = 60, Cs4 = 61, D4 = 62, Eb4 = 63, E4 = 64, F4 = 65, Fs4 = 66, G4 = 67, Ab4 = 68, A4 = 69, Bb4 = 70, B4 = 71;
const C5 = 72, Cs5 = 73, D5 = 74, Eb5 = 75, E5 = 76, F5 = 77, Fs5 = 78, G5 = 79, Ab5 = 80, A5 = 81, Bb5 = 82, B5 = 83;
const C6 = 84;

interface TrackPattern {
  bpm: number;
  loop: boolean;
  lead: number[];
  harmony: number[];
  bass: number[];
  drums: number[];
}

const TITLE_TRACK: TrackPattern = {
  bpm: 124,
  loop: true,
  lead: [
    C5, _, Eb5, _, G5, _, F5, Eb5, D5, _, Bb4, _, G4, _, _, _,
    Ab4, _, C5, _, Eb5, _, D5, C5, Bb4, _, G4, _, B4, _, D5, _,
    C5, _, Eb5, _, G5, _, Bb5, _, Ab5, _, G5, F5, Eb5, _, D5, _,
    C5, _, D5, Eb5, F5, _, G5, _, G5, _, F5, Eb5, D5, _, B4, _,
  ],
  harmony: [
    Eb4, G4, C5, G4, Eb4, G4, C5, G4, D4, G4, Bb4, G4, D4, G4, Bb4, G4,
    C4, Eb4, Ab4, Eb4, C4, Eb4, Ab4, Eb4, D4, F4, Bb4, F4, D4, G4, B4, G4,
    Eb4, G4, C5, G4, Eb4, G4, C5, G4, F4, Ab4, C5, Ab4, Eb4, G4, Bb4, G4,
    C4, Eb4, Ab4, Eb4, D4, F4, Bb4, F4, D4, G4, B4, G4, D4, G4, B4, G4,
  ],
  bass: [
    C3, C2, C3, C3, C3, C2, C3, C2, Bb2, Bb2, Bb2, Bb2, Bb2, Bb2, Bb2, _,
    Ab2, Ab2, Ab2, Ab2, Ab2, Ab2, Ab2, _, G2, G2, G2, G2, G2, G2, G2, _,
    C3, C2, C3, C3, C3, C2, C3, _, F2, F2, F2, F2, Eb2, Eb2, Eb2, _,
    Ab2, Ab2, Ab2, _, Bb2, Bb2, Bb2, _, G2, G2, G2, G2, G2, _, G2, _,
  ],
  drums: [
    1, 0, 3, 0, 2, 0, 3, 0, 1, 0, 3, 1, 2, 0, 3, 3,
    1, 0, 3, 0, 2, 0, 3, 0, 1, 0, 3, 1, 2, 0, 2, 3,
    1, 0, 3, 0, 2, 0, 3, 0, 1, 0, 3, 1, 2, 0, 3, 3,
    1, 0, 3, 0, 2, 0, 3, 0, 1, 1, 2, 0, 2, 2, 3, 2,
  ],
};

const STAGE_TRACK: TrackPattern = {
  bpm: 146,
  loop: true,
  lead: [
    E5, _, E5, G5, _, Fs5, E5, _, B4, D5, E5, _, G5, _, Fs5, D5,
    E5, _, E5, G5, _, A5, B5, _, A5, G5, Fs5, D5, E5, _, _, _,
    C5, _, D5, E5, _, G5, E5, _, D5, _, E5, Fs5, _, A5, Fs5, _,
    G5, _, Fs5, E5, D5, _, B4, _, E5, _, Fs5, G5, B5, _, _, _,
  ],
  harmony: [
    G4, B4, E4, B4, G4, B4, E4, B4, G4, B4, E4, B4, Fs4, A4, D4, A4,
    G4, B4, E4, B4, G4, B4, E4, B4, Fs4, A4, D4, A4, G4, B4, E4, B4,
    E4, G4, C5, G4, E4, G4, C5, G4, Fs4, A4, D5, A4, Fs4, A4, D5, A4,
    G4, B4, E5, B4, Fs4, A4, D5, A4, G4, B4, E5, B4, Fs4, A4, B4, A4,
  ],
  bass: [
    E2, E3, E2, E3, E2, E3, E2, E3, E2, E3, E2, E3, D2, D3, D2, D3,
    E2, E3, E2, E3, E2, E3, E2, E3, D2, D3, D2, D3, E2, E3, E2, E3,
    C2, C3, C2, C3, C2, C3, C2, C3, D2, D3, D2, D3, D2, D3, D2, D3,
    E2, E3, E2, E3, D2, D3, D2, D3, E2, E3, E2, E3, B2, B3, B2, B3,
  ],
  drums: [
    4, 3, 1, 3, 2, 3, 1, 3, 4, 3, 1, 3, 2, 3, 2, 3,
    4, 3, 1, 3, 2, 3, 1, 3, 4, 3, 1, 3, 2, 2, 3, 2,
    4, 3, 1, 3, 2, 3, 1, 3, 4, 3, 1, 3, 2, 3, 2, 3,
    4, 3, 1, 3, 2, 3, 1, 3, 4, 1, 2, 3, 2, 2, 2, 3,
  ],
};

const BOSS_TRACK: TrackPattern = {
  bpm: 162,
  loop: true,
  lead: [
    D5, _, F5, E5, D5, _, Bb4, _, A4, Cs5, E5, G5, F5, E5, D5, _,
    D5, _, G5, F5, E5, _, C5, _, Bb4, D5, F5, A5, G5, F5, E5, _,
    F5, _, E5, D5, Cs5, _, A4, _, Bb4, _, C5, D5, E5, _, G5, _,
    A5, _, G5, F5, E5, _, Cs5, _, D5, _, A4, _, D5, _, _, _,
  ],
  harmony: [
    D4, A4, F4, A4, D4, A4, F4, A4, Cs4, A4, E4, A4, Cs4, A4, E4, A4,
    D4, Bb4, G4, Bb4, C4, G4, E4, G4, Bb3, F4, D4, F4, C4, G4, E4, G4,
    D4, A4, F4, A4, Cs4, A4, E4, A4, Bb3, F4, D4, F4, C4, G4, E4, G4,
    A3, E4, Cs4, E4, A3, E4, Cs4, E4, D4, A4, F4, A4, D4, A4, F4, A4,
  ],
  bass: [
    D2, D2, D3, D2, D2, D2, D3, D2, A2, A2, A3, A2, A2, A2, A3, A2,
    G2, G2, G3, G2, C2, C2, C3, C2, Bb2, Bb2, Bb3, Bb2, C2, C2, C3, C2,
    D2, D2, D3, D2, A2, A2, A3, A2, Bb2, Bb2, Bb3, Bb2, C2, C2, C3, C2,
    A2, A2, A3, A2, A2, A2, A3, A2, D2, D3, D2, D3, D2, D3, A2, A2,
  ],
  drums: [
    4, 1, 2, 3, 4, 3, 2, 1, 4, 1, 2, 3, 4, 2, 2, 3,
    4, 1, 2, 3, 4, 3, 2, 1, 4, 1, 2, 3, 2, 2, 2, 3,
    4, 1, 2, 3, 4, 3, 2, 1, 4, 1, 2, 3, 4, 2, 2, 3,
    4, 1, 2, 1, 4, 1, 2, 1, 4, 2, 2, 2, 4, 2, 2, 2,
  ],
};

const VICTORY_TRACK: TrackPattern = {
  bpm: 136,
  loop: true,
  lead: [
    C5, _, E5, _, G5, _, C6, _, B5, _, G5, _, A5, _, _, _,
    F5, _, A5, _, G5, _, E5, _, D5, _, G5, _, E5, _, C5, _,
  ],
  harmony: [
    E4, G4, C5, G4, E4, G4, C5, G4, D4, G4, B4, G4, C4, F4, A4, F4,
    D4, F4, A4, F4, E4, G4, C5, G4, D4, G4, B4, G4, E4, G4, C5, G4,
  ],
  bass: [
    C3, _, C3, _, E3, _, E3, _, G2, _, G2, _, F2, _, F2, _,
    F2, _, F2, _, G2, _, G2, _, G2, _, G2, _, C3, _, C3, _,
  ],
  drums: [
    1, 0, 3, 0, 2, 0, 3, 3, 1, 0, 3, 0, 2, 0, 2, 3,
    1, 0, 3, 0, 2, 0, 3, 3, 1, 1, 2, 0, 1, 0, 2, 2,
  ],
};

const GAMEOVER_TRACK: TrackPattern = {
  bpm: 112,
  loop: false,
  lead: [E5, _, Eb5, _, D5, _, Cs5, _, C5, _, B4, _, A4, _, _, _],
  harmony: [C4, _, B3, _, Bb3, _, A3, _, Ab3, _, G3, _, E3, _, _, _],
  bass: [A2, _, Ab2, _, G2, _, Fs2, _, F2, _, E2, _, A2, _, _, _],
  drums: [1, 0, 3, 0, 2, 0, 3, 0, 1, 0, 2, 0, 1, 0, 0, 0],
};

const TRACKS: Record<Exclude<MusicTrack, 'none'>, TrackPattern> = {
  title: TITLE_TRACK,
  stage: STAGE_TRACK,
  boss: BOSS_TRACK,
  victory: VICTORY_TRACK,
  gameover: GAMEOVER_TRACK,
};

class FlightSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicMuted = false;
  private sfxMuted = false;
  private musicVolume = 0.34;
  private sfxVolume = 0.52;

  private currentTrack: MusicTrack = 'none';
  private stepIndex = 0;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicMuted ? 0 : this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxMuted ? 0 : this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      const sampleRate = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, sampleRate, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleRate; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMusicMuted(muted: boolean) {
    this.musicMuted = muted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(muted ? 0 : this.musicVolume, this.ctx.currentTime, 0.02);
    }
  }

  public setSfxMuted(muted: boolean) {
    this.sfxMuted = muted;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(muted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.02);
    }
  }

  public isMusicMuted() {
    return this.musicMuted;
  }

  public isSfxMuted() {
    return this.sfxMuted;
  }

  public playMusic(track: MusicTrack) {
    if (track === this.currentTrack && this.schedulerId !== null) return;
    this.stopMusic();
    this.currentTrack = track;
    if (track === 'none') return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stepIndex = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.schedulerId = window.setInterval(() => this.scheduleLoop(), 25);
  }

  public stopMusic() {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.currentTrack = 'none';
  }

  private scheduleLoop() {
    if (!this.ctx || this.currentTrack === 'none') return;
    if (this.ctx.state === 'suspended') return;

    const pattern = TRACKS[this.currentTrack];
    const stepDuration = 60 / pattern.bpm / 4;
    const lookahead = 0.12;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      if (this.stepIndex >= pattern.lead.length) {
        if (pattern.loop) {
          this.stepIndex = 0;
        } else {
          this.stopMusic();
          return;
        }
      }
      this.scheduleStep(pattern, this.stepIndex, this.nextNoteTime, stepDuration);
      this.nextNoteTime += stepDuration;
      this.stepIndex++;
    }
  }

  private scheduleStep(pattern: TrackPattern, idx: number, time: number, dur: number) {
    if (!this.ctx || !this.musicGain || this.musicMuted) return;

    const leadNote = pattern.lead[idx];
    if (leadNote > 0) {
      // Rich modern-retro dual-detuned sawtooth/square synth lead
      this.playSynthNote(leadNote, 'sawtooth', time, dur * 1.4, 0.11, this.musicGain, 2400);
      this.playSynthNote(leadNote, 'square', time, dur * 1.3, 0.06, this.musicGain, 3200);
    }

    const harmNote = pattern.harmony[idx];
    if (harmNote > 0) {
      this.playSynthNote(harmNote, 'triangle', time, dur * 0.9, 0.08, this.musicGain, 2200);
    }

    const bassNote = pattern.bass[idx];
    if (bassNote > 0) {
      this.playSynthNote(bassNote, 'sawtooth', time, dur * 0.95, 0.17, this.musicGain, 520);
    }

    const drum = pattern.drums[idx];
    if (drum === 1 || drum === 4) this.playKick(time, this.musicGain);
    if (drum === 2) this.playSnare(time, this.musicGain);
    if (drum === 3 || drum === 4) this.playHiHat(time, this.musicGain);
  }

  private playSynthNote(
    midi: number,
    type: OscillatorType,
    time: number,
    dur: number,
    peak: number,
    dest: AudioNode,
    cutoffHz: number
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(time: number, dest: AudioNode) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.09);
    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.11);
  }

  private playSnare(time: number, dest: AudioNode) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(time);
    src.stop(time + 0.12);
  }

  private playHiHat(time: number, dest: AudioNode) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(time);
    src.stop(time + 0.045);
  }

  public playShoot(mode: 'STANDARD' | 'LASER' | 'SPREAD') {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (mode === 'LASER') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1350, now);
      osc.frequency.exponentialRampToValueAtTime(310, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else if (mode === 'SPREAD') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.075);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.055);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    }
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playMissileLaunch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer || this.sfxMuted) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.25);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.3);
  }

  public playLockChirp() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxMuted) return;
    const now = ctx.currentTime;
    this.playSynthNote(A5, 'square', now, 0.04, 0.05, this.sfxGain, 4000);
  }

  public playPowerUp() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxMuted) return;
    const now = ctx.currentTime;
    [C5, E5, G5, C6].forEach((n, i) => {
      this.playSynthNote(n, 'sawtooth', now + i * 0.05, 0.08, 0.14, this.sfxGain!, 3500);
    });
  }

  public playShieldDeflect() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(1240, now + 0.1);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playPlayerHit() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.24);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
    this.playExplosion(false);
  }

  public playExplosion(large = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer || this.sfxMuted) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(large ? 950 : 1400, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + (large ? 0.65 : 0.25));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(large ? 0.44 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (large ? 0.68 : 0.27));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + (large ? 0.7 : 0.28));
  }

  public playBossWarning() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxMuted) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.linearRampToValueAtTime(760, t + 0.12);
      osc.frequency.linearRampToValueAtTime(420, t + 0.24);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    }
  }

  public playCommsBleep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxMuted) return;
    const now = ctx.currentTime;
    this.playSynthNote(G5, 'sine', now, 0.04, 0.08, this.sfxGain, 4500);
    this.playSynthNote(C6, 'sine', now + 0.045, 0.05, 0.08, this.sfxGain, 4500);
  }

  public playOverdriveBomb() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxMuted) return;
    const now = ctx.currentTime;
    this.playExplosion(true);
    const sweep = ctx.createOscillator();
    const gain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(160, now);
    sweep.frequency.exponentialRampToValueAtTime(1280, now + 0.18);
    sweep.frequency.exponentialRampToValueAtTime(90, now + 0.55);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    sweep.connect(gain);
    gain.connect(this.sfxGain);
    sweep.start(now);
    sweep.stop(now + 0.58);
  }
}

export const soundEngine = new FlightSoundEngine();
