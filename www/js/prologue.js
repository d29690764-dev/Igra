// www/js/prologue.js — холодное открытие «mr. Drondarius»: чёрный экран, летящий песок,
// потрескавшиеся каменные буквы, выдувание ветром, передача основной заставке.
// Неблокирующий оверлей: любой сбой или таймаут немедленно снимает чёрный экран и запускает игру.
(function () {
  'use strict';
  if (window.__prologueLoaded) return;
  window.__prologueLoaded = true;

  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  var WORD = 'Mr. Drondarius';
  var SUB = 'ДОЛГИЙ ПУТЬ ДОМОЙ';
  var T_BLACK = 0.60, T_FORM = 2.60, T_LOCK = 0.60, T_HOLD = 1.40, T_ERODE = 0.90;
  var T_FORM_END = T_BLACK + T_FORM;
  var T_LOCK_END = T_FORM_END + T_LOCK;
  var T_HOLD_END = T_LOCK_END + T_HOLD;
  var T_END = T_HOLD_END + T_ERODE;
  var HARD_MS = 9000;

  var REDUCE = false, SMALL = false, CAP = 5200;
  try { REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  try { SMALL = Math.min(window.innerWidth || 900, window.innerHeight || 600) < 700; } catch (e) {}
  if (SMALL) CAP = 3000;

  var S = {
    root: null, cv: null, g: null, W: 0, H: 0, dpr: 1, bs: 1,
    t0: 0, last: 0, raf: 0, hard: 0, resizeT: 0,
    done: false, skipping: false, handoff: false, painted: false, thudded: false, warmed: false,
    fs: 0, track: 0, total: 0, tx: 0, ty: 0, sx: 0, sy: 0, bw: 0, bh: 0, pad: 0,
    stone: null, cracks: null, targets: null, edges: null, n: 0,
    gx: null, gy: null, gvx: null, gvy: null, gact: null, gseed: null, gsz: null, gsh: null, gst: null,
    dust: [], shed: [], exit: [], lod: 1, frames: 0, acc: 0
  };
  var A = { ctx: null, master: null, wind: null, noise: null, on: true, btn: null };

  var CSS = [
    '#plRoot{position:fixed;inset:0;background:#000;z-index:2147483646;overflow:hidden;touch-action:none;',
    '-webkit-user-select:none;user-select:none}',
    '#plCv{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '.plBtn{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));z-index:2;appearance:none;',
    'background:rgba(24,18,12,.42);border:1px solid rgba(214,190,150,.32);color:#e8d9b8;',
    'font:700 10px/1 Comfortaa,Nunito,system-ui,sans-serif;letter-spacing:.22em;padding:11px 15px;',
    'border-radius:999px;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);',
    'transition:background .2s,border-color .2s;min-height:40px}',
    '.plBtn:hover{background:rgba(214,190,150,.16);border-color:rgba(255,179,71,.6)}',
    '.plBtn:active{transform:scale(.97)}',
    '.plBtn:focus-visible{outline:1px dashed rgba(255,179,71,.8);outline-offset:3px}',
    '#plSnd{left:calc(12px + env(safe-area-inset-left,0px))}',
    '#plSkip{right:calc(12px + env(safe-area-inset-right,0px))}',
    '#plHint{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);',
    'color:rgba(214,190,150,.40);font:700 9px/1 Comfortaa,Nunito,system-ui,sans-serif;letter-spacing:.30em;',
    'pointer-events:none;opacity:0;transition:opacity .8s;white-space:nowrap}',
    '#plHint.on{opacity:1}',
    '@media (max-width:640px){.plBtn{padding:10px 12px;font-size:9px;letter-spacing:.16em}',
    '#plHint{font-size:8px;letter-spacing:.2em}}'
  ].join('');

  function el(tag, id, cls, txt) {
    var e = document.createElement(tag);
    if (id) e.id = id; if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function killVeil() {
    var v = document.getElementById('bootVeil');
    if (v && v.parentNode) v.parentNode.removeChild(v);
  }
  function bootIntro() {
    try { if (typeof window.__bootIntro === 'function') window.__bootIntro(); } catch (e) {}
  }

  function buildDom() {
    if (!document.getElementById('plStyle')) {
      var st = el('style', 'plStyle'); st.textContent = CSS; document.head.appendChild(st);
    }
    var root = el('div', 'plRoot');
    var cv = el('canvas', 'plCv');
    var snd = el('button', 'plSnd', 'plBtn', '♪ ЗВУК ВКЛ'); snd.type = 'button'; snd.setAttribute('aria-pressed', 'true');
    var skip = el('button', 'plSkip', 'plBtn', 'ПРОПУСТИТЬ →'); skip.type = 'button';
    var hint = el('div', 'plHint', null, 'ТАП ИЛИ ЛЮБАЯ КЛАВИША — ПРОПУСТИТЬ');
    root.appendChild(cv); root.appendChild(snd); root.appendChild(skip); root.appendChild(hint);
    document.body.appendChild(root);
    S.root = root; S.cv = cv; S.g = cv.getContext('2d', { alpha: false }); A.btn = snd;
    if (!S.g) throw new Error('no 2d context');
    snd.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    snd.addEventListener('click', function (e) { e.stopPropagation(); toggleSound(); });
    skip.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    skip.addEventListener('click', function (e) { e.stopPropagation(); skipAll(); });
    root.addEventListener('pointerdown', function () { resumeAudio(); skipAll(); });
    setTimeout(function () { if (!S.done && hint.parentNode) hint.classList.add('on'); }, 1200);
  }

  function sizeCanvas() {
    S.W = Math.max(320, window.innerWidth || 900);
    S.H = Math.max(240, window.innerHeight || 600);
    S.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    S.cv.width = Math.round(S.W * S.dpr);
    S.cv.height = Math.round(S.H * S.dpr);
    S.g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  }

  function drawWord(g, x, y, fs, track, fill) {
    g.font = '700 ' + fs + 'px Georgia,"Palatino Linotype","Times New Roman",serif';
    g.textBaseline = 'alphabetic'; g.fillStyle = fill;
    for (var i = 0; i < WORD.length; i++) { g.fillText(WORD[i], x, y); x += g.measureText(WORD[i]).width + track; }
  }

  function bake() {
    var g = S.g, i;
    g.font = '700 100px Georgia,"Palatino Linotype","Times New Roman",serif';
    var w100 = 0;
    for (i = 0; i < WORD.length; i++) w100 += g.measureText(WORD[i]).width;
    w100 += 6 * (WORD.length - 1);
    if (!(w100 > 0)) w100 = 700;
    S.fs = Math.max(18, Math.min(S.W * 0.86 / w100 * 100, S.H * 0.30, 190));
    S.track = S.fs * 0.06;
    g.font = '700 ' + S.fs + 'px Georgia,"Palatino Linotype","Times New Roman",serif';
    S.total = 0;
    for (i = 0; i < WORD.length; i++) S.total += g.measureText(WORD[i]).width;
    S.total += S.track * (WORD.length - 1);
    S.tx = (S.W - S.total) / 2;
    S.ty = S.H * 0.52;
    S.pad = S.fs * 0.20;
    S.bw = Math.ceil(S.total + S.pad * 2);
    S.bh = Math.ceil(S.fs * 1.55 + S.pad * 2);
    S.sx = S.tx - S.pad;
    S.sy = S.ty - (S.pad + S.fs * 1.02);
    S.bs = Math.min(S.dpr, 1.5);

    var bs = S.bs;
    var mw = Math.max(4, Math.round(S.bw * bs)), mh = Math.max(4, Math.round(S.bh * bs));
    var by = (S.pad + S.fs * 1.02) * bs, fsB = S.fs * bs, trB = S.track * bs, x0 = S.pad * bs;

    var mask = document.createElement('canvas'); mask.width = mw; mask.height = mh;
    var mg = mask.getContext('2d');
    drawWord(mg, x0, by, fsB, trB, '#ffffff');
    var img = mg.getImageData(0, 0, mw, mh).data;

    var stride = Math.max(2, Math.round(2 * bs)), pts = [], edges = [], x, y, a;
    for (y = 0; y < mh; y += stride) {
      for (x = 0; x < mw; x += stride) {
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
    }
    var count = pts.length / 2;
    if (count > CAP) {
      var keep = Math.ceil(count / CAP), p2 = [], e2 = [], k;
      for (k = 0; k < count; k += keep) p2.push(pts[k * 2], pts[k * 2 + 1]);
      for (k = 0; k < edges.length / 2; k += keep) e2.push(edges[k * 2], edges[k * 2 + 1]);
      pts = p2; edges = e2;
    }
    S.targets = new Float32Array(pts);
    S.edges = new Float32Array(edges);
    S.n = pts.length / 2;

    var stone = document.createElement('canvas'); stone.width = mw; stone.height = mh;
    var sg = stone.getContext('2d');
    sg.globalAlpha = 0.50; drawWord(sg, x0 - 2 * bs, by - 2.6 * bs, fsB, trB, '#fff4d6');
    sg.globalAlpha = 0.60; drawWord(sg, x0 + 2.4 * bs, by + 3.2 * bs, fsB, trB, '#0a0603');
    sg.globalAlpha = 1;
    var grad = document.createElement('canvas'); grad.width = mw; grad.height = mh;
    var gg = grad.getContext('2d');
    gg.drawImage(mask, 0, 0);
    gg.globalCompositeOperation = 'source-in';
    var vg = gg.createLinearGradient(0, by - fsB, 0, by + fsB * 0.3);
    vg.addColorStop(0, '#d6c5aa'); vg.addColorStop(0.5, '#9b8b73'); vg.addColorStop(1, '#635545');
    gg.fillStyle = vg; gg.fillRect(0, 0, mw, mh);
    sg.drawImage(grad, 0, 0);
    sg.globalCompositeOperation = 'source-atop';
    var r = rng(917);
    for (i = 0; i < 1400; i++) {
      sg.fillStyle = r() > 0.5 ? 'rgba(255,244,214,.06)' : 'rgba(20,12,6,.08)';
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
    if (S.n > 0) {
      var rc = rng(4242), paths = [], j, b;
      for (i = 0; i < 11; i++) {
        var ti = (rc() * S.n) | 0;
        var px = S.targets[ti * 2] * mw, py = S.targets[ti * 2 + 1] * mh;
        var ang = rc() * TAU, steps = 26 + ((rc() * 40) | 0), path = [[px, py]];
        for (j = 0; j < steps; j++) {
          ang += (rc() - 0.5) * 0.9;
          px += Math.cos(ang) * (2.5 + rc() * 4) * bs;
          py += Math.sin(ang) * (2.5 + rc() * 4) * bs;
          path.push([px, py]);
          if (rc() < 0.16) {
            var ba = ang + (rc() > 0.5 ? 1 : -1) * (0.6 + rc() * 0.7);
            var bx = px, byy = py, bp = [[bx, byy]];
            for (b = 0; b < steps * 0.45; b++) {
              ba += (rc() - 0.5) * 0.8;
              bx += Math.cos(ba) * (2 + rc() * 3) * bs;
              byy += Math.sin(ba) * (2 + rc() * 3) * bs;
              bp.push([bx, byy]);
            }
            paths.push(bp);
          }
        }
        paths.push(path);
      }
      var strokePaths = function (off, style, lw) {
        cg.strokeStyle = style; cg.lineWidth = lw * bs; cg.lineCap = 'round'; cg.lineJoin = 'round';
        for (var p = 0; p < paths.length; p++) {
          var pp = paths[p];
          cg.beginPath(); cg.moveTo(pp[0][0] + off, pp[0][1] + off);
          for (var q = 1; q < pp.length; q++) cg.lineTo(pp[q][0] + off, pp[q][1] + off);
          cg.stroke();
        }
      };
      strokePaths(0.9 * bs, 'rgba(255,240,208,.16)', 0.8);
      strokePaths(0, 'rgba(22,15,10,.92)', 1.7);
      for (i = 0; i < 30 && edges.length > 1; i++) {
        var ei = (rc() * (edges.length / 2)) | 0;
        var ex = edges[ei * 2] * mw, ey = edges[ei * 2 + 1] * mh, es = (2 + rc() * 3) * bs;
        cg.fillStyle = 'rgba(18,12,7,.55)';
        cg.beginPath(); cg.moveTo(ex, ey); cg.lineTo(ex + es, ey + es * 0.4); cg.lineTo(ex + es * 0.3, ey + es);
        cg.closePath(); cg.fill();
      }
      cg.globalCompositeOperation = 'destination-in';
      cg.drawImage(mask, 0, 0);
      cg.globalCompositeOperation = 'source-over';
    }
    S.cracks = cr;
  }

  function initGrains() {
    var n = S.n;
    if (REDUCE || n === 0) return;
    var r = rng(777), i;
    S.gx = new Float32Array(n); S.gy = new Float32Array(n);
    S.gvx = new Float32Array(n); S.gvy = new Float32Array(n);
    S.gact = new Float32Array(n); S.gseed = new Float32Array(n);
    S.gsz = new Float32Array(n); S.gsh = new Float32Array(n);
    S.gst = new Uint8Array(n);
    for (i = 0; i < n; i++) {
      var u = S.targets[i * 2], side = r(), X, Y;
      if (side < 0.70) { X = -30 - r() * S.W * 0.5; Y = S.H * (0.12 + r() * 0.76); }
      else if (side < 0.85) { X = r() * S.W; Y = -30 - r() * S.H * 0.3; }
      else { X = r() * S.W; Y = S.H + 30 + r() * S.H * 0.3; }
      S.gx[i] = X; S.gy[i] = Y;
      S.gvx[i] = 120 + r() * 260; S.gvy[i] = (r() - 0.5) * 80;
      S.gact[i] = u * 0.85 + r() * 0.15;
      S.gseed[i] = r() * TAU; S.gsz[i] = 0.9 + r() * 1.5; S.gsh[i] = r();
    }
    S.dust = [];
    for (i = 0; i < (SMALL ? 110 : 190); i++) {
      S.dust.push({ x: r() * S.W, y: r() * S.H, sp: 14 + r() * 40, sz: 0.6 + r(), al: 0.05 + r() * 0.11, ph: r() * TAU });
    }
  }

  function ensureAudio() {
    if (A.ctx || !A.on) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination);
      var len = Math.floor(ctx.sampleRate * 2);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 470; bp.Q.value = 0.7;
      var wg = ctx.createGain(); wg.gain.value = 0;
      src.connect(bp); bp.connect(wg); wg.connect(master); src.start();
      A.ctx = ctx; A.master = master; A.wind = wg; A.noise = buf;
    } catch (e) { A.ctx = null; }
  }
  function resumeAudio() {
    ensureAudio();
    if (A.ctx && A.ctx.state === 'suspended') { try { A.ctx.resume(); } catch (e) {} }
  }
  function setWind(v) {
    if (!A.ctx || !A.wind) return;
    try {
      var t = A.ctx.currentTime;
      A.wind.gain.cancelScheduledValues(t);
      A.wind.gain.setValueAtTime(A.wind.gain.value, t);
      A.wind.gain.linearRampToValueAtTime(A.on ? v : 0, t + 0.25);
    } catch (e) {}
  }
  function thud() {
    if (!A.ctx || !A.on) return;
    try {
      var t = A.ctx.currentTime;
      var o = A.ctx.createOscillator(), og = A.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(84, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      og.gain.setValueAtTime(0.22, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      o.connect(og); og.connect(A.master); o.start(t); o.stop(t + 0.36);
      var ns = A.ctx.createBufferSource(); ns.buffer = A.noise;
      var lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
      var ng = A.ctx.createGain();
      ng.gain.setValueAtTime(0.16, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      ns.connect(lp); lp.connect(ng); ng.connect(A.master); ns.start(t); ns.stop(t + 0.22);
    } catch (e) {}
  }
  function toggleSound() {
    A.on = !A.on;
    if (A.on) resumeAudio();
    if (A.master) {
      try {
        var t = A.ctx.currentTime;
        A.master.gain.cancelScheduledValues(t);
        A.master.gain.setValueAtTime(A.master.gain.value, t);
        A.master.gain.linearRampToValueAtTime(A.on ? 0.85 : 0, t + 0.08);
      } catch (e) {}
    }
    if (A.btn) {
      A.btn.textContent = A.on ? '♪ ЗВУК ВКЛ' : '♪ ЗВУК ВЫКЛ';
      A.btn.setAttribute('aria-pressed', A.on ? 'true' : 'false');
    }
  }
  function closeAudio() {
    if (!A.ctx) return;
    var ctx = A.ctx;
    try {
      var t = ctx.currentTime;
      A.master.gain.cancelScheduledValues(t);
      A.master.gain.setValueAtTime(A.master.gain.value, t);
      A.master.gain.linearRampToValueAtTime(0, t + 0.12);
    } catch (e) {}
    setTimeout(function () { try { ctx.close(); } catch (e) {} }, 220);
    A.ctx = null; A.master = null; A.wind = null; A.noise = null;
  }

  function grainFill(sh, a) {
    return 'rgba(' + ((205 + sh * 34) | 0) + ',' + ((178 + sh * 30) | 0) + ',' + ((138 + sh * 26) | 0) + ',' + a + ')';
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
  function stepList(list, dt, grav) {
    var g = S.g;
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      p.life -= dt;
      if (p.life <= 0) { list.splice(i, 1); continue; }
      p.vy += grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      var a = clamp(p.life / p.max, 0, 1);
      g.strokeStyle = grainFill(p.sh, a * 0.4); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(p.x - p.vx * 0.016, p.y - p.vy * 0.016); g.lineTo(p.x, p.y); g.stroke();
      g.fillStyle = grainFill(p.sh, a * 0.9); g.fillRect(p.x, p.y, 1.6, 1.6);
    }
  }

  function frame(now) {
    var dt = S.last ? Math.min(0.033, (now - S.last) / 1000) : 0.016;
    S.last = now;
    var t = (now - S.t0) / 1000;
    var g = S.g, W = S.W, H = S.H, i;

    if (!S.painted) { S.painted = true; window.__prologuePainted = true; killVeil(); }

    S.frames++; S.acc += dt;
    if (S.frames >= 70) {
      var avg = S.acc / S.frames;
      S.lod = avg > 0.040 ? 3 : (avg > 0.028 ? 2 : 1);
      S.frames = 0; S.acc = 0;
    }

    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = '#000000'; g.fillRect(0, 0, W, H);

    if (!S.warmed && t > 1.0) {
      S.warmed = true;
      try { if (window.fetch) fetch('js/intro.js', { cache: 'force-cache' }).catch(function () {}); } catch (e) {}
    }

    if (!REDUCE) {
      var step = S.lod > 2 ? 2 : 1;
      for (i = 0; i < S.dust.length; i += step) {
        var d = S.dust[i];
        d.x += d.sp * dt;
        if (d.x > W + 4) { d.x = -4; d.y = Math.random() * H; }
        g.fillStyle = 'rgba(214,190,150,' + (d.al * (0.6 + 0.4 * Math.sin(t * 0.8 + d.ph))).toFixed(3) + ')';
        g.fillRect(d.x, d.y + Math.sin(t * 0.5 + d.ph) * 6, d.sz, d.sz);
      }
    }

    var stoneA = 0, crackA = 0, clipX = 0;

    if (REDUCE) {
      stoneA = smooth((t - 0.4) / 0.7); crackA = stoneA;
      if (stoneA > 0.5) drawSpaced(g, SUB, W / 2, S.ty + S.fs * 0.46, Math.max(10, S.fs * 0.13), 'rgba(214,190,150,.5)');
      if (t > 2.2) handoff();
    } else if (t < T_BLACK) {
      setWind(0.03);
    } else if (t < T_FORM_END) {
      var p = (t - T_BLACK) / T_FORM, front = smooth(p);
      setWind(0.05 + 0.10 * Math.sin(p * Math.PI));
      if (S.gx) {
        var k = 26, c = 9.4;
        for (i = 0; i < S.n; i++) {
          var txp = S.sx + S.targets[i * 2] * S.bw, typ = S.sy + S.targets[i * 2 + 1] * S.bh;
          if (S.gst[i]) {
            g.fillStyle = grainFill(S.gsh[i], 0.95);
            g.fillRect(txp, typ, S.gsz[i], S.gsz[i]);
            continue;
          }
          if (front < S.gact[i]) continue;
          var dx = txp - S.gx[i], dy = typ - S.gy[i];
          var dist = Math.sqrt(dx * dx + dy * dy) || 1;
          var turb = 55 * Math.min(1, dist / 140) * (1 - p * 0.5);
          var ax = dx * k - S.gvx[i] * c + Math.sin(S.gy[i] * 0.012 + t * 2.3 + S.gseed[i]) * turb;
          var ay = dy * k - S.gvy[i] * c + Math.cos(S.gx[i] * 0.010 - t * 1.9 + S.gseed[i]) * turb * 0.8;
          S.gvx[i] += ax * dt; S.gvy[i] += ay * dt;
          var sp = Math.sqrt(S.gvx[i] * S.gvx[i] + S.gvy[i] * S.gvy[i]);
          if (sp > 1000) { S.gvx[i] *= 1000 / sp; S.gvy[i] *= 1000 / sp; }
          var px0 = S.gx[i], py0 = S.gy[i];
          S.gx[i] += S.gvx[i] * dt; S.gy[i] += S.gvy[i] * dt;
          if (dist < 1.4 && sp < 9) { S.gst[i] = 1; continue; }
          if (i % S.lod === 0) {
            if (S.lod === 1) {
              g.strokeStyle = grainFill(S.gsh[i], 0.35); g.lineWidth = S.gsz[i] * 0.8;
              g.beginPath(); g.moveTo(px0, py0); g.lineTo(S.gx[i], S.gy[i]); g.stroke();
            }
            g.fillStyle = grainFill(S.gsh[i], 0.9);
            g.fillRect(S.gx[i], S.gy[i], S.gsz[i] + 0.6, S.gsz[i] + 0.6);
          }
        }
      } else {
        stoneA = smooth(p); crackA = stoneA;
      }
    } else if (t < T_LOCK_END) {
      var l = smooth((t - T_FORM_END) / T_LOCK);
      stoneA = l; crackA = smooth((t - T_FORM_END - 0.15) / 0.5);
      if (!S.thudded) { S.thudded = true; thud(); }
      setWind(lerp(0.12, 0.05, l));
      if (S.gx && l < 1) {
        for (i = 0; i < S.n; i++) {
          if (S.gst[i]) {
            g.fillStyle = grainFill(S.gsh[i], 0.95 * (1 - l));
            g.fillRect(S.sx + S.targets[i * 2] * S.bw, S.sy + S.targets[i * 2 + 1] * S.bh, S.gsz[i], S.gsz[i]);
          }
        }
      }
    } else if (t < T_HOLD_END) {
      stoneA = 1; crackA = 1; setWind(0.05);
      var hp = smooth((t - T_LOCK_END) / T_HOLD);
      g.globalCompositeOperation = 'lighter';
      var cx = S.tx + S.total * (0.15 + 0.7 * hp), cy = S.ty - S.fs * 0.4;
      var glow = g.createRadialGradient(cx, cy, 0, cx, cy, S.fs * 2.6);
      glow.addColorStop(0, 'rgba(255,190,110,.07)'); glow.addColorStop(1, 'rgba(255,190,110,0)');
      g.fillStyle = glow; g.fillRect(cx - S.fs * 2.6, cy - S.fs * 2.6, S.fs * 5.2, S.fs * 5.2);
      g.globalCompositeOperation = 'source-over';
      if (S.edges.length > 1 && Math.random() < dt * 6) {
        var ei = (Math.random() * (S.edges.length / 2)) | 0;
        S.shed.push({
          x: S.sx + S.edges[ei * 2] * S.bw, y: S.sy + S.edges[ei * 2 + 1] * S.bh,
          vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 50,
          life: 0.9, max: 0.9, sh: Math.random()
        });
      }
      var sub = smooth((t - T_LOCK_END - 0.6) / 0.7) * 0.55;
      if (sub > 0.01) drawSpaced(g, SUB, W / 2, S.ty + S.fs * 0.46, Math.max(10, S.fs * 0.13), 'rgba(214,190,150,' + sub.toFixed(3) + ')');
    } else {
      var e = smooth((t - T_HOLD_END) / T_ERODE);
      clipX = e; stoneA = 1; crackA = 1;
      setWind(0.05 + 0.13 * e);
      if (e < 1 && S.n > 0) {
        var spawn = Math.min(20, Math.round(240 * dt));
        for (i = 0; i < spawn; i++) {
          var ti = (Math.random() * S.n) | 0, u = S.targets[ti * 2];
          if (Math.abs(u - e) < 0.04) {
            S.exit.push({
              x: S.sx + u * S.bw, y: S.sy + S.targets[ti * 2 + 1] * S.bh,
              vx: 420 + Math.random() * 520, vy: (Math.random() - 0.5) * 120,
              life: 0.5 + Math.random() * 0.3, max: 0.8, sh: Math.random()
            });
          }
        }
      }
      var sub2 = (1 - e) * 0.55;
      if (sub2 > 0.01) drawSpaced(g, SUB, W / 2, S.ty + S.fs * 0.46, Math.max(10, S.fs * 0.13), 'rgba(214,190,150,' + sub2.toFixed(3) + ')');
      if (t >= T_END) handoff();
    }

    if (stoneA > 0.005 && S.stone) {
      g.save();
      if (clipX > 0) {
        g.beginPath();
        g.rect(S.sx + clipX * S.bw, S.sy - 4, S.bw * (1 - clipX) + 6, S.bh + 8);
        g.clip();
      }
      g.globalAlpha = stoneA;
      g.drawImage(S.stone, S.sx, S.sy, S.bw, S.bh);
      if (S.cracks) { g.globalAlpha = crackA; g.drawImage(S.cracks, S.sx, S.sy, S.bw, S.bh); }
      g.restore();
      g.globalAlpha = 1;
    }

    stepList(S.shed, dt, 160);
    stepList(S.exit, dt, 40);
  }

  function tick(now) {
    if (S.done) return;
    try { frame(now); } catch (e) { finish(true); return; }
    if (!S.done) S.raf = requestAnimationFrame(tick);
  }

  function handoff() {
    if (S.handoff || S.done || S.skipping) return;
    S.handoff = true;
    setWind(0);
    bootIntro();
    var waited = 0;
    (function poll() {
      if (S.done) return;
      if (window.ShampIntro || waited > 1200) { finish(false); return; }
      waited += 60; setTimeout(poll, 60);
    })();
  }

  function skipAll() {
    if (S.done || S.skipping) return;
    S.skipping = true;
    resumeAudio(); setWind(0);
    bootIntro();
    var waited = 0;
    (function poll() {
      if (S.done) return;
      if (window.ShampIntro) {
        try { window.ShampIntro.skip(); } catch (e) {}
        finish(true); return;
      }
      if (waited > 900) { finish(true); return; }
      waited += 50; setTimeout(poll, 50);
    })();
  }

  function finish(immediate) {
    if (S.done) return;
    S.done = true;
    window.__prologueDone = true;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    clearTimeout(S.hard); clearTimeout(S.resizeT);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('resize', onResize);
    killVeil();
    bootIntro();
    closeAudio();
    if (S.skipping) {
      var w = 0;
      (function p() {
        if (window.ShampIntro) { try { window.ShampIntro.skip(); } catch (e) {} return; }
        if (w > 4000) return;
        w += 80; setTimeout(p, 80);
      })();
    }
    var root = S.root;
    S.gx = S.gy = S.gvx = S.gvy = S.gact = S.gseed = S.gsz = S.gsh = S.gst = null;
    S.targets = null; S.edges = null; S.stone = null; S.cracks = null;
    S.dust.length = 0; S.shed.length = 0; S.exit.length = 0;
    S.root = null; S.cv = null; S.g = null;
    if (root) {
      if (immediate) {
        if (root.parentNode) root.parentNode.removeChild(root);
      } else {
        root.style.transition = 'opacity .42s ease';
        root.style.opacity = '0';
        root.style.pointerEvents = 'none';
        setTimeout(function () { if (root.parentNode) root.parentNode.removeChild(root); }, 480);
      }
    }
  }

  function fail() {
    S.done = true;
    window.__prologueDone = true;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    clearTimeout(S.hard); clearTimeout(S.resizeT);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('resize', onResize);
    killVeil();
    var p = document.getElementById('plRoot');
    if (p && p.parentNode) p.parentNode.removeChild(p);
    bootIntro();
  }

  function onKey(e) {
    if (e.key === 'Tab') return;
    resumeAudio(); skipAll();
  }
  function onVis() {
    if (document.hidden) { finish(true); return; }
    resumeAudio();
  }
  function onResize() {
    clearTimeout(S.resizeT);
    S.resizeT = setTimeout(function () {
      if (S.done || !S.cv) return;
      try { sizeCanvas(); bake(); } catch (e) { finish(true); }
    }, 160);
  }

  function mount() {
    try {
      buildDom();
      sizeCanvas();
      bake();
      initGrains();
      S.t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      S.hard = setTimeout(function () { finish(true); }, HARD_MS);
      document.addEventListener('keydown', onKey);
      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('resize', onResize);
      ensureAudio();
      S.raf = requestAnimationFrame(tick);
      window.Prologue = { skip: skipAll };
    } catch (e) { fail(); }
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
