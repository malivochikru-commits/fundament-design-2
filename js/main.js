/**
 * Фундамент Знаний — 3D Interactive Choreography & UI Engine
 * Connects FZWorld3D (WebGL shader backdrop & 3D particle emblem),
 * Lenis smooth scrolling, GSAP + ScrollTrigger 3D entrances,
 * floating perspective cards, magnetic buttons, holographic tilt,
 * quick search palette (Ctrl+K), custom scroll progress rail,
 * FAQ, pagination, connected SVG steps, and accessible drawer navigation.
 */
(function () {
  'use strict';

  window.__FUNDAMENT_INITIALIZED__ = true;
  document.documentElement.classList.add('js');

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lite = (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) || ((navigator.hardwareConcurrency || 8) <= 4);
  var finePtr = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  var gsap = window.gsap || null;
  var ScrollTrigger = window.ScrollTrigger || null;
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* Detect relative root prefix ("" for root pages, "../" for breadcrumbs-pages) */
  var isSubDir = /\/breadcrumbs-pages(\/|$)/i.test(location.pathname.replace(/\\/g, '/'));
  var ROOT = document.body.getAttribute('data-root') || (isSubDir ? '../' : '');

  /* ==========================================================================
     1. Ensure Fixed 3D World Backdrop, Custom Scrollbar, Mobile Dock & Search Palette
     ========================================================================== */
  if (!$('.sky-fallback')) {
    var sky = document.createElement('div');
    sky.className = 'sky-fallback';
    sky.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(sky, document.body.firstChild);
  }
  if (!$('#world')) {
    var wc = document.createElement('canvas');
    wc.id = 'world';
    wc.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(wc, document.body.firstChild.nextSibling);
  }
  if (!$('.veil')) {
    var vl = document.createElement('div');
    vl.className = 'veil';
    vl.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(vl, $('#world').nextSibling);
  }

  /* Initialize WebGL 3D Backdrop */
  var world = { setTarget: function () {}, setPointer: function () {}, playIntro: function () {} };
  if (window.FZWorld3D && $('#world')) {
    try {
      world = window.FZWorld3D.createBackdrop($('#world'), { lite: lite, reduced: reduce });
      var pageMode = document.body.getAttribute('data-world');
      if (pageMode) world.setTarget(pageMode, true);
      window.addEventListener('pointermove', function (e) {
        world.setPointer(e.clientX / Math.max(1, window.innerWidth) - 0.5, e.clientY / Math.max(1, window.innerHeight) - 0.5);
      }, { passive: true });
    } catch (err) {
      var cEl = $('#world');
      if (cEl) cEl.remove();
    }
  }

  /* Initialize Lenis Smooth Scroll */
  var lenis = null;
  if (!reduce && window.Lenis) {
    try {
      lenis = new window.Lenis({ lerp: 0.088, smoothWheel: true });
      if (ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
      if (gsap) {
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
      } else {
        var rafLenis = function (time) { lenis.raf(time); requestAnimationFrame(rafLenis); };
        requestAnimationFrame(rafLenis);
      }
    } catch (e) {
      lenis = null;
    }
  }

  function relayout() {
    if (lenis && lenis.resize) lenis.resize();
    if (ScrollTrigger) ScrollTrigger.refresh();
    if (sbar && sbar.update) sbar.update();
  }

  var scrollLocks = 0;
  function lockScroll() {
    if (scrollLocks++ === 0) {
      if (lenis) lenis.stop();
      document.documentElement.classList.add('is-locked');
    }
  }
  function unlockScroll() {
    if (scrollLocks > 0 && --scrollLocks === 0) {
      if (lenis) lenis.start();
      document.documentElement.classList.remove('is-locked');
    }
  }

  /* ==========================================================================
     2. Custom Right-Edge 3D Neon Scroll Progress Bar (AlterTiers #sbar)
     ========================================================================== */
  function initCustomScrollbar() {
    if (!finePtr) return { update: function () {} };
    var bar = $('#sbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'sbar';
      bar.id = 'sbar';
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<i></i><b>00%</b>';
      document.body.appendChild(bar);
    }
    var thumb = $('i', bar), label = $('b', bar);
    document.documentElement.classList.add('custom-sb');
    var drag = null, idle = 0, mc = null;

    function metrics() {
      if (mc) return mc;
      var vh = window.innerHeight;
      var dh = document.documentElement.scrollHeight;
      var track = bar.clientHeight || (vh - 116);
      var th = Math.max(48, track * (vh / Math.max(1, dh)));
      mc = { vh: vh, dh: dh, track: track, th: th, max: Math.max(1, dh - vh) };
      return mc;
    }

    function update() {
      var m = metrics();
      bar.classList.toggle('none', m.dh <= m.vh + 4 || document.documentElement.classList.contains('is-locked'));
      var p = Math.min(1, Math.max(0, window.scrollY / m.max));
      thumb.style.height = m.th + 'px';
      thumb.style.transform = 'translateY(' + (p * (m.track - m.th)) + 'px)';
      label.style.transform = 'translateY(' + (p * (m.track - m.th) + m.th / 2 - 10) + 'px)';
      var pct = String(Math.round(p * 100));
      label.textContent = (pct.length < 2 ? '0' + pct : pct) + '%';
      bar.classList.add('act');
      clearTimeout(idle);
      if (!drag) idle = setTimeout(function () { bar.classList.remove('act'); }, 900);
    }

    function scrollToY(y, immediate) {
      if (lenis) lenis.scrollTo(y, { immediate: !!immediate, duration: 1.05 });
      else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
    }

    thumb.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      drag = { y: e.clientY, s: window.scrollY };
      if (thumb.setPointerCapture) thumb.setPointerCapture(e.pointerId);
      bar.classList.add('drag');
    });
    thumb.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var m = metrics();
      scrollToY(drag.s + (e.clientY - drag.y) * (m.max / Math.max(1, m.track - m.th)), true);
    });
    function endDrag() { drag = null; bar.classList.remove('drag'); update(); }
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);
    bar.addEventListener('pointerdown', function (e) {
      if (e.target === thumb) return;
      var m = metrics(), r = bar.getBoundingClientRect();
      scrollToY(((e.clientY - r.top - m.th / 2) / Math.max(1, m.track - m.th)) * m.max, false);
    });

    function remeasure() { mc = null; update(); }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', remeasure);
    if (window.ResizeObserver && $('main')) new ResizeObserver(remeasure).observe($('main'));
    setTimeout(remeasure, 300);
    return { update: remeasure };
  }
  var sbar = initCustomScrollbar();

  /* ==========================================================================
     3. Floating Pill Navbar Sliding Indicator & Mobile Bottom Dock
     ========================================================================== */
  var nav = $('#main-nav');
  var navLinks = $('.nav-links', nav);
  if (navLinks && !$('.nav-pill', navLinks)) {
    var pill = document.createElement('span');
    pill.className = 'nav-pill';
    navLinks.insertBefore(pill, navLinks.firstChild);
  }

  function syncNavPill(targetLink) {
    if (!navLinks) return;
    var pillEl = $('.nav-pill', navLinks);
    var active = targetLink || $('a.active', navLinks);
    if (!pillEl || !active) {
      if (pillEl) pillEl.style.opacity = '0';
      return;
    }
    pillEl.style.opacity = '1';
    pillEl.style.left = active.offsetLeft + 'px';
    pillEl.style.width = active.offsetWidth + 'px';
  }

  if (navLinks) {
    $$('a', navLinks).forEach(function (a) {
      a.addEventListener('pointerenter', function () { syncNavPill(a); });
    });
    navLinks.addEventListener('pointerleave', function () { syncNavPill(null); });
    window.addEventListener('resize', function () { syncNavPill(null); });
    setTimeout(function () { syncNavPill(null); }, 120);
  }

  /* Inject Mobile Bottom Dock if not present */
  if (!$('#mobile-dock')) {
    var dock = document.createElement('nav');
    dock.className = 'dock';
    dock.id = 'mobile-dock';
    dock.setAttribute('aria-label', 'Быстрая навигация');
    var pathName = location.pathname.split('/').pop() || 'index.html';
    var isHome = pathName === 'index.html' || pathName === '';
    dock.innerHTML = [
      '<a href="' + ROOT + 'index.html" class="' + (isHome ? 'active' : '') + '"><svg class="i" viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg><span>Главная</span></a>',
      '<a href="' + ROOT + 'breadcrumbs-pages/chapter-predmet.html" class="' + (/chapter-|page[1-5]/.test(pathName) ? 'active' : '') + '"><svg class="i" viewBox="0 0 24 24"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg><span>Главы</span></a>',
      '<a href="' + ROOT + 'index.html#constitution"><svg class="i" viewBox="0 0 24 24"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg><span>Закон</span></a>',
      '<button type="button" data-open-search><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>Поиск</span></button>',
      '<button type="button" data-open-drawer><svg class="i" viewBox="0 0 24 24"><path d="M4 12h16"/><path d="M4 6h16"/><path d="M4 18h16"/></svg><span>Меню</span></button>'
    ].join('');
    document.body.appendChild(dock);
  }

  /* ==========================================================================
     4. Quick Search Command Palette (Ctrl+K / Magnifier / Hero Find Trigger)
     ========================================================================== */
  var SEARCH_INDEX = [
    { t: 'Главная — Фундамент Знаний', d: 'Образовательная 3D-платформа и база знаний Узбекистана', tag: 'Платформа', url: ROOT + 'index.html', ico: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>' },
    { t: 'Предмет ОГП: Основы государственной политики', d: 'Структура предмета, гражданская компетентность и все главы курса', tag: 'Предмет', url: ROOT + 'breadcrumbs-pages/chapter-predmet.html', ico: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>' },
    { t: 'Глава 1. Личные права и свободы', d: 'Право на жизнь, достоинство, неприкосновенность жилища, тайна переписки (ст. 25–35)', tag: 'Глава I', url: ROOT + 'page1.html', ico: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' },
    { t: 'Глава 2. Политические права граждан', d: 'Избирательное право, свобода слова, собраний, объединений и петиций (ст. 36–43)', tag: 'Глава II', url: ROOT + 'page2.html', ico: '<path d="m9 12 2 2 4-4"/><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7z"/><path d="M22 19H2"/>' },
    { t: 'Глава 3. Экономические и культурные права', d: 'Право на труд, собственность, предпринимательство, образование и культуру (ст. 42–52)', tag: 'Глава III', url: ROOT + 'page3.html', ico: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>' },
    { t: 'Глава 4. Социально-экологические права', d: 'Охрана здоровья, социальное обеспечение, жильё, программа «Яшил Ўзбекистон» (ст. 53–62)', tag: 'Глава IV', url: ROOT + 'page4.html', ico: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' },
    { t: 'Глава 5. Гарантии прав и свобод человека', d: 'Судебная защита, прокуратура, Омбудсмен, Конституционный суд, Комитет ООН, my.gov.uz', tag: 'Глава V', url: ROOT + 'page5.html', ico: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>' },
    { t: 'Раздел: Семь ключевых личных прав', d: 'Подробный разбор статей 25, 27, 28, 30, 31, 32 и 33 Конституции РУз', tag: 'Раздел', url: ROOT + 'breadcrumbs-pages/chapter-razdel.html', ico: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>' },
    { t: 'Конституция РУз — Глава I. Государственный суверенитет', d: 'Статьи 1–6: суверенитет, служение народу, язык, символы и столица', tag: 'Ст. 1–6', url: 'https://fundament-znaniy.uz/statyi/konstitutsiya-uzbekistana-glava-1', ext: true, ico: '<path d="M12 3v18"/><path d="M7 21h10"/><path d="M3 7h18"/>' },
    { t: 'Конституция РУз — Глава II. Народовластие', d: 'Статьи 7–14: народ как источник власти, референдум, разделение властей', tag: 'Ст. 7–14', url: 'https://fundament-znaniy.uz/statyi/konstitutsiya-uzbekistana-glava-2', ext: true, ico: '<path d="M12 3v18"/><path d="M7 21h10"/><path d="M3 7h18"/>' },
    { t: 'Конституция РУз — Глава III. Верховенство Конституции и закона', d: 'Статьи 15–16: высшая юридическая сила и прямое действие Конституции', tag: 'Ст. 15–16', url: 'https://fundament-znaniy.uz/statyi/konstitutsiya-uzbekistana-glava-3', ext: true, ico: '<path d="M12 3v18"/><path d="M7 21h10"/><path d="M3 7h18"/>' },
    { t: 'Конституция РУз — Глава IV. Внешняя политика', d: 'Статьи 17–18: принципы международных отношений и миролюбивой политики', tag: 'Ст. 17–18', url: 'https://fundament-znaniy.uz/statyi/konstitutsiya-uzbekistana-glava-4', ext: true, ico: '<path d="M12 3v18"/><path d="M7 21h10"/><path d="M3 7h18"/>' },
    { t: 'Конституция РУз — Глава V. Общие положения прав и свобод', d: 'Статьи 19–21: признание и гарантия прав человека, равенство граждан', tag: 'Ст. 19–21', url: 'https://fundament-znaniy.uz/statyi/konstitutsiia-respubliki-uzbekistan-osnovnye-prava-svobody-i-obiazannosti-cheloveka-i-grazhdanina-glava-v-obshchie-polozheniia', ext: true, ico: '<path d="M12 3v18"/><path d="M7 21h10"/><path d="M3 7h18"/>' }
  ];

  var palette = $('#palette');
  if (!palette) {
    palette = document.createElement('div');
    palette.className = 'palette';
    palette.id = 'palette';
    palette.setAttribute('role', 'dialog');
    palette.setAttribute('aria-modal', 'true');
    palette.setAttribute('aria-label', 'Быстрый поиск по платформе');
    palette.innerHTML = [
      '<div class="palette-scrim" data-close-search></div>',
      '<div class="palette-box">',
      '  <label class="palette-search">',
      '    <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      '    <input id="pal-input" type="search" placeholder="Поиск по главам, правам и статьям Конституции…" autocomplete="off" spellcheck="false">',
      '  </label>',
      '  <div class="palette-res" id="pal-res" data-lenis-prevent></div>',
      '  <div class="palette-hint"><span>↑↓ выбор</span><span>Enter перейти</span><span>Esc закрыть</span></div>',
      '</div>'
    ].join('');
    document.body.appendChild(palette);
  }

  var palInput = $('#pal-input', palette);
  var palRes = $('#pal-res', palette);
  var palBox = $('.palette-box', palette);
  var palList = [];
  var palIdx = 0;

  function renderPalette() {
    var qStr = (palInput.value || '').trim().toLowerCase();
    palList = SEARCH_INDEX.filter(function (item) {
      return !qStr || item.t.toLowerCase().indexOf(qStr) > -1 || item.d.toLowerCase().indexOf(qStr) > -1 || item.tag.toLowerCase().indexOf(qStr) > -1;
    });
    palIdx = 0;
    if (!palList.length) {
      palRes.innerHTML = '<div style="padding:28px;text-align:center;color:var(--muted)">Ничего не найдено. Попробуйте «личные», «выборы», «суд» или номер статьи.</div>';
      return;
    }
    palRes.innerHTML = palList.map(function (it, i) {
      var attrs = it.ext ? ' target="_blank" rel="noopener"' : '';
      return '<a class="pal-item' + (i === 0 ? ' on' : '') + '" data-idx="' + i + '" href="' + it.url + '"' + attrs + '>' +
        '<span class="pal-ico"><svg class="i" viewBox="0 0 24 24">' + it.ico + '</svg></span>' +
        '<span class="pal-txt"><b>' + it.t + '</b><small>' + it.d + '</small></span>' +
        '<span class="pal-tag">' + it.tag + '</span></a>';
    }).join('');
  }

  function openPalette() {
    if (palette.classList.contains('open')) return;
    palette.classList.add('open');
    palInput.value = '';
    renderPalette();
    lockScroll();
    if (gsap && !reduce) {
      gsap.fromTo($('.palette-scrim', palette), { opacity: 0 }, { opacity: 1, duration: 0.3 });
      gsap.fromTo(palBox, { y: -22, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
    }
    setTimeout(function () { palInput.focus(); }, 30);
  }

  function closePalette() {
    if (!palette.classList.contains('open')) return;
    palette.classList.remove('open');
    unlockScroll();
  }

  if (palInput) {
    palInput.addEventListener('input', renderPalette);
    palInput.addEventListener('keydown', function (e) {
      var items = $$('.pal-item', palRes);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        palIdx = (palIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (el, idx) { el.classList.toggle('on', idx === palIdx); });
        if (items[palIdx]) items[palIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && items[palIdx]) {
        e.preventDefault();
        items[palIdx].click();
        closePalette();
      }
    });
  }

  /* ==========================================================================
     5. Split-Curtain Preloader & Hero Intro Choreography
     ========================================================================== */
  var heroParts = null;
  var heroCanvas = $('.hero-particles');
  if (heroCanvas && window.FZWorld3D) {
    try {
      heroParts = window.FZWorld3D.createParticles(heroCanvas, { lite: lite, reduced: reduce });
    } catch (e) {
      heroParts = null;
    }
  }

  function splitWords(el) {
    if (!el || el._splitDone) return el ? el._spans : [];
    var out = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) out.push(' ');
          else out.push('<span class="w"><span>' + w + '</span></span>');
        });
      } else if (n.nodeName === 'BR') {
        out.push('<br>');
      } else {
        var cls = n.className ? ' class="' + n.className + '"' : '';
        out.push('<span class="w"><span' + cls + '>' + n.innerHTML + '</span></span>');
      }
    });
    el.classList.add('w-split');
    el.innerHTML = out.join('');
    el._splitDone = true;
    el._spans = $$('.w > span', el);
    return el._spans;
  }

  function playHeroIntro() {
    document.body.classList.add('loaded');
    world.playIntro();
    if (heroParts) heroParts.intro(gsap);
    if (!gsap || reduce) return;

    var tl = gsap.timeline();
    var h1 = $('[data-hero-split]') || $('.hero-title');
    if (h1 && h1.hasAttribute('data-hero-split')) {
      var spans = splitWords(h1);
      tl.from(spans, { yPercent: 118, rotate: 5, opacity: 0, duration: 1.25, stagger: 0.07, ease: 'expo.out' }, 0);
    } else if (h1) {
      tl.from(h1, { y: 34, opacity: 0, duration: 1.1, ease: 'expo.out' }, 0);
    }

    var hv = $$('[data-hv], .hero .rise:not(.hero-title)');
    if (hv.length) {
      tl.from(hv, { y: 28, opacity: 0, duration: 1.0, stagger: 0.07, ease: 'expo.out' }, 0.18);
    }
    var floatCards = $$('.floaters .pc');
    if (floatCards.length) {
      tl.from(floatCards, { opacity: 0, scale: 0.6, yPercent: 35, duration: 1.5, stagger: 0.08, ease: 'expo.out' }, 0.15);
    }
    if ($('.ring-glow')) {
      tl.from('.ring-glow', { scale: 0.55, opacity: 0, rotate: -45, duration: 2.1, ease: 'expo.out' }, 0);
    }
    if ($('.hero-lines')) {
      tl.from('.hero-lines', { opacity: 0, duration: 1.6 }, 0.35);
    }
  }

  var pre = $('#preloader');
  if (pre) {
    /* Upgrade preloader markup with split curtains if missing */
    if (!$('.lpanel', pre)) {
      var pt = document.createElement('div'); pt.className = 'lpanel t';
      var pb = document.createElement('div'); pb.className = 'lpanel b';
      pre.insertBefore(pb, pre.firstChild);
      pre.insertBefore(pt, pre.firstChild);
    }
    var seen = false;
    try { seen = sessionStorage.getItem('fz-3d-pre'); } catch (e) {}
    if (seen || reduce) {
      pre.remove();
      playHeroIntro();
    } else {
      lockScroll();
      var n = 0, num = $('#pre-num'), fill = $('#pre-fill');
      var timer = setInterval(function () {
        n = Math.min(100, n + Math.random() * 18 + 9);
        if (num) num.textContent = Math.floor(n) + '%';
        if (fill) fill.style.width = n + '%';
        if (n >= 100) {
          clearInterval(timer);
          setTimeout(function () {
            pre.classList.add('split');
            try { sessionStorage.setItem('fz-3d-pre', '1'); } catch (e) {}
            unlockScroll();
            playHeroIntro();
            setTimeout(function () { pre.remove(); relayout(); }, 1050);
          }, 140);
        }
      }, 65);
    }
  } else {
    playHeroIntro();
  }

  /* ==========================================================================
     6. 3D Floating Hero Perspective Cards, Holographic Tilt & Scroll Scrubbing
     ========================================================================== */
  function attach3DTilt(card, baseRy, baseRx) {
    if (reduce || !finePtr || !gsap) return;
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var dx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
      var dy = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
      gsap.to(card, {
        rotationY: baseRy + dx * 18,
        rotationX: baseRx - dy * 14,
        scale: 1.05,
        transformPerspective: 1100,
        duration: 0.55,
        ease: 'power3.out',
        overwrite: 'auto'
      });
    });
    card.addEventListener('pointerleave', function () {
      var baseS = card.parentElement && card.parentElement.dataset.s ? +card.parentElement.dataset.s : 1;
      gsap.to(card, {
        rotationY: baseRy,
        rotationX: baseRx,
        scale: baseS,
        duration: 1.15,
        ease: 'elastic.out(1, 0.5)',
        overwrite: 'auto'
      });
    });
  }

  var floatWraps = $$('.floaters .pc');
  if (floatWraps.length && gsap) {
    var floatTweens = [];
    floatWraps.forEach(function (w, i) {
      var card = $('.pcard', w);
      if (!card) return;
      var ry = +(w.dataset.ry || 0), rx = +(w.dataset.rx || 0), sc = +(w.dataset.s || 1);
      gsap.set(card, { rotationY: ry, rotationX: rx, scale: sc, transformPerspective: 1100 });
      if (!reduce) {
        floatTweens.push(gsap.to(card, {
          y: -12 - i * 2,
          duration: 2.6 + i * 0.35,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
          delay: i * 0.2
        }));
      }
      w._qx = gsap.quickTo(w, 'x', { duration: 1.35, ease: 'power3.out' });
      w._qy = gsap.quickTo(w, 'y', { duration: 1.35, ease: 'power3.out' });
      attach3DTilt(card, ry, rx);
    });

    if (finePtr) {
      window.addEventListener('pointermove', function (e) {
        var px = e.clientX / Math.max(1, window.innerWidth) - 0.5;
        var py = e.clientY / Math.max(1, window.innerHeight) - 0.5;
        floatWraps.forEach(function (w) {
          var d = +(w.dataset.d || 1);
          if (w._qx) w._qx(px * -24 * d);
          if (w._qy) w._qy(py * -16 * d);
        });
      }, { passive: true });
    }

    if ('IntersectionObserver' in window && floatTweens.length && $('.hero')) {
      var heroIO = new IntersectionObserver(function (ents) {
        floatTweens.forEach(function (tw) {
          if (ents[0].isIntersecting) tw.resume(); else tw.pause();
        });
      });
      heroIO.observe($('.hero'));
    }
  }

  /* Hero Scroll Depth Choreography (particles scatter toward camera cleanly without fading text prematurely) */
  if (gsap && ScrollTrigger && $('.hero')) {
    var hs = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    if ($('.hero-in')) {
      gsap.to('.hero-in', {
        y: -70,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: '38% top', end: 'bottom 14%', scrub: true }
      });
    }
    if ($('.floaters')) {
      gsap.to('.floaters', {
        y: -210,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: '22% top', end: 'bottom 10%', scrub: true }
      });
    }
    if ($('.ring-glow') && !$('.hero--inner') && !$('.hero--compact')) {
      gsap.set('.ring-glow', { xPercent: -50, yPercent: -50, x: 0, y: 0 });
      gsap.to('.ring-glow', { scale: 1.35, opacity: 0, ease: 'none', scrollTrigger: hs });
    }
    if ($('.scroll-hint')) {
      gsap.to('.scroll-hint', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '18% top', scrub: true } });
    }
    if (heroParts) {
      ScrollTrigger.create({
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: function (self) { heroParts.setScatter(self.progress * 1.2); }
      });
    }
  }

  /* Holographic Top-3 Shield Cards (.holo-pod .fc) 3D Tilt & Spotlight */
  if (finePtr && gsap) {
    $$('.holo-pod').forEach(function (pod) {
      var fc = $('.fc', pod);
      if (!fc) return;
      pod.addEventListener('pointermove', function (e) {
        var r = fc.getBoundingClientRect();
        var fx = (e.clientX - r.left) / Math.max(1, r.width);
        var fy = (e.clientY - r.top) / Math.max(1, r.height);
        fc.style.setProperty('--mx', (fx * 100).toFixed(1) + '%');
        fc.style.setProperty('--my', (fy * 100).toFixed(1) + '%');
        fc.style.setProperty('--hov', '1');
        if (!reduce) {
          gsap.to(fc, {
            rotationY: (fx - 0.5) * 16,
            rotationX: -(fy - 0.5) * 12,
            transformPerspective: 1000,
            duration: 0.5,
            ease: 'power3.out',
            overwrite: 'auto'
          });
        }
      });
      pod.addEventListener('pointerleave', function () {
        fc.style.setProperty('--hov', '0');
        if (!reduce) {
          gsap.to(fc, { rotationY: 0, rotationX: 0, duration: 1.1, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
        }
      });
    });
  }

  /* ==========================================================================
     7. Manifesto Word Scrubbing, Sticky Ladder & 3D Scroll Reveals
     ========================================================================== */
  var mf = $('[data-mf]');
  if (mf) {
    var mfOut = [];
    Array.prototype.slice.call(mf.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (w) {
          mfOut.push(/^\s*$/.test(w) ? w : '<span class="mw">' + w + '</span>');
        });
      } else {
        mfOut.push('<span class="mw ' + (n.className || '') + '">' + n.innerHTML + '</span>');
      }
    });
    mf.innerHTML = mfOut.join('');
    if (gsap && ScrollTrigger && !reduce) {
      gsap.to($$('.mw', mf), {
        opacity: 1,
        stagger: 0.1,
        ease: 'none',
        scrollTrigger: { trigger: '.manifesto', start: 'top 68%', end: 'bottom 72%', scrub: true }
      });
      gsap.fromTo(mf, { scale: 0.94 }, {
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    } else {
      $$('.mw', mf).forEach(function (w) { w.style.opacity = '1'; });
    }
  }

  /* Interactive Sticky Ladder of Knowledge / Chapters */
  var ladderSec = $('.ladder-sec');
  var rungs = $$('.rung');
  if (ladderSec && rungs.length) {
    var bigTier = $('#bigTier'), bigDesc = $('#bigDesc'), bigCount = $('#bigCount');
    var curRung = -1;
    function setRung(i) {
      if (i < 0 || i >= rungs.length || i === curRung) return;
      curRung = i;
      rungs.forEach(function (r, j) {
        r.classList.toggle('on', j === i);
        r.classList.toggle('done', j < i);
      });
      var active = rungs[i];
      if (bigTier) bigTier.textContent = active.getAttribute('data-code') || ('0' + (i + 1));
      if (bigDesc) bigDesc.textContent = active.getAttribute('data-title') || '';
      if (bigCount) bigCount.textContent = active.getAttribute('data-sub') || '';
      if (gsap && !reduce && bigTier) {
        gsap.fromTo([bigTier, bigDesc, bigCount].filter(Boolean),
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, stagger: 0.04, ease: 'expo.out', overwrite: true }
        );
      }
    }
    setRung(0);
    rungs.forEach(function (r, idx) {
      r.addEventListener('pointerenter', function () { setRung(idx); });
    });
    if (gsap && ScrollTrigger && ladderSec.classList.contains('is-sticky')) {
      var mm = gsap.matchMedia();
      mm.add('(min-width: 981px)', function () {
        ScrollTrigger.create({
          trigger: ladderSec,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: function (s) {
            var idx = Math.min(rungs.length - 1, Math.floor(s.progress * rungs.length));
            setRung(idx);
          }
        });
      });
    }
  }

  /* Section Headings Word Split + 3D Perspective Reveals + Clip-Path CTA */
  if (gsap && ScrollTrigger && !reduce) {
    $$('[data-split]').forEach(function (el) {
      var spans = splitWords(el);
      gsap.from(spans, {
        yPercent: 115,
        rotate: 4,
        opacity: 0,
        duration: 1.2,
        stagger: 0.06,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 87%' }
      });
    });

    $$('.reveal, [data-rv]').forEach(function (el) {
      var sibs = el.parentElement ? Array.prototype.slice.call(el.parentElement.children).filter(function (c) {
        return c.classList.contains('reveal') || c.hasAttribute('data-rv');
      }) : [el];
      var idx = Math.max(0, sibs.indexOf(el));
      gsap.from(el, {
        y: 52,
        opacity: 0,
        rotationX: 7,
        transformPerspective: 1200,
        duration: 1.15,
        delay: (idx % 4) * 0.08,
        ease: 'expo.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: el, start: 'top 90%' }
      });
    });

    $$('[data-clip], .cta-box').forEach(function (el) {
      if (!finePtr) {
        gsap.fromTo(el, { scale: 0.9, opacity: 0.45 }, {
          scale: 1, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: true }
        });
      } else {
        gsap.fromTo(el,
          { clipPath: 'inset(12% 14% 12% 14% round 40px)', scale: 0.94 },
          { clipPath: 'inset(0% 0% 0% 0% round 34px)', scale: 1, ease: 'none',
            scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 42%', scrub: true } }
        );
      }
    });

    /* Animated Counters */
    $$('[data-count]').forEach(function (el) {
      var to = +el.getAttribute('data-count') || 0;
      var suffix = el.getAttribute('data-suffix') || '';
      var obj = { v: 0 };
      gsap.to(obj, {
        v: to,
        duration: 1.9,
        ease: 'expo.out',
        onUpdate: function () { el.textContent = Math.round(obj.v).toLocaleString('ru-RU') + suffix; },
        scrollTrigger: { trigger: el, start: 'top 92%' }
      });
    });

    /* Glowing Timeline Scroll Progress Line */
    $$('.timeline').forEach(function (tlEl) {
      if (!$('.tl-progress', tlEl)) {
        var prog = document.createElement('div');
        prog.className = 'tl-progress';
        prog.setAttribute('aria-hidden', 'true');
        tlEl.insertBefore(prog, tlEl.firstChild);
      }
      gsap.to($('.tl-progress', tlEl), {
        height: 'calc(100% - 20px)',
        ease: 'none',
        scrollTrigger: { trigger: tlEl, start: 'top 68%', end: 'bottom 68%', scrub: true }
      });
    });
  } else {
    $$('[data-count]').forEach(function (el) {
      el.textContent = (+el.getAttribute('data-count') || 0).toLocaleString('ru-RU') + (el.getAttribute('data-suffix') || '');
    });
  }

  /* ==========================================================================
     8. Scroll-Driven Backdrop State & Navbar Compactness + Cursor Glow & Magnets
     ========================================================================== */
  var docMax = 1;
  function measureDoc() {
    docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }
  measureDoc();
  window.addEventListener('resize', measureDoc);

  var navCompact = null;
  function onPageScroll() {
    var y = window.scrollY;
    var isComp = y > 36;
    if (nav && isComp !== navCompact) {
      navCompact = isComp;
      nav.classList.toggle('scrolled', isComp);
    }
    if (!document.body.getAttribute('data-world')) {
      world.setTarget(Math.min(1, Math.max(0, y / docMax)));
    }
  }
  window.addEventListener('scroll', onPageScroll, { passive: true });
  onPageScroll();

  /* Cursor-following glow borders on .card and .glow-card + Magnetic CTAs */
  document.addEventListener('pointermove', function (e) {
    var g = e.target && e.target.closest ? e.target.closest('.glow-card, .card') : null;
    if (g) {
      var r = g.getBoundingClientRect();
      g.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      g.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }
    if (!reduce && finePtr && gsap) {
      var m = e.target && e.target.closest ? e.target.closest('.btn-primary, .btn-ghost, .magnet') : null;
      $$('.mg-on').forEach(function (x) {
        if (x !== m) {
          x.classList.remove('mg-on');
          gsap.to(x, { x: 0, y: 0, duration: 0.85, ease: 'elastic.out(1, 0.4)' });
        }
      });
      if (m) {
        m.classList.add('mg-on');
        var mr = m.getBoundingClientRect();
        gsap.to(m, {
          x: (e.clientX - mr.left - mr.width / 2) * 0.2,
          y: (e.clientY - mr.top - mr.height / 2) * 0.28,
          duration: 0.55,
          ease: 'power3.out'
        });
      }
    }
  }, { passive: true });

  /* ==========================================================================
     9. Accessible Slide-Out Drawer, Accordions, Article Search, FAQ, Marquee Pause
     ========================================================================== */
  var drawer = $('#nav-mobile'), veil = $('.drawer-veil'), burger = $('#nav-burger');
  function setDrawer(open) {
    if (!drawer) return;
    var isOpen = !!open;
    if (isOpen === drawer.classList.contains('open')) return;
    drawer.classList.toggle('open', isOpen);
    if (veil) veil.classList.toggle('open', isOpen);
    drawer.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    if (burger) burger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) {
      lockScroll();
      var closeBtn = $('#nav-close');
      if (closeBtn) closeBtn.focus();
    } else {
      unlockScroll();
      if (burger) burger.focus({ preventScroll: true });
    }
  }

  if (burger) burger.addEventListener('click', function () { setDrawer(true); });
  if ($('#nav-close')) $('#nav-close').addEventListener('click', function () { setDrawer(false); });
  if (veil) veil.addEventListener('click', function () { setDrawer(false); });
  if (drawer) {
    $$('a', drawer).forEach(function (a) {
      a.addEventListener('click', function () {
        var href = a.getAttribute('href') || '';
        if (href.indexOf('#') > -1) setDrawer(false);
      });
    });
  }

  /* Global Delegated Clicks (Search Palette, Smooth Anchors, Dock Menu) */
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-search]')) {
      e.preventDefault();
      setDrawer(false);
      openPalette();
      return;
    }
    if (e.target.closest('[data-close-search]')) {
      closePalette();
      return;
    }
    if (e.target.closest('[data-open-drawer]')) {
      e.preventDefault();
      setDrawer(true);
      return;
    }
    var anchor = e.target.closest('a[href^="#"]');
    if (anchor) {
      var id = anchor.getAttribute('href');
      if (id.length > 1 && $(id)) {
        e.preventDefault();
        if (lenis) lenis.scrollTo($(id), { offset: -88, duration: 1.25 });
        else $(id).scrollIntoView({ behavior: 'smooth' });
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.classList.contains('open')) closePalette(); else openPalette();
      return;
    }
    if (e.key === '/' && !/input|textarea/i.test((document.activeElement && document.activeElement.tagName) || '')) {
      e.preventDefault();
      openPalette();
      return;
    }
    if (e.key === 'Escape') {
      closePalette();
      setDrawer(false);
      closeMedia();
    }
  });

  /* Drawer Accordions */
  $$('.acc').forEach(function (acc) {
    var head = $(':scope > .acc-head', acc);
    if (!head) return;
    var tgl = $('.acc-toggle', head);
    if (!tgl) return;
    function flip(e) {
      e.stopPropagation();
      var open = acc.classList.toggle('open');
      tgl.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    tgl.addEventListener('click', flip);
    var spanLabel = head.querySelector('span');
    if (spanLabel) spanLabel.addEventListener('click', flip);
  });

  /* Drawer Article Filter Search */
  $$('[data-search]').forEach(function (box) {
    var input = $('input', box), clear = $('button', box);
    var list = document.getElementById(box.getAttribute('data-search'));
    if (!input || !list) return;
    var items = $$('[data-article]', list), empty = $('.search-empty', list);
    function run() {
      var qStr = input.value.trim().toLowerCase(), shown = 0;
      box.classList.toggle('has-value', !!qStr);
      items.forEach(function (el) {
        var ok = !qStr || el.textContent.toLowerCase().indexOf(qStr) > -1;
        el.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    }
    input.addEventListener('input', run);
    if (clear) clear.addEventListener('click', function () { input.value = ''; run(); input.focus(); });
  });

  /* Accessible Pause Control on Auto-Scrolling Marquees (WCAG 2.2.2) */
  $$('.marquee').forEach(function (mq) {
    if ($('.marquee-pause', mq)) return;
    mq.removeAttribute('aria-hidden');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'marquee-pause';
    btn.setAttribute('aria-label', 'Приостановить бегущую строку');
    btn.title = 'Пауза / Пуск';
    btn.innerHTML = '❚❚';
    btn.addEventListener('click', function () {
      var paused = mq.classList.toggle('is-paused');
      btn.innerHTML = paused ? '▶' : '❚❚';
      btn.setAttribute('aria-label', paused ? 'Запустить бегущую строку' : 'Приостановить бегущую строку');
    });
    mq.appendChild(btn);
  });

  /* FAQ Accordions */
  $$('.faq-item').forEach(function (item) {
    var btn = $('.faq-trigger', item);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var willOpen = !item.classList.contains('open');
      $$('.faq-item.open').forEach(function (o) {
        o.classList.remove('open');
        var tb = $('.faq-trigger', o);
        if (tb) tb.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
      setTimeout(relayout, 460);
    });
  });

  /* Paginated Grids */
  $$('[data-paginate]').forEach(function (list) {
    var size = parseInt(list.getAttribute('data-paginate'), 10) || 6;
    var items = Array.prototype.slice.call(list.children);
    var pager = list.parentNode.querySelector('.pager');
    if (!pager || items.length <= size) return;
    var page = 0, pages = Math.ceil(items.length / size);
    var prev = $('[data-prev]', pager), next = $('[data-next]', pager), status = $('[data-status]', pager);
    function render() {
      items.forEach(function (el, i) { el.hidden = Math.floor(i / size) !== page; });
      prev.disabled = page === 0;
      next.disabled = page === pages - 1;
      status.textContent = (page + 1) + ' / ' + pages;
      relayout();
    }
    prev.addEventListener('click', function () { page = Math.max(0, page - 1); render(); });
    next.addEventListener('click', function () { page = Math.min(pages - 1, page + 1); render(); });
    pager.hidden = false;
    render();
  });

  /* Video Modal */
  var modal = $('#media-modal');
  function ytId(url) {
    var m = String(url).match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
    return m ? m[1] : null;
  }
  function closeMedia() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    var mc = $('#media-content');
    if (mc) mc.innerHTML = '';
    unlockScroll();
  }
  if (modal) {
    $$('[data-media-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = ytId(b.getAttribute('data-media-src'));
        if (!id) return;
        $('#media-content').innerHTML = '<iframe src="https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="Видео"></iframe>';
        modal.hidden = false;
        lockScroll();
      });
    });
    $$('[data-media-close]').forEach(function (b) { b.addEventListener('click', closeMedia); });
  }

  /* Support Float Widget */
  var fb = $('#float-btn'), fp = $('#float-popup');
  if (fb && fp) {
    fb.addEventListener('click', function () {
      fp.hidden = !fp.hidden;
      fb.setAttribute('aria-expanded', String(!fp.hidden));
    });
    var fcClose = $('#float-close');
    if (fcClose) fcClose.addEventListener('click', function () {
      fp.hidden = true;
      fb.setAttribute('aria-expanded', 'false');
    });
  }

  /* Responsive SVG Connector Lines for .steps */
  function initStepsConnectors() {
    var containers = $$('.steps');
    if (!containers.length) return;
    var NS = 'http://www.w3.org/2000/svg';

    function getIcoCoords(stepEl, stepsEl) {
      var ico = stepEl.querySelector('.ico');
      if (!ico) return null;
      var x = 0, y = 0, curr = ico;
      while (curr && curr !== stepsEl) {
        x += curr.offsetLeft;
        y += curr.offsetTop;
        curr = curr.offsetParent;
      }
      var w = ico.offsetWidth || 64;
      var h = ico.offsetHeight || 64;
      return { x: x + w / 2, y: y + h / 2, r: w / 2 };
    }

    function renderSteps(stepsEl, idx) {
      if (window.innerWidth <= 760) return;
      var steps = $$('.step', stepsEl);
      if (steps.length < 2) return;
      var svg = stepsEl.querySelector('.steps-svg');
      if (!svg) {
        svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'steps-svg');
        svg.setAttribute('aria-hidden', 'true');
        stepsEl.insertBefore(svg, stepsEl.firstChild);
      }
      var w = stepsEl.offsetWidth, h = stepsEl.offsetHeight;
      if (!w || !h) return;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.setAttribute('width', String(w));
      svg.setAttribute('height', String(h));

      var pathsHtml = '';
      for (var i = 0; i < steps.length - 1; i++) {
        var p1 = getIcoCoords(steps[i], stepsEl);
        var p2 = getIcoCoords(steps[i + 1], stepsEl);
        if (!p1 || !p2) continue;
        if (Math.abs(p1.y - p2.y) < 28) {
          var sx = steps[i].offsetLeft + steps[i].offsetWidth + 2;
          var ex = steps[i + 1].offsetLeft - 2;
          var sy = steps[i].offsetTop + steps[i].offsetHeight / 2;
          if (ex > sx) {
            pathsHtml += '<path d="M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' L ' + ex.toFixed(1) + ' ' + sy.toFixed(1) + '" fill="none" stroke="#ffc61a" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round" opacity="0.65"/>';
          }
        }
      }
      svg.innerHTML = pathsHtml;
    }

    function updateAll() {
      containers.forEach(function (c, i) { renderSteps(c, i); });
    }
    updateAll();
    window.addEventListener('resize', updateAll);
    setTimeout(updateAll, 350);
  }
  initStepsConnectors();
})();
