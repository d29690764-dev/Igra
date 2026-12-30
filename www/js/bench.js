// www/js/bench.js — изолированный WebGL-бенчмарк для mr. Дрондариус.
// PixiJS 8, слоистые горы, облака, туман, параллакс. Не зависит от игровых модулей.
'use strict';

(function () {
  if (!window.PIXI) {
    document.getElementById('loading').textContent = 'ОШИБКА: PixiJS не загружен';
    return;
  }

  const canvas = document.getElementById('bench-canvas');
  const loading = document.getElementById('loading');
  const hud = {
    renderer: document.getElementById('renderer-info'),
    fpsAvg: document.getElementById('fps-avg'),
    fpsCurrent: document.getElementById('fps-current'),
    resolution: document.getElementById('resolution')
  };
  const qualityBtns = {
    low: document.getElementById('quality-low'),
    mid: document.getElementById('quality-mid'),
    high: document.getElementById('quality-high')
  };

  const QUALITY = {
    low: { scale: 0.5, mountains: 2, clouds: 4, fog: false },
    mid: { scale: 0.75, mountains: 3, clouds: 8, fog: true },
    high: { scale: 1.0, mountains: 4, clouds: 14, fog: true }
  };

  let currentQuality = 'mid';
  let app = null;
  let mountains = [];
  let clouds = [];
  let fog = null;
  let sun = null;
  let fpsHistory = [];
  let frameCount = 0;
  let lastTime = performance.now();

  async function init() {
    try {
      app = new PIXI.Application();
      await app.init({
        canvas: canvas,
        background: 0x0b1614,
        resizeTo: window,
        antialias: true,
        autoDensity: true,
        resolution: window.devicePixelRatio || 1,
        preference: 'webgl'
      });

      hud.renderer.textContent = 'WebGL';
      document.getElementById('loading').classList.add('hidden');

      buildScene();
      app.ticker.add(update);
      window.addEventListener('resize', rebuildScene);

    } catch (err) {
      document.getElementById('loading').textContent = 'ОШИБКА: ' + err.message;
      console.error(err);
    }
  }

  function buildScene() {
    if (!app) return;

    // Очистка
    app.stage.removeChildren();
    mountains = [];
    clouds = [];
    fog = null;
    sun = null;

    const q = QUALITY[currentQuality];
    const W = app.screen.width;
    const H = app.screen.height;

    // Фоновый градиент
    const bg = new PIXI.Graphics();
    bg.beginFill(0x16241d, 0.4);
    bg.drawRect(0, 0, W, H);
    bg.endFill();
    app.stage.addChild(bg);

    // Горы (слои)
    const mountainColors = [0x3e7d4c, 0x5fa85c, 0xb6e08c, 0xd9503f];
    const mountainHeights = [0.85, 0.7, 0.55, 0.4];
    for (let i = 0; i < q.mountains; i++) {
      const layer = new PIXI.Container();
      const color = mountainColors[i % mountainColors.length];
      const baseY = H * mountainHeights[i];

      // Процедурные горы
      const g = new PIXI.Graphics();
      g.beginFill(color, 0.85);
      g.moveTo(0, H);
      const step = W / 80;
      for (let x = 0; x <= W; x += step) {
        const noise = Math.sin(x * 0.01 + i * 3) * 30 + Math.sin(x * 0.023 + i * 7) * 20;
        const y = baseY + noise - (i * 10);
        g.lineTo(x, y);
      }
      g.lineTo(W, H);
      g.closePath();
      g.endFill();

      layer.addChild(g);
      layer.x = -50 * (i + 1); // Начальное смещение
      layer._speed = 0.3 + i * 0.4; // Скорость параллакса
      layer._offset = 0;
      mountains.push(layer);
      app.stage.addChild(layer);
    }

    // Облака
    for (let i = 0; i < q.clouds; i++) {
      const cloud = new PIXI.Graphics();
      cloud.beginFill(0xf7f2e2, 0.6);
      const cx = Math.random() * W;
      const cy = H * 0.1 + Math.random() * H * 0.3;
      const cw = 80 + Math.random() * 120;
      const ch = 20 + Math.random() * 30;
      cloud.ellipse(cx, cy, cw, ch);
      cloud.endFill();
      cloud._speed = 0.2 + Math.random() * 0.5;
      cloud._x = cx;
      clouds.push(cloud);
      app.stage.addChild(cloud);
    }

    // Туман
    if (q.fog) {
      fog = new PIXI.Graphics();
      fog.beginFill(0xf7f2e2, 0.25);
      fog.drawRect(0, H * 0.5, W, H * 0.3);
      fog.endFill();
      fog.alpha = 0.6;
      app.stage.addChild(fog);
    }

    // Солнце
    sun = new PIXI.Graphics();
    sun.beginFill(0xf5c455, 0.8);
    sun.drawCircle(W * 0.8, H * 0.15, 50);
    sun.endFill();
    sun.beginFill(0xf5c455, 0.3);
    sun.drawCircle(W * 0.8, H * 0.15, 80);
    sun.endFill();
    app.stage.addChild(sun);

    hud.resolution.textContent = Math.round(W) + '×' + Math.round(H);
  }

  function rebuildScene() {
    if (!app) return;
    app.renderer.resize(window.innerWidth, window.innerHeight);
    buildScene();
  }

  function update(ticker) {
    const now = performance.now();
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    // FPS
    const fps = 1 / Math.max(dt, 0.001);
    fpsHistory.push(fps);
    if (fpsHistory.length > 120) fpsHistory.shift();
    frameCount++;

    if (frameCount % 30 === 0) {
      const avg = fpsHistory.reduce((a, b) => a + b, 0) / fpsHistory.length;
      hud.fpsAvg.textContent = avg.toFixed(1);
      hud.fpsCurrent.textContent = fps.toFixed(1);
    }

    // Параллакс гор
    for (const m of mountains) {
      m._offset += m._speed * ticker.deltaTime;
      m.x = -50 + (m._offset % 100);
    }

    // Облака
    const W = app.screen.width;
    for (const c of clouds) {
      c._x -= c._speed * ticker.deltaTime;
      if (c._x < -150) c._x = W + 150;
      c.x = c._x - c._x; // Обновляем позицию
    }

    // Мерцание солнца
    if (sun) {
      sun.alpha = 0.7 + Math.sin(now * 0.001) * 0.15;
    }
  }

  // Переключение качества
  function setQuality(q) {
    currentQuality = q;
    for (const key in qualityBtns) {
      qualityBtns[key].classList.toggle('active', key === q);
    }
    if (app) {
      const qConfig = QUALITY[q];
      app.renderer.resolution = (window.devicePixelRatio || 1) * qConfig.scale;
      rebuildScene();
    }
  }

  qualityBtns.low.addEventListener('click', () => setQuality('low'));
  qualityBtns.mid.addEventListener('click', () => setQuality('mid'));
  qualityBtns.high.addEventListener('click', () => setQuality('high'));

  // Запуск
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
