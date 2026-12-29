// www/js/levels.js — V2: биом-лабиринт 128×96. Залы, связанных ходов, шахты с нитями,
// тупики с наградами, эрозия стен. Стиль прежний, но пространство требует изучения.
'use strict';

const TPL = {};
function T(n, s) { TPL[n] = s.split('\n').filter(function (r) { return r.length > 0; }); }
T('hub', `
........................
....=====......=====....
........................
..==................==..
........................
....##############......
...################.....
........................
..==..............==....
........................
....====......====......
........................`);

const FUNNY = [
  'ПОДЛЕСОК ИМЕНИ МОКРИЦЫ', 'ТРИ ПНЯ И ОДНО НЕДОРАЗУМЕНИЕ', 'ЛИПКАЯ ЛУЖА НЕУДАЧ',
  'КОЛОДЕЦ ЗАБЫТЫХ ЗОНТИКОВ', 'ПОДВАЛ ЗАБЫВЧИВОСТИ', 'ОБЛАЧНЫЙ ТУПИК', 'КРОНА ПЕНСИОНЕРОВ-СВЕТЛЯЧКОВ',
  'ГАЛЕРЕЯ НЕУДАВШИХСЯ СПОР', 'ТРОПА, КОТОРАЯ ПЕРЕДУМАЛА', 'МОХОВАЯ ПРИЁМНАЯ', 'СКЛАД ЖЕЛУДЕЙ (ПУСТО)',
  'ВЕТКА СОМНИТЕЛЬНОЙ НАДЁЖНОСТИ', 'ЗАЛЕЖЬ ВЕЖЛИВЫХ МУХОМОРОВ', 'ПЕНЬКИНА ЗАВОДЬ',
  'ДОЛГАЯ ПОЛЯНА ОЖИДАНИЯ', 'САРКОФАГ ОДНОГО ЖЕЛУДЯ', 'ПЕРЕВАЛ УСТАВШИХ СПОР',
  'ХОДЫ, КОТОРЫЕ НЕ СПРАШИВАЛИ', 'ГРИБНИЦА ДЕРЖИТ СЕКРЕТ', 'НИЖНИЙ ЯРУС БЕЗЫМЯННЫХ'
];
const NAMES = {
  hub: 'КОСТЁР МИЦЕЛИЯ', shrine: 'СВЯТИЛИЩЕ', chest: 'ТАЙНИК ГРИБНИЦЫ',
  fire: 'ТИХАЯ ЗАВОДЬ', boss: 'СЕРДЦЕ МИЦЕЛИЯ'
};

function key(x, y) { return x + ',' + y; }
let world = null;

function vn(x, s) {
  const i = Math.floor(x), f = x - i;
  const a = hash2(i, s) % 1000 / 1000, b = hash2(i + 1, s) % 1000 / 1000;
  const t = f * f * (3 - 2 * f);
  return (a + (b - a) * t) * 2 - 1;
}

function genWorld(depth) {
  srand((Date.now() ^ (depth * 7919)) >>> 0);
  const cells = {}, list = [], dirs = [[1, 0], [-1, 0], [0, -1], [0, 1]];
  function add(x, y) {
    const r = { gx: x, gy: y, kind: 'combat', exits: {}, seen: false, visited: false, killed: {}, built: false };
    cells[key(x, y)] = r; list.push(r); return r;
  }
  add(0, 0).kind = 'hub';
  const target = Math.min(24, 14 + depth * 2);
  let guard = 0;
  while (list.length < target && guard++ < 900) {
    const b = pick(list), d = pick(dirs), nx = b.gx + d[0], ny = b.gy + d[1];
    if (cells[key(nx, ny)] || Math.abs(nx) > 4 || Math.abs(ny) > 4) continue;
    add(nx, ny);
  }
  list.forEach(function (r) { r.dist = 99; });
  cells['0,0'].dist = 0;
  const q = [cells['0,0']];
  while (q.length) {
    const r = q.shift();
    dirs.forEach(function (d) {
      const n = cells[key(r.gx + d[0], r.gy + d[1])];
      if (n && n.dist > r.dist + 1) { n.dist = r.dist + 1; q.push(n); }
    });
  }
  const boss = list.slice().sort(function (a, b) { return b.dist - a.dist; })[0];
  boss.kind = 'boss';
  const mid = list.filter(function (r) { return r.kind === 'combat'; }).sort(function (a, b) { return a.dist - b.dist; });
  for (let i = 0; i < 3 && mid.length; i++) {
    const idx = clamp(Math.floor((i + 1) * mid.length / 4.2), 0, mid.length - 1);
    const r = mid.splice(idx, 1)[0]; r.kind = 'shrine'; r.shrine = i;
  }
  for (let i = 0; i < 2 && mid.length; i++) mid.splice(Math.floor(rnd() * mid.length), 1)[0].kind = 'chest';
  if (mid.length) mid.splice(Math.floor(mid.length / 2), 1)[0].kind = 'fire';
  const names = FUNNY.slice();
  list.forEach(function (r) {
    dirs.forEach(function (d, i) {
      const n = cells[key(r.gx + d[0], r.gy + d[1])];
      if (n) r.exits[['right', 'left', 'up', 'down'][i]] = key(n.gx, n.gy);
    });
    r.bi = biomeOf(r.gy);
    if (r.kind === 'combat') {
      const ni = Math.floor(rnd() * names.length);
      r.name = names.splice(ni, 1)[0] || ('ЛЕС ' + (1 + Math.abs(r.gx * 3 + r.gy)));
      r.sub = r.bi === 0 ? 'КОРНЕВЫЕ КОЛОДЦЫ' : (r.bi === 2 ? 'ГНИЛАЯ КРОНА' : 'ПОДЛЕСОК');
    } else {
      r.name = NAMES[r.kind];
      r.sub = r.kind === 'boss' ? 'ЗДЕСЬ ЖИВЕТ МАТЕРЬ' : 'ТИХОЕ МЕСТО';
    }
    r.seed = hash2(r.gx + 31, r.gy + 57);
  });
  return { cells: cells, list: list, boss: boss, start: cells['0,0'], depth: depth };
}

function solidChar(c) { return c === '#' || c === 'G' || c === 'X'; }

function spotNear(spots, ty, tx) {
  let best = null, bs = 1e9;
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i], sc = Math.abs(s.ty - ty) * 3 + Math.abs(s.tx - tx);
    if (sc < bs) { bs = sc; best = s; }
  }
  return best || { x: 19 * TILE + 16, y: 28 * TILE, tx: 19, ty: 28 };
}

function makeRaster(grid, owner, id) {
  const set = function (tx, ty, ch) {
    if (tx < 1 || ty < 1 || tx >= RW - 1 || ty >= RH - 1) return;
    grid[ty][tx] = ch; owner[ty][tx] = id;
  };
  return {
    blob: function (cx, cy, rx, ry, s, ch) {
      const x0 = Math.max(1, Math.floor((cx - rx) / TILE)), x1 = Math.min(RW - 2, Math.ceil((cx + rx) / TILE));
      const y0 = Math.max(1, Math.floor((cy - ry) / TILE)), y1 = Math.min(RH - 2, Math.ceil((cy + ry) / TILE));
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          if (blobHit(tx * TILE + 16, ty * TILE + 16, cx, cy, Math.max(6, rx - 9), Math.max(6, ry - 9), s)) set(tx, ty, ch);
        }
      }
    },
    caps: function (x1, y1, x2, y2, r, ch) {
      const xa = Math.max(1, Math.floor((Math.min(x1, x2) - r) / TILE)), xb = Math.min(RW - 2, Math.ceil((Math.max(x1, x2) + r) / TILE));
      const ya = Math.max(1, Math.floor((Math.min(y1, y2) - r) / TILE)), yb = Math.min(RH - 2, Math.ceil((Math.max(y1, y2) + r) / TILE));
      for (let ty = ya; ty <= yb; ty++) {
        for (let tx = xa; tx <= xb; tx++) {
          if (segDist(tx * TILE + 16, ty * TILE + 16, x1, y1, x2, y2) <= Math.max(4, r - 8)) set(tx, ty, ch);
        }
      }
    },
    cone: function (cx, base, rx, h) {
      const y0 = Math.max(1, Math.floor((base - h) / TILE)), y1 = Math.min(RH - 2, Math.floor(base / TILE));
      for (let ty = y0; ty <= y1; ty++) {
        const y = ty * TILE + 16, t = clamp((base - y) / h, 0, 1), w = rx * (1 - t) - 8;
        if (w <= 0) continue;
        const xa = Math.max(1, Math.floor((cx - w) / TILE)), xb = Math.min(RW - 2, Math.ceil((cx + w) / TILE));
        for (let tx = xa; tx <= xb; tx++) if (Math.abs(tx * TILE + 16 - cx) <= w) set(tx, ty, '#');
      }
    },
    row: function (ty, xa, xb, ch) {
      for (let tx = Math.max(1, xa); tx <= Math.min(RW - 2, xb); tx++) set(tx, ty, ch);
    },
    set: set
  };
}

function buildRoom(r) {
  if (r.built) { if (!r.canvas) renderRoomCanvas(r); return r; }
  const S = r.seed % 9973, bi = r.bi;
  const grid = [], owner = [];
  for (let y = 0; y < RH; y++) {
    const a = [], b = [];
    for (let x = 0; x < RW; x++) { a.push('#'); b.push(-1); }
    grid.push(a); owner.push(b);
  }

  const feats = [];
  let fid = 1;
  function push(f) { f.id = fid++; feats.push(f); return f; }
  function carve(x0, x1, y0, y1) {
    for (let y = Math.max(1, y0); y <= Math.min(RH - 2, y1); y++) {
      for (let x = Math.max(1, x0); x <= Math.min(RW - 2, x1); x++) {
        grid[y][x] = '.'; owner[y][x] = -1;
      }
    }
  }
  function isOpen(x, y) {
    return x >= 0 && y >= 0 && x < RW && y < RH && grid[y][x] === '.';
  }

  const GC = 8, GR = 7, CW = 16;
  const floorOf = function (row) { return row * 13 + 15; };
  const cellCx = function (c) { return c * CW + 8; };
  const chambers = [];
  const links = [];
  const degree = [];
  for (let i = 0; i < GC * GR; i++) degree.push(0);
  const ci = function (c, row) { return row * GC + c; };

  function chamber(c, row, seed) {
    const fy = floorOf(row);
    const cx = cellCx(c);
    const w = 11 + (hash2(c * 7 + row * 13, seed) % 5);
    const xa = Math.max(1, cx - Math.floor(w / 2));
    const xb = Math.min(RW - 2, cx + Math.floor(w / 2));
    for (let x = xa; x <= xb; x++) {
      const t = (x - xa) / Math.max(1, xb - xa);
      const dome = Math.sin(t * Math.PI);
      const h = Math.round(5 + dome * 4 + vn(x * 0.19, seed + c * 31) * 1.5);
      const top = Math.max(2, fy - clamp(h, 4, 10));
      carve(x, x, top, fy - 1);
    }
    const ch = { c: c, row: row, xa: xa, xb: xb, fy: fy, cx: cx };
    chambers.push(ch);
    return ch;
  }

  const maze = r.kind === 'combat';

  if (maze) {
    const seen = [];
    for (let i = 0; i < GC * GR; i++) seen.push(false);
    const stack = [[0, 0]];
    seen[ci(0, 0)] = true;
    while (stack.length) {
      const cur = stack[stack.length - 1];
      const c = cur[0], row = cur[1];
      const opts = [];
      if (c > 0 && !seen[ci(c - 1, row)]) opts.push([c - 1, row]);
      if (c < GC - 1 && !seen[ci(c + 1, row)]) opts.push([c + 1, row]);
      if (row > 0 && !seen[ci(c, row - 1)]) opts.push([c, row - 1]);
      if (row < GR - 1 && !seen[ci(c, row + 1)]) opts.push([c, row + 1]);
      if (!opts.length) { stack.pop(); continue; }
      const nx = opts[Math.floor(rnd() * opts.length)];
      seen[ci(nx[0], nx[1])] = true;
      links.push([c, row, nx[0], nx[1]]);
      degree[ci(c, row)]++; degree[ci(nx[0], nx[1])]++;
      stack.push(nx);
    }
    for (let row = 0; row < GR; row++) {
      for (let c = 0; c < GC; c++) {
        if (c < GC - 1 && rnd() < 0.14) {
          let dup = false;
          for (let i = 0; i < links.length; i++) {
            const L = links[i];
            if ((L[0] === c && L[1] === row && L[2] === c + 1 && L[3] === row) ||
                (L[2] === c && L[3] === row && L[0] === c + 1 && L[1] === row)) dup = true;
          }
          if (!dup) { links.push([c, row, c + 1, row]); degree[ci(c, row)]++; degree[ci(c + 1, row)]++; }
        }
        if (row < GR - 1 && rnd() < 0.10) {
          let dup = false;
          for (let i = 0; i < links.length; i++) {
            const L = links[i];
            if ((L[0] === c && L[1] === row && L[2] === c && L[3] === row + 1) ||
                (L[2] === c && L[3] === row && L[0] === c && L[1] === row + 1)) dup = true;
          }
          if (!dup) { links.push([c, row, c, row + 1]); degree[ci(c, row)]++; degree[ci(c, row + 1)]++; }
        }
      }
    }
    const map = {};
    for (let row = 0; row < GR; row++) {
      for (let c = 0; c < GC; c++) map[ci(c, row)] = chamber(c, row, S);
    }
    for (let i = 0; i < links.length; i++) {
      const L = links[i];
      const A2 = map[ci(L[0], L[1])], B2 = map[ci(L[2], L[3])];
      if (L[1] === L[3]) {
        const left = A2.xb < B2.xa ? A2 : B2;
        const right = A2.xb < B2.xa ? B2 : A2;
        const fy = A2.fy;
        carve(left.xb, right.xa, fy - 4, fy - 1);
        if (right.xa - left.xb > 5) {
          const mx = Math.floor((left.xb + right.xa) / 2);
          const f = push({ k: 'stalag', cx: mx * TILE + 16, base: fy * TILE + 6, rx: ri(20, 34), h: ri(60, 110) });
          makeRaster(grid, owner, f.id).cone(f.cx, f.base, f.rx, f.h);
        }
      } else {
        const up = A2.fy < B2.fy ? A2 : B2;
        const dn = A2.fy < B2.fy ? B2 : A2;
        const cx = up.cx;
        carve(cx - 1, cx + 1, up.fy - 3, dn.fy - 1);
        for (let y = up.fy - 6; y <= dn.fy - 1; y++) {
          if (y >= 1 && y < RH - 1) { grid[y][cx] = '~'; owner[y][cx] = -1; }
        }
        let k = 0;
        for (let y = up.fy + 2; y < dn.fy - 1; y += 3) {
          const side = (k % 2) ? 1 : -1;
          const lx = cx + side;
          if (lx >= 1 && lx < RW - 1 && grid[y][lx] === '.') { grid[y][lx] = '='; owner[y][lx] = -1; }
          k++;
        }
      }
    }
    for (let y = 2; y < RH - 2; y++) {
      for (let x = 1; x < RW - 1; x++) {
        if (grid[y][x] !== '#') continue;
        const n = fbm(x * 0.09, y * 0.09, 64, S % 97, 3);
        if (grid[y + 1][x] === '.' && n > 0.56) { grid[y][x] = '.'; owner[y][x] = -1; continue; }
        if (grid[y - 1][x] === '#' && (grid[y][x - 1] === '.' || grid[y][x + 1] === '.') && n > 0.62) {
          grid[y][x] = '.'; owner[y][x] = -1;
        }
      }
    }
  } else {
    const fy = 28;
    for (let x = 1; x < RW - 1; x++) {
      const h = Math.round(16 + vn(x * 0.07, S) * 3.4 + vn(x * 0.21, S + 41) * 1.8);
      carve(x, x, Math.max(2, fy - clamp(h, 12, 21)), fy - 1);
    }
    chambers.push({ c: 0, row: 0, xa: 1, xb: RW - 2, fy: fy, cx: Math.floor(RW / 2) });
    for (let x = 10; x < RW - 10; x += 17) {
      const w = ri(4, 8), py = fy - ri(5, 9);
      carve(x, x + w, py, py);
      for (let k = 0; k < w; k++) { grid[py][x + k] = '='; owner[py][x + k] = -1; }
    }
    const vineCols = [6, 19, 34, 50, 66, 82, 98, 114, 122];
    for (let i = 0; i < vineCols.length; i++) {
      const cx = vineCols[i];
      if (cx < 1 || cx >= RW - 1) continue;
      for (let y = 4; y <= fy - 1; y++) { grid[y][cx] = '~'; owner[y][cx] = -1; }
    }
    if (r.exits.down) {
      carve(18, 21, fy - 3, RH - 2);
      for (let y = fy - 6; y <= RH - 4; y++) { grid[y][19] = '~'; owner[y][19] = -1; }
      let k = 0;
      for (let y = fy + 3; y < RH - 4; y += 3) {
        const lx = 19 + ((k % 2) ? 2 : -2);
        if (lx >= 1 && lx < RW - 1) { grid[y][lx] = '='; owner[y][lx] = -1; }
        k++;
      }
    }
  }

  const ex = r.exits;
  if (ex.left) {
    carve(0, 4, 11, 14);
    for (let x = 1; x <= 4; x++) { grid[15][x] = '#'; owner[15][x] = -1; }
    carve(4, 9, 11, 14);
  }
  if (ex.right) {
    carve(RW - 5, RW - 1, 11, 14);
    for (let x = RW - 5; x <= RW - 2; x++) { grid[15][x] = '#'; owner[15][x] = -1; }
    carve(RW - 10, RW - 5, 11, 14);
  }
  if (ex.up) {
    carve(18, 21, 0, 14);
    for (let y = 1; y <= 14; y++) { grid[y][19] = '~'; owner[y][19] = -1; }
  }
  if (ex.down) {
    carve(18, 21, RH - 6, RH - 1);
    [16, 17, 22, 23].forEach(function (x) { grid[RH - 3][x] = '#'; owner[RH - 3][x] = -1; });
    if (maze) {
      const bx = 19;
      let y = RH - 4;
      while (y > 4 && grid[y][bx] !== '.') y--;
      carve(bx - 1, bx + 1, y, RH - 4);
      for (let yy = y; yy <= RH - 4; yy++) { grid[yy][bx] = '~'; owner[yy][bx] = -1; }
    }
  }

  for (let i = 0; i < chambers.length; i++) {
    const ch = chambers[i];
    const span = ch.xb - ch.xa;
    if (span < 5) continue;
    const seed = S + i * 37;
    const nObj = maze ? 1 + (hash2(i, seed) % 3) : 3 + (hash2(i, seed) % 4);
    for (let k = 0; k < nObj; k++) {
      const tx = ch.xa + 1 + Math.floor(rnd() * Math.max(1, span - 2));
      if (grid[ch.fy][tx] !== '#' || grid[ch.fy - 1][tx] !== '.') continue;
      const baseY = ch.fy * TILE + 6;
      const roll = rnd();
      if (roll < 0.26) {
        const rx = ri(28, 74), ry = Math.round(rx * (0.5 + rnd() * 0.28));
        const f = push({ k: 'boulder', cx: tx * TILE + 16, cy: baseY - ry * 0.6, rx: rx, ry: Math.min(58, ry), s: rnd() * 9 });
        makeRaster(grid, owner, f.id).blob(f.cx, f.cy, f.rx, f.ry, f.s, '#');
      } else if (roll < 0.44) {
        const L = ri(120, 260), a = (rnd() - 0.5) * 0.4, rr2 = ri(20, 30);
        const f = push({ k: 'log', cx: tx * TILE + 16, cy: baseY - rr2 * 0.8, L: L, a: a, r: rr2 });
        const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2;
        makeRaster(grid, owner, f.id).caps(f.cx - dx, f.cy - dy, f.cx + dx, f.cy + dy, rr2, '#');
      } else if (roll < 0.68) {
        const rx = ri(50, 118), ry = Math.round(rx * 0.32), sw = Math.max(20, Math.round(rx * 0.26));
        const stem = ri(70, 150), capY = baseY - stem;
        if (capY < (ch.fy - 10) * TILE) continue;
        const f = push({ k: 'mushroom', cx: tx * TILE + 16, base: baseY, capY: capY, rx: rx, ry: ry, sw: sw, spots: ri(4, 8), glow: bi === 0 && rnd() < 0.55 });
        const R2 = makeRaster(grid, owner, f.id);
        R2.caps(f.cx, baseY, f.cx, capY + ry * 0.5, sw / 2, '#');
        const capRow = Math.max(2, Math.round(capY / TILE)), half = Math.round(rx * 0.6 / TILE);
        R2.row(capRow, tx - half, tx + half, '=');
      } else if (roll < 0.80 && span > 8) {
        const w = ri(140, 230), h = ri(140, 190), th = ri(24, 36);
        const bx = tx * TILE + 16;
        const f = push({ k: 'arch', x1: bx - w / 2, x2: bx + w / 2, cx: bx, base: baseY, top: baseY - h, w: w, h: h, th: th });
        const R2 = makeRaster(grid, owner, f.id);
        R2.caps(f.x1, baseY, f.x1 + w * 0.12, baseY - h * 0.65, th / 2, '#');
        R2.caps(f.x2, baseY, f.x2 - w * 0.12, baseY - h * 0.65, th / 2, '#');
      } else if (roll < 0.92) {
        push({ k: 'trunk', cx: tx * TILE + 16, y2: baseY, h: ri(280, 620), w: ri(56, 104), s: rnd() * 9, knot: rnd() });
      } else {
        const len = ri(3, 6), py = ch.fy - ri(4, 7);
        if (py > 2 && grid[py][tx] === '.') {
          const f = push({ k: 'shelf', x1: tx * TILE, x2: (tx + len) * TILE, y: py * TILE, th: ri(20, 30), s: rnd() * 9 });
          makeRaster(grid, owner, f.id).row(py, tx, tx + len - 1, '=');
        }
      }
    }
    const nFern = maze ? 2 + (hash2(i + 5, seed) % 3) : 8;
    for (let k = 0; k < nFern; k++) {
      const tx = ch.xa + Math.floor(rnd() * Math.max(1, span + 1));
      if (tx < 1 || tx >= RW - 1) continue;
      if (grid[ch.fy][tx] !== '#' || grid[ch.fy - 1][tx] !== '.') continue;
      push({ k: 'fern', cx: tx * TILE + 16 + ri(-10, 10), base: ch.fy * TILE + 4, L: ri(28, 78), n: ri(4, 7), tilt: (rnd() - 0.5) * 0.3 });
    }
  }

  const surf = [];
  for (let x = 0; x < RW; x++) {
    let sy = RH - 2;
    for (let y = 2; y < RH - 1; y++) {
      if (grid[y][x] === '#' && grid[y - 1][x] === '.') { sy = y; break; }
    }
    surf.push(sy);
  }
  r.grid = grid; r.owner = owner; r.feats = feats; r.surf = surf;
  r.spots = []; r.air = []; r.props = []; r.foes = []; r.npcs = [];
  r.bouncers = []; r.gates = [];

  for (let y = 3; y < RH - 2; y++) {
    for (let x = 2; x < RW - 2; x++) {
      const t = grid[y][x];
      if ((t === '#' || t === '=') && grid[y - 1][x] === '.' && grid[y - 2][x] === '.' && grid[y - 3][x] === '.') {
        r.spots.push({ x: x * TILE + 16, y: y * TILE, tx: x, ty: y });
      }
      if (t === '.' && grid[y - 1][x] === '.' && grid[y + 1][x] === '.' && y > 4 && y < RH - 6) {
        r.air.push({ x: x * TILE + 16, y: y * TILE + 16 });
      }
    }
  }

  const nearDoor = function (s) {
    return (s.tx < 8 && s.ty < 18) || (s.tx > RW - 9 && s.ty < 18) ||
      (s.tx > 14 && s.tx < 26 && s.ty < 8) || (s.tx > 14 && s.tx < 26 && s.ty > RH - 9);
  };
  const free = r.spots.filter(function (s) { return !nearDoor(s); });

  const deadEnds = [];
  if (maze) {
    for (let row = 0; row < GR; row++) {
      for (let c = 0; c < GC; c++) if (degree[ci(c, row)] <= 1) deadEnds.push(chambers[row * GC + c]);
    }
  }

  if (r.kind === 'hub' || r.kind === 'fire') {
    const s = spotNear(free, 28, Math.floor(RW / 2));
    r.props.push({ t: 'fire', x: s.x, y: s.y, ph: 0 });
  }
  if (r.kind === 'shrine') {
    const s = spotNear(free, 28, Math.floor(RW * 0.6));
    r.props.push({ t: 'shrine', x: s.x, y: s.y, ph: 0, idx: r.shrine, used: false });
  }
  if (r.kind === 'hub') {
    const s = spotNear(free, 28, Math.floor(RW / 2) - 10);
    r.npcs.push({ t: 'truffle', x: s.x, y: s.y, id: 'truffle' });
  }
  if (r.kind === 'chest') {
    const vr = 12, vx0 = 24, vx1 = 32;
    for (let x = vx0 - 1; x <= vx1 + 1; x++) { grid[vr - 5][x] = '#'; grid[vr][x] = '#'; owner[vr - 5][x] = -1; owner[vr][x] = -1; }
    for (let y = vr - 4; y <= vr - 1; y++) {
      carve(vx0, vx1, y, y);
      grid[y][vx1 + 1] = '#'; owner[y][vx1 + 1] = -1;
      grid[y][vx0 - 1] = 'G'; owner[y][vx0 - 1] = -1;
      r.gates.push({ x: (vx0 - 1) * TILE, y: y * TILE });
    }
    grid[vr][vx0 - 3] = '='; grid[vr][vx0 - 2] = '=';
    owner[vr][vx0 - 3] = -1; owner[vr][vx0 - 2] = -1;
    for (let y = vr - 8; y <= vr; y++) { grid[y][vx0 - 4] = '~'; owner[y][vx0 - 4] = -1; }
    r.props.push({ t: 'chest', x: (vx0 + 4) * TILE + 16, y: vr * TILE, ph: 0, used: false });
    r.props.push({ t: 'cache', x: (vx0 + 1) * TILE + 16, y: (vr - 1) * TILE, ph: 10, used: false });
    r.props.push({ t: 'cache', x: (vx0 + 7) * TILE + 16, y: (vr - 1) * TILE, ph: 30, used: false });
  }

  const loreCount = maze ? 4 : 1;
  for (let i = 0; i < loreCount && free.length; i++) {
    let s;
    if (maze && deadEnds.length && i < deadEnds.length) {
      const ch = deadEnds[i % deadEnds.length];
      s = spotNear(free, ch.fy, ch.cx);
    } else s = pick(free);
    r.props.push({ t: 'lore', x: s.x, y: s.y, ph: 0, used: false, lore: Math.floor(rnd() * LORE.length) });
  }
  const caches = maze ? ri(8, 13) : 3;
  for (let i = 0; i < caches && free.length; i++) {
    let s = pick(free);
    if (maze && deadEnds.length && rnd() < 0.45) {
      const ch = pick(deadEnds);
      s = spotNear(free, ch.fy, ch.cx);
    }
    r.props.push({ t: 'cache', x: s.x, y: s.y - 10, ph: ri(0, 60), used: false });
  }

  const boCount = maze ? ri(7, 12) : 3;
  for (let i = 0; i < boCount && free.length; i++) {
    const s = pick(free);
    const ty = s.ty - 1;
    if (ty < 2 || grid[ty][s.tx] !== '.') continue;
    grid[ty][s.tx] = 'B';
    r.bouncers.push({ tx: s.tx, ty: ty, x: s.tx * TILE, y: ty * TILE, sq: 0 });
  }
  const upCount = maze ? ri(4, 7) : 2;
  for (let i = 0; i < upCount && free.length; i++) {
    const s = pick(free);
    const h = ri(7, 12), top = Math.max(3, s.ty - h);
    for (let y = top; y < s.ty; y++) {
      for (let x = s.tx; x <= s.tx + 1 && x < RW - 2; x++) {
        if (grid[y][x] === '.') { grid[y][x] = 'U'; owner[y][x] = -1; }
      }
    }
  }
  const thCount = maze ? ri(14, 22) : 5;
  for (let i = 0; i < thCount && free.length; i++) {
    const s = pick(free);
    const len = ri(2, 4);
    let ok2 = true;
    for (let k = 0; k < len; k++) {
      const x = s.tx + k;
      if (x >= RW - 2 || grid[s.ty][x] !== '#' || grid[s.ty - 1][x] !== '.') ok2 = false;
    }
    if (!ok2) continue;
    for (let k = 0; k < len; k++) grid[s.ty - 1][s.tx + k] = '^';
  }

  if (r.kind === 'combat') {
    const d = DIFF[save.cfg.diff];
    const n = Math.round((20 + Math.min(16, r.dist * 2.4)) * d.cnt) + ri(0, 4);
    const pool = free.slice();
    for (let i = 0; i < n && pool.length; i++) {
      const s = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      let type;
      const q = rnd();
      if (bi === 2) type = q < 0.40 ? 'flyer' : (q < 0.66 ? 'hopper' : (q < 0.88 ? 'spitter' : 'crawler'));
      else if (bi === 0) type = q < 0.32 ? 'crawler' : (q < 0.58 ? 'hopper' : (q < 0.84 ? 'spitter' : 'brute'));
      else type = q < 0.28 ? 'crawler' : (q < 0.56 ? 'hopper' : (q < 0.82 ? 'spitter' : 'brute'));
      if (r.dist < 2 && type === 'brute') type = 'hopper';
      r.foes.push({ type: type, x: s.x, y: s.y, i: i });
    }
    const fl = Math.round((7 + r.dist * 1.1) * d.cnt);
    for (let i = 0; i < fl && r.air.length; i++) {
      const s = pick(r.air);
      r.foes.push({ type: 'flyer', x: s.x, y: s.y, i: r.foes.length });
    }
  }

  r.built = true;
  renderRoomCanvas(r);
  return r;
}

function renderRoomCanvas(r) {
  const o = mk(RW * TILE, RH * TILE), g = o.g;
  const p = BIOMES[r.bi], grid = r.grid, atlas = getTiles(r.bi);
  const put = function (i, dx, dy) {
    const c = cellRect(i);
    g.drawImage(atlas, c.sx, c.sy, TS, TS, dx, dy, TILE, TILE);
  };
  for (let ty = 0; ty < RH; ty++) {
    for (let tx = 0; tx < RW; tx++) {
      const t = grid[ty][tx];
      if (t === '#') {
        let m = 0;
        if (!solidChar(grid[ty - 1] ? grid[ty - 1][tx] : '#')) m |= 1;
        if (!solidChar(grid[ty][tx + 1])) m |= 2;
        if (!solidChar(grid[ty + 1] ? grid[ty + 1][tx] : '#')) m |= 4;
        if (!solidChar(grid[ty][tx - 1])) m |= 8;
        put(m * 2, tx * TILE, ty * TILE);
      } else if (t === '=') put(TIDX.plat, tx * TILE, ty * TILE);
      else if (t === '^') put(TIDX.spike, tx * TILE, ty * TILE);
      else if (t === '~') put(TIDX.vine, tx * TILE, ty * TILE);
      else if (t === 'U') put(TIDX.up, tx * TILE, ty * TILE);
    }
  }
  for (let i = 0; i < r.feats.length; i++) {
    try { paintFeature(g, r.feats[i], p); } catch (e) {}
  }
  r.canvas = o.c;
   }
