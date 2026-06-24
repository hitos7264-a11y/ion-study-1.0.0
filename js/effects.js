/* ============================================================
   effects.js — 視覚 & サウンドエフェクト
   紙吹雪 / リップル / 効果音(WebAudio) / カウントアップ
   ============================================================ */

const FX = {
  /* ---------- 紙吹雪 ---------- */
  confetti(count = 90) {
    const colors = ["#67e8f9", "#818cf8", "#c084fc", "#f472b6", "#34d399", "#fbbf24", "#fb7185"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      const size = 6 + Math.random() * 9;
      el.style.left = Math.random() * 100 + "vw";
      el.style.width = size + "px";
      el.style.height = size * 1.5 + "px";
      el.style.background = colors[(Math.random() * colors.length) | 0];
      el.style.borderRadius = Math.random() > 0.5 ? "50%" : "3px";
      el.style.animationDuration = 2.2 + Math.random() * 2.4 + "s";
      el.style.animationDelay = Math.random() * 0.7 + "s";
      el.style.opacity = 0.65 + Math.random() * 0.35;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 5600);
    }
  },

  /* ---------- リップル ---------- */
  ripple(e, target) {
    const el = target || e.currentTarget;
    const rect = el.getBoundingClientRect();
    const fx = document.createElement("span");
    fx.className = "ripple-fx";
    fx.style.left = (e.clientX - rect.left) + "px";
    fx.style.top = (e.clientY - rect.top) + "px";
    el.appendChild(fx);
    setTimeout(() => fx.remove(), 700);
  },

  /* ---------- 数値カウントアップ ---------- */
  countUp(el, to, { duration = 900, suffix = "", decimals = 0 } = {}) {
    const from = 0;
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = from + (to - from) * eased;
      el.textContent = val.toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  },

  /* ---------- WebAudio 効果音 ---------- */
  _ctx: null,
  _enabled: true,
  get audioCtx() {
    if (!this._ctx) {
      try { this._ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { return null; }
    }
    if (this._ctx.state === "suspended") this._ctx.resume();
    return this._ctx;
  },
  setSound(on) { this._enabled = on; },

  _tone(freq, { type = "sine", dur = 0.18, gain = 0.16, delay = 0, slide = 0 } = {}) {
    if (!this._enabled) return;
    const ctx = this.audioCtx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },

  soundCorrect() {
    this._tone(660, { type: "sine", dur: 0.13, gain: 0.15 });
    this._tone(880, { type: "sine", dur: 0.22, gain: 0.15, delay: 0.09 });
  },
  soundWrong() {
    this._tone(220, { type: "sawtooth", dur: 0.25, gain: 0.1, slide: -90 });
  },
  soundCombo(level = 1) {
    const base = 740 + Math.min(level, 10) * 55;
    this._tone(base, { type: "triangle", dur: 0.1, gain: 0.12 });
    this._tone(base * 1.34, { type: "triangle", dur: 0.16, gain: 0.12, delay: 0.07 });
  },
  soundFinish() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this._tone(f, { type: "sine", dur: 0.32, gain: 0.13, delay: i * 0.13 }));
  },
  soundClick() {
    this._tone(520, { type: "sine", dur: 0.06, gain: 0.07 });
  },
  soundTick() {
    this._tone(980, { type: "square", dur: 0.04, gain: 0.045 });
  },
  soundUnlock() {
    [784, 988, 1175, 1568].forEach((f, i) =>
      this._tone(f, { type: "triangle", dur: 0.25, gain: 0.11, delay: i * 0.09 }));
  },
};

window.FX = FX;
