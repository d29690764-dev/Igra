// www/js/prologue.js — холодное открытие «mr. Дрондариус»: глубокий чёрный экран,
// летящий песок складывается в потрескавшиеся каменные буквы «Mr. Drondarius»,
// затем ветер выдувает их и передаёт ход основной заставке (intro.js).
// Работает до всех игровых скриптов: закрывает мелькание меню и задержку запуска.
(function () {
  'use strict';
  if (window.__prologueLoaded) return;
  window.__prologueLoaded = true;
  window.__prologueAlive = true;

  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  var REDUCE = false;
  try { REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var SMALL = Math.min(window.innerWidth || 900, window.innerHeight || 600) < 700;
  var CAP = SMALL ? 4200 : 6800;
  var WORD = 'Mr. Drondarius';
  var T_BLACK = 0.7, T_FORM = 2.6, T_LOCK = 0.6, T_HOLD = 1.5, T_ERODE = 0.9;
  var T_LOCK_AT = T_BLACK + T_FORM, T_HOLD_AT = T_LOCK_AT + T_LOCK, T_ERODE_AT = T_HOLD_AT + T_HOLD, T_END_AT = T_ERODE_AT + T_ERODE;

  var S = {
    root: null, cv: null, g: null, W: 0, H: 0, dpr: 1,
    t0: 0, raf: 0, last: 0, pauseAt: 0, done: false, skipping: false,
    injected: false, introReady: false, fadeT0: 0, thudded: false, warmed: false,
    fs: 0, track: 0, total: 0, tx: 0, ty: 0, sx: 0, sy: 0, bw: 0, bh: 0, pad: 0, bs: 1,
    stone: null, cracks: null, targets: null, edges: null, n: 0,
    gx: null, gy: null, gvx: null, gvy: null, gact: null, gseed: null, gsz: null, gsh: null, gst: null, gpx: null, gpy: null,
    dust: [], shed: [], exit: [], lod: 1, frames: 0, acc: 0, veilGone: false, resizeT: 0, watchdog: 0
  };
  var A = { ctx: null, master: null, windGain: null, on: true, btn: null };

  var CSS = [
    '#plRoot{position:fixed;inset:0;background:#000;z-index:2147483646;overflow:hidden;touch-action:none;',
    '-webkit-user-select:none;user-select:none;transition:none}',
    '#plCv{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '.plBtn{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));z-index:2;appearance:none;',
    'background:rgba(18,14,10,.35);border:1px solid rgba(214,190,150,.30);color:#e8d9b8;',
    'font:700 10px/1 Comfortaa,Nunito,system-ui,sans-serif;letter-spacing:.22em;padding:10px 14px;',
    'border-radius:999px;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);',
    'transition:background .2s,border-color .2s,opacity .4s;min-height:38px}',
    '.plBtn:hover{background:rgba(214,190,150,.14);border-color:rgba(214,190,150,.55)}',
    '.plBtn:focus-visible{outline:1px dashed rgba(232,217,184,.7);outline-offset:3px}',
    '#plSnd{left:calc(12px + env(safe-area-inset-left,0px))}',
    '#plSkip{right:calc(12px + env(safe-area-inset-right,0px))}',
    '#plHint{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);',
    'color:rgba(214,190,150,.38);font:700 9px/1 Comfortaa,Nunito,system-ui,sans-serif;letter-spacing:.30em;',
    'pointer-events:none;opacity:0;transition:opacity .8s;white-space:nowrap}',
    '#plHint.on{opacity:1}',
    '@media (max-width:640px){.plBtn{padding:9px 11px;font-size:9px;letter-spacing:.16em}#plHint{font-size:8px;letter-spacing:.2em}}'
  ].join('');

  function el(t, id, cls, txt) { var e = document.createElement(t); if (id) e.id = id; if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  function buildDom() {
    var st = el('style', 'plStyle'); st.textContent = CSS; document.head.appendChild(st);
    var root = el('div', 'plRoot');
    var cv = el('canvas', 'plCv');
    var snd = el('button', 'plSnd', 'plBtn', '♪ ЗВУК ВКЛ'); snd.type = 'button'; snd.setAttribute('aria-pressed', 'true');
    var skip = el('button', 'plSkip', 'plBtn', 'ПРОПУСТИТЬ →'); skip.type = 'button';
    var hint = el('div', 'plHint', null, 'ТАП ИЛИ ЛЮБАЯ КЛАВИША — ПРОПУСТИТЬ');
    root.appendChild(cv); root.appendChild(snd); root.appendChild(skip); root.appendChild(hint);
    document.body.appendChild(root);
    S.root = root; S.cv = cv; S.g = cv.getContext('2d', { alpha: false }); A.btn = snd;
    snd.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    snd.addEventListener('click', function (e) { e.stopPropagation(); toggleSound(); });
    skip.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    skip.addEventListener('click', function (e) { e.stopPropagation(); skipAll(); });
    setTimeout(function () { hint.classList.add('on'); }, 1400);
  }

  function measureLayout() {
    var g = S.g, stack = 'Georgia,"Palatino Linotype","Times New Roman",serif';
    g.font = '700 100px ' + stack;
    var w100 = 0, i;
    for (i = 0; i < WORD.length; i++) w100 += g.measureText(WORD[i]).width;
    w100 += 0.06 * 100 * (WORD.length - 1);
    S.fs = Math.min(S.W * 0.86 / w100 * 100, S.H * 0.30, 190);
    S.track = S.fs * 0.06;
    g.font = '700 ' + S.fs + 'px ' + stack;
    S.total = 0;
    for (i = 0; i < WORD.length; i++) S.total += g.measureText(WORD[i]).width;
    S.total += S.track * (WORD.length - 1);
    S.tx = (S.W - S.total) / 2; S.ty = S.H * 0.52;
    S.pad = S.fs * 0.20; S.bw = Math.ceil(S.total + S.pad * 2); S.bh = Math.ceil(S.fs * 1.55 + S.pad * 2);
    S.sx = S.tx - S.pad; S.sy = S.ty - (S.pad + S.fs * 1.02);
    S.bs = Math.min(S.dpr, 1.5);
  }

  function drawWord(g, x, y, fs, track, fill) {
    var stack = 'Georgia,"Palatino Linotype","Times New Roman",serif';
    g.font = '700 ' + fs + 'px ' + stack; g.textBaseline = 'alphabetic'; g.fillStyle = fill;
    for (var i = 0; i < WORD.length; i++) { g.fillText(WORD[i], x, y); x += g.measureText(WORD[i]).width + track; }
  }

  function bake() {
    measureLayout();
    var bs = S.bs, mw = Math.max(2, Math.round(S.bw * bs)), mh = Math.max(2, Math.round(S.bh * bs));
    var by = (S.pad + S.fs * 1.02) * bs, fsB = S.fs * bs, trB = S.track * bs, x0 = S.pad * bs;
    var mask = document.createElement('canvas'); mask.width = mw; mask.height = mh;
    var mg = mask.getContext('2d');
    drawWord(mg, x0, by, fsB, trB, '#fff');
    var img = mg.getImageData(0, 0, mw, mh).data;
    var stride = Math.max(2, Math.round(2 * bs));
    var pts = [], edges = [], x, y, a;
    for (y = 0; y < mh; y += stride) for (x = 0; x < mw; x += stride) {
      a = img[(y * mw + x) * 4 + 3];
      if (a > 140) {
        pts.push(x / mw, y / mh);
        var e = false;
        if (x - stride < 0 || y - stride < 0 || x + stride >= mw || y + stride >= mh) e = true;
        else if (img[(y * mw + x - stride) * 4 + 3] < 60 || img[(y * mw + x + stride) * 4 + 3] < 60 ||
                 img[((y - stride) * mw + x) * 4 + 3] < 60 || img[((y + stride) * mw + x) * 4 + 3] < 60) e = true;
        if (e) edges.push(x / mw, y / mh);
      }
    }
    var count = pts.length / 2;
    if (count > CAP) {
      var keep = Math.ceil(count / CAP), p2 = [], e2 = [], k;
      for (k = 0; k < count; k += keep) p2.push(pts[k * 2], pts[k * 2 + 1]);
      for (k = 0; k < edges.length / 2; k += keep) e2.push(edges[k * 2], edges[k * 2 + 1]);
      pts = p2; edges = e2;
    }
    S.targets = new Float32Array(pts); S.edges = new Float32Array(edges); S.n = pts.length / 2;

    var stone = document.createElement('canvas'); stone.width = mw; stone.height = mh;
    var sg = stone.getContext('2d');
    sg.globalAlpha = 0.55; drawWord(sg, x0 - 2 * bs, by - 2.6 * bs, fsB, trB, '#fff4d6');
    sg.globalAlpha = 0.60; drawWord(sg, x0 + 2.4 * bs, by + 3.2 * bs, fsB, trB, '#0a0603');
    sg.globalAlpha = 1;
    var grad = document.createElement('canvas'); grad.width = mw; grad.height = mh;
    var gg = grad.getContext('2d');
    gg.drawImage(mask, 0, 0);
    gg.globalCompositeOperation = 'source-in';
    var vg = gg.createLinearGradient(0, by - fsB, 0, by + fsB * 0.3);
    vg.addColorStop(0, '#cdbca2'); vg.addColorStop(0.55, '#9b8b73'); vg.addColorStop(1, '#6a5c4a');
    gg.fillStyle = vg; gg.fillRect(0, 0, mw, mh);
    sg.drawImage(grad, 0, 0);
    sg.globalCompositeOperation = 'source-atop';
    var r = rng(917), i;
    for (i = 0; i < 1500; i++) {
      sg.fillStyle = r() > 0.5 ? 'rgba(255,244,214,.06)' : 'rgba(20,12,6,.07)';
      sg.fillRect(r() * mw, r() * mh, (1 + r() * 1.6) * bs, (1 + r() * 1.6) * bs);
    }
    for (i = 0; i < 3; i++) {
      sg.fillStyle = 'rgba(30,20,12,.05)';
      sg.fillRect(0, by - fsB + r() * fsB * 1.2, mw, fsB * 0.05);
    }
    sg.globalCompositeOperation = 'source-over';
    S.stone = stone;

    var cr = document.createElement('canvas'); cr.width = mw; cr.height = mh;
    var cg = cr.getContext('2d');
    var rc = rng(4242), paths = [], j;
    for (i = 0; i < 11; i++) {
      var ti = (rc() * S.n) | 0;
      var px = S.targets[ti * 2] * mw, py = S.targets[ti * 2 + 1] * mh;
      var ang = rc() * TAU, steps = 26 + (rc() * 40 | 0);
      var path = [[px, py]];
      for (j = 0; j < steps; j++) {
        ang += (rc() - 0.5) * 0.9;
        px += Math.cos(ang) * (2.5 + rc() * 4) * bs; py += Math.sin(ang) * (2.5 + rc() * 4) * bs;
        path.push([px, py]);
        if (rc() < 0.16) {
          var ba = ang + (rc() > 0.5 ? 1 : -1) * (0.6 + rc() * 0.7), bx = px, byy = py, bp = [[bx, byy]];
          for (var b = 0; b < steps * 0.45; b++) {
            ba += (rc() - 0.5) * 0.8;
            bx += Math.cos(ba) * (2 + rc() * 3) * bs; byy += Math.sin(ba) * (2 + rc() * 3) * bs;
            bp.push([bx, byy]);
          }
          paths.push(bp);
        }
      }
      paths.push(path);
    }
    function strokePaths(off, style, lw) {
      cg.strokeStyle = style; cg.lineWidth = lw * bs; cg.lineCap = 'round'; cg.lineJoin = 'round';
      for (var p = 0; p < paths.length; p++) {
        var pp = paths[p]; cg.beginPath(); cg.moveTo(pp[0][0] + off, pp[0][1] + off);
        for (var q = 1; q < pp.length; q++) cg.lineTo(pp[q][0] + off, pp[q][1] + off);
        cg.stroke();
      }
    }
    strokePaths(0.9 * bs, 'rgba(255,240,208,.16)', 0.8);
    strokePaths(0, 'rgba(22,15,10,.92)', 1.7);
    for (i = 0; i < 30 && edges.length; i++) {
      var ei = (rc() * (edges.length / 2)) | 0;
      var ex = edges[ei * 2] * mw, ey = edges[ei * 2 + 1] * mh, es = (2 + rc() * 3) * bs;
      cg.fillStyle = 'rgba(18,12,7,.55)';
      cg.beginPath(); cg.moveTo(ex, ey); cg.lineTo(ex + es, ey + es * 0.4); cg.lineTo(ex + es * 0.3, ey + es); cg.closePath(); cg.fill();
    }
    cg.globalCompositeOperation = 'destination-in';
    cg.drawImage(mask, 0, 0);
    cg.globalCompositeOperation = 'source-over';
    S.cracks = cr;
  }

  function initGrains() {
    if (REDUCE || !S.n) return;
    var n = S.n, r = rng(777), i;
    S.gx = new Float32Array(n); S.gy = new Float32Array(n); S.gvx = new Float32Array(n); S.gvy = new Float32Array(n);
    S.gact = new Float32Array(n); S.gseed = new Float32Array(n); S.gsz = new Float32Array(n); S.gsh = new Float32Array(n);
    S.gst = new Uint8Array(n); S.gpx = new Float32Array(n); S.gpy = new Float32Array(n);
    for (i = 0; i < n; i++) {
      var u = S.targets[i * 2], v = S.targets[i * 2 + 1], side = r();
      var X, Y;
      if (side < 0.7) { X = -30 - r() * S.W * 0.5; Y = S.H * (0.12 + r() * 0.76); }
      else if (side < 0.85) { X = r() * S.W; Y = -30 - r() * S.H * 0.3; }
      else { X = r() * S.W; Y = S.H + 30 + r() * S.H * 0.3; }
      S.gx[i] = X; S.gy[i] = Y; S.gpx[i] = X; S.gpy[i] = Y;
      S.gvx[i] = 120 + r() * 260; S.gvy[i] = (r() - 0.5) * 80;
      S.gact[i] = u * 0.85 + r() * 0.15;
      S.gseed[i] = r() * TAU; S.gsz[i] = 0.9 + r() * 1.5; S.gsh[i] = r();
    }
    S.dust = [];
    for (i = 0; i < (SMALL ? 120 : 200); i++) S.dust.push({ x: r() * S.W, y: r() * S.H, sp: 14 + r() * 40, sz: 0.6 + r(), al: 0.05 + r() * 0.11, ph: r() * TAU });
  }

  function sizeCanvas() {
    S.W = window.innerWidth || 900; S.H = window.innerHeight || 600;
    S.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    S.cv.width = Math.round(S.W * S.dpr); S.cv.height = Math.round(S.H * S.dpr);
    S.g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  }

  /* ---------- звук ---------- */
  function ensureAudio() {
    if (A.ctx || !A.on) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
      var ctx = new Ctx();
      var master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = 0.7;
      var wg = ctx.createGain(); wg.gain.value = 0;
      src.connect(bp); bp.connect(wg); wg.connect(master); src.start();
      A.ctx = ctx; A.master = master; A.windGain = wg; A.noise = buf;
    } catch (e) { A.ctx = null; }
  }
  function resumeAudio() { ensureAudio(); if (A.ctx && A.ctx.state === 'suspended') { try { A.ctx.resume(); } catch (e) {} } }
  function setWind(v) {
    if (!A.ctx || !A.windGain) return;
    try { var t = A.ctx.currentTime; A.windGain.gain.cancelScheduledValues(t); A.windGain.gain.setValueAtTime(A.windGain.gain.value, t); A.windGain.gain.linearRampToValueAtTime(A.on ? v : 0, t + 0.25); } catch (e) {}
  }
  function thud() {
    if (!A.ctx || !A.on) return;
    try {
      var t = A.ctx.currentTime;
      var o = A.ctx.createOscillator(), og = A.ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(82, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      og.gain.setValueAtTime(0.22, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(og); og.connect(A.master); o.start(t); o.stop(t + 0.35);
      var n = A.ctx.createBufferSource(); n.buffer = A.noise;
      var lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
      var ng = A.ctx.createGain(); ng.gain.setValueAtTime(0.16, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      n.connect(lp); lp.connect(ng); ng.connect(A.master); n.start(t); n.stop(t + 0.22);
    } catch (e) {}
  }
  function toggleSound() {
    A.on = !A.on;
    if (A.on) resumeAudio();
    if (A.master) { try { var t = A.ctx.currentTime; A.master.gain.cancelScheduledValues(t); A.master.gain.setValueAtTime(A.master.gain.value, t); A.master.gain.linearRampToValueAtTime(A.on ? 0.9 : 0, t + 0.08); } catch (e) {} }
    if (A.btn) { A.btn.textContent = A.on ? '♪ ЗВУК ВКЛ' : '♪ ЗВУК ВЫКЛ'; A.btn.setAttribute('aria-pressed', A.on ? 'true' : 'false'); }
  }

  /* ---------- кадр ---------- */
  function grainColor(sh, a) {
    var r = 205 + sh * 34 | 0, g = 178 + sh * 30 | 0, b = 138 + sh * 26 | 0;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function tick(now) {
    if (S.done) return;
    S.raf = requestAnimationFrame(tick);
    var dt = S.last ? Math.min(0.033, (now - S.last) / 1000) : 0.016;
    S.last = now;
    var t = (now - S.t0) / 1000;
    var g = S.g, W = S.W, H = S.H;

    S.frames++; S.acc += dt;
    if (S.frames >= 70) { var avg = S.acc / S.frames; S.lod = avg > 0.040 ? 3 : (avg > 0.028 ? 2 : 1); S.frames = 0; S.acc = 0; }

    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);

    if (!S.veilGone) { S.veilGone = true; var v = document.getElementById('bootVeil'); if (v && v.parentNode) v.parentNode.removeChild(v); }
    if (!S.warmed && t > 1.2) { S.warmed = true; try { if (window.fetch) fetch('js/intro.js', { cache: 'force-cache' }).catch(function () {}); } catch (e) {} }

    var i, d;
    if (!REDUCE) {
      for (i = 0; i < S.dust.length; i += (S.lod > 2 ? 2 : 1)) {
        d = S.dust[i]; d.x += d.sp * dt; if (d.x > W + 4) { d.x = -4; d.y = Math.random() * H; }
        g.fillStyle = 'rgba(214,190,150,' + (d.al * (0.6 + 0.4 * Math.sin(t * 0.8 + d.ph))) + ')';
        g.fillRect(d.x, d.y + Math.sin(t * 0.5 + d.ph) * 6, d.sz, d.sz);
      }
    }

    var stoneA = 0, crackA = 0, clipX = 0;

    if (REDUCE) {
      stoneA = smooth((t - 0.5) / 0.8); crackA = stoneA;
      if (t > 2.6) beginHandoff(now);
    } else if (t < T_BLACK) {
      setWind(0.03);
    } else if (t < T_LOCK_AT) {
      var p = (t - T_BLACK) / T_FORM, front = smooth(p);
      setWind(0.05 + 0.10 * Math.sin(p * Math.PI));
      var k = 26, c = 9.4, turb, ax, ay, dx, dy, dist, txp, typ;
      for (i = 0; i < S.n; i++) {
        txp = S.sx + S.targets[i * 2] * S.bw; typ = S.sy + S.targets[i * 2 + 1] * S.bh;
        if (S.gst[i]) {
          g.fillStyle = grainColor(S.gsh[i], 0.95);
          g.fillRect(txp, typ, S.gsz[i], S.gsz[i]);
          continue;
        }
        if (front < S.gact[i]) continue;
        if (i % S.lod !== 0 && S.lod > 1) { }
        dx = txp - S.gx[i]; dy = typ - S.gy[i]; dist = Math.sqrt(dx * dx + dy * dy) || 1;
        turb = 55 * Math.min(1, dist / 140) * (1 - p * 0.5);
        ax = dx * k - S.gvx[i] * c + Math.sin(S.gy[i] * 0.012 + t * 2.3 + S.gseed[i]) * turb;
        ay = dy * k - S.gvy[i] * c + Math.cos(S.gx[i] * 0.010 - t * 1.9 + S.gseed[i]) * turb * 0.8;
        S.gvx[i] += ax * dt; S.gvy[i] += ay * dt;
        var sp = Math.sqrt(S.gvx[i] * S.gvx[i] + S.gvy[i] * S.gvy[i]);
        if (sp > 1000) { S.gvx[i] *= 1000 / sp; S.gvy[i] *= 1000 / sp; }
        S.gpx[i] = S.gx[i]; S.gpy[i] = S.gy[i];
        S.gx[i] += S.gvx[i] * dt; S.gy[i] += S.gvy[i] * dt;
        if (dist < 1.4 && sp < 9) { S.gst[i] = 1; continue; }
        if (i % S.lod === 0) {
          if (S.lod === 1) {
            g.strokeStyle = grainColor(S.gsh[i], 0.35); g.lineWidth = S.gsz[i] * 0.8;
            g.beginPath(); g.moveTo(S.gpx[i], S.gpy[i]); g.lineTo(S.gx[i], S.gy[i]); g.stroke();
          }
          g.fillStyle = grainColor(S.gsh[i], 0.9);
          g.fillRect(S.gx[i], S.gy[i], S.gsz[i] + 0.6, S.gsz[i] + 0.6);
        }
      }
    } else if (t < T_HOLD_AT) {
      var l = smooth((t - T_LOCK_AT) / T_LOCK);
      stoneA = l; crackA = smooth((t - T_LOCK_AT - 0.15) / 0.5);
      if (!S.thudded) { S.thudded = true; thud(); }
      setWind(lerp(0.12, 0.05, l));
      if (l < 1) {
        for (i = 0; i < S.n; i++) {
          if (S.gst[i]) {
            g.fillStyle = grainColor(S.gsh[i], 0.95 * (1 - l));
            g.fillRect(S.sx + S.targets[i * 2] * S.bw, S.sy + S.targets[i * 2 + 1] * S.bh, S.gsz[i], S.gsz[i]);
          }
        }
      }
    } else if (t < T_ERODE_AT) {
      stoneA = 1; crackA = 1; setWind(0.05);
      var hp = smooth((t - T_HOLD_AT) / T_HOLD);
      g.globalCompositeOperation = 'lighter';
      var cx = S.tx + S.total * (0.15 + 0.7 * hp), cy = S.ty - S.fs * 0.4;
      var glow = g.createRadialGradient(cx, cy, 0, cx, cy, S.fs * 2.6);
      glow.addColorStop(0, 'rgba(255,220,160,.06)'); glow.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = glow; g.fillRect(cx - S.fs * 2.6, cy - S.fs * 2.6, S.fs * 5.2, S.fs * 5.2);
      g.globalCompositeOperation = 'source-over';
      if (Math.random() < dt * 6 && S.edges.length) {
        var ei = (Math.random() * (S.edges.length / 2)) | 0;
        S.shed.push({ x: S.sx + S.edges[ei * 2] * S.bw, y: S.sy + S.edges[ei * 2 + 1] * S.bh, vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 50, life: 0.9, max: 0.9, sh: Math.random() });
      }
      var sub = smooth((t - T_HOLD_AT - 0.7) / 0.7) * 0.55;
      if (sub > 0.01) drawSpaced(g, 'ДОЛГИЙ ПУТЬ ДОМОЙ', W / 2, S.ty + S.fs * 0.46, Math.max(10, S.fs * 0.13), 'rgba(214,190,150,' + sub + ')');
    } else {
      var e = smooth((t - T_ERODE_AT) / T_ERODE);
      clipX = e; stoneA = 1; crackA = 1; setWind(0.05 + 0.13 * e);
      if (e < 1) {
        var spawn = Math.min(20, Math.round(240 * dt));
        for (i = 0; i < spawn; i++) {
          var ti = (Math.random() * S.n) | 0, u = S.targets[ti * 2];
          if (Math.abs(u - e) < 0.04) S.exit.push({ x: S.sx + u * S.bw, y: S.sy + S.targets[ti * 2 + 1] * S.bh, vx: 420 + Math.random() * 520, vy: (Math.random() - 0.5) * 120, life: 0.5 + Math.random() * 0.3, max: 0.8, sh: Math.random() });
        }
      }
      if (t > T_ERODE_AT + 0.35) beginHandoff(now);
    }

    if (stoneA > 0.005 && S.stone) {
      g.save();
      if (clipX > 0) { g.beginPath(); g.rect(S.sx + clipX * S.bw, S.sy - 4, S.bw * (1 - clipX) + 6, S.bh + 8); g.clip(); }
      g.globalAlpha = stoneA; g.drawImage(S.stone, S.sx, S.sy, S.bw, S.bh);
      if (S.cracks) { g.globalAlpha = crackA; g.drawImage(S.cracks, S.sx, S.sy, S.bw, S.bh); }
      g.restore(); g.globalAlpha = 1;
    }

    stepList(S.shed, dt, 160);
    stepList(S.exit, dt, 40);

    if (S.introReady && S.fadeT0 && now >= S.fadeT0) {
      var f = clamp((now - S.fadeT0) / 450, 0, 1);
      S.root.style.opacity = String(1 - smooth(f));
      if (f >= 1) { cleanup(false); return; }
    }
  }

  function stepList(list, dt, grav) {
    var g = S.g;
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      p.life -= dt; if (p.life <= 0) { list.splice(i, 1); continue; }
      p.vy += grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      var a = clamp(p.life / p.max, 0, 1);
      g.strokeStyle = grainColor(p.sh, a * 0.4); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(p.x - p.vx * 0.016, p.y - p.vy * 0.016); g.lineTo(p.x, p.y); g.stroke();
      g.fillStyle = grainColor(p.sh, a * 0.9); g.fillRect(p.x, p.y, 1.6, 1.6);
    }
  }

  function drawSpaced(g, txt, cx, y, fs, fill) {
    g.font = '700 ' + fs + 'px Comfortaa,Nunito,"Trebuchet MS",sans-serif';
    g.textBaseline = 'alphabetic'; g.fillStyle = fill;
    var tr = fs * 0.42, w = 0, i;
    for (i = 0; i < txt.length; i++) w += g.measureText(txt[i]).width;
    w += tr * (txt.length - 1);
    var x = cx - w / 2;
    for (i = 0; i < txt.length; i++) { g.fillText(txt[i], x, y); x += g.measureText(txt[i]).width + tr; }
  }

  /* ---------- передача и пропуск ---------- */
  function injectIntro(onReady) {
    if (S.injected) { if (S.introReady && onReady) onReady(); return; }
    S.injected = true;
    var s = document.createElement('script');
    s.src = 'js/intro.js';
    s.onload = function () { S.introReady = true; if (onReady) onReady(); };
    s.onerror = function () { window.__shampIntroDone = true; cleanup(true); };
    document.body.appendChild(s);
  }
  function beginHandoff(now) {
    if (S.fadeT0 || S.skipping) return;
    injectIntro(function () { requestAnimationFrame(function () { requestAnimationFrame(function () { if (!S.done && !S.fadeT0) S.fadeT0 = performance.now(); }); }); });
    if (S.introReady) S.fadeT0 = now + 60;
  }
  function skipAll() {
    if (S.skipping || S.done) return;
    S.skipping = true; resumeAudio(); setWind(0);
    injectIntro(function () {
      try { if (window.ShampIntro && window.ShampIntro.skip) window.ShampIntro.skip(); else window.__shampIntroDone = true; } catch (e) { window.__shampIntroDone = true; }
      requestAnimationFrame(function () { requestAnimationFrame(function () { cleanup(false); }); });
    });
    S.root.style.transition = 'opacity .25s'; S.root.style.opacity = '0.25';
    setTimeout(function () { if (!S.done && !S.introReady) { window.__shampIntroDone = true; cleanup(true); } }, 4000);
  }

  function cleanup(failed) {
    if (S.done) return;
    S.done = true; window.__prologueAlive = false; window.__prologueDone = true;
    if (S.raf) cancelAnimationFrame(S.raf);
    clearTimeout(S.resizeT); clearTimeout(S.watchdog);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pointerdown', onGesture);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('resize', onResize);
    if (A.ctx) { try { var t = A.ctx.currentTime; A.master.gain.linearRampToValueAtTime(0, t + 0.12); } catch (e) {} setTimeout(function () { try { A.ctx.close(); } catch (e) {} }, 200); }
    var v = document.getElementById('bootVeil'); if (v && v.parentNode) v.parentNode.removeChild(v);
    if (S.root && S.root.parentNode) S.root.parentNode.removeChild(S.root);
    if (failed) window.__shampIntroDone = true;
    S.gx = S.gy = S.gvx = S.gvy = S.targets = S.edges = S.stone = S.cracks = null;
    S.dust = []; S.shed = []; S.exit = [];
  }

  function onKey(e) { if (e.key === 'Tab') return; resumeAudio(); skipAll(); }
  function onGesture() { resumeAudio(); }
  function onVis() {
    if (document.hidden) { S.pauseAt = performance.now(); if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; if (A.ctx) { try { A.ctx.suspend(); } catch (e) {} } }
    else { if (S.pauseAt) { S.t0 += performance.now() - S.pauseAt; S.pauseAt = 0; } S.last = 0; if (!S.done && !S.raf) S.raf = requestAnimationFrame(tick); if (A.ctx && A.on) { try { A.ctx.resume(); } catch (e) {} } }
  }
  function onResize() {
    clearTimeout(S.resizeT);
    S.resizeT = setTimeout(function () { if (S.done) return; sizeCanvas(); bake(); }, 150);
  }

  function mount() {
    buildDom();
    sizeCanvas(); bake(); initGrains();
    S.t0 = performance.now(); S.last = 0;
    S.root.addEventListener('pointerdown', function () { resumeAudio(); skipAll(); });
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onGesture);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('resize', onResize);
    S.watchdog = setTimeout(function () { if (!S.done) { window.__shampIntroDone = true; cleanup(true); } }, 20000);
    ensureAudio();
    S.raf = requestAnimationFrame(tick);
    window.Prologue = { skip: skipAll };
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
