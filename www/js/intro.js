// www/js/intro.js — кинематографическая заставка «MR. ДРОНДАРИУС».
// Пять слоёв: объёмный дым (raymarch по 3D-шуму), скользящий тёплый свет,
// бронзовые буквы с фаской по SDF, угли-частицы, линии рамки + зерно/виньетка.
// WebGL2 (HDR, bloom, 3D-текстура шума). Нет WebGL2 → полноценный Canvas2D-дубль.
'use strict';
(function () {
  if (window.__shampIntro) return;
  window.__shampIntro = true;

  var STANDALONE = !!window.SHAMP_INTRO_STANDALONE;
  var SKIP_PARAM = /[?&]nointro=1/.test(location.search);
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============================ ВРЕМЕННАЯ ЛИНИЯ ============================ */
  var DUR = 8.6, FADE = 0.62;
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function seg(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }

  function timeline(t) {
    var build = ease(seg(t, 0.55, 3.05)) * 1.3;
    var env = ease(seg(t, 0.5, 2.15)) * (1 - 0.94 * ease(seg(t, 4.15, 6.25)));
    var front = -0.25 + ease(seg(t, 1.95, 5.65)) * 1.62;
    var light = -0.95 + ease(seg(t, 1.25, 6.1)) * 1.85;
    var lines = ease(seg(t, 5.95, 6.8));
    var sub = ease(seg(t, 6.25, 7.15));
    var push = 1.055 - 0.055 * ease(seg(t, 0, DUR));
    var halo = ease(seg(t, 1.6, 5.4));
    var seed = (1 - ease(seg(t, 0.9, 2.4))) * ease(seg(t, 0.05, 0.7));
    return { build: build, env: env, front: front, light: light, lines: lines,
      sub: sub, push: push, halo: halo, seed: seed };
  }

  /* ============================ СТИЛЬ И РАЗМЕТКА ============================ */
  var css = [
    '#siRoot{position:fixed;inset:0;z-index:100000;background:#070504;overflow:hidden;',
    'font-family:Comfortaa,Nunito,"Trebuchet MS","Segoe UI",system-ui,sans-serif;',
    'opacity:0;transition:opacity .5s ease}',
    '#siRoot.on{opacity:1}',
    '#siRoot.out{opacity:0;transition:opacity .6s ease}',
    '#siCv{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '#siUi{position:absolute;inset:0;pointer-events:none;z-index:3}',
    '.siBtn{position:absolute;pointer-events:auto;cursor:pointer;border:1px solid rgba(198,152,86,.42);',
    'border-radius:10px;padding:9px 14px;color:#d9c3a0;background:linear-gradient(180deg,rgba(38,26,17,.72),rgba(16,11,7,.78));',
    'font:700 11px/1 Comfortaa,Nunito,"Trebuchet MS",sans-serif;letter-spacing:.18em;',
    'transition:border-color .2s,color .2s,transform .2s,background .2s;backdrop-filter:none}',
    '.siBtn:hover{border-color:#e8b96a;color:#f6e3c2;transform:translateY(-1px);',
    'background:linear-gradient(180deg,rgba(58,38,20,.8),rgba(24,16,9,.85))}',
    '.siBtn:focus-visible{outline:2px solid #e8b96a;outline-offset:3px}',
    '#siSnd{right:16px;top:16px}',
    '#siSnd.off{color:#8a7358;border-color:rgba(120,94,60,.35)}',
    '#siSkip{right:16px;bottom:16px}',
    '#siAgain{right:16px;bottom:16px;display:none}',
    '#siMark{position:absolute;left:18px;bottom:18px;color:rgba(176,140,94,.5);',
    'font:700 9.5px/1.5 Comfortaa,Nunito,sans-serif;letter-spacing:.34em;pointer-events:none}',
    '#siLoad{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;',
    'color:#8d7characters}',
    '#siLoad{color:#9c8259;font:700 10.5px/1.6 Comfortaa,Nunito,sans-serif;letter-spacing:.3em}',
    '#siBar{width:190px;height:2px;margin:12px auto 0;background:rgba(120,94,60,.22);overflow:hidden;border-radius:2px}',
    '#siBar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7a5a2e,#e8b96a);transition:width .18s}',
    '#siHint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);color:rgba(150,120,80,.42);',
    'font:700 9px/1 Comfortaa,Nunito,sans-serif;letter-spacing:.28em;pointer-events:none;',
    'opacity:0;transition:opacity .6s}',
    '#siHint.on{opacity:1}',
    '@media (max-width:640px){.siBtn{padding:8px 11px;font-size:10px;letter-spacing:.12em}',
    '#siMark{display:none}}'
  ].join('').replace('#siLoad{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;color:#8d7characters}',
    '#siLoad{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center}');
  var st = document.createElement('style');
  st.id = 'siStyle'; st.textContent = css; document.head.appendChild(st);

  var root = document.createElement('div');
  root.id = 'siRoot';
  root.innerHTML =
    '<canvas id="siCv"></canvas>' +
    '<div id="siUi">' +
    '<button class="siBtn" id="siSnd" type="button">&#9834; ЗВУК</button>' +
    '<button class="siBtn" id="siSkip" type="button">ПРОПУСТИТЬ</button>' +
    '<button class="siBtn" id="siAgain" type="button">ПОВТОРИТЬ</button>' +
    '<div id="siMark">MR. ДРОНДАРИУС · ЗАСТАВКА</div>' +
    '<div id="siHint">ТАП ИЛИ ЛЮБАЯ КЛАВИША — ПРОПУСТИТЬ</div>' +
    '<div id="siLoad">ГОТОВИМ ЗАСТАВКУ<div id="siBar"><i></i></div></div>' +
    '</div>';
  document.body.appendChild(root);

  var cv = document.getElementById('siCv');
  var elLoad = document.getElementById('siLoad');
  var elBar = document.querySelector('#siBar i');
  var elSnd = document.getElementById('siSnd');
  var elSkip = document.getElementById('siSkip');
  var elAgain = document.getElementById('siAgain');
  var elHint = document.getElementById('siHint');

  function progress(p, label) {
    elBar.style.width = Math.round(p * 100) + '%';
    if (label) elLoad.firstChild.nodeValue = label;
  }

  /* ============================ ЗВУК ============================ */
  var AU = { ctx: null, master: null, on: true, ready: false, nb: null, wind: null, wg: null, drone: null };
  function audioInit() {
    if (AU.ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { AU.ctx = new AC(); } catch (e) { return; }
    try {
      AU.master = AU.ctx.createGain();
      AU.master.gain.value = AU.on ? 0.85 : 0;
      AU.master.connect(AU.ctx.destination);

      var n = Math.floor(AU.ctx.sampleRate * 2);
      AU.nb = AU.ctx.createBuffer(1, n, AU.ctx.sampleRate);
      var d = AU.nb.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

      var lp = AU.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 0.6;
      AU.drone = AU.ctx.createGain(); AU.drone.gain.value = 0.0001;
      lp.connect(AU.drone); AU.drone.connect(AU.master);
      [41.2, 55, 82.4, 110].forEach(function (f, i) {
        var o = AU.ctx.createOscillator(); o.type = i > 1 ? 'sine' : 'triangle'; o.frequency.value = f;
        var g = AU.ctx.createGain(); g.gain.value = i > 1 ? 0.16 : 0.3;
        o.connect(g); g.connect(lp); o.start();
        var l = AU.ctx.createOscillator(); l.type = 'sine'; l.frequency.value = 0.021 + i * 0.013;
        var lg = AU.ctx.createGain(); lg.gain.value = 0.7 + i * 0.5;
        l.connect(lg); lg.connect(o.frequency); l.start();
      });

      var src = AU.ctx.createBufferSource(); src.buffer = AU.nb; src.loop = true;
      var bp = AU.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.55;
      AU.wg = AU.ctx.createGain(); AU.wg.gain.value = 0.0001;
      src.connect(bp); bp.connect(AU.wg); AU.wg.connect(AU.master); src.start();
      AU.wind = bp;
      AU.ready = true;
    } catch (e) { }
  }
  function audioResume() {
    audioInit();
    try { if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); } catch (e) { }
    syncSndBtn();
  }
  function syncSndBtn() {
    var live = AU.on && AU.ctx && AU.ctx.state === 'running';
    elSnd.classList.toggle('off', !live);
    elSnd.innerHTML = live ? '&#9834; ЗВУК' : (AU.on ? '&#9834; ВКЛЮЧИТЬ ЗВУК' : '&#10005; ТИШЕ');
  }
  function tone(f0, f1, dur, type, vol, delay) {
    if (!AU.ctx || !AU.on) return;
    try {
      var t = AU.ctx.currentTime + (delay || 0);
      var o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(Math.max(20, f0), t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
      o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { }
  }
  function noiseHit(dur, vol, f0, f1, q) {
    if (!AU.ctx || !AU.on || !AU.nb) return;
    try {
      var t = AU.ctx.currentTime;
      var s = AU.ctx.createBufferSource(); s.buffer = AU.nb;
      var b = AU.ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q || 1.2;
      b.frequency.setValueAtTime(f0, t);
      b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      var g = AU.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
      s.connect(b); b.connect(g); g.connect(AU.master); s.start(t); s.stop(t + dur + 0.05);
    } catch (e) { }
  }
  function audioFrame(t, L) {
    if (!AU.ready || !AU.on) return;
    try {
      var now = AU.ctx.currentTime;
      AU.drone.gain.setTargetAtTime(0.05 + 0.20 * L.halo, now, 0.5);
      AU.wg.gain.setTargetAtTime(0.006 + 0.075 * L.env, now, 0.35);
      AU.wind.frequency.setTargetAtTime(300 + 900 * L.env + 260 * Math.sin(t * 0.7), now, 0.4);
    } catch (e) { }
  }
  var cues = { s1: false, s2: false, s3: false, ln: false, sb: false, crk: 0 };
  function audioCues(t, L) {
    if (!AU.ready || !AU.on) return;
    if (!cues.s1 && L.front > 0.16) { cues.s1 = true; tone(1180, 620, 1.5, 'sine', 0.055); noiseHit(1.1, 0.05, 2600, 700, 0.8); }
    if (!cues.s2 && L.front > 0.46) { cues.s2 = true; tone(1560, 880, 1.4, 'sine', 0.05); tone(2340, 1320, 1.0, 'sine', 0.022, 0.04); }
    if (!cues.s3 && L.front > 0.78) { cues.s3 = true; tone(880, 1320, 2.2, 'sine', 0.05); noiseHit(1.4, 0.04, 1800, 420, 0.7); }
    if (!cues.ln && L.lines > 0.02) { cues.ln = true; tone(96, 44, 1.5, 'sine', 0.20); noiseHit(0.5, 0.07, 3200, 900, 1.6); }
    if (!cues.sb && L.sub > 0.02) { cues.sb = true; tone(1760, 1760, 1.6, 'sine', 0.03); }
    if (L.env > 0.25 && t > cues.crk) {
      cues.crk = t + 0.10 + Math.random() * 0.42;
      noiseHit(0.05 + Math.random() * 0.07, 0.012 + Math.random() * 0.022, 1400 + Math.random() * 2600, 500, 2.4);
    }
  }
  function resetCues() { cues = { s1: false, s2: false, s3: false, ln: false, sb: false, crk: 0 }; }

  /* ============================ ТЕКСТ → SDF ============================ */
  var AW = 2048, AH = 576, SPREAD = 26, SUBSPLIT = 0.35;
  var sdfTex = null, sdfData = null;

  function rasterTitle() {
    var c = document.createElement('canvas'); c.width = AW; c.height = AH;
    var g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, AW, AH);
    g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';

    var word = 'MR. ДРОНДАРИУС';
    var stack = 'Georgia,"Palatino Linotype","Times New Roman",serif';
    function measure(fs, track) {
      g.font = '700 ' + fs + 'px ' + stack;
      var w = 0;
      for (var i = 0; i < word.length; i++) w += g.measureText(word[i]).width;
      return w + track * fs * (word.length - 1);
    }
    var track = 0.17, fs = 100;
    var w100 = measure(100, track);
    fs = Math.min((AW * 0.90) / w100 * 100, 330);
    var total = measure(fs, track);
    g.font = '700 ' + fs + 'px ' + stack;
    var x = (AW - total) / 2, base = 322;
    for (var i = 0; i < word.length; i++) {
      g.fillText(word[i], x, base);
      x += g.measureText(word[i]).width + track * fs;
    }

    var sub = 'ДОЛГИЙ ПУТЬ ДОМОЙ';
    var sfs = 40, strack = 0.46;
    var sstack = 'Comfortaa,Nunito,"Trebuchet MS","Segoe UI",sans-serif';
    g.font = '700 ' + sfs + 'px ' + sstack;
    var sw = 0;
    for (var j = 0; j < sub.length; j++) sw += g.measureText(sub[j]).width;
    sw += strack * sfs * (sub.length - 1);
    var sx = (AW - sw) / 2;
    for (var j2 = 0; j2 < sub.length; j2++) {
      g.fillText(sub[j2], sx, 486);
      sx += g.measureText(sub[j2]).width + strack * sfs;
    }
    return g.getImageData(0, 0, AW, AH);
  }

  function edt(bin, w, h) {
    var INF = 1e20;
    var grid = new Float64Array(w * h);
    for (var i = 0; i < w * h; i++) grid[i] = bin[i] ? 0 : INF;
    var f = new Float64Array(Math.max(w, h));
    var d = new Float64Array(Math.max(w, h));
    var v = new Int32Array(Math.max(w, h));
    var z = new Float64Array(Math.max(w, h) + 1);
    function pass(n) {
      var k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (var q = 1; q < n; q++) {
        var s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      k = 0;
      for (var q2 = 0; q2 < n; q2++) {
        while (z[k + 1] < q2) k++;
        var dq = q2 - v[k];
        d[q2] = dq * dq + f[v[k]];
      }
    }
    var x, y;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) f[x] = grid[y * w + x];
      pass(w);
      for (x = 0; x < w; x++) grid[y * w + x] = d[x];
    }
    for (x = 0; x < w; x++) {
      for (y = 0; y < h; y++) f[y] = grid[y * w + x];
      pass(h);
      for (y = 0; y < h; y++) grid[y * w + x] = d[y];
    }
    return grid;
  }

  function buildSDF(step) {
    var img = rasterTitle();
    var n = AW * AH;
    var inside = new Uint8Array(n), outside = new Uint8Array(n);
    for (var i = 0; i < n; i++) {
      var on = img.data[i * 4] > 127;
      inside[i] = on ? 1 : 0;
      outside[i] = on ? 0 : 1;
    }
    var dOut = edt(inside, AW, AH);
    step();
    var dIn = edt(outside, AW, AH);
    step();
    sdfData = new Uint8Array(n);
    for (var k = 0; k < n; k++) {
      var sd = Math.sqrt(dOut[k]) - Math.sqrt(dIn[k]);
      sdfData[k] = Math.max(0, Math.min(255, Math.round(128 + sd / SPREAD * 127)));
    }
  }

  /* ============================ 3D ШУМ ============================ */
  var NN = 64, noiseData = null;
  function buildNoiseSlice(lat, z0, z1) {
    function lattice(x, y, z, P) {
      x = ((x % P) + P) % P; y = ((y % P) + P) % P; z = ((z % P) + P) % P;
      return lat[x + y * NN + z * NN * NN];
    }
    function vn(x, y, z, P) {
      var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      var fx = x - xi, fy = y - yi, fz = z - zi;
      var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
      var a = lattice(xi, yi, zi, P), b = lattice(xi + 1, yi, zi, P);
      var c = lattice(xi, yi + 1, zi, P), d = lattice(xi + 1, yi + 1, zi, P);
      var e = lattice(xi, yi, zi + 1, P), f = lattice(xi + 1, yi, zi + 1, P);
      var g = lattice(xi, yi + 1, zi + 1, P), h = lattice(xi + 1, yi + 1, zi + 1, P);
      var x00 = a + (b - a) * ux, x10 = c + (d - c) * ux, x01 = e + (f - e) * ux, x11 = g + (h - g) * ux;
      var y0 = x00 + (x10 - x00) * uy, y1 = x01 + (x11 - x01) * uy;
      return y0 + (y1 - y0) * uz;
    }
    for (var z = z0; z < z1; z++) {
      for (var y = 0; y < NN; y++) {
        for (var x = 0; x < NN; x++) {
          var u = x / NN, v = y / NN, w = z / NN;
          var r = vn(u * 4, v * 4, w * 4, 4) * 0.5 + vn(u * 8, v * 8, w * 8, 8) * 0.28 +
            vn(u * 16, v * 16, w * 16, 16) * 0.22;
          var g2 = vn(u * 2 + 5.3, v * 2 + 1.7, w * 2 + 3.1, 2) * 0.65 +
            vn(u * 4 + 2.1, v * 4 + 7.4, w * 4 + 4.9, 4) * 0.35;
          var b2 = vn(u * 16 + 9.1, v * 16 + 3.3, w * 16 + 6.7, 16);
          var idx = (x + y * NN + z * NN * NN) * 4;
          noiseData[idx] = Math.max(0, Math.min(255, r * 255));
          noiseData[idx + 1] = Math.max(0, Math.min(255, g2 * 255));
          noiseData[idx + 2] = Math.max(0, Math.min(255, b2 * 255));
          noiseData[idx + 3] = 255;
        }
      }
    }
  }

  /* ============================ ШЕЙДЕРЫ ============================ */
  var VS = '#version 300 es\n' +
    'precision highp float;\n' +
    'out vec2 vUv;\n' +
    'void main(){\n' +
    '  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n' +
    '  vUv = p;\n' +
    '  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n' +
    '}\n';

  var FS_SMOKE = '#version 300 es\n' +
    'precision highp float;\n' +
    'precision highp int;\n' +
    'precision highp sampler3D;\n' +
    'in vec2 vUv;\n' +
    'out vec4 outColor;\n' +
    'uniform sampler3D uNoise;\n' +
    'uniform float uAspect, uTime, uBuild, uEnv, uFront, uLightX, uSeed;\n' +
    'uniform int uSteps, uLSteps;\n' +
    'uniform vec3 uLightCol, uAmbCol;\n' +
    'float nz(vec3 p){ return texture(uNoise, p).r; }\n' +
    'float density(vec3 p, float ux){\n' +
    '  vec3 q = p * vec3(0.62, 0.95, 0.62);\n' +
    '  q.x -= uTime * 0.035;\n' +
    '  q.z += uTime * 0.018;\n' +
    '  float warp = texture(uNoise, q * 0.22 + vec3(0.0, 0.0, uTime * 0.01)).g;\n' +
    '  q += (warp - 0.5) * 0.30;\n' +
    '  float n = nz(q * 0.55) * 0.72 + texture(uNoise, q * 1.65).b * 0.28;\n' +
    '  float band = exp(-pow((p.y + 0.015) * 3.35, 2.0));\n' +
    '  float vert = 0.72 + 0.28 * sin(p.x * 2.1 + uTime * 0.25);\n' +
    '  float grow = 1.0 - smoothstep(uBuild - 0.06, uBuild + 0.26, ux);\n' +
    '  float jitter = (texture(uNoise, vec3(ux * 0.7, p.y * 0.4 + 0.3, uTime * 0.02)).g - 0.5) * 0.16;\n' +
    '  float gone = smoothstep(uFront - 0.11 + jitter, uFront + 0.30 + jitter, ux);\n' +
    '  float d = (n - 0.34) * 2.35;\n' +
    '  d = max(d, 0.0) * band * vert * grow * gone * uEnv;\n' +
    '  return d;\n' +
    '}\n' +
    'float cheap(vec3 p){\n' +
    '  float band = exp(-pow((p.y + 0.015) * 3.35, 2.0));\n' +
    '  return max(nz(p * vec3(0.34, 0.52, 0.34) - vec3(uTime * 0.02, 0.0, 0.0)) - 0.36, 0.0) * 2.1 * band * uEnv;\n' +
    '}\n' +
    'float hg(float c, float g){\n' +
    '  float g2 = g * g;\n' +
    '  return (1.0 - g2) / (12.566 * pow(max(1.0 + g2 - 2.0 * g * c, 0.001), 1.5));\n' +
    '}\n' +
    'void main(){\n' +
    '  vec2 uv = vUv;\n' +
    '  vec3 ro = vec3((uv.x - 0.5) * uAspect, uv.y - 0.5, -0.95);\n' +
    '  vec3 rd = normalize(vec3((uv.x - 0.5) * 0.16 * uAspect, (uv.y - 0.5) * 0.16, 1.0));\n' +
    '  vec3 lp = vec3(uLightX * uAspect * 0.62, 0.16, -0.30);\n' +
    '  float len = 2.15;\n' +
    '  float dt = len / float(uSteps);\n' +
    '  float jitter = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453);\n' +
    '  vec3 p = ro + rd * dt * jitter;\n' +
    '  float T = 1.0;\n' +
    '  vec3 S = vec3(0.0);\n' +
    '  for (int i = 0; i < 128; i++){\n' +
    '    if (i >= uSteps) break;\n' +
    '    float ux = clamp((p.x / max(uAspect, 0.001)) + 0.5, 0.0, 1.0);\n' +
    '    float d = density(p, ux);\n' +
    '    if (d > 0.002){\n' +
    '      vec3 ld = normalize(lp - p);\n' +
    '      float lt = 0.0;\n' +
    '      vec3 lpos = p;\n' +
    '      for (int j = 0; j < 8; j++){\n' +
    '        if (j >= uLSteps) break;\n' +
    '        lpos += ld * 0.17;\n' +
    '        lt += cheap(lpos) * 0.17;\n' +
    '      }\n' +
    '      float shadow = exp(-lt * 3.1);\n' +
    '      float ph = hg(dot(rd, ld), 0.62) * 5.4 + 0.16;\n' +
    '      vec3 li = uLightCol * shadow * ph;\n' +
    '      li += uAmbCol * (0.30 + 0.45 * clamp(p.y + 0.5, 0.0, 1.0));\n' +
    '      float a = 1.0 - exp(-d * dt * 5.4);\n' +
    '      S += T * a * li;\n' +
    '      T *= 1.0 - a;\n' +
    '      if (T < 0.015) break;\n' +
    '    }\n' +
    '    p += rd * dt;\n' +
    '  }\n' +
    '  float sd = length(vec2((uv.x - 0.07) * uAspect, uv.y - 0.5));\n' +
    '  S += uLightCol * uSeed * 0.55 * exp(-sd * sd * 46.0);\n' +
    '  outColor = vec4(S, T);\n' +
    '}\n';

  var FS_SCENE = '#version 300 es\n' +
    'precision highp float;\n' +
    'precision highp sampler3D;\n' +
    'in vec2 vUv;\n' +
    'out vec4 outColor;\n' +
    'uniform sampler2D uSDF, uSmoke;\n' +
    'uniform sampler3D uNoise;\n' +
    'uniform vec2 uRes;\n' +
    'uniform vec4 uRect;\n' +
    'uniform float uTime, uPush, uLightX, uFront, uLines, uSub, uHalo, uSubSplit, uSpread;\n' +
    'float sd(vec2 uv){ return (texture(uSDF, uv).r - 0.5) * 2.0 * uSpread; }\n' +
    'void main(){\n' +
    '  vec2 uv = vUv;\n' +
    '  vec2 cuv = (uv - 0.5) / uPush + 0.5;\n' +
    '  vec4 sm = texture(uSmoke, uv);\n' +
    '  vec4 sm2 = texture(uSmoke, uv + vec2(0.004, 0.0));\n' +
    '  vec4 sm3 = texture(uSmoke, uv + vec2(0.0, 0.004));\n' +
    '  vec2 haze = vec2(sm2.a - sm.a, sm3.a - sm.a) * 0.055;\n' +
    '  float asp = uRes.x / max(uRes.y, 1.0);\n' +
    '  vec3 bg = mix(vec3(0.020, 0.015, 0.012), vec3(0.052, 0.036, 0.024), pow(1.0 - abs(uv.y - 0.46) * 1.6, 2.0));\n' +
    '  float hd = length(vec2((cuv.x - 0.5) * asp, (cuv.y - 0.5) * 1.15));\n' +
    '  bg += vec3(0.34, 0.20, 0.09) * uHalo * 0.30 * exp(-hd * hd * 3.4);\n' +
    '  float dust = texture(uNoise, vec3(cuv * vec2(asp, 1.0) * 1.4, uTime * 0.012)).b;\n' +
    '  bg += vec3(0.10, 0.075, 0.045) * smoothstep(0.72, 1.0, dust) * 0.30 * uHalo;\n' +
    '  vec2 lc = (cuv - uRect.xy) / max(uRect.zw, vec2(0.0001));\n' +
    '  vec3 title = vec3(0.0);\n' +
    '  float mask = 0.0;\n' +
    '  float lineMask = 0.0;\n' +
    '  vec3 lineCol = vec3(0.0);\n' +
    '  if (lc.x > -0.02 && lc.x < 1.02 && lc.y > -0.02 && lc.y < 1.02){\n' +
    '    vec2 suv = clamp(lc, 0.0, 1.0) + haze;\n' +
    '    float d = sd(suv);\n' +
    '    vec2 tx = 1.0 / vec2(2048.0, 576.0);\n' +
    '    float dl = sd(suv - vec2(tx.x, 0.0)), dr = sd(suv + vec2(tx.x, 0.0));\n' +
    '    float db = sd(suv - vec2(0.0, tx.y)), du = sd(suv + vec2(0.0, tx.y));\n' +
    '    float aa = max(fwidth(d), 0.55);\n' +
    '    mask = smoothstep(-aa, aa, d);\n' +
    '    float bev = 7.5;\n' +
    '    float edge = 1.0 - clamp(d / bev, 0.0, 1.0);\n' +
    '    vec3 N = normalize(vec3(-(dr - dl) * edge * 0.42, -(du - db) * edge * 0.42, 1.0));\n' +
    '    float lx = (uLightX * 0.5 + 0.05) * 2.2;\n' +
    '    vec3 L = normalize(vec3(lx, 0.34, 0.46));\n' +
    '    vec3 V = vec3(0.0, 0.0, 1.0);\n' +
    '    vec3 H = normalize(L + V);\n' +
    '    float diff = max(dot(N, L), 0.0);\n' +
    '    float spec = pow(max(dot(N, H), 0.0), 46.0);\n' +
    '    float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);\n' +
    '    float pat = texture(uNoise, vec3(suv * vec2(6.0, 2.2), uTime * 0.008)).r;\n' +
    '    float pat2 = texture(uNoise, vec3(suv * vec2(17.0, 6.0), 0.37)).b;\n' +
    '    vec3 bronze = mix(vec3(0.255, 0.163, 0.098), vec3(0.395, 0.271, 0.163), pat);\n' +
    '    vec3 verd = vec3(0.148, 0.232, 0.180);\n' +
    '    float recess = (1.0 - clamp(d / (bev * 2.2), 0.0, 1.0)) * smoothstep(0.42, 0.86, pat2);\n' +
    '    vec3 base = mix(bronze, verd, recess * 0.55);\n' +
    '    float ao = mix(0.42, 1.0, smoothstep(0.0, bev * 1.9, d));\n' +
    '    float inner = sd(suv + vec2(-L.x, -L.y) * tx * 3.0);\n' +
    '    float carve = mix(0.62, 1.0, smoothstep(-2.0, 5.0, inner));\n' +
    '    vec3 lc2 = vec3(1.0, 0.775, 0.470);\n' +
    '    vec3 amb = vec3(0.055, 0.058, 0.062);\n' +
    '    title = base * (amb + diff * lc2 * 1.32) * ao * carve;\n' +
    '    title += lc2 * spec * 1.05 * ao;\n' +
    '    title += vec3(1.0, 0.72, 0.42) * rim * 0.16 * ao;\n' +
    '    title += vec3(0.95, 0.62, 0.30) * 0.045 * (1.0 - clamp(d / 3.0, 0.0, 1.0));\n' +
    '    float isSub = 1.0 - step(uSubSplit, lc.y);\n' +
    '    float subVis = mix(1.0, uSub, isSub);\n' +
    '    mask *= subVis;\n' +
    '    float barW = 0.0035;\n' +
    '    float yTop = 0.845, yBot = 0.395;\n' +
    '    float b1 = smoothstep(barW, 0.0, abs(lc.y - yTop));\n' +
    '    float b2 = smoothstep(barW, 0.0, abs(lc.y - yBot));\n' +
    '    float wipe = smoothstep(uLines * 1.12 - 0.10, uLines * 1.12 + 0.02, 1.0 - lc.x);\n' +
    '    float inX = step(0.045, lc.x) * step(lc.x, 0.955);\n' +
    '    lineMask = (b1 + b2) * wipe * inX * uLines;\n' +
    '    float sheen = 0.45 + 0.55 * exp(-pow((lc.x - (uLightX * 0.5 + 0.5)) * 3.2, 2.0));\n' +
    '    lineCol = mix(vec3(0.30, 0.20, 0.12), vec3(1.0, 0.80, 0.50), sheen) * 0.85;\n' +
    '  }\n' +
    '  float reveal = smoothstep(uFront - 0.05, uFront + 0.34, cuv.x);\n' +
    '  float early = (1.0 - reveal) * 0.30;\n' +
    '  float vis = mix(early, 1.0, reveal);\n' +
    '  vec3 col = bg;\n' +
    '  col = mix(col, title, mask * vis);\n' +
    '  col = mix(col, lineCol, clamp(lineMask, 0.0, 1.0) * vis);\n' +
    '  col += vec3(0.95, 0.66, 0.34) * mask * 0.030 * (1.0 - reveal);\n' +
    '  col = col * sm.a + sm.rgb;\n' +
    '  outColor = vec4(col, 1.0);\n' +
    '}\n';

  var VS_PTS = '#version 300 es\n' +
    'precision highp float;\n' +
    'layout(location=0) in vec2 aPos;\n' +
    'layout(location=1) in float aSize;\n' +
    'layout(location=2) in float aLife;\n' +
    'uniform vec2 uRes;\n' +
    'out float vLife;\n' +
    'void main(){\n' +
    '  vLife = aLife;\n' +
    '  gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);\n' +
    '  gl_PointSize = max(1.0, aSize * (uRes.y / 900.0));\n' +
    '}\n';

  var FS_PTS = '#version 300 es\n' +
    'precision highp float;\n' +
    'in float vLife;\n' +
    'out vec4 outColor;\n' +
    'void main(){\n' +
    '  vec2 c = gl_PointCoord * 2.0 - 1.0;\n' +
    '  float r2 = dot(c, c);\n' +
    '  if (r2 > 1.0) discard;\n' +
    '  float a = exp(-r2 * 3.2) * vLife;\n' +
    '  vec3 col = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.88, 0.62), clamp(vLife, 0.0, 1.0));\n' +
    '  outColor = vec4(col * a * 1.5, a);\n' +
    '}\n';

  var FS_BRIGHT = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec2 vUv;\n' +
    'out vec4 outColor;\n' +
    'uniform sampler2D uTex;\n' +
    'uniform vec2 uTexel;\n' +
    'uniform float uThresh;\n' +
    'void main(){\n' +
    '  vec3 s = vec3(0.0);\n' +
    '  s += texture(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb;\n' +
    '  s += texture(uTex, vUv + uTexel * vec2( 1.0, -1.0)).rgb;\n' +
    '  s += texture(uTex, vUv + uTexel * vec2(-1.0,  1.0)).rgb;\n' +
    '  s += texture(uTex, vUv + uTexel * vec2( 1.0,  1.0)).rgb;\n' +
    '  s *= 0.25;\n' +
    '  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));\n' +
    '  float w = smoothstep(uThresh, uThresh + 0.55, l);\n' +
    '  outColor = vec4(s * w, 1.0);\n' +
    '}\n';

  var FS_BLUR = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec2 vUv;\n' +
    'out vec4 outColor;\n' +
    'uniform sampler2D uTex;\n' +
    'uniform vec2 uDir;\n' +
    'void main(){\n' +
    '  vec3 c = texture(uTex, vUv).rgb * 0.227027;\n' +
    '  c += texture(uTex, vUv + uDir * 1.3846).rgb * 0.316216;\n' +
    '  c += texture(uTex, vUv - uDir * 1.3846).rgb * 0.316216;\n' +
    '  c += texture(uTex, vUv + uDir * 3.2308).rgb * 0.070270;\n' +
    '  c += texture(uTex, vUv - uDir * 3.2308).rgb * 0.070270;\n' +
    '  outColor = vec4(c, 1.0);\n' +
    '}\n';

  var FS_PRESENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec2 vUv;\n' +
    'out vec4 outColor;\n' +
    'uniform sampler2D uScene, uBloom;\n' +
    'uniform float uTime, uFade, uBloomAmt, uGrain, uCA;\n' +
    'uniform vec2 uRes;\n' +
    'vec3 aces(vec3 x){\n' +
    '  float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;\n' +
    '  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);\n' +
    '}\n' +
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' +
    'void main(){\n' +
    '  vec2 uv = vUv;\n' +
    '  vec2 d = uv - 0.5;\n' +
    '  float r = length(d);\n' +
    '  float ca = uCA * r * r;\n' +
    '  vec3 col;\n' +
    '  col.r = texture(uScene, uv + d * ca).r;\n' +
    '  col.g = texture(uScene, uv).g;\n' +
    '  col.b = texture(uScene, uv - d * ca).b;\n' +
    '  col += texture(uBloom, uv).rgb * uBloomAmt;\n' +
    '  col = aces(col * 1.06);\n' +
    '  float vig = smoothstep(1.05, 0.28, r * 1.28);\n' +
    '  col *= mix(0.42, 1.0, vig);\n' +
    '  float g = hash(uv * uRes + fract(uTime) * 137.0) - 0.5;\n' +
    '  col += g * uGrain;\n' +
    '  col = pow(max(col, 0.0), vec3(1.0 / 2.2));\n' +
    '  col += (hash(uv * uRes * 0.5 + uTime) - 0.5) / 255.0;\n' +
    '  outColor = vec4(col * uFade, 1.0);\n' +
    '}\n';

  /* ============================ WEBGL ============================ */
  var gl = null, hdr = false, progs = {}, targets = {}, vao = null;
  var pts = { buf: null, vao: null, data: null, n: 0, prog: null };
  var W = 1, H = 1, smokeW = 1, smokeH = 1, bloomW = 1, bloomH = 1;
  var quality = { smokeScale: 0.72, steps: 44, lsteps: 4, embers: 900, bloom: true, dpr: 2.0 };

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error(log || 'shader');
    }
    return s;
  }
  function program(vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(p, i);
      u[info.name] = gl.getUniformLocation(p, info.name);
    }
    return { p: p, u: u };
  }
  function makeTarget(w, h, float) {
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    var useF = float && hdr;
    gl.texImage2D(gl.TEXTURE_2D, 0, useF ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA,
      useF ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex: tex, fb: fb, w: w, h: h };
  }
  function delTarget(t) { if (!t) return; gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }

  function allocTargets() {
    delTarget(targets.smoke); delTarget(targets.scene); delTarget(targets.bA); delTarget(targets.bB);
    smokeW = Math.max(64, Math.round(W * quality.smokeScale));
    smokeH = Math.max(64, Math.round(H * quality.smokeScale));
    bloomW = Math.max(32, Math.round(W / 4));
    bloomH = Math.max(32, Math.round(H / 4));
    targets.smoke = makeTarget(smokeW, smokeH, true);
    targets.scene = makeTarget(W, H, true);
    targets.bA = makeTarget(bloomW, bloomH, true);
    targets.bB = makeTarget(bloomW, bloomH, true);
  }

  function initGL() {
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return false;
    hdr = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    progs.smoke = program(VS, FS_SMOKE);
    progs.scene = program(VS, FS_SCENE);
    progs.bright = program(VS, FS_BRIGHT);
    progs.blur = program(VS, FS_BLUR);
    progs.present = program(VS, FS_PRESENT);
    pts.prog = program(VS_PTS, FS_PTS);

    noiseData = new Uint8Array(NN * NN * NN * 4);
    sdfTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sdfTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    return true;
  }

  function uploadNoise() {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, NN, NN, NN, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseData);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT);
    targets.noise = t;
  }
  function uploadSDF() {
    gl.bindTexture(gl.TEXTURE_2D, sdfTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, AW, AH, 0, gl.RED, gl.UNSIGNED_BYTE, sdfData);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  /* ---------------------------- угли ---------------------------- */
  var embers = [];
  function initEmbers() {
    embers.length = 0;
    for (var i = 0; i < quality.embers; i++) embers.push(newEmber(true));
    pts.n = embers.length;
    pts.data = new Float32Array(pts.n * 4);
    if (!pts.buf) {
      pts.buf = gl.createBuffer();
      pts.vao = gl.createVertexArray();
    }
    gl.bindVertexArray(pts.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pts.buf);
    gl.bufferData(gl.ARRAY_BUFFER, pts.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 16, 12);
    gl.bindVertexArray(vao);
  }
  function newEmber(seed) {
    return {
      x: seed ? Math.random() : -0.05 + Math.random() * 0.25,
      y: 0.34 + Math.random() * 0.34,
      vx: 0.012 + Math.random() * 0.055,
      vy: -0.012 + Math.random() * 0.030,
      s: 1.4 + Math.random() * 6.5,
      ph: Math.random() * 6.283,
      life: 0.25 + Math.random() * 0.75,
      persist: Math.random() < 0.10
    };
  }
  function stepEmbers(dt, t, L) {
    var out = pts.data, k = 0;
    for (var i = 0; i < embers.length; i++) {
      var e = embers[i];
      var wind = 0.06 + 0.16 * L.env + 0.05 * Math.sin(t * 0.8 + e.ph);
      e.x += (e.vx + wind) * dt;
      e.y += (e.vy + Math.sin(t * 1.7 + e.ph) * 0.014) * dt;
      var front = L.front;
      var alive = e.persist ? 0.30 + 0.25 * Math.sin(t * 0.9 + e.ph)
        : Math.max(0, Math.min(1, (e.x - front + 0.30) * 2.4)) * L.env;
      var flick = 0.55 + 0.45 * Math.sin(t * (5 + e.s) + e.ph);
      var a = Math.max(0, alive) * flick * e.life;
      if (e.x > 1.12 || e.y < -0.1 || e.y > 1.1) {
        var ne = newEmber(false);
        ne.persist = e.persist;
        embers[i] = ne;
        e = ne;
      }
      out[k++] = e.x; out[k++] = e.y; out[k++] = e.s * (0.6 + 0.6 * a); out[k++] = a;
    }
  }

  /* ---------------------------- кадр ---------------------------- */
  function bindTex(unit, tex, loc, target) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target || gl.TEXTURE_2D, tex);
    gl.uniform1i(loc, unit);
  }
  function fullscreen(prog, target) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, target ? target.w : W, target ? target.h : H);
    gl.useProgram(prog.p);
    gl.bindVertexArray(vao);
  }
  function drawTri() { gl.drawArrays(gl.TRIANGLES, 0, 3); }

  function renderGL(t, L, fade) {
    var asp = W / Math.max(H, 1);
    var blockW = Math.min(W * 0.88, H * 2.55);
    var blockH = blockW * AH / AW;
    var rect = [(W / 2 - blockW / 2) / W, (H / 2 - blockH / 2) / H, blockW / W, blockH / H];

    gl.disable(gl.BLEND);

    fullscreen(progs.smoke, targets.smoke);
    bindTex(0, targets.noise, progs.smoke.u.uNoise, gl.TEXTURE_3D);
    gl.uniform1f(progs.smoke.u.uAspect, asp);
    gl.uniform1f(progs.smoke.u.uTime, t);
    gl.uniform1f(progs.smoke.u.uBuild, L.build);
    gl.uniform1f(progs.smoke.u.uEnv, L.env);
    gl.uniform1f(progs.smoke.u.uFront, L.front);
    gl.uniform1f(progs.smoke.u.uLightX, L.light);
    gl.uniform1f(progs.smoke.u.uSeed, L.seed);
    gl.uniform1i(progs.smoke.u.uSteps, quality.steps);
    gl.uniform1i(progs.smoke.u.uLSteps, quality.lsteps);
    gl.uniform3f(progs.smoke.u.uLightCol, 1.30, 0.86, 0.48);
    gl.uniform3f(progs.smoke.u.uAmbCol, 0.055, 0.062, 0.070);
    drawTri();

    fullscreen(progs.scene, targets.scene);
    bindTex(0, sdfTex, progs.scene.u.uSDF);
    bindTex(1, targets.smoke.tex, progs.scene.u.uSmoke);
    bindTex(2, targets.noise, progs.scene.u.uNoise, gl.TEXTURE_3D);
    gl.uniform2f(progs.scene.u.uRes, W, H);
    gl.uniform4f(progs.scene.u.uRect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform1f(progs.scene.u.uTime, t);
    gl.uniform1f(progs.scene.u.uPush, L.push);
    gl.uniform1f(progs.scene.u.uLightX, L.light);
    gl.uniform1f(progs.scene.u.uFront, L.front);
    gl.uniform1f(progs.scene.u.uLines, L.lines);
    gl.uniform1f(progs.scene.u.uSub, L.sub);
    gl.uniform1f(progs.scene.u.uHalo, L.halo);
    gl.uniform1f(progs.scene.u.uSubSplit, SUBSPLIT);
    gl.uniform1f(progs.scene.u.uSpread, SPREAD);
    drawTri();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pts.prog.p);
    gl.uniform2f(pts.prog.u.uRes, W, H);
    gl.bindVertexArray(pts.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pts.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts.data);
    gl.drawArrays(gl.POINTS, 0, pts.n);
    gl.bindVertexArray(vao);
    gl.disable(gl.BLEND);

    if (quality.bloom) {
      fullscreen(progs.bright, targets.bA);
      bindTex(0, targets.scene.tex, progs.bright.u.uTex);
      gl.uniform2f(progs.bright.u.uTexel, 1 / W, 1 / H);
      gl.uniform1f(progs.bright.u.uThresh, hdr ? 0.62 : 0.42);
      drawTri();

      fullscreen(progs.blur, targets.bB);
      bindTex(0, targets.bA.tex, progs.blur.u.uTex);
      gl.uniform2f(progs.blur.u.uDir, 1.6 / bloomW, 0);
      drawTri();

      fullscreen(progs.blur, targets.bA);
      bindTex(0, targets.bB.tex, progs.blur.u.uTex);
      gl.uniform2f(progs.blur.u.uDir, 0, 1.6 / bloomH);
      drawTri();
    }

    fullscreen(progs.present, null);
    bindTex(0, targets.scene.tex, progs.present.u.uScene);
    bindTex(1, quality.bloom ? targets.bA.tex : targets.scene.tex, progs.present.u.uBloom);
    gl.uniform1f(progs.present.u.uTime, t);
    gl.uniform1f(progs.present.u.uFade, fade);
    gl.uniform1f(progs.present.u.uBloomAmt, quality.bloom ? (hdr ? 0.85 : 0.55) : 0.0);
    gl.uniform1f(progs.present.u.uGrain, 0.030);
    gl.uniform1f(progs.present.u.uCA, 0.0032);
    gl.uniform2f(progs.present.u.uRes, W, H);
    drawTri();
  }

  /* ============================ CANVAS2D ДУБЛЬ ============================ */
  var c2 = null, puff = null, grainTile = null, f2Embers = [];
  function init2D() {
    c2 = cv.getContext('2d');
    if (!c2) return false;
    var p = document.createElement('canvas'); p.width = p.height = 128;
    var pg = p.getContext('2d');
    var rg = pg.createRadialGradient(64, 64, 2, 64, 64, 62);
    rg.addColorStop(0, 'rgba(255,225,180,0.55)');
    rg.addColorStop(0.45, 'rgba(190,140,90,0.22)');
    rg.addColorStop(1, 'rgba(120,80,45,0)');
    pg.fillStyle = rg; pg.fillRect(0, 0, 128, 128);
    puff = p;
    var gt = document.createElement('canvas'); gt.width = gt.height = 128;
    var gg = gt.getContext('2d'), id = gg.createImageData(128, 128);
    for (var i = 0; i < 128 * 128; i++) {
      var v = 128 + (Math.random() - 0.5) * 90;
      id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 26;
    }
    gg.putImageData(id, 0, 0); grainTile = gt;
    f2Embers.length = 0;
    for (var k = 0; k < 320; k++) f2Embers.push(newEmber(true));
    return true;
  }
  var puffs = [];
  function initPuffs() {
    puffs.length = 0;
    for (var i = 0; i < 90; i++) {
      puffs.push({ x: Math.random(), y: 0.36 + Math.random() * 0.30,
        r: 0.10 + Math.random() * 0.26, ph: Math.random() * 6.283, sp: 0.4 + Math.random() });
    }
  }
  function render2D(t, L, fade) {
    var g = c2, w = W, h = H;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    var bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a0705'); bg.addColorStop(0.5, '#150e08'); bg.addColorStop(1, '#080604');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    var halo = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.55);
    halo.addColorStop(0, 'rgba(150,95,40,' + (0.22 * L.halo).toFixed(3) + ')');
    halo.addColorStop(1, 'rgba(120,70,30,0)');
    g.fillStyle = halo; g.fillRect(0, 0, w, h);

    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      var x = (p.x + t * 0.012 * p.sp) % 1.25 - 0.12;
      var grow = 1 - Math.max(0, Math.min(1, (L.build - x) / 0.28));
      var gone = Math.max(0, Math.min(1, (x - L.front + 0.10) / 0.34));
      var a = grow * gone * L.env * 0.55;
      if (a < 0.004) continue;
      var rr = p.r * w * (0.7 + 0.4 * Math.sin(t * 0.3 + p.ph));
      var yy = (p.y + Math.sin(t * 0.22 + p.ph) * 0.02) * h;
      g.globalAlpha = a;
      g.drawImage(puff, x * w - rr, yy - rr * 0.62, rr * 2, rr * 1.24);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';

    var fs = Math.min(w * 0.088, h * 0.20);
    var track = fs * 0.17;
    g.font = '700 ' + fs + 'px Georgia,"Times New Roman",serif';
    var word = 'MR. ДРОНДАРИУС', tw = 0, k;
    for (k = 0; k < word.length; k++) tw += g.measureText(word[k]).width;
    tw += track * (word.length - 1);
    if (tw > w * 0.92) {
      fs *= (w * 0.92) / tw; track = fs * 0.17;
      g.font = '700 ' + fs + 'px Georgia,"Times New Roman",serif';
      tw = 0;
      for (k = 0; k < word.length; k++) tw += g.measureText(word[k]).width;
      tw += track * (word.length - 1);
    }
    var x0 = (w - tw) / 2, y0 = h * 0.52;
    var lx = (L.light * 0.5 + 0.5);
    for (k = 0; k < word.length; k++) {
      var ch = word[k], cw = g.measureText(ch).width;
      var cxp = (x0 + cw / 2) / w;
      var rev = Math.max(0, Math.min(1, (L.front - cxp + 0.30) / 0.34));
      var vis = 0.18 + 0.82 * rev;
      g.globalAlpha = vis;
      g.fillStyle = 'rgba(0,0,0,0.85)';
      g.fillText(ch, x0 + 2, y0 + 3);
      var lg = g.createLinearGradient(x0, y0 - fs, x0 + cw, y0);
      var sheen = Math.exp(-Math.pow((cxp - lx) * 3.0, 2));
      lg.addColorStop(0, 'rgb(' + Math.round(70 + 150 * sheen) + ',' + Math.round(48 + 110 * sheen) + ',' + Math.round(28 + 60 * sheen) + ')');
      lg.addColorStop(1, 'rgb(48,33,20)');
      g.fillStyle = lg;
      g.fillText(ch, x0, y0);
      g.fillStyle = 'rgba(255,214,150,' + (0.30 * sheen).toFixed(3) + ')';
      g.fillText(ch, x0 - 1, y0 - 1.5);
      x0 += cw + track;
    }
    g.globalAlpha = 1;

    if (L.lines > 0.01) {
      var lw = tw * 1.02 * L.lines;
      g.fillStyle = 'rgba(206,158,92,' + (0.75 * L.lines).toFixed(3) + ')';
      g.fillRect((w - lw) / 2, y0 - fs * 1.02, lw, Math.max(1, h * 0.0022));
      g.fillRect((w - lw) / 2, y0 + fs * 0.30, lw, Math.max(1, h * 0.0022));
    }
    if (L.sub > 0.01) {
      g.globalAlpha = L.sub;
      var sfs = Math.max(10, fs * 0.16);
      g.font = '700 ' + sfs + 'px "Trebuchet MS",sans-serif';
      var sub = 'Д О Л Г И Й   П У Т Ь   Д О М О Й';
      g.fillStyle = 'rgba(190,150,100,0.85)';
      g.textAlign = 'center';
      g.fillText(sub, w / 2, y0 + fs * 0.62);
      g.textAlign = 'left';
      g.globalAlpha = 1;
    }

    g.globalCompositeOperation = 'lighter';
    for (var e = 0; e < f2Embers.length; e++) {
      var em = f2Embers[e];
      em.x += (em.vx + 0.05 + 0.14 * L.env) * 0.016;
      em.y += Math.sin(t * 1.6 + em.ph) * 0.0004;
      if (em.x > 1.1) { f2Embers[e] = newEmber(false); continue; }
      var al = Math.max(0, Math.min(1, (em.x - L.front + 0.3) * 2.2)) * L.env *
        (0.5 + 0.5 * Math.sin(t * 6 + em.ph));
      if (al < 0.02) continue;
      g.fillStyle = 'rgba(255,180,90,' + (al * 0.8).toFixed(3) + ')';
      g.beginPath(); g.arc(em.x * w, em.y * h, em.s * 0.5, 0, 6.283); g.fill();
    }
    g.globalCompositeOperation = 'source-over';

    if (grainTile) {
      g.globalAlpha = 0.5;
      var pat = g.createPattern(grainTile, 'repeat');
      g.fillStyle = pat;
      g.save(); g.translate((t * 60) % 128 - 128, (t * 37) % 128 - 128);
      g.fillRect(0, 0, w + 256, h + 256); g.restore();
      g.globalAlpha = 1;
    }
    var vg = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.72)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    if (fade < 1) { g.fillStyle = 'rgba(0,0,0,' + (1 - fade).toFixed(3) + ')'; g.fillRect(0, 0, w, h); }
  }

  /* ============================ РАЗМЕР ============================ */
  var mode = 'gl';
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, quality.dpr);
    var cw = Math.max(320, root.clientWidth || window.innerWidth);
    var chh = Math.max(240, root.clientHeight || window.innerHeight);
    var maxPix = 3600000;
    var scale = Math.sqrt(Math.min(1, maxPix / (cw * chh * dpr * dpr)));
    W = Math.max(320, Math.round(cw * dpr * scale));
    H = Math.max(240, Math.round(chh * dpr * scale));
    cv.width = W; cv.height = H;
    cv.style.width = '100%'; cv.style.height = '100%';
    if (mode === 'gl' && gl) allocTargets();
  }

  /* ============================ ИНТЕГРАЦИЯ С ИГРОЙ ============================ */
  var gameHooked = false, savedGain = null;
  function hookGame() {
    if (STANDALONE || gameHooked) return;
    gameHooked = true;
    try {
      if (typeof tick === 'function') {
        var bt = tick;
        tick = function () { if (active) return; bt.apply(this, arguments); };
      }
      if (typeof render === 'function') {
        var br = render;
        render = function () { if (active) return; br.apply(this, arguments); };
      }
      if (typeof A !== 'undefined' && A && A.master) {
        savedGain = A.master.gain.value;
        A.master.gain.value = 0;
      }
      if (typeof BTN !== 'undefined') for (var k in BTN) BTN[k] = 0;
    } catch (e) { }
  }
  function unhookGame() {
    try {
      if (typeof A !== 'undefined' && A && A.master && savedGain !== null) A.master.gain.value = savedGain;
      if (typeof last !== 'undefined') { last = 0; acc = 0; }
      if (typeof queueLayout === 'function') queueLayout();
    } catch (e) { }
  }

  /* ============================ ЦИКЛ ============================ */
  var active = true, playing = false, t0 = 0, tNow = 0, raf = 0, finished = false;
  var lastFrame = 0, acc = 0, slowFrames = 0, degraded = 0;
  var hiddenAt = 0;

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!playing) return;
    if (!lastFrame) lastFrame = now;
    var dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    tNow += dt;

    if (mode === 'gl') {
      if (dt > 0.036) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1);
      if (slowFrames > 40 && degraded < 2) {
        degraded++; slowFrames = 0;
        quality.smokeScale = degraded === 1 ? 0.55 : 0.42;
        quality.steps = degraded === 1 ? 32 : 24;
        quality.lsteps = 3;
        allocTargets();
      }
    }

    var t = Math.min(tNow, DUR);
    var L = timeline(t);
    var fade = Math.min(1, tNow / 0.5);
    if (!STANDALONE && tNow > DUR) fade = Math.max(0, 1 - (tNow - DUR) / FADE);
    if (skipping) fade = Math.max(0, fade - skipT / 0.42);

    audioFrame(t, L);
    audioCues(t, L);

    if (mode === 'gl') {
      stepEmbers(dt, t, L);
      renderGL(t, L, fade);
    } else {
      render2D(t, L, fade);
    }

    if (skipping) {
      skipT += dt;
      if (skipT > 0.45) { finish(); return; }
    } else if (!STANDALONE && tNow > DUR + FADE) { finish(); return; }
    else if (STANDALONE && tNow > DUR && !finished) {
      finished = true;
      elSkip.style.display = 'none';
      elAgain.style.display = 'block';
    }
    if (tNow > 1.2 && tNow < DUR - 0.4) elHint.classList.add('on');
    else elHint.classList.remove('on');
  }

  var skipping = false, skipT = 0;
  function skip() {
    if (!active || skipping) return;
    if (STANDALONE && tNow >= DUR) { restart(); return; }
    skipping = true; skipT = 0;
    elHint.classList.remove('on');
    if (AU.ready && AU.on) { tone(320, 160, 0.35, 'sine', 0.05); }
  }
  function restart() {
    tNow = 0; lastFrame = 0; skipping = false; skipT = 0; finished = false;
    resetCues();
    elSkip.style.display = 'block';
    elAgain.style.display = 'none';
    if (mode === 'gl') initEmbers(); else initPuffs();
  }
  function finish() {
    if (!active) return;
    active = false; playing = false;
    cancelAnimationFrame(raf);
    root.classList.add('out');
    unhookGame();
    try {
      if (AU.master) AU.master.gain.setTargetAtTime(0, AU.ctx.currentTime, 0.18);
      setTimeout(function () { try { AU.ctx.close(); } catch (e) { } }, 900);
    } catch (e) { }
    setTimeout(function () {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      if (gl) {
        try {
          delTarget(targets.smoke); delTarget(targets.scene);
          delTarget(targets.bA); delTarget(targets.bB);
          gl.deleteTexture(sdfTex); gl.deleteTexture(targets.noise);
          var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        } catch (e) { }
      }
      if (root.parentNode) root.parentNode.removeChild(root);
      if (st.parentNode) st.parentNode.removeChild(st);
      window.__shampIntroDone = true;
    }, 700);
  }

  function onKey(e) {
    if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); }
    audioResume();
    if (STANDALONE && e.code === 'KeyR') { restart(); return; }
    skip();
  }
  var rsT = 0;
  function onResize() { clearTimeout(rsT); rsT = setTimeout(resize, 120); }
  function onVis() {
    if (document.hidden) { hiddenAt = performance.now(); }
    else if (hiddenAt) { lastFrame = 0; hiddenAt = 0; }
  }

  elSnd.addEventListener('click', function (e) {
    e.stopPropagation();
    audioInit();
    if (AU.ctx && AU.ctx.state === 'suspended') { AU.on = true; audioResume(); }
    else { AU.on = !AU.on; if (AU.master) AU.master.gain.value = AU.on ? 0.85 : 0; }
    syncSndBtn();
  });
  elSkip.addEventListener('click', function (e) { e.stopPropagation(); audioResume(); skip(); });
  elAgain.addEventListener('click', function (e) { e.stopPropagation(); audioResume(); restart(); });
  root.addEventListener('pointerdown', function () { audioResume(); skip(); });
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVis);

  /* ============================ ЗАПУСК ============================ */
  function begin() {
    hookGame();
    resize();
    if (mode === 'gl') initEmbers(); else { initPuffs(); }
    elLoad.style.display = 'none';
    root.classList.add('on');
    syncSndBtn();
    playing = true;
    lastFrame = 0;
    if (REDUCED) { tNow = DUR - 1.2; }
    raf = requestAnimationFrame(loop);
    setTimeout(function () { if (AU.ctx && AU.ctx.state === 'running') syncSndBtn(); }, 400);
  }

  function boot() {
    if (SKIP_PARAM) { active = false; if (root.parentNode) root.parentNode.removeChild(root); return; }
    root.classList.add('on');
    audioInit();

    var ok = false;
    try { ok = initGL(); } catch (e) { ok = false; gl = null; }
    if (!ok) {
      mode = '2d';
      if (!init2D()) { finish(); return; }
      progress(1, 'ГОТОВИМ ЗАСТАВКУ');
      setTimeout(begin, 60);
      return;
    }

    var lat = new Float32Array(NN * NN * NN);
    for (var i = 0; i < lat.length; i++) lat[i] = Math.random();
    var z = 0, phase = 0;
    function work() {
      var t0w = performance.now();
      while (performance.now() - t0w < 22) {
        if (phase === 0) {
          var z1 = Math.min(NN, z + 2);
          buildNoiseSlice(lat, z, z1);
          z = z1;
          progress(0.05 + 0.62 * (z / NN), 'ТКУ ДЫМ');
          if (z >= NN) { phase = 1; uploadNoise(); }
        } else if (phase === 1) {
          buildSDF(function () { });
          uploadSDF();
          phase = 2;
          progress(0.94, 'ВЫРЕЗАЮ БУКВЫ');
        } else {
          progress(1, 'ГОТОВО');
          begin();
          return;
        }
      }
      requestAnimationFrame(work);
    }
    requestAnimationFrame(work);
  }

  cv.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    if (!active) return;
    mode = '2d'; gl = null;
    if (!init2D()) { finish(); return; }
    initPuffs(); resize();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ShampIntro = { skip: skip, replay: restart, finish: finish };
})();
