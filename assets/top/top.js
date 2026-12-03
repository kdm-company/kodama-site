/* 児玉ゆうき トップページ（2026-12 刷新）
   ここの SETTINGS を書き換えるだけで、仮の場所を本番の中身に切り替えられる */
(function () {
  'use strict';

  var SETTINGS = {
    // 「自民党推薦」などの表示。正式に決まるまでは空のまま（空なら何も出ない）
    endorsement: '',
    // プロフィールの【要確認】項目（本人の確認が取れたら true）
    showPastElection2023: false,
    showPressWork2024: false,
    // SNS。url を入れると本物のリンクになる。空のあいだは「開設準備中」の仮の形
    sns: [
      { name: 'Instagram', url: '', main: true },
      { name: 'X', url: '' },
      { name: 'YouTube', url: '' },
      { name: 'LINE', url: '' }
    ],
    // 新着記事の一覧（kdm-seo-ops などが書き出す）。無い・空なら枠ごと出さない
    newsUrl: '/news/index.json',
    newsCount: 3
  };

  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var params = new URLSearchParams(location.search);
  var isPreview = !!window.KODAMA_PREVIEW;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- 推薦の表示枠 ---------- */
  var endorse = $('[data-slot="endorsement"]');
  if (endorse && SETTINGS.endorsement) { endorse.textContent = SETTINGS.endorsement; endorse.hidden = false; }

  /* ---------- プロフィールの切り替え項目 ---------- */
  var anchor = $('[data-opt-anchor="after2021"]');
  [['pastElection2023', SETTINGS.showPastElection2023 || params.get('opt') === 'all'],
   ['pressWork2024', SETTINGS.showPressWork2024 || params.get('opt') === 'all']].forEach(function (o) {
    if (!o[1] || !anchor) return;
    var t = $('template[data-optional="' + o[0] + '"]');
    if (t) anchor.parentNode.insertBefore(t.content.cloneNode(true), anchor);
  });

  /* ---------- ヘッダー：ヒーローを過ぎたら白地に ---------- */
  var head = $('[data-head]');
  var hero = $('.hero');
  if (head && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      head.classList.toggle('is-solid', !es[0].isIntersecting);
    }, { rootMargin: '-72px 0px 0px 0px' }).observe(hero);
  }

  /* ---------- メニュー（スマホ） ---------- */
  var menuBtn = $('[data-menu]');
  var gnav = $('#gnav');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    gnav.classList.toggle('is-open', open);
    head.classList.toggle('is-menu', open);
    $('.sr', menuBtn).textContent = open ? 'メニューを閉じる' : 'メニューを開く';
  }
  if (menuBtn && gnav) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    $$('a', gnav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
    });
  }

  /* ---------- 現在地（PC のメニューの下線） ---------- */
  if ('IntersectionObserver' in window && gnav) {
    var links = {};
    $$('a[href^="#"]', gnav).forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = links[e.target.id];
        if (a && e.isIntersecting) {
          $$('a', gnav).forEach(function (x) { x.removeAttribute('aria-current'); });
          a.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- 人となり：横スワイプの点 ---------- */
  $$('[data-reel]').forEach(function (reel) {
    var track = $('[data-reel-track]', reel);
    var dotsBox = $('[data-reel-dots]', reel);
    var items = $$('.reel__item', track);
    var dots = items.map(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'reel__dot'; b.tabIndex = -1;
      b.setAttribute('aria-label', (i + 1) + '枚目');
      b.addEventListener('click', function () { track.scrollTo({ left: it.offsetLeft - track.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft), behavior: reduce ? 'auto' : 'smooth' }); });
      dotsBox.appendChild(b); return b;
    });
    function mark() {
      var x = track.scrollLeft, best = 0, bd = 1e9;
      items.forEach(function (it, i) { var d = Math.abs(it.offsetLeft - track.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft) - x); if (d < bd) { bd = d; best = i; } });
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === best ? 'true' : 'false'); });
    }
    track.addEventListener('scroll', function () { window.requestAnimationFrame(mark); }, { passive: true });
    mark();
  });

  /* ---------- 3つの柱：切り替え ---------- */
  $$('[data-switch]').forEach(function (box) {
    var tabs = $$('[role="tab"]', box);
    function select(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (k === 'Home') n = tabs[0];
        if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* ---------- 西区の地図 ---------- */
  var atlas = $('[data-atlas]');
  var atlasData = $('#atlas-data');
  if (atlas && atlasData) {
    var data = JSON.parse(atlasData.textContent);
    var card = $('[data-atlas-card]', atlas);
    var shapes = $$('[data-area]', atlas).filter(function (el) { return el.tagName.toLowerCase() === 'path' || el.tagName.toLowerCase() === 'g'; });
    var btns = $$('[data-area-btn]', atlas);
    var allBtn = $('[data-atlas-all]', atlas);
    var pin = $('[data-atlas-pin]', atlas);
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function render(item, label) {
      var st = (item.stations || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
      var src = (item.sources || []).map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + '</a>'; }).join('<span aria-hidden="true">／</span>');
      card.innerHTML =
        '<p class="atlas__card-label">' + esc(label) + '</p>' +
        '<p class="atlas__card-name">' + esc(item.name) + '</p>' +
        (st ? '<ul class="atlas__card-st" aria-label="最寄り駅">' + st + '</ul>' : '') +
        (item.towns ? '<p class="atlas__card-towns">' + esc(item.towns.join('・')) + '</p>' : '') +
        '<p class="atlas__card-text">' + esc(item.text) + '</p>' +
        (src ? '<p class="atlas__card-src">出典：' + src + '</p>' : '');
    }
    function selectArea(id) {
      var item = null;
      data.areas.forEach(function (a) { if (a.id === id) item = a; });
      shapes.forEach(function (s) { s.classList.toggle('is-on', s.getAttribute('data-area') === id); s.setAttribute('aria-pressed', s.getAttribute('data-area') === id ? 'true' : 'false'); });
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-area-btn') === id ? 'true' : 'false'); });
      if (allBtn) allBtn.setAttribute('aria-pressed', id ? 'false' : 'true');
      if (item) {
        render(item, 'えらんだ地域');
        if (pin && item.pin) { pin.setAttribute('transform', 'translate(' + item.pin[0] + ' ' + item.pin[1] + ')'); pin.style.display = ''; }
      } else {
        render(data.ward, '西区全体');
        if (pin) pin.style.display = 'none';
      }
    }
    shapes.forEach(function (s) {
      s.addEventListener('click', function () { selectArea(s.getAttribute('data-area')); });
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectArea(s.getAttribute('data-area')); } });
    });
    btns.forEach(function (b) { b.addEventListener('click', function () { selectArea(b.getAttribute('data-area-btn')); }); });
    if (allBtn) allBtn.addEventListener('click', function () { selectArea(null); });
    selectArea(null);
  }

  /* ---------- 関心ワード：水面に浮かぶタグ ---------- */
  var pond = $('[data-pond]');
  var WORDS = window.KODAMA_WORDS || [];
  if (pond && WORDS.length) {
    var list = $('[data-pond-tags]', pond);
    var pcard = $('[data-pond-card]', pond);
    var current = null;
    var wide = window.matchMedia('(min-width: 900px)');
    var shown = WORDS.filter(function (w) { return w.approved || isPreview; });
    shown.forEach(function (w, i) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tag tag--' + w.size;
      b.textContent = w.word;
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', 'pond-card');
      b.style.setProperty('--r', (w.r || 0) + 'deg');
      b.style.setProperty('--d', (6 + (i * 1.7) % 5) + 's');
      b.style.setProperty('--delay', (-(i * 1.3) % 6) + 's');
      b.style.setProperty('--dx', ((i % 2 ? -1 : 1) * (4 + i % 4 * 2)) + 'px');
      b.addEventListener('click', function (e) { open(w, b, e); });
      li.appendChild(b);
      list.appendChild(li);
      w._li = li;
    });
    function place() {
      var key = wide.matches ? 'pc' : 'sp';
      shown.forEach(function (w) { w._li.style.setProperty('--x', w[key][0] + '%'); w._li.style.setProperty('--y', w[key][1] + '%'); });
    }
    place();
    if (wide.addEventListener) wide.addEventListener('change', place);
    pcard.id = 'pond-card';

    function ring(x, y) {
      if (reduce) return;
      var r = pond.getBoundingClientRect();
      var el = document.createElement('span');
      el.className = 'pond__ring';
      el.style.left = (x - r.left) + 'px';
      el.style.top = (y - r.top) + 'px';
      pond.appendChild(el);
      setTimeout(function () { el.remove(); }, 950);
    }
    function open(w, b, e) {
      if (current === b) { close(); return; }
      $$('.tag', list).forEach(function (t) { t.setAttribute('aria-expanded', 'false'); t.classList.remove('is-lift'); });
      b.setAttribute('aria-expanded', 'true');
      b.classList.add('is-lift');
      current = b;
      var r = b.getBoundingClientRect();
      ring(e && e.clientX ? e.clientX : r.left + r.width / 2, e && e.clientY ? e.clientY : r.top + r.height / 2);
      $('[data-pond-word]', pcard).innerHTML = '';
      $('[data-pond-word]', pcard).appendChild(document.createTextNode(w.word));
      if (!w.approved) {
        var d = document.createElement('span'); d.className = 'pond__card-draft'; d.textContent = '確認前の案'; $('[data-pond-word]', pcard).appendChild(d);
      }
      $('[data-pond-text]', pcard).textContent = w.text;
      $('[data-pond-pillar]', pcard).textContent = w.pillar ? '関係する柱：' + w.pillar : '';
      var pr = pond.getBoundingClientRect();
      pcard.style.setProperty('--ox', ((r.left + r.width / 2 - pr.left) / pr.width * 100) + '%');
      pcard.style.setProperty('--oy', ((r.top - pr.top) / pr.height * 100) + '%');
      pcard.hidden = false;
      pcard.style.animation = 'none'; void pcard.offsetWidth; pcard.style.animation = '';
      pond.classList.add('is-paused');
    }
    function close() {
      if (current) { current.setAttribute('aria-expanded', 'false'); current.classList.remove('is-lift'); }
      var c = current; current = null;
      pcard.hidden = true;
      pond.classList.remove('is-paused');
      if (c) c.focus();
    }
    $('[data-pond-close]', pcard).addEventListener('click', close);
    pond.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current) close(); });

    // 触れている間は揺れを止める（押し間違いを防ぐ）
    pond.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pond.classList.add('is-paused'); });
    pond.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !current) pond.classList.remove('is-paused'); });
    pond.addEventListener('touchstart', function () { pond.classList.add('is-paused'); }, { passive: true });
    pond.addEventListener('touchend', function () { if (!current) setTimeout(function () { if (!current) pond.classList.remove('is-paused'); }, 900); }, { passive: true });
    list.addEventListener('focusin', function () { pond.classList.add('is-paused'); });
    list.addEventListener('focusout', function () { if (!current) pond.classList.remove('is-paused'); });
    pond.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.tag') || e.target.closest('.pond__card')) return;
      ring(e.clientX, e.clientY);
    });
    // 画面の外では止める
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { pond.classList.toggle('is-offscreen', !es[0].isIntersecting); }).observe(pond);
    }
  }

  /* ---------- 新着記事（あれば表示） ---------- */
  var news = $('[data-news]');
  function showNews(items) {
    if (!items || !items.length) return;
    var ul = $('[data-news-list]', news);
    items.slice(0, SETTINGS.newsCount).forEach(function (it) {
      var li = document.createElement('li');
      var a = document.createElement('a'); a.href = it.url;
      var t = document.createElement('time'); t.dateTime = it.date; t.textContent = it.date.replace(/-/g, '.');
      var s = document.createElement('span'); s.textContent = it.title;
      a.appendChild(t); a.appendChild(s); li.appendChild(a); ul.appendChild(li);
    });
    news.hidden = false;
  }
  if (news) {
    if (isPreview && params.get('sample') === 'news') {
      showNews([
        { url: '#news', date: '2026-12-10', title: '（表示確認用の見本）記事の題名がここに入ります' },
        { url: '#news', date: '2026-12-08', title: '（表示確認用の見本）2本目の記事の題名' },
        { url: '#news', date: '2026-12-05', title: '（表示確認用の見本）3本目の記事の題名' }
      ]);
    } else if (window.fetch) {
      fetch(SETTINGS.newsUrl, { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && j.items) showNews(j.items); })
        .catch(function () {});
    }
  }

  /* ---------- SNS ---------- */
  var snsBox = $('[data-sns]');
  if (snsBox) {
    var pending = false;
    SETTINGS.sns.forEach(function (s) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'sns__btn' + (s.main ? ' sns__btn--main' : '');
      a.textContent = s.name;
      if (s.url) { a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; }
      else {
        pending = true;
        a.setAttribute('role', 'link'); a.setAttribute('aria-disabled', 'true');
        var sm = document.createElement('small'); sm.textContent = '開設予定'; a.appendChild(sm);
      }
      li.appendChild(a); snsBox.appendChild(li);
    });
    if (pending) {
      var note = document.createElement('li'); note.className = 'sns__note';
      var ns = document.createElement('small'); ns.textContent = 'アカウントを開設したら、ここからご覧いただけます。'; note.appendChild(ns);
      snsBox.appendChild(note);
    }
  }

  /* ---------- 1回だけ現れる ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var targets = $$('.h2, .lead, .flow, .switch, .atlas, .profile__photo, .profile__body, .sns__list').filter(function (el) { return !el.closest('.hero'); });
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); ro.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { el.classList.add('rise'); ro.observe(el); });
  }
})();
