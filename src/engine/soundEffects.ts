class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ambienceActive = false;
  private ambiencePaused = false;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceLfo: OscillatorNode | null = null;
  private ambienceGain: GainNode | null = null;
  private lastBounceTime = 0;

  private _muted = false;

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(value: boolean) {
    this._muted = value;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(value ? 0 : 1, now, 0.04);
    }
    if (this.ctx && this.ambienceGain) {
      const now = this.ctx.currentTime;
      const target = value ? 0 : this.ambiencePaused ? 0.008 : 0.022;
      this.ambienceGain.gain.setTargetAtTime(target, now, 0.08);
    }
    if (!value && this.ambienceActive && !this.ambienceSource) {
      this.startStadiumAmbience();
    }
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (this._muted && !allowWhenMuted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.ratio.value = 4;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this._muted ? 0 : 1;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        if (this.ambienceActive && !this.ambienceSource && !this._muted) {
          this.startStadiumAmbience();
        }
      });
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const duration = 3.0;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Smooth pink-ish noise with seamless loop crossfade
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.08) * 1.4));
    }

    const fadeSamples = Math.floor(ctx.sampleRate * 0.15);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      const blended = data[i] * t + data[tailIdx] * (1 - t);
      data[i] = blended;
      data[tailIdx] = blended;
    }

    this.noiseBuffer = buffer;
    return buffer;
  }

  public unlockAudio(): void {
    const ctx = this.ensureContext(true);
    if (ctx && this.ambienceActive && !this.ambienceSource && !this._muted) {
      this.startStadiumAmbience();
    }
  }

  public startStadiumAmbience(): void {
    this.ambienceActive = true;
    const ctx = this.ensureContext(true);
    if (!ctx || !this.masterGain) return;
    if (this.ambienceSource) return;

    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.getNoiseBuffer(ctx);
    source.loop = true;

    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowpass';
    lowShelf.frequency.value = 720;

    const crowdBand = ctx.createBiquadFilter();
    crowdBand.type = 'bandpass';
    crowdBand.frequency.value = 430;
    crowdBand.Q.value = 0.6;

    // Gentle organic crowd breathing LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(crowdBand.frequency);

    const ambGain = ctx.createGain();
    const targetGain = this._muted ? 0 : this.ambiencePaused ? 0.008 : 0.022;
    ambGain.gain.setValueAtTime(0.0001, now);
    ambGain.gain.setTargetAtTime(targetGain, now, 0.45);

    source.connect(lowShelf);
    lowShelf.connect(crowdBand);
    crowdBand.connect(ambGain);
    ambGain.connect(this.masterGain);

    source.start(now);
    lfo.start(now);

    this.ambienceSource = source;
    this.ambienceLfo = lfo;
    this.ambienceGain = ambGain;
  }

  public setStadiumPaused(paused: boolean): void {
    this.ambiencePaused = paused;
    if (!this.ctx || !this.ambienceGain) return;
    const target = this._muted ? 0 : paused ? 0.008 : 0.022;
    this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  public stopStadiumAmbience(): void {
    this.ambienceActive = false;
    this.ambiencePaused = false;
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
        this.ambienceSource.disconnect();
      } catch {
        // ignore if already stopped
      }
      this.ambienceSource = null;
    }
    if (this.ambienceLfo) {
      try {
        this.ambienceLfo.stop();
        this.ambienceLfo.disconnect();
      } catch {
        // ignore
      }
      this.ambienceLfo = null;
    }
    if (this.ambienceGain) {
      try {
        this.ambienceGain.disconnect();
      } catch {
        // ignore
      }
      this.ambienceGain = null;
    }
  }

  private playCrowdSwell(peakGain: number, duration: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + duration * 0.35);
    filter.frequency.exponentialRampToValueAtTime(520, now + duration);
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  public playKick(power = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Punchy leather ball thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145 + power * 45, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.13);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.16);

    // Cleat slap transient
    const slap = ctx.createBufferSource();
    slap.buffer = this.getNoiseBuffer(ctx);
    const slapFilter = ctx.createBiquadFilter();
    slapFilter.type = 'bandpass';
    slapFilter.frequency.value = 1100;
    slapFilter.Q.value = 1.2;
    const slapGain = ctx.createGain();
    slapGain.gain.setValueAtTime(0.14 * Math.min(1.4, power), now);
    slapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    slap.connect(slapFilter);
    slapFilter.connect(slapGain);
    slapGain.connect(this.compressor);
    slap.start(now);
    slap.stop(now + 0.06);
  }

  public playPass(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.08);
    gain.gain.setValueAtTime(0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.1);

    const tap = ctx.createBufferSource();
    tap.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 1.5;
    const tapGain = ctx.createGain();
    tapGain.gain.setValueAtTime(0.075, now);
    tapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    tap.connect(filter);
    filter.connect(tapGain);
    tapGain.connect(this.compressor);
    tap.start(now);
    tap.stop(now + 0.045);
  }

  public playBounce(intensity = 0.6): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;
    if (now - this.lastBounceTime < 0.09) return;
    this.lastBounceTime = now;

    const vol = Math.max(0.03, Math.min(0.14, intensity * 0.08));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.07);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1550, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.22);
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    src.start(now);
    src.stop(now + 0.24);
  }

  public playMagicCast(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Shimmering arpeggio chord
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      sub.type = 'triangle';
      const t0 = now + idx * 0.04;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t0 + 0.28);
      sub.frequency.setValueAtTime(freq * 0.5, t0);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.compressor!);
      osc.start(t0);
      sub.start(t0);
      osc.stop(t0 + 0.36);
      sub.stop(t0 + 0.36);
    });

    // Magical sparkle sweep
    const shimmer = ctx.createBufferSource();
    shimmer.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(3600, now + 0.35);
    filter.Q.value = 2.0;
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.06, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    shimmer.connect(filter);
    filter.connect(sGain);
    sGain.connect(this.compressor);
    shimmer.start(now);
    shimmer.stop(now + 0.38);
  }

  public playGoal(isPlayer: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    const seq = isPlayer
      ? [523.25, 659.25, 783.99, 1046.5]
      : [392.0, 349.23, 311.13, 261.63];

    seq.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isPlayer ? 'triangle' : 'sawtooth';
      harm.type = 'sine';
      const t = now + i * 0.11;
      const dur = i === seq.length - 1 ? 0.52 : 0.24;

      osc.frequency.setValueAtTime(freq, t);
      harm.frequency.setValueAtTime(freq * 0.5, t);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isPlayer ? 2800 : 1400;

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(filter);
      harm.connect(filter);
      filter.connect(gain);
      gain.connect(this.compressor!);
      osc.start(t);
      harm.start(t);
      osc.stop(t + dur + 0.02);
      harm.stop(t + dur + 0.02);
    });

    // Stadium crowd cheer swell on goal
    this.playCrowdSwell(isPlayer ? 0.065 : 0.032, 2.0);
  }

  public playWhistle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Dual-tone referee pea-whistle with trill modulation
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const trill = ctx.createOscillator();
    const trillGain = ctx.createGain();
    const master = ctx.createGain();

    oscA.type = 'sine';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(2680, now);
    oscB.frequency.setValueAtTime(2860, now);

    trill.type = 'sine';
    trill.frequency.value = 38;
    trillGain.gain.value = 0.032;

    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.075, now + 0.025);
    master.gain.setValueAtTime(0.075, now + 0.24);
    master.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    trill.connect(trillGain);
    trillGain.connect(master.gain);
    oscA.connect(master);
    oscB.connect(master);
    master.connect(this.compressor);

    oscA.start(now);
    oscB.start(now);
    trill.start(now);
    oscA.stop(now + 0.38);
    oscB.stop(now + 0.38);
    trill.stop(now + 0.38);
  }

  public playSlideTackle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Realistic turf skid noise
    const skid = ctx.createBufferSource();
    skid.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.34);
    filter.Q.value = 0.9;

    const skidGain = ctx.createGain();
    skidGain.gain.setValueAtTime(0.001, now);
    skidGain.gain.linearRampToValueAtTime(0.14, now + 0.03);
    skidGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    skid.connect(filter);
    filter.connect(skidGain);
    skidGain.connect(this.compressor);
    skid.start(now);
    skid.stop(now + 0.38);

    // Low grass-impact thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(120, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    thudGain.gain.setValueAtTime(0.12, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    thud.connect(thudGain);
    thudGain.connect(this.compressor);
    thud.start(now);
    thud.stop(now + 0.16);
  }

  public playSteal(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Clean ball intercept thump
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(190, now);
    thump.frequency.exponentialRampToValueAtTime(62, now + 0.09);
    tGain.gain.setValueAtTime(0.18, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(tGain);
    tGain.connect(this.compressor);
    thump.start(now);
    thump.stop(now + 0.12);

    // Subtle crisp confirmation chime
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(587.33, now + 0.02);
    chime.frequency.exponentialRampToValueAtTime(880, now + 0.1);
    cGain.gain.setValueAtTime(0.07, now + 0.02);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    chime.connect(cGain);
    cGain.connect(this.compressor);
    chime.start(now + 0.02);
    chime.stop(now + 0.15);
  }

  public playSave(isMiracle = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Firm goalkeeper glove impact thump
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(isMiracle ? 210 : 175, now);
    thump.frequency.exponentialRampToValueAtTime(54, now + 0.12);
    tGain.gain.setValueAtTime(isMiracle ? 0.28 : 0.22, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thump.connect(tGain);
    tGain.connect(this.compressor);
    thump.start(now);
    thump.stop(now + 0.15);

    // Glove leather slap
    const slap = ctx.createBufferSource();
    slap.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isMiracle ? 1750 : 1350;
    filter.Q.value = 1.4;
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(isMiracle ? 0.16 : 0.11, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    slap.connect(filter);
    filter.connect(sGain);
    sGain.connect(this.compressor);
    slap.start(now);
    slap.stop(now + 0.08);

    if (isMiracle) {
      // Heroic metallic shimmer + crowd applause swell
      const notes = [659.25, 987.77, 1318.51];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t0 = now + idx * 0.035;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.075, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        osc.connect(g);
        g.connect(this.compressor!);
        osc.start(t0);
        osc.stop(t0 + 0.26);
      });
      this.playCrowdSwell(0.048, 1.35);
    }
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Airy upward wing lift whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1850, now + 0.18);
    filter.Q.value = 1.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.075, now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.compressor);
    src.start(now);
    src.stop(now + 0.24);

    // Light fairy wing sparkle chime
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
    oGain.gain.setValueAtTime(0.055, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playWingFlutter(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(1420, now + 0.09);
    filter.Q.value = 1.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    src.start(now);
    src.stop(now + 0.12);
  }

  public playPowerUp(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t0 + 0.16);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.095, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(this.compressor!);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  public playMonsterSpawn(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Playful eerie warble sweep
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.5);

    lfo.type = 'sine';
    lfo.frequency.value = 18;
    lfoGain.gain.value = 28;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.54);
    lfo.stop(now + 0.54);
  }

  public playTrickEffect(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    const seq = [660, 493.88, 587.33, 392];
    seq.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.84, t0 + 0.11);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
      osc.connect(gain);
      gain.connect(this.compressor!);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    });
  }

  public playConfettiPop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Twin party cannon pops slightly staggered
    for (const delay of [0, 0.085]) {
      const t = now + delay;
      const pop = ctx.createOscillator();
      const pGain = ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(240, t);
      pop.frequency.exponentialRampToValueAtTime(48, t + 0.09);
      pGain.gain.setValueAtTime(0.22, t);
      pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      pop.connect(pGain);
      pGain.connect(this.compressor);
      pop.start(t);
      pop.stop(t + 0.12);

      // Crisp paper burst crackle
      const burst = ctx.createBufferSource();
      burst.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1800;
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.14, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      burst.connect(filter);
      filter.connect(bGain);
      bGain.connect(this.compressor);
      burst.start(t);
      burst.stop(t + 0.24);
    }
  }

  public playSpecialGoalFanfare(isPlayer: boolean, isSpecial: boolean): void {
    this.playGoal(isPlayer);
    this.playConfettiPop();
    if (!isSpecial) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Radiant stadium brass & crystal sparkle flourish for special goals
    const chord = isPlayer
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [392.0, 466.16, 587.33, 783.99];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const t0 = now + 0.08 + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t0 + 0.45);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.52);
      osc.connect(gain);
      gain.connect(this.compressor!);
      osc.start(t0);
      osc.stop(t0 + 0.55);
    });
    this.playCrowdSwell(isPlayer ? 0.085 : 0.045, 2.5);
  }

  public playReplayWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(360, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.34);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    src.start(now);
    src.stop(now + 0.38);

    // Subtle broadcast chime accent
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.22);
    oGain.gain.setValueAtTime(0.045, now + 0.04);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(now + 0.04);
    osc.stop(now + 0.28);
  }

  public playChampionFanfare(): void {
    this.playConfettiPop();
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;
    const now = ctx.currentTime;

    // Grand victory brass & celestial chime fanfare
    const melody: Array<{ f: number; t: number; d: number }> = [
      { f: 523.25, t: 0.0, d: 0.16 },
      { f: 659.25, t: 0.14, d: 0.16 },
      { f: 783.99, t: 0.28, d: 0.2 },
      { f: 1046.5, t: 0.46, d: 0.42 },
      { f: 783.99, t: 0.82, d: 0.18 },
      { f: 1046.5, t: 1.0, d: 0.85 },
    ];
    for (const note of melody) {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      sub.type = 'sine';
      const t0 = now + note.t;
      osc.frequency.setValueAtTime(note.f, t0);
      sub.frequency.setValueAtTime(note.f * 0.5, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + note.d);
      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.compressor);
      osc.start(t0);
      sub.start(t0);
      osc.stop(t0 + note.d + 0.04);
      sub.stop(t0 + note.d + 0.04);
    }
    this.playCrowdSwell(0.095, 3.2);
  }
}

export const soundEngine = new ArcadeSoundEngine();
