// www/js/version.js — хроника развития: вехи V1–V4, критерии готовности, журнал внутри V1.
'use strict';
const SHAMP_VERSION = '1.0.0';
const SHAMP_CODENAME = 'ТИХАЯ ГНИЛЬ';
const SHAMP_STAGE = 'V1 ЗАКРЫТА · СЛЕДУЮЩАЯ ВЕХА V2';

const SHAMP_RULE = 'Номер версии меняется только когда закрыты все критерии вехи. ' +
  'Потоковые правки и мелкие улучшения идут внутрь текущей вехи и попадают в её журнал, а не в новый номер.';

const SHAMP_MILES = [
  {
    n: 'V1', name: 'ТИХАЯ ГНИЛЬ', state: 'ГОТОВО', p: 100, now: false, done: true,
    goal: 'Играбельная основа, которая уже несёт главную идею: гриб в плаще идёт сквозь гнилой лес. Стабильно работает, собирается в облаке, имеет все базовые системы.',
    scope: [
      ['core', 'Цикл забега: костёр → лес → Матерь'],
      ['core', 'Бой: серп, серия, пого, рывок, чихание'],
      ['', '3 биома, комната 80×48'],
      ['', 'Клятвы и узлы, журнал заданий'],
      ['', '4 NPC, торговля, кодекс'],
      ['', 'Мини-босс Ворчун и Матерь в 3 фазах'],
      ['', 'Мета-прогресс мицелия и глубины'],
      ['', 'Сборка APK в GitHub Actions']
    ],
    dod: [
      [true, 'Забег проходится от первого костра до Матери без вылетов'],
      [true, 'Бой читается: контуры, телеграфы, дальность, указатели угроз'],
      [true, 'APK собирается в облаке и ставится на телефон'],
      [true, 'Прогресс грибницы переживает перезапуск приложения'],
      [true, 'Ровный кадр на среднем телефоне, джойстик не мешает обзору']
    ]
  },
  {
    n: 'V2', name: 'КРОНЫ И КОРНИ', state: 'СЛЕДУЮЩАЯ ВЕХА', p: 0, now: true,
    goal: 'Перестать выглядеть платформером. Мир становится связным, локации — крупными и детализированными, у игры появляется лицо: главное меню и вход в лес.',
    scope: [
      ['core', 'Связная карта вместо набора изолированных комнат'],
      ['core', 'Сохранение забега: выход из приложения не обрывает путь'],
      ['core', 'Инструмент ручной сборки локаций и формат данных'],
      ['', '2 новых биома: Гнилые Топи и Сухостой'],
      ['', 'Крупные ручные арены и вертикальные срезы'],
      ['', 'Пятиlayerный параллакс, погода, световые shaftы'],
      ['', '+4 вида тварей, элиты с уникальными атаками, стаи'],
      ['', 'Главное меню с живой сценой и анимацией входа'],
      ['', 'Заставка, переходы между областями, экран загрузки'],
      ['fix', 'Бюджет памяти и времени кадра на слабых устройствах'],
      ['core', 'WebGL-рендер (PixiJS/WebGL2): слои, параллакс, свет, туман; Canvas — запасной путь'],
      ['', 'Профили качества графики под GPU и память Android-устройств'],
      ['', 'Эталонная локация: палитра, дальние планы, живописный свет']
    ],
    dod: [
      [false, 'Любая комната достижима из любой другой без перезапуска забега'],
      [false, 'Забег продолжается после сворачивания и возврата в приложение'],
      [false, '2 новых биома и 4 новые твари, ни одна комната не повторяет другую'],
      [false, 'Главное меню и вход в игру анимированы и держат ровный кадр'],
      [false, 'Есть инструмент, которым локация собирается руками за разумное время'],
      [false, 'Переходы между областями бесшовны, без чёрных провалов'],
      [false, 'Эталонная локация держит ровный кадр на среднем Android-устройстве'],
      [false, 'Качество графики подстраивается под устройство автоматически']
    ]
  },
  {
    n: 'V3', name: 'СЕРДЦЕ МИЦЕЛИЯ', state: 'ЗАПЛАНИРОВАНО', p: 0,
    goal: 'Масштабная сюжетная кампания. Мир и графика сопоставимы по объёму и качеству с Hollow Knight: ручные локации, способности открывают путь, у каждого гриба своя история.',
    scope: [
      ['core', '3 акта сюжета, ветвящиеся диалоги, флаги мира и последствия'],
      ['core', '6–8 связанных областей, 120+ ручных комнат'],
      ['core', 'Способности открывают области: гейты и возврат по новым силам'],
      ['', '6–8 боссов с уникальными фазами и аренами'],
      ['', '12+ NPC со своими линиями, побочные задания, торговля'],
      ['', 'Быстрые переходы, секреты, ложные стены, тайные области'],
      ['', 'Детализированные покадровые анимации тварей и NPC'],
      ['', 'Ручные силуэты, освещение, погода и время суток'],
      ['', 'Полноценная карта области с метками и легендой']
    ],
    dod: [
      [false, 'Кампания проходится за 8–12 часов без гринда'],
      [false, 'Все области связаны и открываются способностями, а не ключами-монетами'],
      [false, '6+ боссов, каждый со своей механикой и ареной'],
      [false, 'На основном пути нет ни одной процедурной комнаты'],
      [false, 'Сюжет понятен без внешнего вики: мир рассказывает сам'],
      [false, 'Сохранения переносятся между версиями без потерь']
    ]
  },
  {
    n: 'V4', name: 'ТИШИНА ПОСЛЕ ДОЖДЯ', state: 'ФИНАЛ', p: 0,
    goal: 'Финал разработки. Звук, полировка, отсутствие багов и готовность к публикации. Игра доводится до уровня флагманов жанра и выпускается.',
    scope: [
      ['core', 'Адаптивный саундтрек: темы областей, боссов, костра и событий'],
      ['core', 'Слои напряжения: музыка реагирует на опасность и здоровье'],
      ['', 'Полный звуковой дизайн: шаги, поверхности, эхо по биомам'],
      ['', 'Баланс: кривая сложности, тайминги, награды, экономика спор'],
      ['', 'Доступность: крупный HUD, режим без вспышек, настройка зон'],
      ['fix', 'Нулевые краши, миграция сохранений, слабые устройства'],
      ['fix', 'Профилирование памяти, времени кадра и батареи'],
      ['', 'Релиз: иконки, скриншоты, описание, подписанный артефакт']
    ],
    dod: [
      [false, 'Ни одного известного краша за 3 часа непрерывной игры'],
      [false, 'Саундтрек покрывает все области и ключевые события'],
      [false, 'Ровный кадр на устройстве нижнего порога'],
      [false, 'Все области и боссы прошли баланс-прогон от начала до конца'],
      [false, 'Подписанный релизный артефакт готов к публикации'],
      [false, 'Хроника леса закрыта: V4 отмечена как финальная']
    ]
  }
];

const SHAMP_V1_LOG = [
  { n: 'БОЙ И ЧИТАЕМОСТЬ', d: 'Серп 82 px и зона во весь рост, серия из трёх ударов с добиванием, притяжение удара и выпад. Твари ×1.6 со светлым контуром и ореолом, телеграфы атак, стрелки угроз за экраном. Скорости −30%, +1 маска, контакт по внутреннему контуру.', t: ['Серп и серия', 'Контуры и ореолы', 'Телеграфы', 'Баланс урона'] },
  { n: 'ВОРЧУН И ЦЕПОЧКИ', d: 'Мини-босс Пенёк-Ворчун с оглушением и двойным уроном, пого-цепочки с наградами, эмбиент и колокольчики меняются по биому, клятва на ворчунов.', t: ['Мини-босс', 'Пого-цепочки', 'Звук биомов'] },
  { n: 'ПЛАВНОСТЬ', d: 'Интерполяция между шагами физики, чанковая выпечка местности с бюджетом времени, пул частиц без сборки мусора, плавающий джойстик +75%, трава переднего плана растёт из земли.', t: ['Интерполяция', 'Чанки', 'Джойстик', 'Без фризов'] },
  { n: 'БОЛЬШИЕ БИОМЫ', d: 'Комната выросла до 80×48 тайлов. Девять видов органических объектов: валуны, брёвна, стволы, гигантские грибы, корневые арки, полки, сталагмиты, пруды, папоротники. Бесшовный шум в текстурах.', t: ['Комната ×3', '9 видов объектов', 'Шумовые текстуры'] },
  { n: 'КЛЯТВЫ И ЖУРНАЛ', d: 'Клятвы стоят узлов и меняются только у костра, журнал заданий, Тётушка Плесень и Господин Мокриус, адаптивная иконка с monochrome-слоем.', t: ['Узлы', 'Журнал', 'Новые NPC', 'Иконка'] },
  { n: 'ИМЯ И ЛИЦО', d: 'Игра получила имя «mr. Дрондариус», палитра ушла от трёх цветов к светлым полутонам, появился покадровый герой, пейзажные слои, диалоги и кодекс леса.', t: ['Переименование', 'Светлая палитра', 'Диалоги'] },
  { n: 'ЦИКЛ ЗАБЕГА', d: 'Процедурный лес, твари, Матерь Мухоморов в трёх фазах, реликвии, костры, святилища и мета-прогресс мицелия.', t: ['Генерация леса', 'Босс', 'Мицелий'] },
  { n: 'КАРКАС', d: 'Тайловая физика, прыжок, рывок, удар, камера и облачная сборка APK через GitHub Actions.', t: ['Физика', 'Управление', 'Сборка'] }
];

let SHAMP_BUILD = null;
let vTab = 'miles';
let versFrom = 'title';

(function versStyle() {
  if (document.getElementById('versStyle')) return;
  const s = document.createElement('style');
  s.id = 'versStyle';
  s.textContent = [
    '.vrule{border:1px solid #2c4a38;border-left:3px solid var(--gold);border-radius:0 10px 10px 0;',
    'padding:.5em .8em;margin:0 0 .9em;background:rgba(245,196,85,.05);',
    'font-size:clamp(9px,2vmin,12.5px);line-height:1.45;color:#cfe0cf}',
    '.vcard{border:2px solid #26402f;border-radius:14px;padding:.7em .9em;margin:.6em 0;background:rgba(0,0,0,.24)}',
    '.vcard.done{border-color:var(--moss2);background:rgba(95,168,92,.07)}',
    '.vcard.now{border-color:var(--gold);background:rgba(245,196,85,.07);box-shadow:0 0 24px rgba(245,196,85,.10) inset}',
    '.vcard .vrow{margin-bottom:.25em}',
    '.vgoal{font-size:clamp(9px,2vmin,12.5px);color:#a9c6b5;line-height:1.5;margin:.35em 0 .5em}',
    '.vsec{font-size:clamp(8px,1.7vmin,10.5px);letter-spacing:.14em;color:var(--moss2);font-weight:700;margin:.7em 0 .35em}',
    '.vdod{display:flex;align-items:flex-start;gap:7px;font-size:clamp(9px,1.95vmin,12px);',
    'line-height:1.4;color:#9fbcaa;padding:.16em 0}',
    '.vdod b{flex:0 0 auto;width:15px;height:15px;border-radius:5px;border:2px solid #35543f;',
    'display:inline-flex;align-items:center;justify-content:center;font-size:9px;color:transparent;margin-top:1px}',
    '.vdod.ok{color:#cfe0cf}',
    '.vdod.ok b{background:var(--leaf);border-color:var(--leaf);color:#0d1a18}',
    '.vstate{font-size:clamp(8px,1.7vmin,10.5px);letter-spacing:.12em;font-weight:700;',
    'border:1px solid #35543f;color:#8fae9b;border-radius:7px;padding:.14em .5em;white-space:nowrap}',
    '.vcard.done .vstate{border-color:var(--moss2);color:var(--leaf)}',
    '.vcard.now .vstate{border-color:var(--gold);color:var(--gold)}',
    '.vpct{font-size:clamp(8px,1.7vmin,10.5px);color:#7f9c8b;margin-left:auto}'
  ].join('');
  document.head.appendChild(s);
})();

function vStampText() {
  if (!SHAMP_BUILD) return 'сборка: локальная · версия ' + SHAMP_VERSION;
  const b = SHAMP_BUILD;
  return 'сборка: <b>' + (b.version || SHAMP_VERSION) + '</b> · коммит <b>' + (b.commit || '—') +
    '</b> · ' + (b.date || '') + (b.run ? ' · запуск #' + b.run : '');
}
function vPlain() {
  const b = SHAMP_BUILD || {};
  let s = 'mr. Дрондариус ' + SHAMP_VERSION + ' «' + SHAMP_CODENAME + '»\n' +
    'Состояние: ' + SHAMP_STAGE + '\n' +
    'Коммит: ' + (b.commit || 'локальная сборка') + '\n' +
    'Дата: ' + (b.date || '—') + ' · запуск CI: ' + (b.run || '—') + '\n' +
    'Глубина: ' + (save.depth | 0) + ' · Побед: ' + (save.wins | 0) +
    ' · Мицелий: ' + (save.myc | 0) + ' · Ворчунов: ' + (save.met.stumps | 0) + '\n\nВЕХИ:\n';
  SHAMP_MILES.forEach(function (m) {
    const closed = m.dod.filter(function (d) { return d[0]; }).length;
    s += m.n + ' «' + m.name + '» — ' + m.state + ' (' + closed + '/' + m.dod.length + ' критериев)\n';
  });
  return s;
}
function chip(text, kind) {
  const s = document.createElement('span');
  s.className = 'vchip' + (kind ? ' ' + kind : '');
  s.textContent = text;
  return s;
}
function buildVers() {
  const tabs = $('vTabs');
  if (tabs) {
    tabs.innerHTML = '';
    [['miles', 'ВЕХИ V1–V4'], ['log', 'ЖУРНАЛ ВНУТРИ V1']].forEach(function (t) {
      const b = document.createElement('button');
      b.textContent = t[1];
      b.className = vTab === t[0] ? 'sel' : '';
      b.addEventListener('click', function () { vTab = t[0]; SFX.ui(); buildVers(); });
      tabs.appendChild(b);
    });
  }
  const box = $('versList');
  if (!box) return;
  box.innerHTML = '';

  const rule = document.createElement('div');
  rule.className = 'vrule';
  rule.textContent = vTab === 'miles' ? SHAMP_RULE :
    'Всё ниже — работа внутри одной вехи V1. Отдельных номеров у этих шагов нет: они закрывали критерии V1, а не открывали новые версии.';
  box.appendChild(rule);

  if (vTab === 'miles') {
    SHAMP_MILES.forEach(function (m) {
      const card = document.createElement('div');
      card.className = 'vcard' + (m.done ? ' done' : '') + (m.now ? ' now' : '');

      const row = document.createElement('div'); row.className = 'vrow';
      const n = document.createElement('span'); n.className = 'vnum'; n.textContent = m.n; row.appendChild(n);
      const nm = document.createElement('span'); nm.className = 'vname'; nm.textContent = m.name; row.appendChild(nm);
      const st = document.createElement('span'); st.className = 'vstate'; st.textContent = m.state; row.appendChild(st);
      card.appendChild(row);

      const goal = document.createElement('div'); goal.className = 'vgoal'; goal.textContent = m.goal;
      card.appendChild(goal);

      const closed = m.dod.filter(function (d) { return d[0]; }).length;
      const bar = document.createElement('div'); bar.className = 'qbar';
      const fill = document.createElement('i');
      fill.style.width = Math.round(closed / m.dod.length * 100) + '%';
      bar.appendChild(fill); card.appendChild(bar);
      const pct = document.createElement('div'); pct.className = 'qmeta';
      const l = document.createElement('span');
      l.innerHTML = 'КРИТЕРИЕВ ЗАКРЫТО <b>' + closed + ' / ' + m.dod.length + '</b>';
      pct.appendChild(l);
      const r = document.createElement('span');
      r.innerHTML = m.done ? '<b>ВЕХА ПРИНЯТА</b>' : (m.now ? '<b>В РАБОТЕ</b>' : 'ЖДЁТ СВОЕЙ ОЧЕРЕДИ');
      pct.appendChild(r); card.appendChild(pct);

      const s1 = document.createElement('div'); s1.className = 'vsec'; s1.textContent = 'СОСТАВ ВЕХИ';
      card.appendChild(s1);
      const ch = document.createElement('div'); ch.className = 'vchips';
      m.scope.forEach(function (c) { ch.appendChild(chip(c[1], c[0])); });
      card.appendChild(ch);

      const s2 = document.createElement('div'); s2.className = 'vsec'; s2.textContent = 'КРИТЕРИИ ГОТОВНОСТИ';
      card.appendChild(s2);
      m.dod.forEach(function (d) {
        const line = document.createElement('div');
        line.className = 'vdod' + (d[0] ? ' ok' : '');
        const b = document.createElement('b'); b.textContent = '✓'; line.appendChild(b);
        const t = document.createElement('span'); t.textContent = d[1]; line.appendChild(t);
        card.appendChild(line);
      });

      box.appendChild(card);
    });
  } else {
    SHAMP_V1_LOG.forEach(function (h, i) {
      const it = document.createElement('div');
      it.className = 'vitem' + (i === 0 ? ' now' : '');
      const row = document.createElement('div'); row.className = 'vrow';
      const nm = document.createElement('span'); nm.className = 'vname'; nm.textContent = h.n; row.appendChild(nm);
      const dt = document.createElement('span'); dt.className = 'vdate';
      dt.textContent = 'шаг ' + (SHAMP_V1_LOG.length - i); row.appendChild(dt);
      it.appendChild(row);
      const d = document.createElement('div'); d.className = 'vdesc'; d.textContent = h.d; it.appendChild(d);
      const ch = document.createElement('div'); ch.className = 'vchips';
      h.t.forEach(function (t) { ch.appendChild(chip(t, '')); });
      it.appendChild(ch);
      box.appendChild(it);
    });
  }

  const st = $('vStamp'); if (st) st.innerHTML = vStampText();
  const bg = $('vBig'); if (bg) bg.textContent = 'V' + SHAMP_VERSION;
  const cd = $('vCode'); if (cd) cd.textContent = SHAMP_CODENAME;
}
function openVers(from) { versFrom = from; buildVers(); show('vers'); }

OVS.vers = 'ovVers';
const __shampTogglePause = togglePause;
togglePause = function () {
  if (overlay === 'vers') { show(versFrom === 'pause' ? 'pause' : 'title'); return; }
  __shampTogglePause();
};

(function wireVers() {
  const badge = $('vBadgeNum'); if (badge) badge.textContent = SHAMP_VERSION;
  const bt = $('bVers');
  if (bt) bt.addEventListener('click', function (e) { e.preventDefault(); aInit(); aResume(); SFX.ui(); openVers('title'); });
  const bp = $('bVersPause');
  if (bp) bp.addEventListener('click', function (e) { e.preventDefault(); aInit(); aResume(); SFX.ui(); openVers('pause'); });
  const bb = $('bVersBack');
  if (bb) bb.addEventListener('click', function (e) { e.preventDefault(); SFX.ui(); show(versFrom === 'pause' ? 'pause' : 'title'); });
  const bc = $('bVersCopy');
  if (bc) bc.addEventListener('click', function (e) {
    e.preventDefault(); SFX.ui();
    const txt = vPlain();
    const done = function () {
      bc.textContent = 'СКОПИРОВАНО ✓';
      setTimeout(function () { bc.textContent = 'СКОПИРОВАТЬ СВЕДЕНИЯ'; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(function () { fallbackCopy(txt, done); });
    } else fallbackCopy(txt, done);
  });
  function fallbackCopy(txt, done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta); done();
    } catch (e) { bc.textContent = 'НЕ ВЫШЛО — ЗАПОМНИ V' + SHAMP_VERSION; }
  }
  try {
    fetch('build.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j) { SHAMP_BUILD = j; const st = $('vStamp'); if (st) st.innerHTML = vStampText(); } })
      .catch(function () {});
  } catch (e) {}
  buildVers();
})();
