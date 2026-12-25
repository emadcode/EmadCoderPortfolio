/**
 * Centralized 4-Channel Intelligent Audio Engine (V5).
 *
 * - Default silent until the visitor explicitly enables audio (respects autoplay).
 * - Single AudioContext with 4 independent GainNode channels routed through masterGain:
 *   musicGain, ambientGain, uiGain, voiceGain.
 * - Calm generative felt-piano / warm cinematic pad chords + synthesized room impulse reverb.
 * - Section-specific harmonic personalities that smoothly morph without restarting playback.
 * - Intelligent auto-ducking when E.C.O is listening or speaking.
 * - Graceful pause/fade on document.hidden.
 */

export interface AudioMixerState {
  masterVolume: number;
  musicVolume: number;
  uiVolume: number;
  voiceVolume: number;
  muted: boolean;
  musicEnabled: boolean;
  soundEnabled: boolean;
  section: string;
  voiceActive: boolean;
}

interface SectionPalette {
  filterHz: number;
  ambientHz: number;
  chords: number[][];
}

// Original calm harmonic progressions (copyright-free, synthesized live)
const SECTION_PALETTES: Record<string, SectionPalette> = {
  home: {
    filterHz: 640,
    ambientHz: 240,
    chords: [
      [130.81, 196.0, 246.94, 293.66], // Cmaj9
      [110.0, 164.81, 196.0, 246.94],  // Am9
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 220.0, 261.63, 329.63], // Dm9
    ],
  },
  about: {
    filterHz: 560,
    ambientHz: 210,
    chords: [
      [146.83, 220.0, 261.63, 329.63], // Warm Dm9
      [174.61, 220.0, 261.63, 392.0],  // Fmaj9
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [110.0, 164.81, 220.0, 246.94],  // Am(add9)
    ],
  },
  projects: {
    filterHz: 780,
    ambientHz: 290,
    chords: [
      [123.47, 185.0, 220.0, 293.66],  // Bm7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [146.83, 220.0, 293.66, 369.99], // Dmaj7
      [110.0, 164.81, 220.0, 293.66],  // Asus4
    ],
  },
  hardware: {
    filterHz: 500,
    ambientHz: 200,
    chords: [
      [110.0, 164.81, 196.0, 261.63],  // Deep Am7
      [130.81, 196.0, 246.94, 293.66], // Cmaj9
      [123.47, 185.0, 246.94, 293.66], // Bm
      [98.0, 146.83, 196.0, 246.94],   // Gmaj7
    ],
  },
  gaming: {
    filterHz: 860,
    ambientHz: 320,
    chords: [
      [116.54, 174.61, 207.65, 261.63], // Bbm9
      [103.83, 155.56, 207.65, 261.63], // Abmaj7
      [130.81, 196.0, 233.08, 293.66],  // Cm9
      [98.0, 146.83, 196.0, 233.08],    // Gm7
    ],
  },
  contact: {
    filterHz: 580,
    ambientHz: 220,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [110.0, 164.81, 196.0, 246.94],  // Am9
      [146.83, 220.0, 261.63, 329.63], // Dm9
    ],
  },
};

function pathnameToSection(pathname: string): string {
  const clean = pathname.toLowerCase();
  if (clean.includes('/about')) return 'about';
  if (clean.includes('/projects')) return 'projects';
  if (clean.includes('/hardware') || clean.includes('/services')) return 'hardware';
  if (clean.includes('/gaming')) return 'gaming';
  if (clean.includes('/contact')) return 'contact';
  return 'home';
}

function createSoftImpulseResponse(ctx: AudioContext, duration = 2.2, decay = 2.8): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
  }
  return buffer;
}

class IntelligentAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private ambientSource: OscillatorNode[] = [];
  private chordTimer = 0;
  private chordIndex = 0;
  private hidden = false;

  private state: AudioMixerState = {
    masterVolume: 0.72,
    musicVolume: 0.42,
    uiVolume: 0.48,
    voiceVolume: 0.9,
    muted: false,
    musicEnabled: false,
    soundEnabled: false,
    section: 'home',
    voiceActive: false,
  };

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  private onVisibilityChange = () => {
    this.hidden = document.hidden;
    if (!this.ctx || !this.masterGain) return;
    if (this.hidden) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
    } else {
      if (this.ctx.state === 'suspended' && (this.state.musicEnabled || this.state.soundEnabled)) {
        this.ctx.resume().catch(() => {});
      }
      this.applyGains(0.35);
    }
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;

    if (!this.ctx) {
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.uiGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 640;

      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = 'lowpass';
      this.ambientFilter.frequency.value = 240;

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = createSoftImpulseResponse(this.ctx, 2.4, 3.0);

      // Routing: music -> filter -> (dry + reverb) -> musicGain -> masterGain -> destination
      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 0.62;
      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.38;

      this.musicFilter.connect(dryGain);
      this.musicFilter.connect(this.reverbNode);
      this.reverbNode.connect(wetGain);
      dryGain.connect(this.musicGain);
      wetGain.connect(this.musicGain);

      this.ambientFilter.connect(this.ambientGain);

      this.musicGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.uiGain.connect(this.masterGain);
      this.voiceGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.masterGain.gain.value = this.state.muted ? 0.0001 : this.state.masterVolume;
      this.musicGain.gain.value = 0.0001;
      this.ambientGain.gain.value = 0.0001;
      this.uiGain.gain.value = this.state.uiVolume;
      this.voiceGain.gain.value = this.state.voiceVolume;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyGains(timeConstant = 0.25) {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambientGain || !this.uiGain || !this.voiceGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const duck = this.state.voiceActive ? 0.22 : 1.0;
    const hideScale = this.hidden ? 0 : 1;

    this.masterGain.gain.setTargetAtTime(
      this.state.muted ? 0.0001 : Math.max(0.0001, this.state.masterVolume * hideScale),
      now,
      timeConstant,
    );
    this.musicGain.gain.setTargetAtTime(
      this.state.musicEnabled ? Math.max(0.0001, this.state.musicVolume * 0.28 * duck) : 0.0001,
      now,
      this.state.voiceActive ? 0.22 : 0.55,
    );
    this.ambientGain.gain.setTargetAtTime(
      this.state.musicEnabled ? Math.max(0.0001, this.state.musicVolume * 0.08 * duck) : 0.0001,
      now,
      this.state.voiceActive ? 0.22 : 0.65,
    );
    this.uiGain.gain.setTargetAtTime(
      this.state.soundEnabled ? Math.max(0.0001, this.state.uiVolume * (this.state.voiceActive ? 0.35 : 1)) : 0.0001,
      now,
      0.12,
    );
    this.voiceGain.gain.setTargetAtTime(Math.max(0.0001, this.state.voiceVolume), now, 0.12);
  }

  private getPalette(): SectionPalette {
    return SECTION_PALETTES[this.state.section] ?? SECTION_PALETTES.home;
  }

  private triggerChord() {
    if (!this.ctx || !this.musicFilter || !this.state.musicEnabled || this.hidden) return;
    const palette = this.getPalette();
    const notes = palette.chords[this.chordIndex % palette.chords.length];
    this.chordIndex = (this.chordIndex + 1) % palette.chords.length;

    const now = this.ctx.currentTime;
    const duration = 9.2;

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.musicFilter) return;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      // Felt-piano / warm cinematic sine-triangle blend with tiny stagger
      osc.type = idx === 0 ? 'sine' : idx % 2 === 0 ? 'sine' : 'triangle';
      const detune = idx === 0 ? 0 : (idx - 1.5) * 3.5;
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);
      osc.detune.setValueAtTime(detune, now + idx * 0.22);

      const start = now + idx * 0.22;
      const peak = idx === 0 ? 0.22 : 0.12;
      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(peak, start + 1.8);
      noteGain.gain.exponentialRampToValueAtTime(peak * 0.55, start + 5.2);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(noteGain);
      noteGain.connect(this.musicFilter);
      osc.start(start);
      osc.stop(start + duration + 0.15);
    });
  }

  private startAmbientBed() {
    if (!this.ctx || !this.ambientFilter || this.ambientSource.length > 0) return;
    const freqs = [55, 82.41];
    this.ambientSource = freqs.map((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.connect(this.ambientFilter!);
      osc.start();
      return osc;
    });
  }

  private stopAmbientBed() {
    if (this.ambientSource.length === 0) return;
    const nodes = this.ambientSource;
    this.ambientSource = [];
    window.setTimeout(() => {
      nodes.forEach((n) => {
        try {
          n.stop();
        } catch {
          // ignore
        }
      });
    }, 650);
  }

  syncPreferences(partial: Partial<AudioMixerState>) {
    const prevMusic = this.state.musicEnabled;
    this.state = { ...this.state, ...partial };
    if (this.state.musicEnabled && !prevMusic) {
      const ctx = this.ensureContext();
      if (ctx) {
        this.startAmbientBed();
        if (!this.chordTimer) {
          this.triggerChord();
          this.chordTimer = window.setInterval(() => this.triggerChord(), 8600);
        }
      }
    } else if (!this.state.musicEnabled && prevMusic) {
      if (this.chordTimer) {
        clearInterval(this.chordTimer);
        this.chordTimer = 0;
      }
      this.stopAmbientBed();
    }
    this.applyGains();
  }

  setSection(pathname: string) {
    const next = pathnameToSection(pathname);
    if (next === this.state.section) return;
    this.state.section = next;
    // Morph filter warmth smoothly without restarting music!
    if (this.ctx && this.musicFilter && this.ambientFilter) {
      const p = this.getPalette();
      const now = this.ctx.currentTime;
      this.musicFilter.frequency.setTargetAtTime(p.filterHz, now, 1.4);
      this.ambientFilter.frequency.setTargetAtTime(p.ambientHz, now, 1.6);
    }
  }

  setVoiceActive(active: boolean) {
    if (this.state.voiceActive === active) return;
    this.state.voiceActive = active;
    this.applyGains(active ? 0.22 : 0.6);
  }

  getVoiceVolume(): number {
    return this.state.muted ? 0 : Math.min(1, Math.max(0, this.state.masterVolume * this.state.voiceVolume));
  }

  playUiTick(enabledOverride?: boolean, freq = 520) {
    const allowed = enabledOverride ?? this.state.soundEnabled;
    if (!allowed || this.state.muted || this.hidden) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.uiGain) return;
    try {
      const isMechanical = this.state.section === 'hardware';
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = isMechanical ? 'triangle' : 'sine';
      const now = ctx.currentTime;
      if (isMechanical) {
        // Quiet tactile mechanical switch click for Hardware & Lab
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.032);
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 2.2;
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.04);
      } else {
        // Calm glass micro-tap
        osc.frequency.setValueAtTime(Math.min(820, freq), now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.04);
        filter.type = 'lowpass';
        filter.frequency.value = 1600;
        gain.gain.setValueAtTime(0.038, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
      }

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.uiGain);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore audio failures
    }
  }

  playBootChime(enabledOverride?: boolean) {
    const allowed = enabledOverride ?? this.state.soundEnabled;
    if (!allowed || this.state.muted || this.hidden) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.uiGain) return;
    try {
      [261.63, 329.63, 392.0].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + idx * 0.085;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.045, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.42);
        osc.connect(gain);
        gain.connect(this.uiGain!);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    } catch {
      // ignore
    }
  }
}

export const audioEngine = new IntelligentAudioEngine();
