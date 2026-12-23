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

  playLaneSwitch() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playCollision() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Low impact punch
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.28);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  playWarning() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.setValueAtTime(980, now + 0.07);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playLevelComplete() {
    if (this.muted || !this.ctx) return;
    const notes = [440, 554.37, 659.25, 880];
    this.playArpeggio(notes, 0.09, 0.12);
  }

  playVictory() {
    if (this.muted || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    this.playArpeggio(notes, 0.085, 0.14);
  }

  playGameOver() {
    if (this.muted || !this.ctx) return;
    const notes = [330, 261.63, 196, 130.81];
    this.playArpeggio(notes, 0.12, 0.14, "sawtooth");
  }

  playArpeggio(freqs, stepSec, durationSec, type = "triangle") {
    const now = this.ctx.currentTime;
    freqs.forEach((freq, idx) => {
      const t = now + idx * stepSec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + durationSec + 0.02);
    });
  }
}
