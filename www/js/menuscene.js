// www/js/menuscene.js — живая сцена главного меню «mr. Дрондариус»
// Процедурный пейзаж: динамическое небо, облака, птицы, туман, додо на гребне.
// Ночь с 21:00 до 06:00 по времени устройства: луна и звёзды вместо солнца и облаков.
(function () {
  'use strict';
  if (window.__menuSceneLoaded) return;
  window.__menuSceneLoaded = true;

  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rgb(c, a) {
    return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a) + ')';
  }
  function mixc(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  var PAL = {
    day: {
      sky: [[0, [122, 196, 232]], [0.36, [186, 226, 238]], [0.64, [255, 226, 178]], [1, [255, 176, 120]]],
      far: [188, 166, 198], farCap: [255, 253, 248],
      mid: [142, 152, 198], midCap: [242, 242, 252],
      near: [76, 118, 142], hill: [58, 126, 106],
      forest: [[48, 106, 98], [34, 88, 86], [22, 68, 68]],
      grass: [[110, 168, 98], [44, 104, 74]], rim: [255, 228, 162],
      fog: [255, 238, 216], cloud: [255, 251, 242], cloudShade: [238, 216, 206],
      body: [124, 114, 102], bodyLight: [168, 158, 144], beak: [62, 54, 46],
      star: [255, 255, 255], orb: [255, 240, 194], orbGlow: [255, 208, 122],
      vig: [42, 28, 20], fly: [255, 226, 150]
    },
    night: {
      sky: [[0, [8, 18, 44]], [0.32, [22, 40, 78]], [0.60, [62, 74, 124]], [0.84, [134, 110, 152]], [1, [198, 148, 166]]],
      far: [198, 160, 178], farCap: [248, 234, 240],
      mid: [126, 112, 154], midCap: [216, 202, 226],
      near: [42, 82, 98], hill: [28, 74, 82],
      forest: [[20, 66, 66], [13, 50, 54], [8, 36, 40]],
      grass: [[64, 112, 82], [24, 62, 50]], rim: [170, 208, 152],
      fog: [152, 142, 182], cloud: [188, 182, 208], cloudShade: [142, 136, 170],
      body: [106, 98, 90], bodyLight: [144, 136, 126], beak: [40, 34, 30],
      star: [255, 248, 226], orb: [248, 243, 222], orbGlow: [206, 212, 255],
      vig: [6, 10, 24], fly: [255, 224, 148]
    }
  };

  function pal(mix) {
    var a = PAL.day, b = PAL.night, o = {}, k;
    for (k in a) {
      if (!Object.prototype.hasOwnProperty.call(a, k)) continue;
      if (k === 'sky') {
        o.sky = [];
        for (var i = 0; i < b.sky.length; i++) {
          var s = a.sky[Math.min(i, a.sky.length - 1)];
          o.sky.push([lerp(s[0], b.sky[i][0], mix), mixc(s[1], b.sky[i][1], mix)]);
        }
      } else if (k === 'forest') {
        o.forest = [mixc(a.forest[0], b.forest[0], mix), mixc(a.forest[1], b.forest[1], mix), mixc(a.forest[2], b.forest[2], mix)];
      } else if (k === 'grass') {
        o.grass = [mixc(a.grass[0], b.grass[0], mix), mixc(a.grass[1], b.grass[1], mix)];
      } else o[k] = mixc(a[k], b[k], mix);
    }
    return o;
  }

  function crestY(x, w, h) { var t = clamp(x / w, 0, 1); return h * (1.06 - 0.78 * Math.pow(t, 1.35)); }

  function ridge(w, h, rng, base, amp, n, round) {
    var peaks = [], i;
    for (i = 0; i < n; i++) {
      peaks.push({
        cx: w * (i + 0.5) / n + (rng() - 0.5) * w / (n * 1.8),
        a: h * amp * (0.55 + rng() * 0.8),
        rw: w / n * (0.75 + rng() * 0.95)
      });
    }
    var y0 = h * base, pts = [], step = Math.max(3, w / 320);
    for (var x = -4; x <= w + 4; x += step) {
      var y = y0;
      for (i = 0; i < peaks.length; i++) {
        var p = peaks[i], d = Math.abs(x - p.cx) / p.rw;
        if (d < 1) y -= p.a * Math.pow(1 - d, round);
      }
      pts.push([x, y]);
    }
    return { pts: pts, peaks: peaks, y0: y0 };
  }

  function fillRidge(g, w, h, r, color) {
    g.beginPath(); g.moveTo(-4, h + 4);
    for (var i = 0; i < r.pts.length; i++) g.lineTo(r.pts[i][0], r.pts[i][1]);
    g.lineTo(w + 4, h + 4); g.closePath();
    g.fillStyle = rgb(color); g.fill();
    return g;
  }

  function snowCaps(g, w, h, r, cap, frac) {
    g.save();
    g.beginPath(); g.moveTo(-4, h + 4);
    for (var i = 0; i < r.pts.length; i++) g.lineTo(r.pts[i][0], r.pts[i][1]);
    g.lineTo(w + 4, h + 4); g.closePath(); g.clip();
    g.fillStyle = rgb(cap);
    for (var j = 0; j < r.peaks.length; j++) {
      var p = r.peaks[j], apex = r.y0 - p.a, drop = p.a * frac, half = p.rw * frac * 1.05;
      g.beginPath();
      g.moveTo(p.cx, apex - 1);
      g.lineTo(p.cx + half, apex + drop);
      g.lineTo(p.cx + half * 0.55, apex + drop * 0.62);
      g.lineTo(p.cx + half * 0.2, apex + drop * 1.05);
      g.lineTo(p.cx - half * 0.25, apex + drop * 0.55);
      g.lineTo(p.cx - half * 0.62, apex + drop * 1.02);
      g.lineTo(p.cx - half, apex + drop * 0.7);
      g.closePath(); g.fill();
    }
    g.restore();
  }

  function fogBand(g, w, h, y, thick, color, alpha) {
    var gr = g.createLinearGradient(0, h * (y - thick), 0, h * (y + thick));
    gr.addColorStop(0, rgb(color, 0));
    gr.addColorStop(0.5, rgb(color, alpha));
    gr.addColorStop(1, rgb(color, 0));
    g.fillStyle = gr; g.fillRect(0, h * (y - thick), w, h * thick * 2);
  }

  function conifer(g, x, y, s, color) {
    g.fillStyle = rgb(color);
    g.fillRect(x - s * 0.045, y - s * 0.16, s * 0.09, s * 0.18);
    for (var i = 0; i < 3; i++) {
      var t = i / 3, wdt = s * (0.30 - t * 0.075), top = y - s * (0.30 + t * 0.30), bot = y - s * (0.02 + t * 0.26);
      g.beginPath(); g.moveTo(x, top); g.lineTo(x + wdt, bot); g.lineTo(x - wdt, bot); g.closePath(); g.fill();
    }
  }

  function bakeTerrain(w, h, p, dpr) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
    var g = c.getContext('2d'); g.scale(dpr, dpr);
    var rng = mulberry32(20261228);

    var r1 = ridge(w, h, rng, 0.575, 0.135, 7, 1.0);
    fillRidge(g, w, h, r1, p.far); snowCaps(g, w, h, r1, p.farCap, 0.30);
    fogBand(g, w, h, 0.575, 0.075, p.fog, 0.55);

    var r2 = ridge(w, h, rng, 0.645, 0.100, 9, 1.25);
    fillRidge(g, w, h, r2, p.mid); snowCaps(g, w, h, r2, p.midCap, 0.22);
    fogBand(g, w, h, 0.645, 0.065, p.fog, 0.48);

    var r3 = ridge(w, h, rng, 0.735, 0.070, 6, 1.7);
    fillRidge(g, w, h, r3, p.near);
    fogBand(g, w, h, 0.735, 0.060, p.fog, 0.40);

    var r4 = ridge(w, h, rng, 0.820, 0.055, 5, 2.0);
    fillRidge(g, w, h, r4, p.hill);
    fogBand(g, w, h, 0.815, 0.050, p.fog, 0.30);

    for (var row = 0; row < 3; row++) {
      var col = p.forest[row], baseY = h * (0.845 + row * 0.052), size = h * (0.055 + row * 0.030);
      var spacing = size * (0.52 - row * 0.06), limit = w * (0.70 - row * 0.04);
      for (var x = -size; x < limit; x += spacing) {
        var jx = x + (rng() - 0.5) * spacing * 0.7;
        var jy = baseY + Math.sin(jx / w * 5.2 + row) * h * 0.018 + (rng() - 0.5) * h * 0.012;
        conifer(g, jx, jy, size * (0.75 + rng() * 0.6), col);
      }
    }

    g.beginPath(); g.moveTo(-4, h + 4);
    for (var sx = -4; sx <= w + 4; sx += Math.max(3, w / 300)) g.lineTo(sx, crestY(sx, w, h));
    g.lineTo(w + 4, h + 4); g.closePath();
    var gg = g.createLinearGradient(0, h * 0.28, w * 0.35, h);
    gg.addColorStop(0, rgb(p.grass[0])); gg.addColorStop(1, rgb(p.grass[1]));
    g.fillStyle = gg; g.fill();

    g.save(); g.clip();
    g.strokeStyle = rgb(p.grass[1], 0.35); g.lineWidth = Math.max(1, h * 0.0022);
    for (var t = 0; t < 26; t++) {
      var yy = h * (0.42 + t * 0.026);
      g.beginPath(); g.moveTo(w * 0.1, yy + h * 0.05);
      g.quadraticCurveTo(w * 0.62, yy - h * 0.03, w + 10, yy - h * 0.10); g.stroke();
    }
    g.restore();

    g.beginPath();
    for (var rx = -4; rx <= w + 4; rx += Math.max(3, w / 300)) {
      var ry = crestY(rx, w, h);
      if (rx === -4) g.moveTo(rx, ry); else g.lineTo(rx, ry);
    }
    g.strokeStyle = rgb(p.rim, 0.55); g.lineWidth = Math.max(1.5, h * 0.0035); g.stroke();

    g.strokeStyle = rgb(p.rim, 0.42); g.lineWidth = Math.max(1, h * 0.0016);
    for (var gx = w * 0.16; gx < w; gx += Math.max(9, w * 0.011)) {
      var gy = crestY(gx, w, h), bl = h * (0.006 + rng() * 0.010);
      for (var b = -1; b <= 1; b++) {
        g.beginPath(); g.moveTo(gx + b * 2, gy + 1);
        g.quadraticCurveTo(gx + b * 4, gy - bl * 0.6, gx + b * 6 + (rng() - 0.5) * 3, gy - bl);
        g.stroke();
      }
    }

    var nr = mulberry32(77);
    g.globalAlpha = 0.035;
    for (var n = 0; n < 2200; n++) {
      g.fillStyle = nr() > 0.5 ? '#ffffff' : '#000000';
      g.fillRect(nr() * w, nr() * h, 1.4, 1.4);
    }
    g.globalAlpha = 1;
    return c;
  }

  function makeStars(w, h, n) {
    var rng = mulberry32(4242), a = [];
    for (var i = 0; i < n; i++) {
      a.push({
        x: rng() * w, y: rng() * h * 0.60,
        r: 0.5 + rng() * 1.5, ph: rng() * TAU, sp: 0.5 + rng() * 1.8,
        big: rng() > 0.90, warm: rng() > 0.75
      });
    }
    return a;
  }

  function makeClouds(w, h, n) {
    var rng = mulberry32(909), a = [];
    for (var i = 0; i < n; i++) {
      var depth = i % 3;
      a.push({
        x: rng() * w * 1.4 - w * 0.2, y: h * (0.10 + rng() * 0.34),
        s: (0.55 + rng() * 0.9) * (1 - depth * 0.22),
        sp: (5 + depth * 5) * (0.7 + rng() * 0.6),
        depth: depth, seed: (rng() * 1e6) | 0
      });
    }
    return a;
  }

  function drawCloud(g, c, w, h, p, alpha) {
    var rng = mulberry32(c.seed), bw = w * 0.13 * c.s, bh = h * 0.016 * c.s;
    g.save(); g.globalAlpha = alpha * (0.55 + c.depth * 0.2);
    g.fillStyle = rgb(p.cloudShade);
    g.beginPath(); g.ellipse(c.x, c.y + bh * 0.42, bw, bh * 0.62, 0, 0, TAU); g.fill();
    g.fillStyle = rgb(p.cloud);
    g.beginPath(); g.ellipse(c.x, c.y, bw, bh * 0.55, 0, 0, TAU); g.fill();
    for (var i = 0; i < 3; i++) {
      var ox = (rng() - 0.5) * bw * 1.1, rr = bh * (0.7 + rng() * 0.9);
      g.beginPath(); g.ellipse(c.x + ox, c.y - bh * 0.35, rr * 1.5, rr, 0, 0, TAU); g.fill();
    }
    g.restore();
  }

  function drawDodo(g, x, y, s, p, t, night) {
    var bob = Math.sin(t * 1.15) * 1.1 * s;
    var tilt = Math.sin(t * 0.37) * 0.06;
    var blink = (Math.sin(t * 0.55) > 0.985) ? 1 : 0;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,' + (0.26 - night * 0.08) + ')';
    g.beginPath(); g.ellipse(2 * s, 2 * s, 26 * s, 6 * s, 0, 0, TAU); g.fill();
    g.translate(0, bob);

    g.strokeStyle = rgb(p.beak); g.lineWidth = 3.2 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-6 * s, -6 * s); g.lineTo(-8 * s, 0); g.stroke();
    g.beginPath(); g.moveTo(7 * s, -6 * s); g.lineTo(9 * s, 0); g.stroke();
    g.lineWidth = 2.2 * s;
    g.beginPath(); g.moveTo(-8 * s, 0); g.lineTo(-15 * s, 1 * s); g.stroke();
    g.beginPath(); g.moveTo(9 * s, 0); g.lineTo(3 * s, 1.5 * s); g.stroke();

    g.fillStyle = rgb(p.body);
    g.beginPath(); g.ellipse(0, -22 * s, 25 * s, 21 * s, -0.08, 0, TAU); g.fill();

    g.fillStyle = rgb(p.bodyLight, 0.55);
    g.beginPath(); g.ellipse(4 * s, -20 * s, 14 * s, 12 * s, -0.25, 0, TAU); g.fill();

    g.fillStyle = rgb(p.body);
    for (var i = 0; i < 3; i++) {
      var a = -0.5 + i * 0.34 + Math.sin(t * 1.6 + i) * 0.05;
      g.save(); g.translate(23 * s, -26 * s); g.rotate(a);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(11 * s, -3 * s, 17 * s, 2 * s);
      g.quadraticCurveTo(10 * s, 4 * s, 0, 3 * s); g.closePath(); g.fill(); g.restore();
    }

    g.save(); g.translate(-17 * s, -40 * s); g.rotate(tilt);
    g.fillStyle = rgb(p.body);
    g.beginPath(); g.moveTo(6 * s, 16 * s);
    g.quadraticCurveTo(-4 * s, 6 * s, -2 * s, -2 * s);
    g.lineTo(9 * s, 0); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(0, -6 * s, 10.5 * s, 10 * s, 0, 0, TAU); g.fill();

    g.fillStyle = rgb(p.beak);
    g.beginPath(); g.moveTo(-6 * s, -10 * s);
    g.quadraticCurveTo(-22 * s, -8 * s, -23 * s, 0);
    g.quadraticCurveTo(-22 * s, 5 * s, -16 * s, 3 * s);
    g.quadraticCurveTo(-14 * s, -2 * s, -5 * s, -2 * s);
    g.closePath(); g.fill();
    g.fillStyle = rgb(p.bodyLight, 0.85);
    g.beginPath(); g.moveTo(-6 * s, -10 * s);
    g.quadraticCurveTo(-15 * s, -9 * s, -17 * s, -4 * s);
    g.quadraticCurveTo(-11 * s, -5 * s, -5 * s, -5 * s); g.closePath(); g.fill();

    g.fillStyle = blink ? rgb(p.body) : 'rgba(24,20,18,0.95)';
    g.beginPath(); g.ellipse(-1.5 * s, -9 * s, 1.9 * s, blink ? 0.5 * s : 1.9 * s, 0, 0, TAU); g.fill();
    if (!blink) {
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath(); g.arc(-2.2 * s, -9.8 * s, 0.6 * s, 0, TAU); g.fill();
    }
    g.restore();
    g.restore();
  }

  var S = {
    host: null, cv: null, g: null, w: 0, h: 0, dpr: 1,
    bakeD: null, bakeN: null, stars: [], clouds: [], flies: [], birds: [],
    raf: 0, running: false, last: 0, t: 0,
    mix: 0, target: 0, mode: 'auto',
    px: 0, py: 0, tpx: 0, tpy: 0,
    reduce: false, quality: 1, frames: 0, acc: 0,
    hud: null, clock: 0, obs: null, ro: null, resizeT: 0, destroyed: false
  };

  function nightTarget(d) {
    var m = d.getHours() * 60 + d.getMinutes();
    var DUSK = 1250, NIGHT = 1260, DAWN_S = 350, DAWN = 360;
    if (m >= NIGHT || m < DAWN_S) return 1;
    if (m >= DUSK) return smooth((m - DUSK) / 10);
    if (m >= DAWN_S) return 1 - smooth((m - DAWN_S) / 10);
    return 0;
  }

  function applyTime() {
    var d = new Date();
    S.target = S.mode === 'auto' ? nightTarget(d) : (S.mode === 'night' ? 1 : 0);
    if (S.hud) {
      var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
      S.hud.time.textContent = hh + ':' + mm;
      S.hud.label.textContent = S.target > 0.5 ? 'НОЧЬ' : 'ДЕНЬ';
      S.hud.note.textContent = S.mode === 'auto' ? 'по времени устройства' : 'режим вручную';
      for (var i = 0; i < S.hud.btns.length; i++) {
        var on = S.hud.btns[i].getAttribute('data-mode') === S.mode;
        S.hud.btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
        S.hud.btns[i].className = 'msBtn' + (on ? ' on' : '');
      }
    }
  }

  function rebuild() {
    if (!S.host || S.destroyed) return;
    var r = S.host.getBoundingClientRect();
    var w = Math.max(320, Math.round(r.width || window.innerWidth));
    var h = Math.max(240, Math.round(r.height || window.innerHeight));
    var budget = 2600000;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w * h * dpr * dpr > budget) dpr = Math.max(1, Math.sqrt(budget / (w * h)));
    S.w = w; S.h = h; S.dpr = dpr;
    S.cv.width = Math.round(w * dpr); S.cv.height = Math.round(h * dpr);
    S.cv.style.width = w + 'px'; S.cv.style.height = h + 'px';
    S.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bd = Math.min(dpr, 1.35);
    S.bakeD = bakeTerrain(w, h, PAL.day, bd);
    S.bakeN = bakeTerrain(w, h, PAL.night, bd);
    S.stars = makeStars(w, h, S.quality > 0.6 ? 230 : 130);
    S.clouds = makeClouds(w, h, S.quality > 0.6 ? 11 : 7);
    var rng = mulberry32(555); S.flies = [];
    for (var i = 0; i < 20; i++) S.flies.push({ x: rng() * w * 0.66, y: h * (0.70 + rng() * 0.26), ph: rng() * TAU, sp: 0.3 + rng() * 0.7, r: 1 + rng() * 1.6 });
    S.birds = [];
    for (var b = 0; b < 9; b++) S.birds.push({ ox: (b % 5) * 16 - 32 + (b > 4 ? 8 : 0), oy: Math.abs((b % 5) - 2) * 9 + (b > 4 ? 16 : 0), ph: rng() * TAU });
    S.vig = S.g.createRadialGradient(w * 0.5, h * 0.52, Math.min(w, h) * 0.28, w * 0.5, h * 0.55, Math.max(w, h) * 0.78);
  }

  function frame(now) {
    if (!S.running || S.destroyed) return;
    S.raf = requestAnimationFrame(frame);
    var dt = S.last ? Math.min(0.05, (now - S.last) / 1000) : 0.016;
    S.last = now;
    if (!S.reduce) S.t += dt;

    S.acc += dt; S.frames++;
    if (S.frames >= 70) {
      if (S.acc / S.frames > 0.030 && S.quality > 0.6) { S.quality = 0.55; rebuild(); }
      S.frames = 0; S.acc = 0;
    }

    var k = 1 - Math.pow(0.001, dt / 1.6);
    S.mix += (S.target - S.mix) * k;
    S.px += (S.tpx - S.px) * Math.min(1, dt * 3.2);
    S.py += (S.tpy - S.py) * Math.min(1, dt * 3.2);

    var g = S.g, w = S.w, h = S.h, m = S.mix, p = pal(m), t = S.t;
    var drift = S.reduce ? 0 : Math.sin(t * 0.05) * 6;
    var sx = S.px * 7 + drift * 0.3, sy = S.py * 4;

    var sky = g.createLinearGradient(0, 0, 0, h);
    for (var i = 0; i < p.sky.length; i++) sky.addColorStop(p.sky[i][0], rgb(p.sky[i][1]));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);

    if (m > 0.01) {
      for (var s = 0; s < S.stars.length; s++) {
        var st = S.stars[s];
        var tw = S.reduce ? 0.8 : 0.55 + 0.45 * Math.sin(t * st.sp + st.ph);
        var a = m * tw * (0.35 + st.r * 0.35);
        g.fillStyle = rgb(st.warm ? p.orb : p.star, a);
        var X = st.x + sx * 0.4, Y = st.y + sy * 0.4;
        g.beginPath(); g.arc(X, Y, st.r, 0, TAU); g.fill();
        if (st.big) {
          g.strokeStyle = rgb(p.star, a * 0.55); g.lineWidth = 0.8;
          g.beginPath(); g.moveTo(X - st.r * 4, Y); g.lineTo(X + st.r * 4, Y);
          g.moveTo(X, Y - st.r * 4); g.lineTo(X, Y + st.r * 4); g.stroke();
        }
      }
    }

    var ox = w * 0.80 + sx * 0.5, oy = h * 0.155 + sy * 0.5, R = Math.min(w, h) * 0.055;
    if (m < 0.99) {
      var sa = 1 - m;
      var sg = g.createRadialGradient(ox, oy, R * 0.5, ox, oy, R * 5.2);
      sg.addColorStop(0, rgb(PAL.day.orbGlow, 0.55 * sa));
      sg.addColorStop(0.4, rgb(PAL.day.orbGlow, 0.16 * sa));
      sg.addColorStop(1, rgb(PAL.day.orbGlow, 0));
      g.fillStyle = sg; g.beginPath(); g.arc(ox, oy, R * 5.2, 0, TAU); g.fill();
      g.fillStyle = rgb(PAL.day.orb, sa);
      g.beginPath(); g.arc(ox, oy, R * (1 + (S.reduce ? 0 : Math.sin(t * 0.6) * 0.012)), 0, TAU); g.fill();
    }
    if (m > 0.01) {
      var mg = g.createRadialGradient(ox, oy, R * 0.6, ox, oy, R * 4.6);
      mg.addColorStop(0, rgb(PAL.night.orbGlow, 0.42 * m));
      mg.addColorStop(0.35, rgb(PAL.night.orbGlow, 0.12 * m));
      mg.addColorStop(1, rgb(PAL.night.orbGlow, 0));
      g.fillStyle = mg; g.beginPath(); g.arc(ox, oy, R * 4.6, 0, TAU); g.fill();
      g.fillStyle = rgb(PAL.night.orb, m);
      g.beginPath(); g.arc(ox, oy, R, 0, TAU); g.fill();
      g.fillStyle = 'rgba(196,192,176,' + (0.30 * m) + ')';
      var cr = [[-0.30, -0.22, 0.20], [0.26, 0.10, 0.15], [-0.05, 0.34, 0.12], [0.34, -0.34, 0.09]];
      for (var c = 0; c < cr.length; c++) {
        g.beginPath(); g.arc(ox + cr[c][0] * R, oy + cr[c][1] * R, cr[c][2] * R, 0, TAU); g.fill();
      }
    }

    var ca = lerp(0.95, 0.12, m);
    for (var ci = 0; ci < S.clouds.length; ci++) {
      var cl = S.clouds[ci];
      if (!S.reduce) cl.x -= cl.sp * dt;
      var span = w * 0.13 * cl.s * 2.4;
      if (cl.x < -span) cl.x = w + span;
      drawCloud(g, { x: cl.x + sx * (0.6 + cl.depth * 0.35), y: cl.y + sy * 0.5, s: cl.s, depth: cl.depth, seed: cl.seed }, w, h, p, ca);
    }

    var bx = w * 0.14 + (S.reduce ? 0 : (t * 7) % (w * 1.25)) - w * 0.1, by = h * 0.20;
    g.strokeStyle = 'rgba(20,24,38,' + (0.55 - m * 0.12) + ')'; g.lineWidth = Math.max(1, h * 0.0022);
    for (var bi = 0; bi < S.birds.length; bi++) {
      var b = S.birds[bi], flap = Math.sin(t * 5 + b.ph) * 0.5 + 0.5, bs = h * 0.0075;
      var X2 = bx + b.ox * (w / 1200) + sx, Y2 = by + b.oy * (h / 700) + sy;
      g.beginPath();
      g.moveTo(X2 - bs, Y2 + bs * flap); g.quadraticCurveTo(X2, Y2 - bs * 0.5, X2 + bs, Y2 + bs * flap);
      g.stroke();
    }

    var tx = S.px * 18 + drift, ty = S.py * 10;
    var scX = (w + 40) / w, scY = (h + 24) / h, oX = -20 + tx, oY = -12 + ty;
    g.globalAlpha = 1; g.drawImage(S.bakeD, oX, oY, w + 40, h + 24);
    if (m > 0.005) { g.globalAlpha = m; g.drawImage(S.bakeN, oX, oY, w + 40, h + 24); g.globalAlpha = 1; }

    if (!S.reduce) {
      for (var f = 0; f < 2; f++) {
        var fy = h * (0.62 + f * 0.13), fx = ((t * (7 + f * 5)) % (w * 1.4)) - w * 0.2;
        var fg = g.createLinearGradient(fx - w * 0.3, 0, fx + w * 0.3, 0);
        fg.addColorStop(0, rgb(p.fog, 0)); fg.addColorStop(0.5, rgb(p.fog, 0.13)); fg.addColorStop(1, rgb(p.fog, 0));
        g.fillStyle = fg; g.fillRect(fx - w * 0.3, fy, w * 0.6, h * 0.06);
      }
    }

    if (m > 0.05) {
      for (var fi = 0; fi < S.flies.length; fi++) {
        var fl = S.flies[fi];
        var pulse = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(t * fl.sp + fl.ph)), 3);
        var FX = fl.x + Math.sin(t * 0.35 + fl.ph) * 14 + tx, FY = fl.y + Math.cos(t * 0.27 + fl.ph) * 9 + ty;
        g.fillStyle = rgb(p.fly, m * pulse * 0.85);
        g.beginPath(); g.arc(FX, FY, fl.r, 0, TAU); g.fill();
        g.fillStyle = rgb(p.fly, m * pulse * 0.16);
        g.beginPath(); g.arc(FX, FY, fl.r * 4.5, 0, TAU); g.fill();
      }
    }

    var dx = w * 0.78;
    drawDodo(g, oX + dx * scX, oY + crestY(dx, w, h) * scY, (h / 540) * scX, p, t, m);

    S.vig.addColorStop(0, rgb(p.vig, 0));
    S.vig.addColorStop(1, rgb(p.vig, 0.42));
    g.fillStyle = S.vig; g.fillRect(0, 0, w, h);
  }

  function visible() {
    if (!S.host || !S.host.isConnected) return false;
    if (document.hidden) return false;
    var cs = getComputedStyle(S.host);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.02;
  }

  function start() {
    if (S.running || S.destroyed || !S.cv) return;
    if (!visible()) return;
    S.running = true; S.last = 0; applyTime();
    S.raf = requestAnimationFrame(frame);
  }
  function stop() {
    S.running = false;
    if (S.raf) cancelAnimationFrame(S.raf);
    S.raf = 0;
  }

  function injectStyle() {
    if (document.getElementById('msStyle')) return;
    var st = document.createElement('style'); st.id = 'msStyle';
    st.textContent =
      '#msCv{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block}' +
      '.msHud{position:absolute;left:14px;top:12px;z-index:6;display:flex;align-items:center;gap:10px;' +
      'padding:7px 11px;border-radius:999px;background:rgba(12,20,36,.42);border:1px solid rgba(255,214,150,.30);' +
      'backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);font:700 10px/1 Comfortaa,Nunito,system-ui,sans-serif;' +
      'letter-spacing:.14em;color:#ffe9c4;pointer-events:auto;user-select:none}' +
      '.msHud .msTime{font-size:12px;letter-spacing:.10em;color:#fff6dd}' +
      '.msHud .msMeta{display:flex;flex-direction:column;gap:2px;line-height:1.1}' +
      '.msHud .msNote{font-size:7.5px;letter-spacing:.10em;opacity:.62;font-weight:600}' +
      '.msBtn{appearance:none;border:1px solid rgba(255,214,150,.24);background:rgba(255,255,255,.05);' +
      'color:#ffe9c4;font:700 9px/1 Comfortaa,Nunito,system-ui,sans-serif;letter-spacing:.14em;' +
      'padding:5px 8px;border-radius:999px;cursor:pointer;transition:background .18s,border-color .18s,transform .12s}' +
      '.msBtn:hover{background:rgba(255,214,150,.18);border-color:rgba(255,214,150,.55)}' +
      '.msBtn:active{transform:scale(.94)}' +
      '.msBtn.on{background:linear-gradient(180deg,#ffd79a,#f0a45e);color:#2a1a10;border-color:#ffd79a}' +
      '.msBtn:focus-visible{outline:2px solid #ffd79a;outline-offset:2px}' +
      '@media (max-width:640px){.msHud{left:8px;top:8px;gap:7px;padding:5px 8px}.msHud .msNote{display:none}.msBtn{padding:4px 6px;font-size:8px}}';
    document.head.appendChild(st);
  }

  function buildHud(host) {
    var hud = document.createElement('div'); hud.className = 'msHud';
    var time = document.createElement('span'); time.className = 'msTime';
    var meta = document.createElement('span'); meta.className = 'msMeta';
    var label = document.createElement('span'); var note = document.createElement('span'); note.className = 'msNote';
    meta.appendChild(label); meta.appendChild(note);
    hud.appendChild(time); hud.appendChild(meta);
    var btns = [];
    [['auto', 'АВТО'], ['day', 'ДЕНЬ'], ['night', 'НОЧЬ']].forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'msBtn'; b.setAttribute('data-mode', m[0]); b.textContent = m[1];
      b.addEventListener('click', function () { setMode(m[0]); });
      hud.appendChild(b); btns.push(b);
    });
    host.appendChild(hud);
    S.hud = { root: hud, time: time, label: label, note: note, btns: btns };
  }

  function setMode(m) {
    S.mode = (m === 'day' || m === 'night') ? m : 'auto';
    applyTime(); start();
  }

  function mount(host) {
    if (S.destroyed) return;
    host = host || document.getElementById('ovTitle') || document.body;
    if (!host || S.host === host) { start(); return; }
    S.host = host;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.style.background = 'transparent';
    injectStyle();
    var cv = document.createElement('canvas'); cv.id = 'msCv';
    host.insertBefore(cv, host.firstChild);
    S.cv = cv; S.g = cv.getContext('2d', { alpha: false });
    S.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    buildHud(host);
    rebuild();

    host.addEventListener('pointermove', function (e) {
      var r = host.getBoundingClientRect();
      S.tpx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1);
      S.tpy = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
    });
    host.addEventListener('pointerleave', function () { S.tpx = 0; S.tpy = 0; });

    window.addEventListener('resize', function () {
      clearTimeout(S.resizeT);
      S.resizeT = setTimeout(function () { rebuild(); start(); }, 160);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else { applyTime(); start(); }
    });
    S.obs = new MutationObserver(function () { if (visible()) start(); else stop(); });
    S.obs.observe(host, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    if (window.ResizeObserver) {
      S.ro = new ResizeObserver(function () {
        clearTimeout(S.resizeT);
        S.resizeT = setTimeout(function () { rebuild(); start(); }, 160);
      });
      S.ro.observe(host);
    }
    S.clock = setInterval(applyTime, 15000);
    applyTime();
    S.mix = S.target;
    start();
  }

  function destroy() {
    stop(); S.destroyed = true;
    clearInterval(S.clock);
    if (S.obs) S.obs.disconnect();
    if (S.ro) S.ro.disconnect();
    if (S.cv && S.cv.parentNode) S.cv.parentNode.removeChild(S.cv);
    if (S.hud && S.hud.root.parentNode) S.hud.root.parentNode.removeChild(S.hud.root);
    S.bakeD = S.bakeN = null;
  }

  window.MenuScene = {
    mount: mount, start: start, stop: stop, setMode: setMode, destroy: destroy,
    state: function () { return { mode: S.mode, night: S.mix, running: S.running, w: S.w, h: S.h, dpr: S.dpr }; }
  };
})();
