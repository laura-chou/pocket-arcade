export function createSound({ isMuted = () => false } = {}) {
  return {

    ctx: null,
    master: null,
    noiseBuffer: null,

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return;
      }
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = isMuted() ? 0 : 0.3;
      this.master.connect(this.ctx.destination);

      const length = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    },

    setMuted(muted) {
      if (!this.ctx || !this.master) return;
      this.master.gain.setTargetAtTime(muted ? 0 : 0.3, this.ctx.currentTime, 0.02);
    },

    tone({ freq = 440, to = freq, type = "sine", dur = 0.15, vol = 0.2, delay = 0, attack = 0.006 }) {
      if (!this.ctx || isMuted()) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freq), start);
      if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    },

    noise({ dur = 0.15, vol = 0.2, filterFreq = 900, delay = 0 }) {
      if (!this.ctx || isMuted() || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      source.connect(filter).connect(gain).connect(this.master);
      source.start(start);
      source.stop(start + dur + 0.02);
    },

    coin() {
      this.tone({ freq: 1318.5, type: "sine", dur: 0.08, vol: 0.16 });
      this.tone({ freq: 1760, type: "sine", dur: 0.12, vol: 0.14, delay: 0.055 });
      this.tone({ freq: 2093, type: "triangle", dur: 0.08, vol: 0.06, delay: 0.1 });
    },

    click() {
      this.tone({ freq: 620, to: 760, type: "triangle", dur: 0.06, vol: 0.1 });
    },

    pat() {
      this.tone({ freq: 190, to: 130, type: "sine", dur: 0.16, vol: 0.14 });
      this.noise({ dur: 0.05, vol: 0.05, filterFreq: 600 });
    },

    splat() {
      this.noise({ dur: 0.14, vol: 0.16, filterFreq: 700 });
      this.tone({ freq: 760, to: 220, type: "square", dur: 0.1, vol: 0.05 });
    },

    coffee() {
      this.noise({ dur: 0.42, vol: 0.12, filterFreq: 1300 });
      this.tone({ freq: 210, to: 520, type: "sawtooth", dur: 0.35, vol: 0.045 });
      this.tone({ freq: 880, to: 1320, type: "sine", dur: 0.12, vol: 0.06, delay: 0.34 });
    },

    stamp() {
      this.tone({ freq: 120, to: 42, type: "sine", dur: 0.34, vol: 0.32 });
      this.noise({ dur: 0.16, vol: 0.22, filterFreq: 260 });
      this.tone({ freq: 78, to: 38, type: "triangle", dur: 0.42, vol: 0.18, delay: 0.02 });
    },

    freedom() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, index) => {
        this.tone({ freq, type: "triangle", dur: 0.28, vol: 0.12, delay: 0.08 + index * 0.075 });
      });
    },

    error() {
      this.tone({ freq: 150, to: 105, type: "square", dur: 0.16, vol: 0.08 });
    },

    unlock() {
      this.tone({ freq: 880, type: "sine", dur: 0.1, vol: 0.1 });
      this.tone({ freq: 1174.7, type: "sine", dur: 0.14, vol: 0.1, delay: 0.08 });
    },

    customer() {
      this.tone({ freq: 740, type: "sine", dur: 0.09, vol: 0.08 });
      this.tone({ freq: 988, type: "sine", dur: 0.13, vol: 0.07, delay: 0.07 });
    },

    bossAlert({ finale = false } = {}) {
      this.tone({ freq: finale ? 70 : 110, to: finale ? 42 : 55, type: "sine", dur: finale ? 0.8 : 0.55, vol: 0.16 });
      this.tone({ freq: finale ? 140 : 220, to: finale ? 70 : 110, type: "triangle", dur: 0.3, vol: 0.08, delay: 0.04 });
      this.tone({ freq: 880, type: "square", dur: 0.1, vol: 0.09 });
      this.tone({ freq: 660, type: "square", dur: 0.12, vol: 0.08, delay: 0.16 });
      this.tone({ freq: 880, type: "square", dur: 0.1, vol: 0.09, delay: 0.34 });
      this.noise({ dur: 0.22, vol: 0.07, filterFreq: 1200 });
      if (finale) {
        this.tone({ freq: 55, to: 40, type: "sine", dur: 0.9, vol: 0.14, delay: 0.2 });
        this.noise({ dur: 0.4, vol: 0.06, filterFreq: 500, delay: 0.2 });
        this.tone({ freq: 1046.5, type: "sine", dur: 0.14, vol: 0.05, delay: 0.62 });
      }
    },

    bossTick(seconds = 5) {
      const urgent = seconds <= 3;
      this.tone({ freq: urgent ? 1200 : 800, type: "square", dur: 0.035, vol: urgent ? 0.08 : 0.05 });
      if (urgent) this.tone({ freq: 1600, type: "square", dur: 0.03, vol: 0.05, delay: 0.03 });
    },

    bossGood({ hard = false } = {}) {
      if (hard) {
        this.tone({ freq: 180, to: 80, type: "sine", dur: 0.18, vol: 0.16 });
        this.noise({ dur: 0.08, vol: 0.12, filterFreq: 420 });
        this.tone({ freq: 660, to: 990, type: "triangle", dur: 0.2, vol: 0.1, delay: 0.08 });
        this.tone({ freq: 1320, type: "sine", dur: 0.16, vol: 0.07, delay: 0.2 });
        return;
      }
      this.tone({ freq: 520, type: "square", dur: 0.03, vol: 0.05 });
      this.tone({ freq: 620, type: "square", dur: 0.03, vol: 0.05, delay: 0.06 });
      this.tone({ freq: 740, to: 990, type: "triangle", dur: 0.18, vol: 0.1, delay: 0.12 });
      this.tone({ freq: 1320, type: "sine", dur: 0.14, vol: 0.06, delay: 0.24 });
    },

    bossBad({ caught = false } = {}) {
      this.tone({ freq: caught ? 260 : 220, to: caught ? 90 : 120, type: "sawtooth", dur: caught ? 0.4 : 0.3, vol: 0.13 });
      this.noise({ dur: caught ? 0.3 : 0.18, vol: 0.1, filterFreq: caught ? 700 : 420 });
      if (caught) {
        this.tone({ freq: 120, to: 60, type: "sine", dur: 0.35, vol: 0.12, delay: 0.08 });
        this.noise({ dur: 0.18, vol: 0.06, filterFreq: 1600, delay: 0.16 });
      }
    },
  };
}
