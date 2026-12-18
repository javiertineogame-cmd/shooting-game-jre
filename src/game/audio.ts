class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(value: boolean): void {
    this.muted = value;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public shoot(): void {
    this.tone(620, 260, 0.075, 'triangle', 0.055);
  }

  public hit(): void {
    this.tone(240, 120, 0.06, 'sine', 0.05);
  }

  public enemyDefeated(isHeavy = false): void {
    if (isHeavy) {
      this.tone(180, 62, 0.22, 'sawtooth', 0.08);
      this.tone(360, 180, 0.14, 'triangle', 0.05, 0.03);
    } else {
      this.tone(320, 140, 0.1, 'triangle', 0.06);
    }
  }

  public dash(): void {
    this.tone(280, 95, 0.14, 'sine', 0.07);
  }

  public pulse(): void {
    this.tone(220, 58, 0.42, 'sine', 0.12);
    this.tone(440, 660, 0.28, 'triangle', 0.07, 0.02);
  }

  public secretFound(): void {
    this.tone(587.33, 587.33, 0.14, 'sine', 0.09, 0);
    this.tone(783.99, 783.99, 0.16, 'sine', 0.09, 0.07);
    this.tone(1046.5, 1046.5, 0.28, 'triangle', 0.08, 0.14);
  }

  public choiceCorrect(): void {
    this.tone(523.25, 523.25, 0.12, 'triangle', 0.08, 0);
    this.tone(659.25, 659.25, 0.14, 'triangle', 0.08, 0.06);
    this.tone(783.99, 783.99, 0.24, 'triangle', 0.09, 0.12);
  }

  public choiceWrong(): void {
    this.tone(230, 165, 0.18, 'triangle', 0.06, 0);
  }

  public waveClear(): void {
    this.tone(392, 392, 0.14, 'triangle', 0.07, 0);
    this.tone(523.25, 523.25, 0.16, 'triangle', 0.07, 0.09);
    this.tone(659.25, 659.25, 0.26, 'triangle', 0.08, 0.18);
  }

  public playerHurt(): void {
    this.tone(160, 72, 0.16, 'sawtooth', 0.08);
  }

  public beaconHurt(): void {
    this.tone(190, 88, 0.22, 'triangle', 0.09);
  }

  public gameOver(): void {
    this.tone(329.63, 293.66, 0.22, 'triangle', 0.08, 0);
    this.tone(261.63, 196.0, 0.36, 'triangle', 0.08, 0.18);
  }
}

export const soundEngine = new SoundEngine();
