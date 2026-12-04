export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.enabled) return;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        try {
          this.ctx.resume();
        } catch (_) {}
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.setValueAtTime(0.16, this.ctx.currentTime);
      this.master.connect(this.ctx.destination);
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (_) {
      this.ctx = null;
      this.master = null;
    }
  }

  tone(freq, dur, type = 'sine', vol = 1, slideTo = null) {
    try {
      this.ensure();
      if (!this.ctx || !this.master) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freq), now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
      }

      const peak = Math.max(0.001, vol * 0.5);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      osc.stop(now + dur);
    } catch (_) {}
  }

  shoot() {
    this.tone(880, 0.08, 'square', 1, 220);
  }

  pickup() {
    try {
      this.ensure();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.tone(660, 0.08, 'sine', 0.8);
      setTimeout(() => {
        this.tone(990, 0.12, 'sine', 0.9);
      }, 70);
    } catch (_) {}
  }

  scanDone() {
    try {
      this.ensure();
      if (!this.ctx) return;
      this.tone(523.25, 0.1, 'sine', 0.8);
      setTimeout(() => {
        this.tone(659.25, 0.1, 'sine', 0.8);
      }, 90);
      setTimeout(() => {
        this.tone(783.99, 0.18, 'sine', 0.9);
      }, 180);
    } catch (_) {}
  }

  hit() {
    this.tone(140, 0.18, 'sawtooth', 1.3, 60);
  }

  warn() {
    try {
      this.ensure();
      if (!this.ctx) return;
      this.tone(196, 0.12, 'square', 0.9);
      setTimeout(() => {
        this.tone(196, 0.12, 'square', 0.9);
      }, 150);
    } catch (_) {}
  }

  stormHit() {
    this.tone(90, 0.1, 'sawtooth', 1.1);
  }

  win() {
    try {
      this.ensure();
      if (!this.ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        setTimeout(() => {
          this.tone(f, i === notes.length - 1 ? 0.35 : 0.12, 'triangle', 1.0);
        }, i * 110);
      });
    } catch (_) {}
  }

  lose() {
    try {
      this.ensure();
      if (!this.ctx) return;
      const notes = [330, 277.18, 220];
      notes.forEach((f, i) => {
        setTimeout(() => {
          this.tone(f, i === notes.length - 1 ? 0.4 : 0.15, 'sawtooth', 1.0);
        }, i * 140);
      });
    } catch (_) {}
  }
}
