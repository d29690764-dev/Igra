// www/js/menumenu.js — «висящее» меню главного меню: готические надписи без рамок и плашек.
// Чинит невидимость кнопок поверх сцены и переодевает существующие кнопки, сохраняя их обработчики.
(function () {
  'use strict';
  if (window.__menuMenuLoaded) return;
  window.__menuMenuLoaded = true;

  var FONTS = 'https://fonts.googleapis.com/css2?family=Cormorant+Unicase:wght@400;500;600;700&family=Forum&display=swap';
  var CSS = [
    '#ovTitle.mm-host{isolation:isolate}',
    '#msCv{z-index:0}',
    '.mm-stage{background:none!important;border:0!important;box-shadow:none!important;',
    'backdrop-filter:none!important;-webkit-backdrop-filter:none!important;position:relative;z-index:2}',
    '.mm-word{font-family:"Cormorant Unicase","Forum","Palatino Linotype",Palatino,"Times New Roman",serif!important;',
    'letter-spacing:.16em!important;font-weight:600!important}',
    '.mm-menu{--mm-fs:clamp(16px,2.45vmin,25px);display:flex;flex-direction:column;align-items:center;',
    'gap:clamp(11px,2.1vmin,24px);margin:clamp(16px,3vmin,34px) 0 0;padding:0;border:0;background:none;',
    'position:relative;z-index:3;width:100%}',
    '.mm-item{appearance:none;-webkit-appearance:none;background:none;background-image:none;border:0;',
    'box-shadow:none;padding:0;margin:0;min-width:0;width:auto;height:auto;display:block;',
    'font-family:"Cormorant Unicase","Forum","Palatino Linotype",Palatino,"Times New Roman",serif;',
    'font-weight:600;font-size:var(--mm-fs);line-height:1;text-transform:uppercase;text-align:center;',
    'letter-spacing:.30em;text-indent:.30em;cursor:pointer;position:relative;z-index:3;',
    'color:var(--mm-ink,#f7ecd6);-webkit-text-fill-color:var(--mm-ink,#f7ecd6);',
    'text-shadow:0 0 2px var(--mm-halo,rgba(6,10,22,.85)),0 2px 12px var(--mm-halo,rgba(6,10,22,.8)),',
    '0 0 26px var(--mm-glow,rgba(255,214,150,.14));',
    'transition:letter-spacing .5s cubic-bezier(.2,.75,.2,1),transform .34s cubic-bezier(.2,.75,.2,1),',
    'text-shadow .5s ease,color 1.1s ease,-webkit-text-fill-color 1.1s ease;',
    'will-change:transform,letter-spacing;-webkit-tap-highlight-color:transparent}',
    '.mm-item:first-child{font-size:calc(var(--mm-fs)*1.22)}',
    '.mm-item:hover,.mm-item:focus-visible{letter-spacing:.40em;text-indent:.40em;transform:translateY(-3px);',
    'text-shadow:0 0 2px var(--mm-halo,rgba(6,10,22,.85)),0 4px 18px var(--mm-halo,rgba(6,10,22,.8)),',
    '0 0 40px var(--mm-glow,rgba(255,214,150,.14)),0 0 70px var(--mm-glow,rgba(255,214,150,.14))}',
    '.mm-item:active{transform:translateY(-1px) scale(.982);transition-duration:.09s}',
    '.mm-item:focus{outline:none}',
    '.mm-item:focus-visible{outline:1px dashed var(--mm-halo,rgba(6,10,22,.85));outline-offset:9px;border-radius:2px}',
    '.mm-item[hidden]{display:none}',
    '.mm-float{display:inline-block;animation:mmFloat var(--fd,7s) ease-in-out infinite alternate;',
    'animation-delay:var(--fdel,0s)}',
    '.mm-ink{display:inline-block;transform:scaleY(1.13);transform-origin:50% 70%}',
    '.mm-l{display:inline-block;opacity:0;transform:translateY(11px);filter:blur(7px)}',
    '.mm-sp{display:inline-block;width:.42em}',
    '.mm-live .mm-l{animation:mmRise .74s cubic-bezier(.16,.86,.28,1) forwards;',
    'animation-delay:calc(var(--i,0)*34ms + var(--d,0ms))}',
    '@keyframes mmRise{to{opacity:1;transform:none;filter:blur(0)}}',
    '@keyframes mmFloat{from{transform:translateY(-2.5px)}to{transform:translateY(3px)}}',
    '@media (prefers-reduced-motion:reduce){.mm-float{animation:none}',
    '.mm-l{opacity:1;transform:none;filter:none}.mm-live .mm-l{animation:none}',
    '.mm-item,.mm-item:hover{transition:color .3s ease;transform:none;letter-spacing:.30em;text-indent:.30em}}',
    '@media (max-width:640px){.mm-menu{--mm-fs:clamp(14px,3.6vw,19px);gap:clamp(9px,2.6vw,16px)}',
    '.mm-item{letter-spacing:.24em;text-indent:.24em}.mm-item:hover{letter-spacing:.30em;text-indent:.30em}}'
  ].join('');

  var M = { host: null, nav: null, stage: null, obs: null, tune: 0, items: [], done: new WeakSet(), busy: false, destroyed: false };

  function inject() {
    if (!document.getElementById('mmStyle')) {
      var st = document.createElement('style'); st.id = 'mmStyle'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    if (!document.getElementById('mmFonts')) {
      var l = document.createElement('link');
      l.id = 'mmFonts'; l.rel = 'stylesheet'; l.href = FONTS; l.crossOrigin = 'anonymous';
      l.onerror = function () { /* офлайн: остаётся системная serif-гарнитура */ };
      document.head.appendChild(l);
    }
  }

  function visible(el) {
    if (!el || !el.isConnected || document.hidden) return false;
    var cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.02;
  }

  function letters(btn, text, idx) {
    var ink = document.createElement('span'); ink.className = 'mm-ink';
    var n = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === ' ') { var sp = document.createElement('span'); sp.className = 'mm-sp'; sp.textContent = ' '; ink.appendChild(sp); continue; }
      var s = document.createElement('span'); s.className = 'mm-l'; s.style.setProperty('--i', n++);
      s.textContent = ch; ink.appendChild(s);
    }
    var fl = document.createElement('span'); fl.className = 'mm-float';
    fl.style.setProperty('--fd', (6.2 + (idx % 5) * 0.9).toFixed(2) + 's');
    fl.style.setProperty('--fdel', (-idx * 1.3).toFixed(2) + 's');
    fl.appendChild(ink);
    btn.textContent = '';
    btn.appendChild(fl);
    btn.dataset.mmText = text;
    btn.style.setProperty('--d', (idx * 105) + 'ms');
  }

  function tuneInk() {
    if (!M.host) return;
    var n = 0;
    try { if (window.MenuScene && window.MenuScene.state) n = window.MenuScene.state().night || 0; } catch (e) { n = 0; }
    var day = n < 0.45;
    M.host.style.setProperty('--mm-ink', day ? '#2b1c12' : '#f7ecd6');
    M.host.style.setProperty('--mm-halo', day ? 'rgba(255,247,228,.9)' : 'rgba(6,10,22,.82)');
    M.host.style.setProperty('--mm-glow', day ? 'rgba(126,74,22,.20)' : 'rgba(255,214,150,.18)');
  }

  function lift() {
    var cv = document.getElementById('msCv');
    if (cv) { cv.style.zIndex = '0'; cv.style.pointerEvents = 'none'; }
    Array.prototype.forEach.call(M.host.children, function (el) {
      if (el === cv || el.classList.contains('msHud') || el === M.nav) return;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      var z = parseInt(getComputedStyle(el).zIndex, 10);
      el.style.zIndex = String(isNaN(z) || z < 2 ? 2 : z);
    });
  }

  function apply() {
    if (M.busy || M.destroyed || !M.host || !visible(M.host)) return;
    M.busy = true;
    try {
      lift();
      var h1 = M.host.querySelector('h1');
      var stage = (h1 && h1.closest('.panel')) || M.host.querySelector('.panel') || M.host;
      if (stage !== M.host) { stage.classList.add('mm-stage'); M.stage = stage; }
      if (h1) h1.classList.add('mm-word');

      if (!M.nav || !M.nav.isConnected) {
        M.nav = document.createElement('nav');
        M.nav.className = 'mm-menu';
        M.nav.setAttribute('aria-label', 'Главное меню');
        (M.stage || M.host).appendChild(M.nav);
      }

      var pool = Array.prototype.filter.call(M.host.querySelectorAll('button,.btn,[role="button"]'), function (b) {
        if (b.closest('.msHud') || b.closest('.mm-menu') || b.hasAttribute('data-mm-skip')) return false;
        if (!b.textContent || !b.textContent.trim()) return false;
        return b.getClientRects().length > 0 || b.offsetParent !== null;
      });

      pool.forEach(function (b) {
        var text = b.textContent.replace(/\s+/g, ' ').trim();
        if (!M.done.has(b)) {
          M.items.push({ el: b, parent: b.parentNode, next: b.nextSibling });
          M.done.add(b);
          b.classList.add('mm-item');
          b.removeAttribute('style');
          b.setAttribute('type', b.getAttribute('type') || 'button');
        }
        M.nav.appendChild(b);
        if (b.dataset.mmText !== text) letters(b, text, M.nav.children.length - 1);
      });

      Array.prototype.forEach.call(M.nav.children, function (b, i) {
        b.style.setProperty('--d', (i * 105) + 'ms');
      });

      M.nav.classList.remove('mm-live');
      void M.nav.offsetWidth;
      if (M.nav.children.length) M.nav.classList.add('mm-live');
      tuneInk();
    } finally { M.busy = false; }
  }

  function onKey(e) {
    if (!M.nav || !M.nav.children.length) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    var list = Array.prototype.filter.call(M.nav.children, function (b) { return !b.hidden && b.offsetParent !== null; });
    if (!list.length) return;
    var i = list.indexOf(document.activeElement);
    var nx = e.key === 'ArrowDown' ? (i + 1 + list.length) % list.length : (i - 1 + list.length) % list.length;
    if (i === -1) nx = e.key === 'ArrowDown' ? 0 : list.length - 1;
    list[nx].focus(); e.preventDefault();
  }

  function mount(host) {
    if (M.destroyed) return;
    host = host || document.getElementById('ovTitle') || document.body;
    if (!host) return;
    if (M.host === host) { apply(); return; }
    M.host = host;
    host.classList.add('mm-host');
    inject();
    apply();

    M.obs = new MutationObserver(function (recs) {
      if (M.busy) return;
      var structural = recs.some(function (r) {
        return r.type === 'childList' || (r.type === 'attributes' && r.target === M.host);
      });
      clearTimeout(M.reapply);
      M.reapply = setTimeout(function () {
        if (!visible(M.host)) { if (M.nav) M.nav.classList.remove('mm-live'); return; }
        if (structural) apply(); else tuneInk();
      }, 90);
    });
    M.obs.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) apply();
    });
    document.addEventListener('keydown', onKey);
    M.tune = setInterval(function () { if (visible(M.host)) tuneInk(); }, 700);
  }

  function destroy() {
    M.destroyed = true;
    clearInterval(M.tune); clearTimeout(M.reapply);
    if (M.obs) M.obs.disconnect();
    document.removeEventListener('keydown', onKey);
    M.items.forEach(function (r) {
      r.el.classList.remove('mm-item');
      if (r.el.dataset.mmText) r.el.textContent = r.el.dataset.mmText;
      if (r.parent && r.parent.isConnected) r.parent.insertBefore(r.el, r.next && r.next.parentNode === r.parent ? r.next : null);
    });
    if (M.nav && M.nav.parentNode) M.nav.parentNode.removeChild(M.nav);
    if (M.stage) M.stage.classList.remove('mm-stage');
    M.items = []; M.nav = null;
  }

  window.MenuMenu = { mount: mount, refresh: apply, destroy: destroy };
})();
