class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private musicEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Autoplay policy will resume on next user gesture
      });
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
  }

  public unlock() {
    this.ensureContext();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    endFreq?: number
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playHit(combo = 1) {
    const pitchBoost = Math.min(combo * 24, 240);
    this.playTone(520 + pitchBoost, 0.14, 'triangle', 0.09, 780 + pitchBoost);
    this.playTone(260 + pitchBoost * 0.5, 0.08, 'sine', 0.06);
  }

  public playPerfect() {
    this.playTone(660, 0.14, 'triangle', 0.09, 990);
    setTimeout(() => this.playTone(880, 0.2, 'sine', 0.08, 1320), 60);
  }

  public playPoseLock() {
    this.playTone(440, 0.16, 'sine', 0.08);
    setTimeout(() => this.playTone(554.37, 0.18, 'sine', 0.08), 80);
    setTimeout(() => this.playTone(659.25, 0.28, 'triangle', 0.09), 160);
  }

  public playMiss() {
    this.playTone(210, 0.18, 'sawtooth', 0.045, 130);
  }

  public playShield() {
    this.playTone(380, 0.22, 'sine', 0.08, 760);
  }

  public playCountdown(isGo = false) {
    if (isGo) {
      this.playTone(784, 0.3, 'triangle', 0.1, 1046);
    } else {
      this.playTone(440, 0.12, 'sine', 0.075);
    }
  }

  public playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.08), idx * 70);
    });
  }

  public playBeatKick(step: number) {
    if (!this.musicEnabled || !this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const isDownbeat = step % 4 === 0;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDownbeat ? 132 : 98, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    gain.gain.setValueAtTime(isDownbeat ? 0.11 : 0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);

    // Subtle synth bass/hat pulse for Rhythm Motion soundtrack
    if (step % 2 === 1) {
      this.playTone(220 + (step % 8) * 18, 0.09, 'triangle', 0.025);
    }
  }
}

export const soundEngine = new SoundEngine();
