// www/js/hall.js — мост в эталонный зал и починка выходов между залами.
// Грузится после ui.js. Ничего не объявляет повторно: только обёртки функций.
'use strict';
(function () {
  if (window.__shampHall) return;
  window.__shampHall = true;

  var T = (typeof TILE === 'number') ? TILE : 32;
  var CW = (typeof RW === 'number') ? RW : 128;
  var CH = (typeof RH === 'number') ? RH : 96;

  /* ================= 1. ВЫХОДЫ НЕ ЗАВАЛИВАЮТСЯ ОБЪЕКТАМИ ================= */

  function featBox(f) {
    var p = 10;
    if (!f || !f.k) return null;
    if (f.k === 'boulder') return [f.cx - f.rx - p, f.cy - f.ry - p, f.cx + f.rx + p, f.cy + f.ry + p];
    if (f.k === 'log') {
      var dx = Math.cos(f.a) * f.L / 2, dy = Math.sin(f.a) * f.L / 2;
      return [Math.min(f.cx - dx, f.cx + dx) - f.r - p, Math.min(f.cy - dy, f.cy + dy) - f.r - p,
        Math.max(f.cx - dx, f.cx + dx) + f.r + p, Math.max(f.cy - dy, f.cy + dy) + f.r + p];
    }
    if (f.k === 'mushroom') return [f.cx - f.rx - p, f.capY - f.ry * 2 - p, f.cx + f.rx + p, f.base + p];
    if (f.k === 'arch') return [f.x1 - f.th - p, f.top - f.h * 0.35 - p, f.x2 + f.th + p, f.base + p];
    if (f.k === 'trunk') return [f.cx - f.w * 3.4 - p, f.y2 - f.h - 60 - p, f.cx + f.w * 3.4 + p, f.y2 + p];
    if (f.k === 'shelf') return [f.x1 - p, f.y - 12 - p, f.x2 + p, f.y + f.th + 34 + p];
    if (f.k === 'stalag') return [f.cx - f.rx - p, f.base - f.h - 26 - p, f.cx + f.rx + p, f.base + p];
    if (f.k === 'fern') return [f.cx - f.L - p, f.base - f.L - p, f.cx + f.L + p, f.base + p];
    if (f.k === 'pond') return [f.x1 - p, f.y - 34 - p, f.x2 + p, f.y + f.h + p];
    return null;
  }

  function fixDoors(r) {
    if (!r || !r.grid || r.__gateFixed) return;
    var G = r.grid, OW = r.owner, ex = r.exits || {};
    var maze = (r.kind === 'combat');
    var fy = maze ? 15 : 28;
    var zones = [];

    function isOpen(x, y) {
      return x >= 0 && y >= 0 && x < CW && y < CH && G[y] && G[y][x] !== '#';
    }
    function set(x, y, c) {
      if (x < 0 || y < 0 || x >= CW || y >= CH || !G[y]) return;
      G[y][x] = c;
      if (OW && OW[y]) OW[y][x] = -1;
    }
    function carve(x0, x1, y0, y1) {
      for (var y = Math.max(0, y0); y <= Math.min(CH - 1, y1); y++)
        for (var x = Math.max(0, x0); x <= Math.min(CW - 1, x1); x++) set(x, y, '.');
    }

    if (ex.left) {
      var xl = 10;
      while (xl < CW - 2 && !isOpen(xl, 13)) xl++;
      carve(0, xl, 10, 14);
      carve(5, 9, 10, fy - 1);
      for (var yl = 10; yl <= fy - 1; yl++) set(7, yl, '~');
      for (var fx = 0; fx <= 9; fx++) set(fx, fy, '#');
      zones.push([0, Math.max(xl, 10), 9, fy - 1]);
    }
    if (ex.right) {
      var xr = CW - 11;
      while (xr > 1 && !isOpen(xr, 13)) xr--;
      carve(xr, CW - 1, 10, 14);
      carve(CW - 10, CW - 6, 10, fy - 1);
      for (var yr = 10; yr <= fy - 1; yr++) set(CW - 8, yr, '~');
      for (var fx2 = CW - 10; fx2 <= CW - 1; fx2++) set(fx2, fy, '#');
      zones.push([Math.min(xr, CW - 11), CW - 1, 9, fy - 1]);
    }
    if (ex.up) {
      var yu = 10;
      while (yu < CH - 2 && !isOpen(19, yu)) yu++;
      carve(17, 22, 0, yu);
      for (var yv = 0; yv <= yu; yv++) set(19, yv, '~');
      zones.push([16, 23, 0, Math.max(yu, 14)]);
    }
    if (ex.down) {
      var yd = CH - 8;
      while (yd > 2 && !isOpen(19, yd)) yd--;
      carve(17, 22, yd, CH - 1);
      for (var yw = yd; yw <= CH - 4; yw++) set(19, yw, '~');
      var k = 0;
      for (var ys = yd + 3; ys < CH - 4; ys += 3) {
        var lx = 19 + ((k % 2) ? 2 : -2);
        if (lx > 0 && lx < CW - 1) set(lx, ys, '=');
        k++;
      }
      set(16, CH - 3, '#'); set(17, CH - 3, '#');
      set(22, CH - 3, '#'); set(23, CH - 3, '#');
      zones.push([16, 23, Math.min(yd, CH - 8), CH - 1]);
    }
    if (!zones.length) { r.__gateFixed = true; return; }

    if (r.feats && r.feats.length) {
      var keep = [];
      for (var i = 0; i < r.feats.length; i++) {
        var b = featBox(r.feats[i]), bad = false;
        if (b) {
          for (var z = 0; z < zones.length; z++) {
            var q = zones[z];
            if (b[0] < (q[1] + 1) * T && b[2] > q[0] * T && b[1] < (q[3] + 1) * T && b[3] > q[2] * T) { bad = true; break; }
          }
        }
        if (!bad) keep.push(r.feats[i]);
      }
      r.feats = keep;
    }

    for (var zi = 0; zi < zones.length; zi++) {
      var zn = zones[zi];
      for (var yy = Math.max(0, zn[2]); yy <= Math.min(CH - 1, zn[3]); yy++) {
        for (var xx = Math.max(0, zn[0]); xx <= Math.min(CW - 1, zn[1]); xx++) {
          var c = G[yy][xx];
          if (c === '^' || c === 'B' || c === 'G' || c === 'X') set(xx, yy, '.');
        }
      }
    }
    if (r.bouncers && r.bouncers.length) {
      r.bouncers = r.bouncers.filter(function (b) {
        return G[b.ty] && G[b.ty][b.tx] === 'B';
      });
    }
    if (r.surf) {
      for (var sx = 0; sx < CW; sx++) {
        var sy = CH - 2;
        for (var syy = 2; syy < CH - 1; syy++) {
          if (G[syy][sx] === '#' && G[syy - 1][sx] === '.') { sy = syy; break; }
        }
        r.surf[sx] = sy;
      }
    }
    r.__gateFixed = true;
  }

  if (typeof renderRoomCanvas === 'function') {
    var baseRoomCanvas = renderRoomCanvas;
    renderRoomCanvas = function (r) {
      try { fixDoors(r); } catch (e) {}
      return baseRoomCanvas.apply(this, arguments);
    };
  }

  /* ================= 2. ПЕРЕХОД СРАБАТЫВАЕТ У САМОГО КРАЯ ================= */

  if (typeof updPlayer === 'function' && typeof goRoom === 'function') {
    var baseUpdPlayer = updPlayer;
    updPlayer = function () {
      baseUpdPlayer.apply(this, arguments);
      try {
        if (typeof room === 'undefined' || !room || typeof player === 'undefined' || !player) return;
        if (typeof trans !== 'undefined' && trans > 0) return;
        if (player.dead) return;
        var ex = room.exits || {};
        var px = player.x, py = player.y, pw = player.w, ph = player.h;
        var cx = px + pw / 2, cy = py + ph / 2;
        var dir = null;
        if (ex.left && px <= 36 && cy > 9 * T && cy < 17 * T) dir = 'left';
        else if (ex.right && px + pw >= CW * T - 36 && cy > 9 * T && cy < 17 * T) dir = 'right';
        else if (ex.up && py <= 36 && cx > 16 * T && cx < 24 * T) dir = 'up';
        else if (ex.down && py + ph >= CH * T - 40 && cx > 15 * T && cx < 25 * T) dir = 'down';
        if (!dir) return;
        if (room.kind !== 'boss' && !room.mini) room.locked = false;
        goRoom(dir);
      } catch (e) {}
    };
  }

  /* ================= 3. МОСТ В ЭТАЛОННЫЙ ЗАЛ ================= */

  var hallOpen = false, wrap = null;

  var st = document.createElement('style');
  st.id = 'hallBridgeStyle';
  st.textContent = [
    '#hallWrap{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#0b1614}',
    '#hallBar{flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:6px 10px;',
    'background:linear-gradient(180deg,#1a2f24,#0d1c17);border-bottom:2px solid #3a5443}',
    '#hallBack{border:2px solid #5fa85c;border-radius:10px;padding:8px 13px;cursor:pointer;',
    'background:linear-gradient(180deg,#274734,#13251d);color:#f7f2e2;',
    'font:800 12px/1 Comfortaa,Nunito,"Trebuchet MS",sans-serif;letter-spacing:.12em;transition:.15s}',
    '#hallBack:hover{border-color:#f5c455;color:#f5c455;transform:translateY(-1px)}',
    '#hallName{color:#cfc2a2;font:700 11.5px/1 Comfortaa,Nunito,sans-serif;letter-spacing:.18em;white-space:nowrap;',
    'overflow:hidden;text-overflow:ellipsis}',
    '#hallHint{margin-left:auto;color:#7f9c8b;font:700 10.5px/1 Comfortaa,Nunito,sans-serif;letter-spacing:.1em;white-space:nowrap}',
    '#hallBody{position:relative;flex:1 1 auto;min-height:0}',
    '#hallFrame{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#0b1614}',
    '#hallMsg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;',
    'padding:22px;color:#b9cfbe;font:700 13px/1.7 Comfortaa,Nunito,sans-serif;letter-spacing:.06em}',
    '#hallMsg b{color:#f5c455}',
    '@media (max-width:760px){#hallHint{display:none}}'
  ].join('');
  document.head.appendChild(st);

  function gameAudio(v) {
    try {
      if (typeof A !== 'undefined' && A && A.master) A.master.gain.value = v;
    } catch (e) {}
  }
  function restoreAudio() {
    try {
      if (typeof A !== 'undefined' && A && A.master) A.master.gain.value = A.on ? 0.5 : 0;
    } catch (e) {}
  }
  function clearInput() {
    try {
      if (typeof BTN !== 'undefined') for (var k in BTN) BTN[k] = 0;
      if (typeof stickRelease === 'function') stickRelease();
    } catch (e) {}
  }

  function closeHall() {
    if (!hallOpen) return;
    hallOpen = false;
    if (wrap) {
      var f = wrap.querySelector('#hallFrame');
      if (f) { try { f.src = 'about:blank'; } catch (e) {} }
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }
    wrap = null;
    restoreAudio();
    clearInput();
    try { last = 0; acc = 0; } catch (e) {}
    try { window.focus(); } catch (e) {}
    try { if (typeof queueLayout === 'function') queueLayout(); } catch (e) {}
  }

  function mountFrame(body, msg) {
    var f = document.createElement('iframe');
    f.id = 'hallFrame';
    f.setAttribute('allow', 'autoplay; fullscreen');
    f.setAttribute('title', 'Собор Мицелия');
    f.addEventListener('load', function () {
      if (msg && msg.parentNode) msg.parentNode.removeChild(msg);
      try { f.contentWindow.focus(); } catch (e) {}
    });
    body.appendChild(f);
    f.src = 'hall.html';
  }

  function openHall() {
    if (hallOpen) return;
    hallOpen = true;
    clearInput();
    gameAudio(0);

    wrap = document.createElement('div');
    wrap.id = 'hallWrap';
    wrap.innerHTML =
      '<div id="hallBar">' +
      '<button id="hallBack" type="button">&#8592; В ЛЕС</button>' +
      '<span id="hallName">СОБОР МИЦЕЛИЯ · ЭТАЛОННЫЙ ЗАЛ</span>' +
      '<span id="hallHint">ESC — ПАУЗА ЗАЛА · R — ЗАНОВО</span>' +
      '</div><div id="hallBody"><div id="hallMsg">Лес расступает…</div></div>';
    document.body.appendChild(wrap);
    wrap.querySelector('#hallBack').addEventListener('click', function (e) {
      e.preventDefault();
      try { if (typeof SFX !== 'undefined') SFX.ui(); } catch (err) {}
      closeHall();
    });

    var body = wrap.querySelector('#hallBody');
    var msg = wrap.querySelector('#hallMsg');

    var settled = false;
    function go() { if (!settled) { settled = true; mountFrame(body, msg); } }
    function missing() {
      if (settled) return;
      settled = true;
      msg.innerHTML = 'В репозитории нет файла <b>www/hall.html</b>.<br>' +
        'Добавь его в папку www — и собор откроется прямо отсюда.';
    }
    try {
      fetch('hall.html', { cache: 'no-store' }).then(function (r) {
        if (r && r.ok) go(); else missing();
      }).catch(go);
    } catch (e) { go(); }
    setTimeout(function () { if (!settled) go(); }, 2500);
  }

  if (typeof tick === 'function') {
    var baseTick = tick;
    tick = function () { if (hallOpen) return; baseTick.apply(this, arguments); };
  }
  if (typeof render === 'function') {
    var baseRender = render;
    render = function () { if (hallOpen) return; baseRender.apply(this, arguments); };
  }
  if (typeof togglePause === 'function') {
    var baseTogglePause = togglePause;
    togglePause = function () { if (hallOpen) { closeHall(); return; } baseTogglePause.apply(this, arguments); };
  }

  function addButton(panel, afterId, label) {
    if (!panel || panel.querySelector('.hallbtn')) return;
    var b = document.createElement('button');
    b.className = 'btn hallbtn';
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', function (e) {
      e.preventDefault();
      try { if (typeof aInit === 'function') aInit(); if (typeof aResume === 'function') aResume(); } catch (err) {}
      try { if (typeof SFX !== 'undefined') SFX.ui(); } catch (err) {}
      openHall();
    });
    var anchor = afterId ? document.getElementById(afterId) : null;
    if (anchor && anchor.parentNode === panel && anchor.nextSibling) panel.insertBefore(b, anchor.nextSibling);
    else if (anchor && anchor.parentNode === panel) panel.appendChild(b);
    else panel.appendChild(b);
  }

  function installButtons() {
    var t = document.querySelector('#ovTitle .panel');
    addButton(t, 'bPlay', 'ЭТАЛОННЫЙ ЗАЛ');
    var p = document.querySelector('#ovPause .panel');
    addButton(p, 'bMap', 'ЭТАЛОННЫЙ ЗАЛ');
  }

  installButtons();
  setTimeout(installButtons, 400);
  setTimeout(installButtons, 1500);

  window.addEventListener('keydown', function (e) {
    if (hallOpen && e.code === 'Escape') { closeHall(); e.preventDefault(); }
  });
  window.addEventListener('pagehide', closeHall);
})();
