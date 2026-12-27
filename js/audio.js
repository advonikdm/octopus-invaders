/**
 * audio.js — Procedural Web Audio sounds (no external files).
 * Responsibility: laser pew, explosions, powerup chime, unleash drone, boss warning alarm,
 * boss music, ambient space hum, and hit noise bursts. All sounds are synthesized at runtime.
 */
class AudioSys {
  constructor() {
    this.ac = null;
    this.master = null;
    this.noiseBuf = null;
    this.unleashNodes = [];
    this.bossMusicTimer = null;
  }

  /** Create the AudioContext lazily on the first user gesture (click). */
  init() {
    if (this.ac) {
      if (this.ac.state === 'suspended') this.ac.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ac = new Ctx();
    if (this.ac.state === 'suspended') this.ac.resume();
    this.master = this.ac.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ac.destination);
    this.noiseBuf = this._makeNoiseBuffer(1.2);
    this._startAmbient();
  }

  _makeNoiseBuffer(sec) {
    const sr = this.ac.sampleRate;
    const len = Math.max(1, Math.floor(sr * sec));
    const buf = this.ac.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Short oscillator sweep — laser pew. */
  laser(tier) {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    const osc = this.ac.createOscillator();
    const g = this.ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880 + (tier || 1) * 120, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.12);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  /** Short noise burst when a bullet hits an enemy. */
  hit() {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    const src = this.ac.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const hp = this.ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1200;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.10, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.07);
  }

  /** Noise burst + low rumble; duration and volume scale with enemy size. */
  explosion(size) {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    const dur = 0.18 + size * 0.004;
    const peak = Math.min(0.35, 0.12 + size * 0.0015);

    const src = this.ac.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const lp = this.ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(600 + size * 4, t);
    lp.frequency.exponentialRampToValueAtTime(120, t + dur);
    const ng = this.ac.createGain();
    ng.gain.setValueAtTime(peak, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.master);
    src.start(t);
    src.stop(t + dur);

    const osc = this.ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + dur);
    const og = this.ac.createGain();
    og.gain.setValueAtTime(peak * 0.8, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(og);
    og.connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  /** Ascending chime when an unleash orb is collected. */
  powerup() {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    const notes = [520, 780, 1040, 1560];
    notes.forEach((f, i) => {
      const osc = this.ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ac.createGain();
      const s = t + i * 0.07;
      g.gain.setValueAtTime(0.001, s);
      g.gain.linearRampToValueAtTime(0.16, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.18);
      osc.connect(g);
      g.connect(this.master);
      osc.start(s);
      osc.stop(s + 0.2);
    });
  }

  /** Bass drone while UNLEASH mode is active. */
  unleashStart() {
    if (!this.ac) return;
    this.unleashStop();
    const t = this.ac.currentTime;
    const osc = this.ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    const osc2 = this.ac.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 110;
    const lp = this.ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 220;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.08);
    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc2.start(t);
    this.unleashNodes = [osc, osc2, lp, g];
  }

  unleashStop() {
    if (!this.unleashNodes || !this.ac) return;
    const t = this.ac.currentTime;
    const g = this.unleashNodes[3];
    try {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    } catch (e) {}
    for (const n of this.unleashNodes) {
      if (n.stop) { try { n.stop(t + 0.16); } catch (e) {} }
      if (n.disconnect) { try { n.disconnect(); } catch (e) {} }
    }
    this.unleashNodes = [];
  }

  /** Two-tone boss warning alarm. */
  bossWarning() {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = this.ac.createOscillator();
      osc.type = 'square';
      osc.frequency.value = i % 2 === 0 ? 880 : 660;
      const g = this.ac.createGain();
      const s = t + i * 0.16;
      g.gain.setValueAtTime(0.001, s);
      g.gain.linearRampToValueAtTime(0.14, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.12);
      osc.connect(g);
      g.connect(this.master);
      osc.start(s);
      osc.stop(s + 0.13);
    }
  }

  /** Pulsing bass loop while the boss is alive. */
  bossMusicStart() {
    if (!this.ac || this.bossMusicTimer) return;
    const pulse = () => {
      if (!this.ac) return;
      const t = this.ac.currentTime;
      const osc = this.ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(72, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.32);
      const g = this.ac.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.36);

      const osc2 = this.ac.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 144;
      const g2 = this.ac.createGain();
      g2.gain.setValueAtTime(0.08, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc2.connect(g2);
      g2.connect(this.master);
      osc2.start(t);
      osc2.stop(t + 0.32);
    };
    pulse();
    this.bossMusicTimer = setInterval(pulse, 380);
  }

  bossMusicStop() {
    if (this.bossMusicTimer) {
      clearInterval(this.bossMusicTimer);
      this.bossMusicTimer = null;
    }
  }

  /** Very subtle ambient space hum, started once on init. */
  _startAmbient() {
    const t = this.ac.currentTime;
    const osc = this.ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 55;
    const g = this.ac.createGain();
    g.gain.value = 0.025;
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);

    const osc2 = this.ac.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 82;
    const g2 = this.ac.createGain();
    g2.gain.value = 0.015;
    osc2.connect(g2);
    g2.connect(this.master);
    osc2.start(t);

    const src = this.ac.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const lp = this.ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    const g3 = this.ac.createGain();
    g3.gain.value = 0.012;
    src.connect(lp);
    lp.connect(g3);
    g3.connect(this.master);
    src.start(t);
  }
}
