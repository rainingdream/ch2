// 모든 소리를 Web Audio로 합성한다 (음원 파일 없음)
// 브금: 오르골 멜로디 + 칼림바 아르페지오 + 패드 + 베이스, 테이프 흔들림과 에코, 바람/LP 잡음

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const BPM = 72;
const EIGHTH = 60 / BPM / 2;

// F장조 8마디 진행: Bbmaj7 - C7 - Am7 - Dm7 - Gm7 - C7 - Fmaj7 - Fmaj7
const CHORDS = [
  { bass: 46, notes: [58, 62, 65, 69] },
  { bass: 48, notes: [58, 60, 64, 67] },
  { bass: 45, notes: [57, 60, 64, 67] },
  { bass: 50, notes: [57, 60, 62, 65] },
  { bass: 43, notes: [58, 62, 65, 67] },
  { bass: 48, notes: [58, 60, 64, 67] },
  { bass: 41, notes: [57, 60, 64, 65] },
  { bass: 41, notes: [57, 60, 64, 65] },
];

// 멜로디 (8분음표 단위, null은 쉼표)
const MELODY = [
  [81, null, 77, null, 74, null, 72, 74],
  [76, null, null, 79, null, 76, 74, 72],
  [72, null, 76, null, 81, null, 79, null],
  [77, null, null, null, 76, null, 74, null],
  [74, null, 77, null, 82, null, 81, 79],
  [79, null, null, 76, null, null, 72, 74],
  [76, null, 77, null, 81, null, null, null],
  [84, null, 81, null, 77, null, null, null],
];
// 두 번째 바퀴에 나오는 낮은 대선율
const COUNTER = [
  [null, null, 62, null, null, null, 65, null],
  [null, null, 64, null, null, null, 67, null],
  [null, null, 64, null, null, null, 60, null],
  [null, null, 65, null, 62, null, null, null],
  [null, null, 62, null, null, null, 65, null],
  [null, null, 64, null, 67, null, null, null],
  [null, null, 69, null, null, null, 72, null],
  [null, null, 69, null, 65, null, null, null],
];
const ARP = [0, 2, 1, 3, 2, 1, 3, 2];

export default class GameAudio {
  constructor() {
    this.started = false;
    this.muted = false;
  }

  start() {
    if (this.started) {
      if (!this.muted && this.ctx.state !== 'running') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = (this.ctx = new Ctx());
    this.started = true;

    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = 2.2;
    this.master.connect(comp);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.8;
    this.musicBus.connect(this.master);
    this.music = ctx.createBiquadFilter(); // 로파이 톤: 고음을 살짝 깎음
    this.music.type = 'lowpass';
    this.music.frequency.value = 3400;
    this.music.connect(this.musicBus);

    this.sfx = ctx.createGain();
    this.sfx.gain.value = 0.8;
    this.sfx.connect(this.master);

    // 에코 (점8분음표)
    const delay = ctx.createDelay(2);
    delay.delayTime.value = EIGHTH * 1.5;
    const fb = ctx.createGain(); fb.gain.value = 0.33;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1800;
    const wet = ctx.createGain(); wet.gain.value = 0.35;
    delay.connect(dlp); dlp.connect(fb); fb.connect(delay); dlp.connect(wet); wet.connect(this.music);
    this.echo = delay;

    // 테이프 흔들림
    this.wow = ctx.createOscillator();
    this.wow.frequency.value = 0.45;
    this.wowDepth = ctx.createGain();
    this.wowDepth.gain.value = 9;
    this.wow.connect(this.wowDepth);
    this.wow.start();

    // 노이즈 버퍼
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    this.startAmbience();

    this.step = 0;
    this.loop = 0;
    this.nextTime = ctx.currentTime + 0.15;
    this.timer = setInterval(() => this.schedule(), 25);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend();
      else if (!this.muted) ctx.resume();
    });
  }

  toggleMute() {
    if (!this.started) return this.muted;
    this.muted = !this.muted;
    if (!this.muted && this.ctx.state !== 'running') this.ctx.resume();
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.muted ? 0 : 2.2, t, 0.05);
    return this.muted;
  }

  // ---------- 기본 부품 ----------
  env(g, t, attack, peak, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  osc(type, freq, t, dur, dests, { attack = 0.005, gain = 0.1, wow = false } = {}) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    this.env(g, t, attack, gain, dur);
    o.connect(g);
    dests.forEach((dst) => g.connect(dst));
    if (wow) this.wowDepth.connect(o.detune);
    o.start(t);
    o.stop(t + attack + dur + 0.05);
    o.onended = () => { if (wow) this.wowDepth.disconnect(o.detune); g.disconnect(); };
    return o;
  }

  noiseBurst(t, dur, { type = 'bandpass', freq = 2000, q = 1, gain = 0.1, rate = 1, dest = this.sfx } = {}) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = rate;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, 0.003, gain, dur);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.05);
  }

  // ---------- 악기 ----------
  musicBox(m, t, vel = 1) {
    const f = mtof(m);
    this.osc('sine', f, t, 1.9, [this.music, this.echo], { gain: 0.13 * vel, wow: true });
    this.osc('sine', f * 2, t, 0.6, [this.music, this.echo], { gain: 0.04 * vel, wow: true });
    this.osc('sine', f * 3.98, t, 0.2, [this.music], { gain: 0.015 * vel });
  }

  kalimba(m, t, vel = 1) {
    this.osc('triangle', mtof(m), t, 0.55, [this.music], { gain: 0.045 * vel, wow: true });
    this.osc('sine', mtof(m) * 5.4, t, 0.05, [this.music], { gain: 0.006 * vel });
  }

  flute(m, t) {
    this.osc('triangle', mtof(m), t, 1.2, [this.music, this.echo], { attack: 0.08, gain: 0.05, wow: true });
  }

  bass(m, t) {
    this.osc('sine', mtof(m), t, 1.3, [this.music], { attack: 0.01, gain: 0.14 });
    this.osc('triangle', mtof(m), t, 0.5, [this.music], { attack: 0.01, gain: 0.03 });
  }

  pad(notes, t, dur) {
    const ctx = this.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.022, t + 0.9);
    g.gain.setValueAtTime(0.022, t + dur - 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.0);
    lp.connect(g); g.connect(this.music);
    notes.forEach((m) => {
      [-7, 7].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = mtof(m);
        o.detune.value = det;
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 1.1);
      });
    });
    setTimeout(() => g.disconnect(), (t - ctx.currentTime + dur + 1.5) * 1000);
  }

  // ---------- 브금 스케줄러 ----------
  schedule() {
    const ctx = this.ctx;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const t = this.nextTime;
      const bar = Math.floor(this.step / 8) % 8;
      const s = this.step % 8;
      const chord = CHORDS[bar];

      if (s === 0) this.pad(chord.notes, t, EIGHTH * 8);
      if (s === 0 || s === 4) this.bass(s === 0 ? chord.bass : chord.bass + 7, t);
      // 첫 바퀴는 아르페지오로 열고, 멜로디는 두 번째 마디부터 들어옴
      this.kalimba(chord.notes[ARP[s]] + 12, t, s % 2 ? 0.7 : 1);
      const m = MELODY[bar][s];
      const intro = this.loop === 0 && bar < 2;
      if (m && !intro) this.musicBox(m, t, this.loop % 2 ? 0.85 : 1);
      const c = COUNTER[bar][s];
      if (c && this.loop % 2 === 1) this.flute(c, t);

      this.nextTime += EIGHTH * (s % 2 ? 0.94 : 1.06); // 살짝 스윙
      this.step++;
      if (this.step % 64 === 0) this.loop++;
    }
  }

  // ---------- 환경음 ----------
  startAmbience() {
    const ctx = this.ctx;
    // 바람
    const wind = ctx.createBufferSource();
    wind.buffer = this.noise; wind.loop = true;
    const wlp = ctx.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 420;
    const wg = ctx.createGain(); wg.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.035;
    lfo.connect(lfoG); lfoG.connect(wg.gain);
    wind.connect(wlp); wlp.connect(wg); wg.connect(this.master);
    wind.start(); lfo.start();

    // LP판 바늘 잡음
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      if (Math.random() < 0.0006) {
        const amp = (Math.random() * 2 - 1) * 0.8;
        for (let k = 0; k < 40 && i + k < len; k++) d[i + k] += amp * Math.exp(-k / 6);
      }
      d[i] += (Math.random() * 2 - 1) * 0.015;
    }
    const crackle = ctx.createBufferSource();
    crackle.buffer = buf; crackle.loop = true;
    const chp = ctx.createBiquadFilter(); chp.type = 'highpass'; chp.frequency.value = 1200;
    const cg = ctx.createGain(); cg.gain.value = 0.09;
    crackle.connect(chp); chp.connect(cg); cg.connect(this.musicBus);
    crackle.start();
  }

  // ---------- 효과음 ----------
  now() { return this.ctx.currentTime + 0.005; }

  footstep(run = false) {
    if (!this.started) return;
    const t = this.now();
    this.noiseBurst(t, run ? 0.07 : 0.05, { freq: 1800 + Math.random() * 900, q: 0.9, gain: run ? 0.16 : 0.11, rate: 0.8 + Math.random() * 0.4 });
    this.noiseBurst(t, 0.04, { type: 'lowpass', freq: 260, gain: 0.08 });
  }

  jump() {
    if (!this.started) return;
    const t = this.now();
    const o = this.osc('triangle', 260, t, 0.16, [this.sfx], { gain: 0.11 });
    o.frequency.exponentialRampToValueAtTime(560, t + 0.12);
    this.noiseBurst(t, 0.12, { freq: 1200, q: 0.6, gain: 0.05 });
  }

  land() {
    if (!this.started) return;
    const t = this.now();
    this.noiseBurst(t, 0.1, { type: 'lowpass', freq: 380, gain: 0.3 });
    const o = this.osc('sine', 110, t, 0.12, [this.sfx], { gain: 0.15 });
    o.frequency.exponentialRampToValueAtTime(55, t + 0.1);
  }

  blip(pitch) {
    if (!this.started) return;
    const t = this.now();
    this.osc('square', pitch * (0.94 + Math.random() * 0.12), t, 0.045, [this.sfx], { gain: 0.035 });
  }

  meow() {
    if (!this.started) return;
    const ctx = this.ctx;
    const t = this.now();
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 2;
    const g = ctx.createGain(); g.gain.value = 3; bp.connect(g); g.connect(this.sfx);
    [1, 2].forEach((mul, i) => {
      const o = this.osc(i ? 'sine' : 'sawtooth', 520 * mul, t, 0.5, [bp], { attack: 0.04, gain: i ? 0.03 : 0.05 });
      o.frequency.linearRampToValueAtTime(860 * mul, t + 0.13);
      o.frequency.linearRampToValueAtTime(560 * mul, t + 0.5);
    });
  }

  cluck(loud = false) {
    if (!this.started) return;
    const t0 = this.now();
    const n = loud ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const t = t0 + i * (loud ? 0.13 : 0.09);
      const f = loud ? 620 + i * 120 : 380 + Math.random() * 90;
      const o = this.osc('square', f, t, loud ? 0.12 : 0.05, [this.sfx], { gain: loud ? 0.05 : 0.03 });
      if (loud) o.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.08);
    }
  }

  chirp(vol = 1) {
    if (!this.started) return;
    const t0 = this.now();
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * 0.09;
      const o = this.osc('sine', 2800 + Math.random() * 600, t, 0.06, [this.sfx], { gain: 0.03 * vol });
      o.frequency.exponentialRampToValueAtTime(4300 + Math.random() * 500, t + 0.05);
    }
  }

  swish(vol) {
    if (!this.started || vol <= 0.02) return;
    this.noiseBurst(this.now(), 0.16, { type: 'highpass', freq: 2600, gain: 0.07 * vol, rate: 0.7 });
  }
}
