// scripts/patch-android.mjs — ландшафт, fullscreen, вибро и НОВАЯ иконка «Шампиньонус»
// Иконка рисуется попиксельно (без зависимостей): адаптивная, с фоном-свечением,
// отдельным foreground-слоем и monochrome-слоем для тематических иконок Android 13+.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const ROOT = process.cwd(), AND = join(ROOT, 'android'), RES = join(AND, 'app/src/main/res');
const cfg = JSON.parse(readFileSync(join(ROOT, 'capacitor.config.json'), 'utf8'));
const APP_ID = cfg.appId || 'com.mycelium.sporecloak';
const APP_NAME = cfg.appName || 'Шампиньонус';

function edit(file, fn) {
  const p = join(AND, file);
  if (!existsSync(p)) return false;
  try { writeFileSync(p, fn(readFileSync(p, 'utf8')), 'utf8'); console.log('patched', file); return true; }
  catch (e) { console.warn('skip', file, e.message); return false; }
}

/* ---------- 1. Манифест ---------- */
edit('app/src/main/AndroidManifest.xml', (s) => {
  if (!s.includes('android.permission.VIBRATE'))
    s = s.replace('<application', '<uses-permission android:name="android.permission.VIBRATE" />\n    <application');
  s = s.replace(/<activity([^>]*)>/, (m, a) => {
    if (!/screenOrientation/.test(a)) a += ' android:screenOrientation="sensorLandscape"';
    if (!/configChanges/.test(a))
      a += ' android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation|density"';
    if (!/hardwareAccelerated/.test(a)) a += ' android:hardwareAccelerated="true"';
    return '<activity' + a + '>';
  });
  return s;
});

/* ---------- 2. Строки ---------- */
const strPath = join(RES, 'values/strings.xml');
if (existsSync(strPath)) {
  writeFileSync(strPath, `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">${APP_NAME}</string>
    <string name="title_activity_main">${APP_NAME}</string>
    <string name="package_name">${APP_ID}</string>
    <string name="custom_url_scheme">${APP_ID}</string>
</resources>
`, 'utf8');
  console.log('patched strings.xml');
}

/* ---------- 3. Тема ---------- */
const stylePath = join(RES, 'values/styles.xml');
if (existsSync(stylePath)) {
  writeFileSync(stylePath, `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">#0D1A18</item>
        <item name="colorPrimaryDark">#0D1A18</item>
        <item name="colorAccent">#79F2B4</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">#0D1A18</item>
        <item name="android:statusBarColor">#0D1A18</item>
        <item name="android:navigationBarColor">#0D1A18</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowContentOverlay">@null</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="AppTheme">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">#0D1A18</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
`, 'utf8');
  console.log('patched styles.xml');
}

/* ---------- 4. Immersive activity ---------- */
const actPath = join(AND, 'app/src/main/java', ...APP_ID.split('.'), 'MainActivity.java');
if (existsSync(actPath)) {
  writeFileSync(actPath, `package ${APP_ID};

import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemUi();
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideSystemUi(); }
    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
}
`, 'utf8');
  console.log('patched MainActivity.java');
}

/* ---------- 5. PNG-кодек ---------- */
const CRCT = (() => { const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
  return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRCT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) {
  const l = Buffer.alloc(4); l.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii'), cr = Buffer.alloc(4);
  cr.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([l, t, data, cr]);
}
function png(w, h, rgba) {
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4);
  ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ih), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/* ---------- 6.Raster-художник иконки ---------- */
const S = 512;
const INK = [18, 32, 26], INK2 = [36, 56, 44], CREAM = [247, 242, 226], CREAM2 = [225, 214, 188],
  AMBER = [232, 150, 60], GOLD = [245, 196, 85], SPORE = [121, 242, 180], GLOW = [200, 255, 226],
  MOSS = [62, 125, 76], DEEP = [9, 22, 19], STEEL = [201, 214, 207];
const cl = (v, a, b) => v < a ? a : (v > b ? b : v);
function nb() { return new Uint8ClampedArray(S * S * 4); }
function put(b, x, y, c, a) {
  if (x < 0 || y < 0 || x >= S || y >= S || a <= 0) return;
  const i = (y * S + x) * 4, ia = 1 - a;
  b[i] = c[0] * a + b[i] * ia; b[i + 1] = c[1] * a + b[i + 1] * ia; b[i + 2] = c[2] * a + b[i + 2] * ia;
  b[i + 3] = cl(b[i + 3] + a * 255, 0, 255);
}
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function ellipse(b, cx, cy, rx, ry, col, soft, alpha) {
  soft = soft || 1.6; alpha = alpha === undefined ? 1 : alpha;
  const x0 = Math.max(0, Math.floor(cx - rx - soft)), x1 = Math.min(S - 1, Math.ceil(cx + rx + soft));
  const y0 = Math.max(0, Math.floor(cy - ry - soft)), y1 = Math.min(S - 1, Math.ceil(cy + ry + soft));
  const k = Math.min(rx, ry) / soft;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
    const a = cl((1 - d) * k, 0, 1) * alpha; if (a > 0) put(b, x, y, col, a);
  }
}
function dome(b, cx, cy, rx, ry, c1, c2, cut) {
  const x0 = Math.max(0, Math.floor(cx - rx - 2)), x1 = Math.min(S - 1, Math.ceil(cx + rx + 2));
  const y0 = Math.max(0, Math.floor(cy - ry - 2)), y1 = Math.min(S - 1, Math.ceil(cy + cut));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
    let a = cl((1 - d) * Math.min(rx, ry) / 1.6, 0, 1);
    if (y > cy + cut - 2) a *= cl((cy + cut - y) / 2, 0, 1);
    if (a <= 0) continue;
    const t = cl((y - (cy - ry)) / (ry * 1.5), 0, 1);
    put(b, x, y, mix(c1, c2, t * t), a);
  }
}
function poly(b, pts, c1, c2, ytop, ybot) {
  let minx = S, maxx = 0, miny = S, maxy = 0;
  for (const p of pts) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); }
  minx = Math.max(0, Math.floor(minx - 2)); maxx = Math.min(S - 1, Math.ceil(maxx + 2));
  miny = Math.max(0, Math.floor(miny - 2)); maxy = Math.min(S - 1, Math.ceil(maxy + 2));
  const inside = (px, py) => { let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) hit = !hit;
    } return hit; };
  for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
    let n = 0;
    for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) if (inside(x + .25 + sx * .5, y + .25 + sy * .5)) n++;
    if (!n) continue;
    const t = cl((y - ytop) / Math.max(1, ybot - ytop), 0, 1);
    put(b, x, y, mix(c1, c2, t), n / 4);
  }
}
function glow(b, cx, cy, r, col, str) {
  const x0 = Math.max(0, cx - r | 0), x1 = Math.min(S - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, cy - r | 0), y1 = Math.min(S - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const d = Math.hypot(x + .5 - cx, y + .5 - cy) / r; if (d >= 1) continue;
    put(b, x, y, col, str * (1 - d) * (1 - d));
  }
}
function arc(b, cx, cy, r, a0, a1, w, col, alpha) {
  const steps = 220;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * i / steps;
    ellipse(b, cx + Math.cos(a) * r, cy + Math.sin(a) * r, w, w, col, 1.2, alpha === undefined ? 1 : alpha);
  }
}
function background(b) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = Math.hypot(x - 200, y - 150) / 520;
    let c = mix([46, 92, 68], DEEP, cl(d * 1.25, 0, 1));
    const shaft = cl(1 - Math.abs((x - y * .55) - 120) / 150, 0, 1);
    c = mix(c, [120, 190, 140], shaft * .16);
    put(b, x, y, c, 1);
  }
  glow(b, 190, 140, 300, [180, 240, 200], .22);
  for (let i = 0; i < 46; i++) {
    const x = (i * 137) % S, y = (i * 271) % S, r = 1.4 + (i % 3);
    ellipse(b, x, y, r, r, SPORE, 1.2, .10 + (i % 4) * .05);
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = Math.hypot(x - 256, y - 256) / 300;
    if (d > .72) put(b, x, y, DEEP, cl((d - .72) * 1.5, 0, .55));
  }
}
function hero(b, mono) {
  const ink = mono ? [255, 255, 255] : INK, ink2 = mono ? [255, 255, 255] : INK2;
  const cream = mono ? [255, 255, 255] : CREAM, cream2 = mono ? [255, 255, 255] : CREAM2;
  const cx = 256;
  if (!mono) glow(b, cx, 300, 210, SPORE, .16);
  poly(b, [[148, 486], [166, 330], [200, 292], [312, 292], [346, 330], [364, 486],
    [332, 470], [300, 488], [256, 468], [212, 488], [180, 470]], ink2, ink, 290, 486);
  if (!mono) {
    poly(b, [[168, 470], [182, 336], [200, 306], [214, 306], [196, 340], [184, 470]], [70, 118, 88], [40, 70, 54], 300, 470);
    ellipse(b, 256, 452, 20, 8, MOSS, 3, .5);
  }
  ellipse(b, cx, 306, 108, 88, ink, 2);
  ellipse(b, cx, 312, 76, 62, mono ? [255, 255, 255] : [10, 20, 17], 2);
  if (!mono) {
    glow(b, 226, 306, 46, SPORE, .55); glow(b, 288, 306, 46, SPORE, .55);
    ellipse(b, 226, 306, 17, 22, GLOW, 1.6); ellipse(b, 288, 306, 17, 22, GLOW, 1.6);
    ellipse(b, 226, 308, 8, 11, SPORE, 1.4); ellipse(b, 288, 308, 8, 11, SPORE, 1.4);
    ellipse(b, 222, 300, 4, 5, [255, 255, 255], 1.2); ellipse(b, 284, 300, 4, 5, [255, 255, 255], 1.2);
  } else {
    ellipse(b, 226, 306, 17, 22, [0, 0, 0], 1.6, 0);
  }
  dome(b, cx, 224, 154, 100, cream, cream2, 22);
  if (!mono) {
    ellipse(b, 196, 196, 26, 17, AMBER, 2, .85);
    ellipse(b, 268, 178, 20, 14, AMBER, 2, .8);
    ellipse(b, 320, 208, 17, 12, AMBER, 2, .75);
    ellipse(b, 232, 226, 13, 9, GOLD, 2, .7);
    ellipse(b, 200, 178, 44, 18, [255, 255, 255], 6, .45);
    ellipse(b, cx, 244, 150, 14, [120, 100, 74], 5, .28);
  }
  arc(b, cx, 224, 152, Math.PI * 1.02, Math.PI * 1.98, 3.4, mono ? [255, 255, 255] : INK, .9);
  if (!mono) {
    arc(b, 372, 356, 78, Math.PI * 1.06, Math.PI * 1.72, 9, STEEL, 1);
    arc(b, 372, 356, 78, Math.PI * 1.06, Math.PI * 1.72, 3.4, SPORE, .95);
    poly(b, [[330, 400], [352, 392], [366, 428], [344, 436]], [122, 96, 71], [70, 54, 40], 390, 436);
    glow(b, 352, 300, 60, GLOW, .2);
    for (let i = 0; i < 9; i++) ellipse(b, 120 + (i * 53) % 300, 120 + (i * 97) % 300, 2.6, 2.6, GLOW, 1.4, .5);
  }
}
function roundMask(b, r) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = Math.max(r - x, x - (S - 1 - r), 0), dy = Math.max(r - y, y - (S - 1 - r), 0);
    if (dx > 0 && dy > 0) {
      const d = Math.hypot(dx, dy), a = cl(r - d + .5, 0, 1);
      const i = (y * S + x) * 4; b[i + 3] *= a;
    }
  }
}
function circleMask(b) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = Math.hypot(x + .5 - 256, y + .5 - 256), a = cl(255 - d + .5, 0, 1);
    const i = (y * S + x) * 4; b[i + 3] *= a;
  }
}
function master(mode) {
  const b = nb();
  if (mode === 'bg') { background(b); return b; }
  if (mode === 'full' || mode === 'round' || mode === 'legacy') { background(b); hero(b, false); }
  else if (mode === 'fg') { const t = nb(); hero(t, false);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const sx = (x - 256) / .74 + 256, sy = (y - 256) / .74 + 256;
      if (sx < 0 || sy < 0 || sx >= S || sy >= S) continue;
      const si = ((sy | 0) * S + (sx | 0)) * 4, di = (y * S + x) * 4;
      b[di] = t[si]; b[di + 1] = t[si + 1]; b[di + 2] = t[si + 2]; b[di + 3] = t[si + 3];
    } return b; }
  else if (mode === 'mono') { hero(b, true); return b; }
  else if (mode === 'splash') { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) put(b, x, y, DEEP, 1);
    glow(b, 256, 250, 240, [40, 84, 62], .5); hero(b, false); return b; }
  if (mode === 'round') circleMask(b);
  if (mode === 'legacy') roundMask(b, 96);
  return b;
}
function scale(buf, size) {
  const out = Buffer.alloc(size * size * 4), f = S / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, bl = 0, a = 0, n = 0;
    const y0 = Math.floor(y * f), y1 = Math.min(S, Math.ceil((y + 1) * f));
    const x0 = Math.floor(x * f), x1 = Math.min(S, Math.ceil((x + 1) * f));
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
      const i = (yy * S + xx) * 4, w = buf[i + 3] / 255;
      r += buf[i] * w; g += buf[i + 1] * w; bl += buf[i + 2] * w; a += buf[i + 3]; n++;
    }
    const o = (y * size + x) * 4, aa = a / n;
    out[o] = aa > 0 ? Math.round(r / n / (aa / 255)) : 0;
    out[o + 1] = aa > 0 ? Math.round(g / n / (aa / 255)) : 0;
    out[o + 2] = aa > 0 ? Math.round(bl / n / (aa / 255)) : 0;
    out[o + 3] = Math.round(aa);
  }
  return out;
}

/* ---------- 7. Раскладка ресурсов ---------- */
const ADAPTIVE = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_bg"/>
    <foreground android:drawable="@drawable/ic_launcher_fg"/>
    <monochrome android:drawable="@drawable/ic_launcher_mono"/>
</adaptive-icon>
`;
try {
  if (existsSync(RES)) {
    console.log('rendering icon masters…');
    const M = { full: master('full'), round: master('round'), legacy: master('legacy'),
      fg: master('fg'), bg: master('bg'), mono: master('mono'), splash: master('splash') };
    const dens = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
    const fdens = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
    for (const d of readdirSync(RES)) {
      const dir = join(RES, d), m = /^mipmap-(mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)$/.exec(d);
      if (m) {
        const s = dens[m[1]];
        writeFileSync(join(dir, 'ic_launcher.png'), png(s, s, scale(M.legacy, s)));
        writeFileSync(join(dir, 'ic_launcher_round.png'), png(s, s, scale(M.round, s)));
        writeFileSync(join(dir, 'ic_launcher_foreground.png'), png(fdens[m[1]], fdens[m[1]], scale(M.fg, fdens[m[1]])));
        console.log('mipmap', d, s);
        continue;
      }
      if (/^mipmap-anydpi/.test(d)) {
        for (const f of readdirSync(dir)) if (f.endsWith('.png')) unlinkSync(join(dir, f));
        writeFileSync(join(dir, 'ic_launcher.xml'), ADAPTIVE);
        writeFileSync(join(dir, 'ic_launcher_round.xml'), ADAPTIVE);
        console.log('adaptive', d);
        continue;
      }
      if (d === 'drawable' || /^drawable-(mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi|nodpi)$/.test(d)) {
        const s = d === 'drawable' || d === 'drawable-nodpi' ? 432 : fdens[d.split('-')[1]] || 216;
        writeFileSync(join(dir, 'ic_launcher_fg.png'), png(s, s, scale(M.fg, s)));
        writeFileSync(join(dir, 'ic_launcher_bg.png'), png(s, s, scale(M.bg, s)));
        writeFileSync(join(dir, 'ic_launcher_mono.png'), png(s, s, scale(M.mono, s)));
        if (existsSync(join(dir, 'splash.png'))) writeFileSync(join(dir, 'splash.png'), png(320, 320, scale(M.splash, 320)));
        console.log('drawable', d, s);
      }
    }
    const dd = join(RES, 'drawable');
    mkdirSync(dd, { recursive: true });
    for (const n of ['ic_launcher_fg', 'ic_launcher_bg', 'ic_launcher_mono'])
      if (!existsSync(join(dd, n + '.png'))) writeFileSync(join(dd, n + '.png'), png(432, 432, scale(M[n.split('_').pop()], 432)));
  }
} catch (e) { console.warn('icon step skipped:', e.message); }

/* ---------- 8. Цвет фона иконки: одно определение ---------- */
try {
  const vd = join(RES, 'values');
  if (existsSync(vd)) {
    writeFileSync(join(vd, 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0D1A18</color>
</resources>
`, 'utf8');
    for (const f of readdirSync(vd)) {
      if (!f.endsWith('.xml') || f === 'ic_launcher_background.xml') continue;
      const p = join(vd, f), before = readFileSync(p, 'utf8');
      const after = before.replace(/[ \t]*<color\s+name="ic_launcher_background"\s*>[^<]*<\/color>\s*\r?\n?/g, '');
      if (after !== before) { writeFileSync(p, after, 'utf8'); console.log('removed duplicate color from', f); }
    }
  }
  const seen = new Map(); let dups = 0;
  for (const f of readdirSync(vd)) {
    if (!f.endsWith('.xml')) continue;
    const s = readFileSync(join(vd, f), 'utf8');
    const re = /<(color|string|style|dimen|bool|integer)\s+name="([^"]+)"/g; let mm;
    while ((mm = re.exec(s)) !== null) {
      const id = mm[1] + '/' + mm[2];
      if (seen.has(id)) { console.warn('DUPLICATE', id, seen.get(id), f); dups++; } else seen.set(id, f);
    }
  }
  console.log(dups ? 'ВНИМАНИЕ: дубликаты ресурсов' : 'дубликатов ресурсов нет');
} catch (e) { console.warn('color step skipped:', e.message); }
console.log('Android patch complete.');
