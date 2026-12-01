// Lightweight Web Audio API retro terminal sound synthesizer

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playTone(
    freq: number,
    durationMs: number,
    type: OscillatorType = 'square',
    volume = 0.035,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch {
      // Ignore blocked AudioContext in headless browsers
    }
  }

  public eat() {
    this.playTone(587.33, 60, 'square', 0.03);
    setTimeout(() => this.playTone(880, 85, 'square', 0.03), 55);
  }

  public bonus() {
    this.playTone(659.25, 65, 'triangle', 0.045);
    setTimeout(() => this.playTone(987.77, 65, 'triangle', 0.045), 60);
    setTimeout(() => this.playTone(1318.5, 100, 'triangle', 0.045), 125);
  }

  public hit() {
    this.playTone(220, 80, 'sawtooth', 0.04);
    setTimeout(() => this.playTone(146.8, 110, 'sawtooth', 0.035), 65);
  }

  public superEffective() {
    this.playTone(440, 55, 'square', 0.035);
    setTimeout(() => this.playTone(660, 70, 'square', 0.035), 55);
    setTimeout(() => this.playTone(880, 110, 'square', 0.04), 110);
  }

  public capture() {
    this.playTone(523.25, 75, 'triangle', 0.045);
    setTimeout(() => this.playTone(659.25, 75, 'triangle', 0.045), 90);
    setTimeout(() => this.playTone(783.99, 90, 'triangle', 0.045), 180);
    setTimeout(() => this.playTone(1046.5, 160, 'triangle', 0.045), 275);
  }

  public gameOver() {
    this.playTone(330, 100, 'sawtooth', 0.035);
    setTimeout(() => this.playTone(261.63, 110, 'sawtooth', 0.035), 105);
    setTimeout(() => this.playTone(196, 200, 'sawtooth', 0.035), 220);
  }

  public click() {
    this.playTone(520, 28, 'sine', 0.02);
  }
}

export const soundEngine = new SoundEngine();
