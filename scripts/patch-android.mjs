// scripts/patch-android.mjs — ландшафт, fullscreen, вибро и НОВАЯ иконка «mr. Дрондариус»
// Иконка (барельеф додо) берётся из папки icons/: icon.png, icon-foreground.png,
// icon-monochrome.png. Все 1024×1024. Зависимостей нет.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';

const ROOT = process.cwd(), AND = join(ROOT, 'android'), RES = join(AND, 'app/src/main/res');
const cfg = JSON.parse(readFileSync(join(ROOT, 'capacitor.config.json'), 'utf8'));
const APP_ID = cfg.appId || 'com.mycelium.sporecloak';
const APP_NAME = cfg.appName || 'mr. Дрондариус';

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

/* ---------- 6. Загрузка картинок иконки ---------- */
const S = 1024, BG = [74, 32, 48];
const cl = (v, a, b) => v < a ? a : (v > b ? b : v);
function load(name) {
  const p = [join(ROOT, 'icons', name), join(ROOT, name)].find((f) => existsSync(f));
  if (!p) throw new Error('нет файла иконки icons/' + name);
  const f = readFileSync(p), parts = [];
  let o = 8, w = 0, h = 0, bpp = 4;
  while (o < f.length) {
    const len = f.readUInt32BE(o), type = f.toString('ascii', o + 4, o + 8), d = f.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4); bpp = d[9] === 6 ? 4 : 3;
      if (w !== S || h !== S || d[8] !== 8 || (d[9] !== 6 && d[9] !== 2) || d[12] !== 0)
        throw new Error(name + ': нужен PNG ' + S + '×' + S + ', 8 бит, RGB или RGBA, без чересстрочности');
    }
    if (type === 'IDAT') parts.push(d);
    o += len + 12;
  }
  const raw = inflateSync(Buffer.concat(parts)), line = w * bpp, px = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const i = y * line + x, A = x >= bpp ? px[i - bpp] : 0, B = y ? px[i - line] : 0,
        C = x >= bpp && y ? px[i - line - bpp] : 0;
      let v = 0;
      if (ft === 1) v = A;
      else if (ft === 2) v = B;
      else if (ft === 3) v = (A + B) >> 1;
      else if (ft === 4) {
        const q = A + B - C, pa = Math.abs(q - A), pb = Math.abs(q - B), pc = Math.abs(q - C);
        v = pa <= pb && pa <= pc ? A : (pb <= pc ? B : C);
      }
      px[i] = (raw[y * (line + 1) + 1 + x] + v) & 255;
    }
  }
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    out[i * 4] = px[i * bpp]; out[i * 4 + 1] = px[i * bpp + 1]; out[i * 4 + 2] = px[i * bpp + 2];
    out[i * 4 + 3] = bpp === 4 ? px[i * bpp + 3] : 255;
  }
  return out;
}
function solid() {
  const b = new Uint8ClampedArray(S * S * 4);
  for (let i = 0; i < b.length; i += 4) b.set([BG[0], BG[1], BG[2], 255], i);
  return b;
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
    const d = Math.hypot(x + .5 - S / 2, y + .5 - S / 2), a = cl(S / 2 - 1 - d + .5, 0, 1);
    const i = (y * S + x) * 4; b[i + 3] *= a;
  }
}
function master(mode) {
  if (mode === 'bg') return solid();
  if (mode === 'fg') return load('icon-foreground.png');
  if (mode === 'mono') return load('icon-monochrome.png');
  if (mode === 'splash') {
    const b = solid(), t = load('icon-foreground.png');
    for (let i = 0; i < b.length; i += 4) {
      const a = t[i + 3] / 255;
      for (let k = 0; k < 3; k++) b[i + k] = t[i + k] * a + b[i + k] * (1 - a);
    }
    return b;
  }
  const b = load('icon.png');
  if (mode === 'round') circleMask(b);
  if (mode === 'legacy') roundMask(b, S * 3 / 16);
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
} catch (e) { console.error('ошибка иконки:', e.message); process.exit(1); }

/* ---------- 8. Цвет фона иконки: одно определение ---------- */
try {
  const vd = join(RES, 'values');
  if (existsSync(vd)) {
    writeFileSync(join(vd, 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#4A2030</color>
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
