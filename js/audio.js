/**
 * Lightweight procedural Web Audio API sound engine for TUNNEL SHIFT (G0058).
 * Zero external audio files or dependencies.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.engineRunning = false;

    try {
      this.muted = localStorage.getItem("tunnel_shift_muted") === "true";
    } catch {
      this.muted = false;
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        return;
      }
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem("tunnel_shift_muted", String(this.muted));
    } catch {
      // Ignore storage errors
    }
    if (this.muted) {
      this.stopEngine();
    }
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  startEngine() {
    if (this.muted || !this.ctx || this.engineRunning) {
      return;
    }
    const now = this.ctx.currentTime;
    this.engineOsc = this.ctx.createOscillator();
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineGain = this.ctx.createGain();

    this.engineOsc.type = "sawtooth";
    this.engineOsc.frequency.setValueAtTime(58, now);

    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.setValueAtTime(180, now);

    this.engineGain.gain.setValueAtTime(0.0001, now);
    this.engineGain.gain.exponentialRampToValueAtTime(0.045, now + 0.25);

    this.engineOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);

    this.engineOsc.start(now);
    this.engineRunning = true;
  }

  updateEngine(speed, minSpeed = 5, maxSpeed = 12) {
    if (this.muted || !this.ctx || !this.engineRunning) {
      return;
    }
    const ratio = Math.min(1, Math.max(0, (speed - minSpeed) / (maxSpeed - minSpeed)));
    const now = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(56 + ratio * 68, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(160 + ratio * 260, now, 0.08);
  }

  stopEngine() {
    if (!this.engineRunning || !this.ctx) {
      return;
    }
    try {
      const now = this.ctx.currentTime;
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.05);
      this.engineOsc.stop(now + 0.12);
    } catch {
      // Ignore already-stopped oscillator
    }
    this.engineOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineRunning = false;
  }

}
