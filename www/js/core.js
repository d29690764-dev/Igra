// www/js/core.js — константы, палитра, шум, звук по биомам, сохранение, ввод, плавающий джойстик
'use strict';

let VW = 960;
let VH = 540;
const TILE = 32;
const RW = 80;
const RH = 48;
const ART = 2;
const MAXVW = 1440;
const CH = 512;
const PIXEL_BUDGET = 620000;

const cv = document.getElementById('screen');
const ctx = cv.getContext('2d', { alpha: false });
let RQ = 1;
let RS = 1;
let LASTVW = 0;
let LASTVH = 0;

function $(id) {
  return document.getElementById(id);
}
function clamp(v, a, b) {
  return v < a ? a : (v > b ? b : v);
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function sgn(v) {
  return v < 0 ? -1 : (v > 0 ? 1 : 0);
}
function dist(a, b, c, d) {
  const x = a - c;
  const y = b - d;
  return Math.sqrt(x * x + y * y);
}
const TAU = Math.PI * 2;

function applyViewport() {
  const w = Math.max(320, window.innerWidth || 960);
  const h = Math.max(240, window.innerHeight || 540);
  let ar = w / h;
  if (ar < 1.2) ar = 1.2;
  let vw, vh;
  if (ar <= MAXVW / 540) {
    vh = 540;
    vw = Math.round(540 * ar);
  } else {
    vw = MAXVW;
    vh = Math.round(MAXVW / ar);
  }
  VW = clamp(vw, 640, MAXVW);
  VH = clamp(vh, 320, 540);
  const qf = clamp(RQ, 0.5, 1.6);
  const pf = (typeof PERF !== 'undefined' && PERF.res) ? PERF.res : 1;
  RS = clamp(Math.sqrt(PIXEL_BUDGET * qf * qf * pf * pf / (VW * VH)), 0.45, 1.5);
  const bw = Math.max(2, Math.round(VW * RS));
  const bh = Math.max(2, Math.round(VH * RS));
  if (cv.width !== bw || cv.height !== bh) {
    cv.width = bw;
    cv.height = bh;
  }
  const f = document.getElementById('frame');
  if (f) {
    if (f.clientWidth !== w || f.clientHeight !== h) {
      f.style.width = w + 'px';
      f.style.height = h + 'px';
    }
    f.style.borderRadius = '0';
    f.style.boxShadow = 'none';
  }
  ctx.imageSmoothingEnabled = true;
  const changed = (VW !== LASTVW || VH !== LASTVH);
  LASTVW = VW;
  LASTVH = VH;
  if (typeof amb !== 'undefined') {
    const target = clamp(Math.round(VW * VH / 6400), 50, 140);
    while (amb.length < target) {
      amb.push({ x: Math.random() * VW, y: Math.random() * VH, s: 0.2 + Math.random() * 0.7, ph: Math.random() * 99, sz: Math.random() < 0.25 ? 3 : 2 });
    }
    while (amb.length > target) amb.pop();
    if (changed) {
      for (let i = 0; i < amb.length; i++) {
        amb[i].x = Math.random() * VW;
        amb[i].y = Math.random() * VH;
      }
    }
  }
  if (typeof TERR !== 'undefined') TERR.dirty = true;
}

function setQuality(q) {
  RQ = clamp(+q || 1, 0.5, 1.6);
  applyViewport();
}

/* ---------- случайность и шум ---------- */
let SEED = 1;
function srand(s) {
  SEED = (s >>> 0) || 1;
}
function rnd() {
  SEED = (SEED + 0x6D2B79F5) >>> 0;
  let t = SEED;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function ri(a, b) {
  return a + Math.floor(rnd() * (b - a + 1));
}
function pick(a) {
  return a[Math.floor(rnd() * a.length)];
}
function hash2(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
function lat(ix, iy, per, sd) {
  const x = ((ix % per) + per) % per;
  const y = ((iy % per) + per) % per;
  return (hash2(x + sd * 131, y + sd * 71) % 10000) / 10000;
}
function pnoise(x, y, per, sd) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = lat(ix, iy, per, sd);
  const b = lat(ix + 1, iy, per, sd);
  const c = lat(ix, iy + 1, per, sd);
  const d = lat(ix + 1, iy + 1, per, sd);
  const top = a + (b - a) * ux;
  const bot = c + (d - c) * ux;
  return top + (bot - top) * uy;
}
function fbm(x, y, per, sd, oct) {
  let v = 0;
  let amp = 0.5;
  let f = 1;
  let norm = 0;
  for (let o = 0; o < oct; o++) {
    v += pnoise(x * f, y * f, per * f, sd + o * 17) * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return v / norm;
}

/* ---------- рисование ---------- */
function mk(w, h) {
  const W = Math.max(1, Math.min(4096, Math.round(isFinite(w) ? w : 1)));
  const H = Math.max(1, Math.min(4096, Math.round(isFinite(h) ? h : 1)));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  return { c: c, g: g };
}
function rr(g, x, y, w, h, r) {
  if (!isFinite(x) || !isFinite(y) || !isFinite(w) || !isFinite(h)) return;
  const ww = Math.max(0, w);
  const hh = Math.max(0, h);
  const rad = Math.max(0, Math.min(isFinite(r) ? r : 0, Math.min(ww, hh) / 2));
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + ww, y, x + ww, y + hh, rad);
  g.arcTo(x + ww, y + hh, x, y + hh, rad);
  g.arcTo(x, y + hh, x, y, rad);
  g.arcTo(x, y, x + ww, y, rad);
  g.closePath();
}
function ell(g, x, y, rx, ry) {
  if (!isFinite(x) || !isFinite(y)) return;
  g.beginPath();
  g.ellipse(x, y, Math.max(0.4, isFinite(rx) ? rx : 0.4), Math.max(0.4, isFinite(ry) ? ry : 0.4), 0, 0, TAU);
}
function vgrad(g, x, y, h, c1, c2) {
  const q = g.createLinearGradient(x, y, x, y + (isFinite(h) ? h : 1));
  q.addColorStop(0, c1);
  q.addColorStop(1, c2);
  return q;
}
function hex2rgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function rgba(h, a) {
  const c = hex2rgb(h);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}
function mixHex(a, b, t) {
  const A2 = hex2rgb(a);
  const B2 = hex2rgb(b);
  const r = Math.round(A2[0] + (B2[0] - A2[0]) * t);
  const g = Math.round(A2[1] + (B2[1] - A2[1]) * t);
  const bl = Math.round(A2[2] + (B2[2] - A2[2]) * t);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

const NPAT = {};
function noisePat(key, per, oct, sd, lo, hi, grain) {
  if (NPAT[key]) return NPAT[key];
  const N = 256;
  const o = mk(N, N);
  const g = o.g;
  const img = g.createImageData(N, N);
  const d = img.data;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N * per;
      const v = y / N * per;
      let n = fbm(u, v, per, sd, oct);
      if (grain) n = n * 0.72 + fbm(u * 4, v * 4, per * 4, sd + 91, 2) * 0.28;
      const t = (n - 0.5) * 2;
      const i = (y * N + x) * 4;
      if (t >= 0) {
        d[i] = 255;
        d[i + 1] = 255;
        d[i + 2] = 245;
        d[i + 3] = Math.round(t * hi);
      } else {
        d[i] = 8;
        d[i + 1] = 14;
        d[i + 2] = 10;
        d[i + 3] = Math.round(-t * lo);
      }
    }
  }
  g.putImageData(img, 0, 0);
  NPAT[key] = ctx.createPattern(o.c, 'repeat');
  return NPAT[key];
}

/* ---------- палитра ---------- */
const PAL = {
  ink: '#16241d', ink2: '#24382c', ink3: '#3a5443',
  cream: '#f7f2e2', cream2: '#e8dfc6', cream3: '#cfc2a2',
  bark: '#5b4632', bark2: '#7a6047', bark3: '#9c8163',
  moss: '#3e7d4c', moss2: '#5fa85c', moss3: '#8ccb78',
  leaf: '#b6e08c', leaf2: '#d6efb2',
  gold: '#f5c455', amber: '#e8963c',
  spore: '#79f2b4', glow: '#c8ffe2',
  danger: '#d9503f', steel: '#c9d6cf', violet: '#8f7bd6'
};

const BIOMES = [
  {
    id: 'roots', skyTop: '#0b1614', skyBot: '#173229', sun: '#2f6b52',
    far: '#1a352d', mid: '#22443a', near: '#2b5145', fore: '#0e1f1a',
    soil1: '#4a3f2e', soil2: '#241d16', soil3: '#63553d',
    grass1: '#2f6b45', grass2: '#3f8a55', grass3: '#63b473',
    accent: '#79f2b4', fog: '#1d3b33', light: 0.62, ray: 0.10,
    pollen: '#79f2b4', sky2: '#12261f'
  },
  {
    id: 'under', skyTop: '#b9d7de', skyBot: '#ece5cb', sun: '#fff2c6',
    far: '#a3bfa8', mid: '#719c74', near: '#4b7c56', fore: '#2c563a',
    soil1: '#7a6244', soil2: '#42352a', soil3: '#9c8158',
    grass1: '#3e7d4c', grass2: '#5fa85c', grass3: '#8ccb78',
    accent: '#a8e06a', fog: '#d3e2d0', light: 1, ray: 0.20,
    pollen: '#f7f2e2', sky2: '#d8e6d4'
  },
  {
    id: 'canopy', skyTop: '#a4d6ef', skyBot: '#f6f1d9', sun: '#fff8d6',
    far: '#c2dac7', mid: '#96c390', near: '#6da669', fore: '#4a8b54',
    soil1: '#8b7350', soil2: '#53422f', soil3: '#ad9268',
    grass1: '#57994f', grass2: '#7fc46a', grass3: '#b6e08c',
    accent: '#ffd479', fog: '#eaf5e4', light: 1.18, ray: 0.30,
    pollen: '#fff3c4', sky2: '#cfe9f2'
  }
];

function biomeOf(gy) {
  return gy > 0 ? 0 : (gy < 0 ? 2 : 1);
}

/* ---------- звук ---------- */
const SCALES = [
  [196, 233, 262, 311, 349],
  [294, 330, 392, 440, 523],
  [392, 440, 523, 587, 659, 784]
];

const A = {
  ctx: null, master: null, on: true, nb: null, bell: 200,
  ready: false, bi: 1, lp: null, wbp: null, dg: null, scale: SCALES[1]
};

function aInit() {
  if (A.ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    A.ctx = new AC();
  } catch (e) {
    return;
  }
  A.master = A.ctx.createGain();
  A.master.gain.value = A.on ? 0.5 : 0;
  A.master.connect(A.ctx.destination);

  const len = Math.floor(A.ctx.sampleRate * 1.2);
  A.nb = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
  const d = A.nb.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

  A.lp = A.ctx.createBiquadFilter();
  A.lp.type = 'lowpass';
  A.lp.frequency.value = 520;
  A.dg = A.ctx.createGain();
  A.dg.gain.value = 0.085;
  A.lp.connect(A.dg);
  A.dg.connect(A.master);

  const roots = [65.4, 98, 130.8, 196];
  for (let i = 0; i < roots.length; i++) {
    const o = A.ctx.createOscillator();
    o.type = i > 1 ? 'sine' : 'triangle';
    o.frequency.value = roots[i];
    const g = A.ctx.createGain();
    g.gain.value = i > 1 ? 0.16 : 0.3;
    o.connect(g);
    g.connect(A.lp);
    o.start();
    const l = A.ctx.createOscillator();
    l.type = 'sine';
    l.frequency.value = 0.04 + i * 0.027;
    const lg = A.ctx.createGain();
    lg.gain.value = 1.2 + i;
    l.connect(lg);
    lg.connect(o.frequency);
    l.start();
  }

  const src = A.ctx.createBufferSource();
  src.buffer = A.nb;
  src.loop = true;
  A.wbp = A.ctx.createBiquadFilter();
  A.wbp.type = 'bandpass';
  A.wbp.frequency.value = 900;
  A.wbp.Q.value = 0.9;
  const wg = A.ctx.createGain();
  wg.gain.value = 0.04;
  src.connect(A.wbp);
  A.wbp.connect(wg);
  wg.connect(A.master);
  src.start();
  const wl = A.ctx.createOscillator();
  wl.type = 'sine';
  wl.frequency.value = 0.06;
  const wlg = A.ctx.createGain();
  wlg.gain.value = 420;
  wl.connect(wlg);
  wlg.connect(A.wbp.frequency);
  wl.start();

  A.ready = true;
  aSetBiome(A.bi);
}

function aSetBiome(bi) {
  A.bi = bi;
  A.scale = SCALES[clamp(bi, 0, 2)];
  if (!A.ready) return;
  const t = A.ctx.currentTime;
  const lp = [300, 520, 900][bi];
  const wind = [520, 900, 1500][bi];
  const vol = [0.10, 0.085, 0.062][bi];
  A.lp.frequency.cancelScheduledValues(t);
  A.lp.frequency.setTargetAtTime(lp, t, 1.4);
  A.wbp.frequency.cancelScheduledValues(t);
  A.wbp.frequency.setTargetAtTime(wind, t, 1.4);
  A.dg.gain.cancelScheduledValues(t);
  A.dg.gain.setTargetAtTime(vol, t, 1.4);
}

function aResume() {
  if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume();
}

function tone(f0, f1, dur, type, vol, delay) {
  if (!A.ctx || !A.on) return;
  const t = A.ctx.currentTime + (delay || 0);
  const o = A.ctx.createOscillator();
  const g = A.ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(Math.max(20, f0), t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g);
  g.connect(A.master);
  o.start(t);
  o.stop(t + dur + 0.03);
}

function nz(dur, vol, f0, f1, q) {
  if (!A.ctx || !A.on || !A.nb) return;
  const t = A.ctx.currentTime;
  const s = A.ctx.createBufferSource();
  s.buffer = A.nb;
  const bp = A.ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = q || 1.4;
  bp.frequency.setValueAtTime(f0, t);
  bp.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = A.ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
  s.connect(bp);
  bp.connect(g);
  g.connect(A.master);
  s.start(t);
  s.stop(t + dur + 0.02);
}

const SFX = {
  jump: function () { tone(320, 600, 0.13, 'triangle', 0.15); },
  djump: function () { tone(460, 820, 0.16, 'sine', 0.16); nz(0.16, 0.08, 1100, 2600); },
  dash: function () { nz(0.22, 0.17, 2400, 320, 0.9); tone(200, 110, 0.18, 'sine', 0.07); },
  slash: function () { nz(0.1, 0.15, 2800, 800, 1.9); tone(820, 340, 0.08, 'triangle', 0.06); },
  hit: function () { nz(0.1, 0.2, 1500, 280, 1.2); tone(220, 120, 0.1, 'square', 0.1); },
  kill: function () { nz(0.26, 0.19, 1000, 140, 0.8); tone(170, 70, 0.28, 'sine', 0.1); },
  hurt: function () { tone(360, 80, 0.34, 'sawtooth', 0.19); nz(0.24, 0.14, 760, 180); },
  spore: function () { tone(940, 1580, 0.09, 'sine', 0.12); },
  heal: function () { tone(560, 840, 0.16, 'sine', 0.15); tone(840, 1260, 0.22, 'sine', 0.11, 0.09); },
  door: function () { tone(180, 360, 0.18, 'sine', 0.11); nz(0.2, 0.06, 420, 1500); },
  fire: function () {
    const notes = [294, 370, 440, 587];
    for (let i = 0; i < notes.length; i++) tone(notes[i], notes[i], 0.55, 'sine', 0.1, i * 0.09);
  },
  burst: function () { tone(140, 980, 0.28, 'sawtooth', 0.16); nz(0.36, 0.2, 340, 3200, 0.7); },
  bounce: function () { tone(260, 760, 0.16, 'triangle', 0.15); },
  wall: function () { nz(0.08, 0.08, 1900, 950); },
  boss: function () { tone(96, 46, 1.1, 'sawtooth', 0.23); nz(1, 0.16, 240, 100, 0.6); },
  die: function () {
    const notes = [494, 392, 311, 208, 131];
    for (let i = 0; i < notes.length; i++) tone(notes[i], notes[i] * 0.7, 0.42, 'triangle', 0.15, i * 0.13);
  },
  win: function () {
    const notes = [294, 370, 440, 587, 740, 880];
    for (let i = 0; i < notes.length; i++) tone(notes[i], notes[i], 0.5, 'triangle', 0.13, i * 0.11);
  },
  ui: function () { tone(700, 940, 0.05, 'sine', 0.08); },
  lock: function () { tone(190, 130, 0.12, 'square', 0.09); },
  talk: function () { tone(420 + Math.random() * 180, 300, 0.05, 'triangle', 0.05); },
  page: function () { nz(0.14, 0.07, 1600, 600, 0.8); },
  chain: function (n) {
    const f = 440 * Math.pow(1.0595, Math.min(24, n * 3));
    tone(f, f * 1.5, 0.16, 'triangle', 0.13);
    tone(f * 2, f * 2, 0.1, 'sine', 0.05, 0.03);
  },
  stumpWind: function () { tone(150, 300, 0.42, 'sawtooth', 0.13); nz(0.4, 0.09, 300, 900, 0.8); },
  stumpSlam: function () { tone(120, 44, 0.5, 'sawtooth', 0.24); nz(0.44, 0.24, 700, 90, 0.7); },
  stumpStun: function () {
    const notes = [660, 520, 440, 392];
    for (let i = 0; i < notes.length; i++) tone(notes[i], notes[i] * 0.86, 0.2, 'triangle', 0.11, i * 0.08);
  },
  stumpRoar: function () { tone(84, 52, 0.8, 'sawtooth', 0.2); nz(0.7, 0.15, 260, 120, 0.6); },
  mini: function () {
    const notes = [196, 262, 311, 392];
    for (let i = 0; i < notes.length; i++) tone(notes[i], notes[i], 0.6, 'triangle', 0.14, i * 0.13);
    nz(0.7, 0.12, 200, 90, 0.5);
  },
  bell: function () {
    const f = pick(A.scale);
    tone(f, f, 1.8, 'sine', 0.05);
    tone(f * 2, f * 2, 1.2, 'sine', 0.018, 0.02);
  }
};

function vibe(ms) {
  if (save.cfg.vibe && navigator.vibrate) {
    try { navigator.vibrate(ms); } catch (e) {}
  }
}

/* ---------- сохранение ---------- */
const SKEY = 'shampignonus.save.v2';
const OLDKEY = 'sporecloak.save.v1';
const DEF = {
  v: 2, myc: 0, up: { hp: 0, dmg: 0, dash: 0, jump: 0, luck: 0 },
  depth: 1, wins: 0, runs: 0, best: 0, lore: [], met: {},
  cfg: { diff: 1, sound: 1, vibe: 1, touch: 1, shake: 1, qual: 1 }
};

function copy(o) {
  return JSON.parse(JSON.stringify(o));
}

function normalize(s) {
  const b = copy(DEF);
  if (!s || typeof s !== 'object') return b;
  b.myc = s.myc | 0;
  b.depth = Math.max(1, s.depth | 0 || 1);
  b.wins = s.wins | 0;
  b.runs = s.runs | 0;
  b.best = s.best | 0;
  if (s.up) {
    for (const k in b.up) b.up[k] = clamp(s.up[k] | 0, 0, 9);
  }
  if (Array.isArray(s.lore)) b.lore = s.lore.slice(0, 60);
  if (s.met && typeof s.met === 'object') b.met = s.met;
  if (s.quest && typeof s.quest === 'object') b.quest = s.quest;
  if (s.cfg) {
    for (const k in b.cfg) {
      if (s.cfg[k] !== undefined) b.cfg[k] = s.cfg[k];
    }
  }
  b.cfg.qual = clamp(+b.cfg.qual || 1, 0.6, 1.5);
  return b;
}

function load() {
  try {
    const raw = localStorage.getItem(SKEY);
    if (raw) return normalize(JSON.parse(raw));
    const old = localStorage.getItem(OLDKEY);
    if (old) {
      const m = normalize(JSON.parse(old));
      m.v = 2;
      localStorage.setItem(SKEY, JSON.stringify(m));
      return m;
    }
  } catch (e) {}
  return copy(DEF);
}

let save = load();

function persist() {
  try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) {}
}

const QUALS = [
  { n: 'ЭКОНОМ', v: 0.7 },
  { n: 'ОБЫЧНОЕ', v: 1 },
  { n: 'ВЫСОКОЕ', v: 1.4 }
];

const DIFF = [
  { n: 'РОСТОК', hp: 6, ehp: 0.8, cnt: 0.8, rev: true, myc: 0.7, d: '6 масок. Костёр возвращает тебя, но сжигает четверть спор.' },
  { n: 'ШЛЯПКА', hp: 5, ehp: 1, cnt: 1, rev: false, myc: 1, d: '5 масок. Смерть завершает забег. Половина спор становится мицелием.' },
  { n: 'ГНИЛЬ', hp: 4, ehp: 1.45, cnt: 1.35, rev: false, myc: 1.7, d: '4 маски, злые и многочисленные твари. Мицелия +70%.' }
];

const UPG = [
  { id: 'hp', n: 'ТОЛСТАЯ ШЛЯПКА', d: '+1 маска здоровья навсегда', max: 3, ic: 'cap', cost: function (l) { return 25 + l * 30; } },
  { id: 'dmg', n: 'ТОЧЕННЫЙ СЕРП', d: '+1 урон серпа навсегда', max: 2, ic: 'sickle', cost: function (l) { return 70 + l * 80; } },
  { id: 'dash', n: 'ТЕНЬ ПОДЛЕСКА', d: 'Паническое скольжение с первой комнаты', max: 1, ic: 'dash', cost: function () { return 60; } },
  { id: 'jump', n: 'ЛЁГКИЕ СПОРЫ', d: 'Гравитационный бунт с первой комнаты', max: 1, ic: 'wing', cost: function () { return 110; } },
  { id: 'luck', n: 'ЖАДНАЯ ГРИБНИЦА', d: '+25% собранных спор', max: 3, ic: 'spore', cost: function (l) { return 35 + l * 35; } }
];

/* ---------- ввод ---------- */
const BTN = { left: 0, right: 0, up: 0, down: 0, jump: 0, atk: 0, dash: 0, spec: 0 };
const PREV = {};
const EDGE = {};
for (const k in BTN) {
  PREV[k] = 0;
  EDGE[k] = 0;
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyK: 'jump', KeyZ: 'jump', KeyJ: 'atk', KeyX: 'atk',
  ShiftLeft: 'dash', ShiftRight: 'dash', KeyL: 'dash', KeyC: 'dash',
  KeyI: 'spec', KeyV: 'spec'
};

window.addEventListener('keydown', function (e) {
  if (e.repeat) {
    if (KEYMAP[e.code]) e.preventDefault();
    return;
  }
  aInit();
  aResume();
  const m = KEYMAP[e.code];
  if (m) {
    BTN[m] = 1;
    e.preventDefault();
  }
  if (e.code === 'Escape') {
    togglePause();
    e.preventDefault();
  }
  if (e.code === 'KeyM') {
    toggleMap();
    e.preventDefault();
  }
  if (e.code === 'Enter') {
    if (dialogue) advDialogue();
    else if (mode === 'title' || mode === 'dead') startRun();
  }
}, { passive: false });

window.addEventListener('keyup', function (e) {
  const m = KEYMAP[e.code];
  if (m) {
    BTN[m] = 0;
    e.preventDefault();
  }
}, { passive: false });

window.addEventListener('blur', function () {
  for (const k in BTN) BTN[k] = 0;
  stickRelease();
});

function readEdges() {
  for (const k in BTN) {
    EDGE[k] = BTN[k] && !PREV[k] ? 1 : 0;
    PREV[k] = BTN[k];
  }
}

/* ---------- плавающий джойстик ---------- */
const STK = {
  el: null, knob: null, zone: null, id: -1, cx: 0, cy: 0, r: 90, size: 180,
  restX: 0, restY: 0, on: false, fl: 0, ft: 0, fw: 0, fh: 0, lastW: 0, lastH: 0
};
const PADG = { sx: 0, sy: 0, sr: 90, ax: 0, ay: 0, ar: 90, ok: false };

function stickStyle() {
  if (document.getElementById('stickStyle')) return;
  const s = document.createElement('style');
  s.id = 'stickStyle';
  s.textContent = [
    '.ov,.tb,#dlg,#pad #stick,#pad #acts .ab,.panel{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
    '.ov{background:rgba(7,16,13,.82)!important;background-image:repeating-linear-gradient(45deg,rgba(121,242,180,.045) 0 2px,transparent 2px 5px),radial-gradient(120% 90% at 50% 0%,rgba(62,125,76,.20),rgba(7,16,13,.88) 70%)!important}',
    '.ov.clear{background:none!important;background-image:none!important}',
    '#ovTitle{background:none!important;background-image:linear-gradient(90deg,rgba(7,16,13,.86) 0%,rgba(7,16,13,.5) 46%,rgba(7,16,13,0) 78%)!important}',
    '.tb{background:linear-gradient(180deg,rgba(22,40,31,.94),rgba(11,22,18,.94))!important}',
    '#dlg{background:linear-gradient(160deg,rgba(22,40,31,.97),rgba(11,22,18,.97))!important}',
    '#pad #acts .ab{background:linear-gradient(180deg,rgba(20,36,28,.74),rgba(10,20,17,.74))!important}',
    '#pad #zone{position:absolute;left:0;top:0;width:54%;height:100%;pointer-events:auto;touch-action:none;z-index:1}',
    '#pad #stick{position:absolute;left:0;top:0;right:auto;bottom:auto;width:180px;height:180px;margin-left:-90px;margin-top:-90px;pointer-events:none;z-index:2;opacity:.4;border:2px solid rgba(182,224,140,.55);border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,rgba(95,168,92,.30),rgba(13,26,24,.58) 72%);box-shadow:0 0 0 1px rgba(9,20,17,.55),0 8px 22px rgba(0,0,0,.32);will-change:transform,opacity;transform:translate3d(0,0,0) scale(.9);transition:transform .26s cubic-bezier(.2,.85,.25,1),opacity .2s linear}',
    '#pad #stick.on{border-color:rgba(200,255,226,.85);background:radial-gradient(circle at 50% 38%,rgba(121,242,180,.34),rgba(13,26,24,.62) 72%);transition:opacity .16s linear}',
    '#pad #stick:before{content:"";position:absolute;inset:23%;border:2px dashed rgba(247,242,226,.22);border-radius:50%}',
    '#pad #stick.on:before{border-color:rgba(247,242,226,.36)}',
    '#pad #knob{width:38%;height:38%;border-radius:50%;border:2px solid var(--leaf);background:radial-gradient(circle at 34% 28%,rgba(200,255,226,.85),rgba(62,125,76,.5));box-shadow:0 0 16px rgba(121,242,180,.4),0 3px 9px rgba(0,0,0,.3);will-change:transform}',
    '#pad #acts{transition:opacity .2s linear;will-change:opacity}'
  ].join('');
  document.head.appendChild(s);
}

function stickPlace(x, y) {
  STK.cx = x;
  STK.cy = y;
  if (STK.el) {
    const sc = STK.on ? 1 : 0.9;
    STK.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc + ')';
  }
}

function stickLayout() {
  const f = $('frame');
  if (!f || !STK.el) return;
  const w = f.clientWidth || window.innerWidth;
  const h = f.clientHeight || window.innerHeight;
  if (w === STK.lastW && h === STK.lastH && STK.size > 0) return;
  STK.lastW = w;
  STK.lastH = h;
  const size = Math.round(clamp(Math.min(w, h) * 0.4725, 182, 294));
  STK.size = size;
  STK.r = size / 2;
  STK.el.style.width = size + 'px';
  STK.el.style.height = size + 'px';
  STK.el.style.marginLeft = (-size / 2) + 'px';
  STK.el.style.marginTop = (-size / 2) + 'px';
  const m = size / 2 + 6;
  STK.restX = clamp(w * 0.035 + size / 2, m, Math.max(m, w - m));
  STK.restY = clamp(h - h * 0.05 - size / 2, m, Math.max(m, h - m));
  if (STK.on) {
    stickPlace(clamp(STK.cx, m, Math.max(m, w - m)), clamp(STK.cy, m, Math.max(m, h - m)));
  } else {
    stickPlace(STK.restX, STK.restY);
  }
  PADG.ok = false;
}

function padGeomRefresh() {
  const f = $('frame');
  const a = $('acts');
  if (!f || !a) return;
  const fr = f.getBoundingClientRect();
  STK.fl = fr.left;
  STK.ft = fr.top;
  STK.fw = fr.width;
  STK.fh = fr.height;
  const ar = a.getBoundingClientRect();
  if (ar.width > 4) {
    PADG.ax = ar.left + ar.width / 2;
    PADG.ay = ar.top + ar.height / 2;
    PADG.ar = Math.max(28, Math.max(ar.width, ar.height) * 0.72);
    PADG.ok = true;
  }
}

function padGeom() {
  if (!PADG.ok) padGeomRefresh();
  PADG.sx = STK.fl + STK.cx;
  PADG.sy = STK.ft + STK.cy;
  PADG.sr = Math.max(28, STK.r * 1.02);
  return PADG;
}

function stickSet(dx, dy) {
  BTN.left = dx < -0.26 ? 1 : 0;
  BTN.right = dx > 0.26 ? 1 : 0;
  BTN.up = dy < -0.38 ? 1 : 0;
  BTN.down = dy > 0.38 ? 1 : 0;
  if (STK.knob) {
    const kx = (dx * STK.r * 0.56).toFixed(1);
    const ky = (dy * STK.r * 0.56).toFixed(1);
    STK.knob.style.transform = 'translate3d(' + kx + 'px,' + ky + 'px,0)';
  }
}

function stickRelease() {
  if (STK.id === -1 && !STK.on) return;
  STK.id = -1;
  STK.on = false;
  if (STK.el) STK.el.classList.remove('on');
  stickSet(0, 0);
  stickPlace(STK.restX, STK.restY);
}

function stickTrack(e) {
  let dx = (e.clientX - STK.fl - STK.cx) / STK.r;
  let dy = (e.clientY - STK.ft - STK.cy) / STK.r;
  let L = Math.sqrt(dx * dx + dy * dy);
  if (L > 1.16) {
    const m = STK.size / 2 + 6;
    const nx = clamp(e.clientX - STK.fl, m, Math.max(m, STK.fw - m));
    const ny = clamp(e.clientY - STK.ft, m, Math.max(m, STK.fh - m));
    stickPlace(lerp(STK.cx, nx, 0.4), lerp(STK.cy, ny, 0.4));
    dx = (e.clientX - STK.fl - STK.cx) / STK.r;
    dy = (e.clientY - STK.ft - STK.cy) / STK.r;
    L = Math.sqrt(dx * dx + dy * dy);
  }
  if (L > 1) {
    dx /= L;
    dy /= L;
  }
  stickSet(dx, dy);
}

function stickInit() {
  stickStyle();
  const pad = $('pad');
  if (!pad) return;
  STK.el = $('stick');
  STK.knob = $('knob');
  if (!STK.el || !STK.knob) return;
  let z = $('zone');
  if (!z) {
    z = document.createElement('div');
    z.id = 'zone';
    pad.insertBefore(z, STK.el);
  }
  STK.zone = z;

  z.addEventListener('pointerdown', function (e) {
    aInit();
    aResume();
    if (STK.id !== -1) return;
    STK.id = e.pointerId;
    try { z.setPointerCapture(e.pointerId); } catch (err) {}
    const fr = $('frame').getBoundingClientRect();
    STK.fl = fr.left;
    STK.ft = fr.top;
    STK.fw = fr.width;
    STK.fh = fr.height;
    const m = STK.size / 2 + 6;
    STK.on = true;
    STK.el.classList.add('on');
    stickPlace(clamp(e.clientX - fr.left, m, Math.max(m, fr.width - m)), clamp(e.clientY - fr.top, m, Math.max(m, fr.height - m)));
    stickTrack(e);
    PADG.ok = false;
    e.preventDefault();
  });

  z.addEventListener('pointermove', function (e) {
    if (e.pointerId === STK.id) {
      stickTrack(e);
      e.preventDefault();
    }
  });

  const up = function (e) {
    if (e.pointerId === STK.id || e.type === 'lostpointercapture') stickRelease();
  };
  z.addEventListener('pointerup', up);
  z.addEventListener('pointercancel', up);
  z.addEventListener('lostpointercapture', up);

  stickLayout();
  padGeomRefresh();
}

(function bindActions() {
  const map = { bJump: 'jump', bAtk: 'atk', bDash: 'dash', bSpec: 'spec' };
  const ids = Object.keys(map);
  for (let i = 0; i < ids.length; i++) {
    const bid = ids[i];
    const el = $(bid);
    if (!el) continue;
    const key = map[bid];
    el.addEventListener('pointerdown', function (e) {
      aInit();
      aResume();
      BTN[key] = 1;
      el.classList.add('on');
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });
    const rel = function (e) {
      BTN[key] = 0;
      el.classList.remove('on');
      if (e) e.preventDefault();
    };
    el.addEventListener('pointerup', rel);
    el.addEventListener('pointercancel', rel);
    el.addEventListener('lostpointercapture', function () {
      BTN[key] = 0;
      el.classList.remove('on');
    });
  }
})();
