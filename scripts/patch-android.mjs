// scripts/patch-android.mjs
// Ландшафт, immersive fullscreen, чёрный фон, вибро и пиксельная иконка-шампиньон.
// Ресурсы пишутся так, чтобы не создавать дубликатов с шаблоном Capacitor.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const ROOT = process.cwd();
const AND = join(ROOT, 'android');
const RES = join(AND, 'app/src/main/res');
const cfg = JSON.parse(readFileSync(join(ROOT, 'capacitor.config.json'), 'utf8'));
const APP_ID = cfg.appId || 'com.mycelium.sporecloak';
const APP_NAME = cfg.appName || 'Спороплащ';
const K = [0, 0, 0, 255], W = [255, 255, 255, 255], G = [57, 255, 106, 255];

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
  s = s.replace(/<activity([^>]*)>/, (m, attrs) => {
    if (!/screenOrientation/.test(attrs)) attrs += ' android:screenOrientation="sensorLandscape"';
    if (!/configChanges/.test(attrs))
      attrs += ' android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation|density"';
    if (!/hardwareAccelerated/.test(attrs)) attrs += ' android:hardwareAccelerated="true"';
    return '<activity' + attrs + '>';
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

/* ---------- 3. Тема (только литеральные цвета, без @color) ---------- */
const stylePath = join(RES, 'values/styles.xml');
if (existsSync(stylePath)) {
  writeFileSync(stylePath, `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">#000000</item>
        <item name="colorPrimaryDark">#000000</item>
        <item name="colorAccent">#39FF6A</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">#000000</item>
        <item name="android:statusBarColor">#000000</item>
        <item name="android:navigationBarColor">#000000</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowContentOverlay">@null</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="AppTheme">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">#000000</item>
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
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemUi();
    }
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }
    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
}
`, 'utf8');
  console.log('patched MainActivity.java');
}

/* ---------- 5. PNG без зависимостей ---------- */
const CRCT = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
  return t;
})();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRCT[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii'); const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const LOGO = [
  '................',
  '.....wwwwww.....',
  '...wwwwwwwwww...',
  '..wwgwwwwwwgww..',
  '.wwwwwwwwwwwwww.',
  '.wwgwwwwwwwwgww.',
  '.kkkkkkkkkkkkkk.',
  '..kkkgkkgkkkkk..',
  '..kkkgkkgkkkkk..',
  '...kkkkkkkkkk...',
  '..kkkkkkkkkkkk..',
  '.kkkwkkkkkkwkkk.',
  '.kkkkkkkkkkkkkk.',
  'kkkkkkkkkkkkkkkk',
  'kkkwkkkkkkkkwkkk',
  '.wwwwwwwwwwwwww.'];
function logo(size, pad) {
  const buf = Buffer.alloc(size * size * 4);
  const cell = Math.max(1, Math.floor(size * pad / 16));
  const off = Math.floor((size - cell * 16) / 2);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4; let c = K;
    const lx = Math.floor((x - off) / cell), ly = Math.floor((y - off) / cell);
    if (lx >= 0 && lx < 16 && ly >= 0 && ly < 16) {
      const ch = LOGO[ly][lx];
      c = ch === 'w' ? W : (ch === 'g' ? G : K);
    }
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
  }
  return png(size, size, buf);
}

/* ---------- 6. Иконки: PNG только в плотностные mipmap ---------- */
const DENS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const ADAPTIVE = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
try {
  if (existsSync(RES)) {
    for (const d of readdirSync(RES)) {
      const dir = join(RES, d);
      const m = /^mipmap-(mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)$/.exec(d);
      if (m) {
        const s = DENS[m[1]];
        const legacy = logo(s, 0.90);
        writeFileSync(join(dir, 'ic_launcher.png'), legacy);
        writeFileSync(join(dir, 'ic_launcher_round.png'), legacy);
        writeFileSync(join(dir, 'ic_launcher_foreground.png'), logo(s, 0.62));
        console.log('icon', d, s);
        continue;
      }
      if (/^mipmap-anydpi/.test(d)) {
        for (const f of readdirSync(dir)) {
          if (f.endsWith('.png')) { unlinkSync(join(dir, f)); console.log('removed stray png', d + '/' + f); }
        }
        writeFileSync(join(dir, 'ic_launcher.xml'), ADAPTIVE);
        writeFileSync(join(dir, 'ic_launcher_round.xml'), ADAPTIVE);
        console.log('adaptive icon', d);
        continue;
      }
      if (d.startsWith('drawable') && existsSync(join(dir, 'splash.png'))) {
        writeFileSync(join(dir, 'splash.png'), logo(320, 0.42));
        console.log('splash', d);
      }
    }
  }
} catch (e) { console.warn('icon step skipped:', e.message); }

/* ---------- 7. Цвет фона иконки: ровно одно определение ---------- */
try {
  const valuesDir = join(RES, 'values');
  if (existsSync(valuesDir)) {
    writeFileSync(join(valuesDir, 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#000000</color>
</resources>
`, 'utf8');
    for (const f of readdirSync(valuesDir)) {
      if (!f.endsWith('.xml') || f === 'ic_launcher_background.xml') continue;
      const p = join(valuesDir, f);
      const before = readFileSync(p, 'utf8');
      const after = before.replace(/[ \t]*<color\s+name="ic_launcher_background"\s*>[^<]*<\/color>\s*\r?\n?/g, '');
      if (after !== before) {
        writeFileSync(p, after, 'utf8');
        console.log('removed duplicate ic_launcher_background from', f);
      }
    }
    console.log('icon background color normalized');
  }
} catch (e) { console.warn('color step skipped:', e.message); }

/* ---------- 8. Отчёт по ресурсам ---------- */
try {
  const valuesDir = join(RES, 'values');
  const seen = new Map();
  let dups = 0;
  for (const f of readdirSync(valuesDir)) {
    if (!f.endsWith('.xml')) continue;
    const s = readFileSync(join(valuesDir, f), 'utf8');
    const re = /<(color|string|style|dimen|bool|integer)\s+name="([^"]+)"/g;
    let mm;
    while ((mm = re.exec(s)) !== null) {
      const id = mm[1] + '/' + mm[2];
      if (seen.has(id)) { console.warn('DUPLICATE', id, 'в', seen.get(id), 'и', f); dups++; }
      else seen.set(id, f);
    }
  }
  console.log(dups ? 'ВНИМАНИЕ: найдены дубликаты ресурсов' : 'дубликатов ресурсов нет');
} catch (e) { console.warn('report skipped:', e.message); }

mkdirSync(join(RES, 'values'), { recursive: true });
console.log('Android patch complete.');
