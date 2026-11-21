// scripts/check-repo.mjs · проверка для ШАМПИНЬОНУС (v2 → v4, устойчива к переименованиям)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const useColor = !process.env.NO_COLOR;
const C = useColor
  ? { g: '\x1b[32m', r: '\x1b[31m', y: '\x1b[33m', d: '\x1b[90m', b: '\x1b[1m', x: '\x1b[0m' }
  : { g: '', r: '', y: '', d: '', b: '', x: '' };
const errors = [], warns = [];
let passed = 0;
const ok = (m) => { passed++; console.log(C.g + '  OK   ' + C.x + m); };
const bad = (m, fix) => { errors.push({ m, fix }); console.log(C.r + '  FAIL ' + C.x + m); };
const warn = (m, fix) => { warns.push({ m, fix }); console.log(C.y + '  WARN ' + C.x + m); };
const head = (m) => console.log('\n' + C.b + m + C.x);

const SKIP = new Set(['node_modules', '.git', 'android', 'ios', 'dist', '.gradle', 'build']);
function walk(dir, base, out, depth) {
  if (depth > 6) return out;
  let names = [];
  try { names = readdirSync(dir); } catch (e) { return out; }
  for (const n of names.sort()) {
    if (SKIP.has(n)) continue;
    const full = join(dir, n);
    let st = null;
    try { st = statSync(full); } catch (e) { continue; }
    const rel = base ? base + '/' + n : n;
    if (st.isDirectory()) { out.push({ p: rel, dir: true, size: 0 }); walk(full, rel, out, depth + 1); }
    else out.push({ p: rel, dir: false, size: st.size });
  }
  return out;
}
const files = walk(ROOT, '', [], 0);
const paths = new Set(files.filter(f => !f.dir).map(f => f.p));
const read = (p) => { try { return readFileSync(join(ROOT, p), 'utf8'); } catch (e) { return null; } };
const has = (p) => paths.has(p);

const ROOT_FILES = [
  ['package.json', 'нужен для npm install и Capacitor'],
  ['capacitor.config.json', 'говорит Capacitor, что игра лежит в www/'],
  ['.github/workflows/build-apk.yml', 'без него не будет сборки APK'],
  ['scripts/patch-android.mjs', 'ландшафт, fullscreen, иконка']
];
// Маркеры — только подсказка о версии. Жёсткий гейт: синтаксис + межфайловые зависимости.
const JS_FILES = [
  ['www/js/core.js', ['const BIOMES', 'function aInit', 'const SFX', 'function readEdges', 'shampignonus.save']],
  ['www/js/art.js', ['function bakeTiles', 'function bakeBG', 'function bakeAllArt', 'function getTiles', 'const TIDX']],
  ['www/js/sprites.js', ['const HERO_LIST', 'const ICONS', 'function bakeSprites']],
  ['www/js/levels.js', ['function genWorld', 'function buildRoom', 'function renderRoomCanvas']],
  ['www/js/player.js', ['function makePlayer', 'function updPlayer', 'function hurtPlayer']],
  ['www/js/enemies.js', ['function updFoes', 'function updBoss', 'const RELICS', 'function updCam']],
  ['www/js/render.js', ['function drawBG', 'function drawHUD', 'function render(']],
  ['www/js/ui.js', ['const LORE', 'const DIALOG', 'function startRun', 'requestAnimationFrame(loop)']]
];
// Реальные зависимости: кто что обязан определить и кто это вызывает.
const DEPS = [
  ['www/js/art.js', 'www/js/levels.js', ['paintFeature', 'grassRun', 'blobHit', 'segDist', 'trunkW', 'getTiles', 'cellRect']],
  ['www/js/art.js', 'www/js/render.js', ['getBG', 'getTiles', 'cellRect']],
  ['www/js/sprites.js', 'www/js/render.js', ['blit']],
  ['www/js/sprites.js', 'www/js/ui.js', ['icon']],
  ['www/js/core.js', 'www/js/levels.js', ['mk', 'vgrad', 'hash2', 'biomeOf']],
  ['www/js/levels.js', 'www/js/enemies.js', ['buildRoom', 'key']],
  ['www/js/player.js', 'www/js/enemies.js', ['burst', 'dust', 'toast', 'moveX', 'moveY', 'overlap', 'hurtPlayer', 'safeSpawn']],
  ['www/js/enemies.js', 'www/js/ui.js', ['RELICS', 'ensureRun', 'usedNotches', 'equipCharm', 'unequipCharm', 'questProgress']],
  ['www/js/ui.js', 'www/js/enemies.js', ['openDialogue', 'show', 'LORE']]
];
const IDS = ['screen', 'frame', 'stage', 'rotate', 'topbar', 'btnSound', 'btnPause', 'pad', 'stick', 'knob',
  'bSpec', 'bDash', 'bAtk', 'bJump', 'dlg', 'dlgFace', 'dlgName', 'dlgText', 'dlgChoices', 'dlgHint',
  'ovTitle', 'crest', 'ovPause', 'ovCfg', 'ovMyc', 'ovCodex', 'ovRelic', 'ovDead', 'ovWin', 'ovMap',
  'bPlay', 'bMyc', 'bCodex', 'bCfg', 'bCfg2', 'bCfgBack', 'bMycBack', 'bCodexBack', 'bResume', 'bMap',
  'bMapBack', 'bRestart', 'bQuit', 'bAgain', 'bDeadMyc', 'bDeadMenu', 'bDeeper', 'bWinMenu', 'bWipe',
  'segDiff', 'segQual', 'segToggles', 'diffDesc', 'upList', 'mycBal', 'codexTabs', 'codexBody',
  'relicCards', 'deadSub', 'deadStats', 'winSub', 'winStats', 'titleInfo', 'pauseInfo'];

console.log(C.b + '\nШАМПИНЬОНУС — проверка репозитория\n' + C.x);
head('ФАЙЛЫ, КОТОРЫЕ СЕЙЧАС ЕСТЬ В РЕПОЗИТОРИИ');
for (const f of files) {
  if (f.dir) console.log(C.d + '  ' + f.p + '/' + C.x);
  else console.log('  ' + f.p + C.d + '  (' + f.size + ' байт)' + C.x);
}

head('1. КОРЕНЬ РЕПОЗИТОРИЯ');
for (const [p, why] of ROOT_FILES) {
  if (has(p)) ok(p); else bad('нет файла ' + p, 'Создай ' + p + ' — ' + why + '.');
}
if (has('.gitignore')) ok('.gitignore'); else warn('нет .gitignore', 'Необязательно.');

head('2. ИГРА В ПАПКЕ www/');
if (has('www/index.html')) ok('www/index.html'); else bad('нет www/index.html', 'Вставь HTML-блок целиком.');
if (has('www/css/style.css')) ok('www/css/style.css'); else bad('нет www/css/style.css', 'Вставь CSS-блок целиком.');
for (const [p] of JS_FILES) {
  if (has(p)) ok(p);
  else bad('нет ' + p, 'Создай файл с именем ровно ' + p + ' и вставь соответствующий блок.');
}

head('3. ЛИШНИЕ И НЕПРАВИЛЬНО НАЗВАННЫЕ ФАЙЛЫ');
let stray = 0;
for (const p of paths) {
  const low = p.toLowerCase();
  if (/\.txt$/.test(low) && /(index|style|core|art|levels|player|enemies|sprites|render|ui|package|capacitor|patch|check|build-apk)/.test(low)) {
    bad('лишнее расширение .txt: ' + p, 'Карандаш, убери .txt в конце имени, Commit.'); stray++;
  }
  if (/(^|\/)www\/www\//.test(p)) { bad('двойная папка www: ' + p, 'Карандаш, убери лишнее www/, Commit.'); stray++; }
  if (/^(index\.html|style\.css|core\.js|art\.js|levels\.js|player\.js|enemies\.js|sprites\.js|render\.js|ui\.js)$/.test(p)) {
    bad('файл в корне вместо www/: ' + p, 'Карандаш, впиши полный путь, Commit.'); stray++;
  }
  if (/^(js|css)\//.test(p)) { bad('папка вне www/: ' + p, 'Карандаш, добавь www/ в начало имени, Commit.'); stray++; }
  if (/^www\/js\/[^/]+\.js$/.test(p) && !JS_FILES.some(j => j[0] === p)) {
    warn('незнакомый файл ' + p, 'Игра подключает ровно 8 js. Проверь регистр букв.'); stray++;
  }
}
if (!stray) ok('лишних и неправильно названных файлов нет');

head('4. ЦЕЛОСТНОСТЬ И СИНТАКСИС');
for (const p of paths) {
  if (!/\.(js|mjs|json|html|css|yml|yaml|md)$/i.test(p)) continue;
  const s = read(p);
  if (s === null) continue;
  if (s.trim().length === 0) { bad('пустой файл ' + p, 'Вставь в него код целиком.'); continue; }
  if (!/\.md$/i.test(p) && /^\s*```/m.test(s)) {
    bad('в ' + p + ' остались тройные кавычки от копирования',
      'Удали первую и последнюю строку с кавычками вместе со словом после них.');
  }
}
const syntaxOK = new Set();
for (const [p, marks] of JS_FILES) {
  if (!has(p)) continue;
  const s = read(p) || '';
  let syn = true;
  try { new Function(s); } catch (e) {
    syn = false;
    bad(p + ': ошибка синтаксиса — ' + e.message,
      'Почти всегда это обрезанный при вставке код. Вставь блок заново от первой до последней строки.');
  }
  if (!syn) continue;
  syntaxOK.add(p);
  const missing = marks.filter(m => s.indexOf(m) < 0);
  if (s.length < 2500) {
    bad(p + ': файл подозрительно короткий (' + s.length + ' символов)', 'Вставь блок целиком.');
    continue;
  }
  if (missing.length) {
    warn(p + ': синтаксис в порядке, но не найдены маркеры ' + missing.join(', '),
      'Возможно, это другая версия файла. Если сборка идёт и игра работает — можно игнорировать.');
  } else ok(p + ' — синтаксис корректен, код полный');
}

head('5. МЕЖФАЙЛОВЫЕ ЗАВИСИМОСТИ');
let depBad = 0;
for (const [def, use, names] of DEPS) {
  const sd = read(def), su = read(use);
  if (sd === null || su === null) continue;
  for (const n of names) {
    const re = new RegExp('(?:function\\s+' + n + '\\s*\\(|(?:const|let|var)\\s+' + n + '\\s*=)');
    const defined = re.test(sd);
    const used = new RegExp('\\b' + n + '\\s*\\(').test(su) || new RegExp('\\b' + n + '\\b').test(su);
    if (used && !defined) {
      bad(use + ' использует ' + n + ', но он не определён в ' + def,
        'Файлы разных версий. Обнови оба файла из одного обновления.');
      depBad++;
    }
  }
}
if (!depBad) ok('все вызываемые функции определены в своих файлах');

head('6. index.html И ПОРЯДОК ПОДКЛЮЧЕНИЯ');
const html = read('www/index.html');
if (html !== null) {
  if (/<html[\s>]/i.test(html) && /<\/html>/i.test(html)) ok('HTML теги на месте');
  else bad('www/index.html выглядит обрезанным', 'Вставь HTML-блок целиком, от <!DOCTYPE html> до </html>.');
  if (/href=["']css\/style\.css["']/.test(html)) ok('подключён css/style.css');
  else bad('нет подключения css/style.css', 'Нужна строка <link rel="stylesheet" href="css/style.css">.');
  const srcs = [];
  const reSrc = /<script[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi;
  let ms;
  while ((ms = reSrc.exec(html)) !== null) srcs.push(ms[1]);
  const want = JS_FILES.map(j => j[0].replace('www/', ''));
  if (JSON.stringify(srcs) === JSON.stringify(want)) ok('все 8 скриптов подключены в правильном порядке');
  else bad('порядок или состав скриптов неверный: ' + (srcs.join(', ') || 'пусто'),
    'Должно быть ровно: ' + want.join(', ') + ' — в этом порядке, внизу перед </body>.');
  const inline = html.match(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi) || [];
  const big = inline.filter(b => b.replace(/<\/?script[^>]*>/gi, '').trim().length > 400);
  if (big.length) bad('в index.html остался большой встроенный скрипт',
    'index.html содержит только разметку, стили и 8 строк <script src=...>.');
  else ok('встроенного старого кода нет');
  const missIds = IDS.filter(id => html.indexOf('id="' + id + '"') < 0);
  if (!missIds.length) ok('все ' + IDS.length + ' базовых элементов интерфейса на месте');
  else bad('не хватает элементов: ' + missIds.join(', '), 'Разметка обрезана или из другой версии. Вставь HTML-блок заново.');
  const v3 = ['ovCharm', 'ovQuest', 'bCharm', 'bQuest', 'charmList', 'questList', 'notchDots'];
  const missV3 = v3.filter(id => html.indexOf('id="' + id + '"') < 0);
  if (!missV3.length) ok('панели КЛЯТВЫ и ЖУРНАЛ на месте');
  else warn('нет панелей v3: ' + missV3.join(', '), 'Если ui.js их ждёт — обнови index.html из обновления «Кроны и Клятвы».');
}
const css = read('www/css/style.css');
if (css !== null) {
  if (/#screen/.test(css) && /\.ab/.test(css) && /#dlg/.test(css) && /--moss/.test(css)) ok('style.css полный');
  else bad('style.css обрезан', 'Вставь CSS-блок целиком.');
}

head('7. РАЗМЕР МИРА');
const core = read('www/js/core.js');
if (core !== null) {
  const mrw = /RW\s*=\s*(\d+)/.exec(core), mrh = /RH\s*=\s*(\d+)/.exec(core), mt = /TILE\s*=\s*(\d+)/.exec(core);
  const rw = mrw ? +mrw[1] : 0, rh = mrh ? +mrh[1] : 0, tl = mt ? +mt[1] : 0;
  if (rw && rh && tl) {
    console.log('  комната: ' + rw + '×' + rh + ' тайлов = ' + (rw * tl) + '×' + (rh * tl) + ' px');
    if (rw >= 72 && rh >= 40) ok('большие биомы (v4) активны');
    else warn('комната всё ещё маленькая (' + rw + '×' + rh + ')',
      'Для больших биомов в core.js нужно RW=80, RH=48. Обнови core.js из последнего обновления.');
  } else warn('не удалось прочитать размеры мира из core.js', 'Проверь строку const TILE=…,RW=…,RH=…');
  const lv = read('www/js/levels.js');
  if (lv && /r\.feats/.test(lv) && /paintFeature/.test(lv)) ok('генератор объектов биома на месте');
  else if (lv) warn('levels.js без процедурных объектов', 'Обнови levels.js из обновления с большими биомами.');
}

head('8. НАСТРОЙКИ СБОРКИ');
const clean = (s) => s.replace(/^\s*```[a-z]*\s*/i, '').replace(/```\s*$/, '');
const pkgRaw = read('package.json');
if (pkgRaw !== null) {
  try {
    const pkg = JSON.parse(clean(pkgRaw));
    const deps = Object.assign({}, pkg.dependencies, pkg.devDependencies);
    if (deps['@capacitor/core'] && deps['@capacitor/android'] && deps['@capacitor/cli']) ok('package.json: Capacitor на месте');
    else bad('package.json: не хватает Capacitor', 'Вставь package.json целиком.');
  } catch (e) { bad('package.json не читается как JSON — ' + e.message, 'Убери строки с кавычками и вставь чистый JSON.'); }
}
const capRaw = read('capacitor.config.json');
if (capRaw !== null) {
  try {
    const cap = JSON.parse(clean(capRaw));
    if (cap.webDir === 'www') ok('capacitor.config.json: webDir = www');
    else bad('webDir должен быть "www"', 'Иначе в APK попадёт не игра.');
    if (/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(String(cap.appId || ''))) ok('appId корректен: ' + cap.appId);
    else bad('неверный appId', 'Пример: com.mycelium.sporecloak');
    if (String(cap.appName || '').indexOf('Шампиньонус') >= 0) ok('appName: Шампиньонус');
    else warn('appName ещё старый', 'Поставь "appName": "Шампиньонус". appId НЕ меняй — иначе сохранения не перенесутся.');
  } catch (e) { bad('capacitor.config.json не читается как JSON — ' + e.message, 'Вставь чистый JSON.'); }
}
const wf = read('.github/workflows/build-apk.yml');
if (wf !== null) {
  if (/assembleDebug/.test(wf) && /upload-artifact/.test(wf) && /cap add android/.test(wf)) ok('workflow собирает и выкладывает APK');
  else bad('workflow неполный', 'Вставь build-apk.yml целиком.');
}
const pa = read('scripts/patch-android.mjs');
if (pa !== null) {
  if (/ic_launcher_mono|monochrome/.test(pa)) ok('генератор новой иконки (адаптивная + monochrome)');
  else warn('patch-android.mjs без новой иконки', 'Обнови scripts/patch-android.mjs, чтобы иконка стала новой.');
}

head('9. ПОВТОРЫ ОБЪЯВЛЕНИЙ МЕЖДУ ФАЙЛАМИ');
const seen = new Map();
let dup = 0;
for (const [p] of JS_FILES) {
  const s = read(p);
  if (s === null) continue;
  const reDecl = /^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm;
  let md;
  while ((md = reDecl.exec(s)) !== null) {
    const name = md[1];
    if (seen.has(name) && seen.get(name) !== p) {
      const isFn = new RegExp('^function\\s+' + name + '\\s*\\(', 'm').test(s);
      if (isFn) continue; // функции переопределяемы, это не ошибка
      bad('имя ' + name + ' объявлено и в ' + seen.get(name) + ', и в ' + p,
        'Один и тот же код вставлен в два файла. В каждом файле должен быть только свой блок.');
      dup++;
    } else seen.set(name, p);
  }
}
if (!dup) ok('конфликтующих объявлений нет');

head('ИТОГ');
console.log('  проверок пройдено: ' + passed + ', ошибок: ' + errors.length + ', предупреждений: ' + warns.length);
if (errors.length) {
  console.log('\n' + C.r + C.b + 'ЧТО ИСПРАВИТЬ:' + C.x);
  errors.forEach((e, i) => {
    console.log('\n' + (i + 1) + '. ' + C.r + e.m + C.x);
    if (e.fix) console.log('   -> ' + e.fix);
  });
  console.log('\n' + C.d + 'Правки: открой файл -> карандаш -> исправь -> Commit changes.' + C.x + '\n');
  process.exit(1);
}
if (warns.length) {
  console.log('\n' + C.y + 'ПРЕДУПРЕЖДЕНИЯ (сборку не блокируют):' + C.x);
  warns.forEach((w, i) => { console.log((i + 1) + '. ' + w.m); if (w.fix) console.log('   -> ' + w.fix); });
}
console.log('\n' + C.g + C.b + 'Репозиторий собран правильно. Сборка APK продолжается.' + C.x);
console.log(C.d + 'Готовый файл: внизу запуска Actions, Artifacts, sporecloak-debug-apk.' + C.x + '\n');
process.exit(0);
