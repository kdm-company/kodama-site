/* こだまゆうき 下層ページ（2026-12 作り直し）
   top.js（ヘッダー・メニュー・3本柱の帯・地図・フッター）のあとに読む。ここは下層だけの動き */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isPreview = !!window.KODAMA_PREVIEW;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  // 文の中の {…} を、途中で改行しないまとまりにする
  function setText(el, str) {
    el.textContent = '';
    String(str).split(/(\{[^}]*\})/).forEach(function (part) {
      if (!part) return;
      if (part.charAt(0) === '{') { var sp = document.createElement('span'); sp.className = 'nw'; sp.textContent = part.slice(1, -1); el.appendChild(sp); }
      else el.appendChild(document.createTextNode(part));
    });
  }

  /* ---------- 文節で折る（Safari など word-break: auto-phrase が効かないブラウザ向け。処理はトップの top.js のものを使う） ---------- */
  if (window.KODAMA_PHRASE) $$('.ph__lead, .sp-prose p, .act__t, .stat__l, .places span, .area-link__txt, .role li, .tl p, .flow__step > span, .sp-quote, .kw__t').forEach(window.KODAMA_PHRASE);

  /* ---------- 柱のページ：その柱の「暮らしの気になる」の言葉と考え（本人が確認した言葉だけ。確認用 URL では確認前の案も） ---------- */
  var kwSec = $('[data-sub-words]');
  if (kwSec && window.KODAMA_WORDS) {
    var no = kwSec.getAttribute('data-sub-words');
    var list = window.KODAMA_WORDS.filter(function (w) { return (w.approved || isPreview) && w.pillar && w.pillar.charAt(0) === no; });
    if (list.length) {
      var box = $('.kw', kwSec);
      list.forEach(function (w) {
        var d = document.createElement('div'); d.className = 'kw__i';
        var h = document.createElement('h3'); h.className = 'kw__w'; h.textContent = w.word.replace(/\n/g, '');
        if (!w.approved) { var b = document.createElement('span'); b.className = 'kw__badge'; b.textContent = '確認前の案'; h.appendChild(b); }
        var p = document.createElement('p'); p.className = 'kw__t'; setText(p, w.text);
        d.appendChild(h); d.appendChild(p); box.appendChild(d);
        if (window.KODAMA_PHRASE) window.KODAMA_PHRASE(p);
      });
      kwSec.hidden = false;
    }
  }

  /* ---------- 柱のページの頭：背景の画像だけがスクロールでゆっくり動く ---------- */
  var phImg = $('.ph--img .ph__bg');
  if (phImg && !reduce) {
    var t = 0;
    var mv = function () { t = 0; var r = phImg.parentNode.getBoundingClientRect(); phImg.style.setProperty('--py', Math.max(-1, Math.min(1, -r.top / Math.max(1, r.height))).toFixed(3)); };
    window.addEventListener('scroll', function () { if (!t) t = requestAnimationFrame(mv); }, { passive: true });
    mv();
  }

  /* ---------- 記事の一覧（/news/）と、地域のページの記事（記事に area が付いていれば出す） ---------- */
  var newsBox = $('[data-sub-news]');
  if (newsBox) {
    var area = newsBox.getAttribute('data-sub-news');
    fetch('/news/index.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : { items: [] }; }).then(function (j) {
      var items = (j.items || []).filter(function (it) { return area === 'all' || (it.areas || []).indexOf(area) >= 0; });
      var sec = newsBox.closest('[data-sub-news-sec]');
      if (!items.length) { if (area === 'all') { var e = $('.sp-news__empty', sec); if (e) e.hidden = false; } return; }
      var ul = document.createElement('ul'); ul.className = 'news__list';
      items.forEach(function (it) {
        var li = document.createElement('li'), a = document.createElement('a'); a.href = it.url;
        var tm = document.createElement('time'); tm.dateTime = it.date; tm.textContent = it.date.replace(/-/g, '.');
        var b = document.createElement('b'); b.textContent = it.title;
        a.appendChild(tm); a.appendChild(b); li.appendChild(a); ul.appendChild(li);
      });
      newsBox.appendChild(ul);
      if (sec) sec.hidden = false;
    }).catch(function () {});
  }

  /* ---------- 出方：セクションの中身が、見出しから順に1回だけ浮かび上がる ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    doc.classList.add('sub-rv');
    var els = $$('main .sec .wrap > *:not(.edge):not(.acts):not(.stats):not(.areas), main .sec .acts > li, main .sec .stats > li, main .sec .areas > li');
    els.forEach(function (el) { el.setAttribute('data-srv', ''); });
    var io = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) { if (!e.isIntersecting) return; e.target.style.setProperty('--srv', Math.min(n++, 5)); e.target.classList.add('is-in'); io.unobserve(e.target); });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }
})();

/* ---------- 西区くらしの手引き：上のつまみ（1段だけ固定。下へスクロール中は隠し、上へ戻すと出す。いま読んでいる章に印） ---------- */
(function () {
  'use strict';
  var tabs = document.querySelector('[data-gd-tabs]');
  if (!tabs) return;
  var lastY = window.scrollY, ticking = false;
  var links = Array.prototype.slice.call(tabs.querySelectorAll('a[href^="#"]'));
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  function onScroll() {
    ticking = false;
    var y = window.scrollY, top = tabs.parentNode ? tabs.getBoundingClientRect().top : 0;
    if (y > lastY + 4 && y > 200) tabs.classList.add('is-hide');
    else if (y < lastY - 4) tabs.classList.remove('is-hide');
    lastY = y;
    var cur = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < 120) cur = i; });
    links.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (cur >= 0 && links[cur].scrollIntoView && tabs.scrollWidth > tabs.clientWidth) { var ol = tabs.querySelector('ol'); var r = links[cur].getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth) ol.scrollLeft += r.left - 20; }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  /* つまみを押したら、飛んだ先でつまみが見出しに重ならないよう隠したままにしない */
  links.forEach(function (a) { a.addEventListener('click', function () { setTimeout(function () { tabs.classList.remove('is-hide'); }, 600); }); });
  onScroll();
})();
