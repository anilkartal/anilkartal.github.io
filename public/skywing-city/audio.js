// Procedural Web Audio API Flight Soundscape
// Dynamic airspeed-reactive wind rush, wing flaps, thermal hum & checkpoint chimes.

export class FlightAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.windFilter = null;
    this.windGain = null;
    this.isEnabled = false;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    // Filtered pink/white noise buffer for realistic wind rush
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.02) * 0.5;
    }

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 1.2;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.12;

    windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    windSource.start();
  }

  async toggle() {
    if (!this.ctx) this.init();
    if (this.ctx.state === 'suspended') await this.ctx.resume();

    this.isEnabled = !this.isEnabled;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.isEnabled ? 0.7 : 0.0001, now, 0.25);
    return this.isEnabled;
  }

  updateWind(speed, altitude) {
    if (!this.isEnabled || !this.ctx) return;
    const normSpeed = Math.min(1, Math.max(0, (speed - 11) / 40));
    const normAlt = Math.min(1, altitude / 160);
    const now = this.ctx.currentTime;

    this.windFilter.frequency.setTargetAtTime(220 + normSpeed * 950 + normAlt * 250, now, 0.1);
    this.windGain.gain.setTargetAtTime(0.08 + normSpeed * 0.28, now, 0.1);
  }

  playRingCollect(combo = 1) {
    if (!this.isEnabled || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    const pitchBoost = Math.pow(1.06, Math.min(combo - 1, 6));

    notes.forEach((f, i) => {
      setTimeout(() => {
        if (!this.isEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * pitchBoost, now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        osc.connect(env);
        env.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.6);
      }, i * 55);
    });
  }
}
