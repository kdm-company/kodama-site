/* 児玉ゆうき トップページ（2026-12 作り直し）
   ここの SETTINGS を書き換えるだけで、仮の場所を本番の中身に切り替えられる */
(function () {
  'use strict';

  var SETTINGS = {
    // 推薦などの表示。正式に決まるまでは空のまま（空なら何も出ない）
    endorsement: '',
    // 柱ごとのページ。URL を入れると、その柱が押せるようになり「くわしく見る」が出る
    pillarUrls: { kosodate: '', chusho: '', osakashi: '' },
    // SNS。url を入れると本物のリンクになる
    sns: [
      { id: 'instagram', name: 'Instagram', sub: '写真と動画', url: '' },
      { id: 'x', name: 'X', sub: '日々の動き', url: '' },
      { id: 'youtube', name: 'YouTube', sub: '動画', url: '' },
      { id: 'tiktok', name: 'TikTok', sub: '短い動画', url: '' }
    ],
    // 新着記事の一覧。無い・空なら枠ごと出さない
    newsUrl: '/news/index.json',
    newsCount: 3
  };

  var doc = document.documentElement;
  doc.classList.add('js');
  var mq = function (q) { return window.matchMedia(q).matches; };
  var reduce = mq('(prefers-reduced-motion: reduce)');
  var glassOk = window.CSS && CSS.supports && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'));
  var weak = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
  // 動きを減らす設定・透明を減らす設定・すりガラスが効かない・古い端末では、透けない色にする
  if (reduce || mq('(prefers-reduced-transparency: reduce)') || !glassOk || weak) doc.classList.add('no-glass');
  var params = new URLSearchParams(location.search);
  var isPreview = !!window.KODAMA_PREVIEW;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  // 文の中の {…} を、途中で改行しないまとまり（span.nw）にして el に入れる
  function setText(el, str) {
    el.textContent = '';
    String(str).split(/(\{[^}]*\})/).forEach(function (part) {
      if (!part) return;
      if (part.charAt(0) === '{') { var sp = document.createElement('span'); sp.className = 'nw'; sp.textContent = part.slice(1, -1); el.appendChild(sp); }
      else el.appendChild(document.createTextNode(part));
    });
  }

  /* ---------- 文節で折る（word-break: auto-phrase が効かないブラウザ向け） ---------- */
  var needWbr = !(window.CSS && CSS.supports && CSS.supports('word-break', 'auto-phrase')) && window.Intl && Intl.Segmenter;
  var seg = needWbr ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
  function phrase(el) {
    if (!seg || !el || el.classList.contains('wb')) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      if (n.parentNode.closest('.nw')) return;
      var parts = Array.from(seg.segment(n.nodeValue));
      if (parts.length < 2) return;
      var f = document.createDocumentFragment(), buf = '';
      parts.forEach(function (p, i) {
        buf += p.segment;
        var next = parts[i + 1];
        // 助詞・句読点・記号は前の語にくっつける
        if (next && p.isWordLike && !/^[ぁ-んー、。，．）」』！？・]/.test(next.segment)) { f.appendChild(document.createTextNode(buf)); f.appendChild(document.createElement('wbr')); buf = ''; }
        else if (next && !p.isWordLike && /[、。）」』]$/.test(p.segment) && !/^[、。，．）」』！？]/.test(next.segment)) { f.appendChild(document.createTextNode(buf)); f.appendChild(document.createElement('wbr')); buf = ''; }
      });
      if (buf) f.appendChild(document.createTextNode(buf));
      n.parentNode.replaceChild(f, n);
    });
    el.classList.add('wb');
  }
  window.KODAMA_PHRASE = phrase;
  $$('.lead, .snap figcaption, .flow__step > span, .pillar__msg, .pcard__msg, .pcard__facts dd, .career__list li, .sns__note, .nishiku__hint, .site-foot__desc, .site-foot__src li').forEach(phrase);

  /* ---------- 推薦の表示枠 ---------- */
  var endorse = $('[data-slot="endorsement"]');
  if (endorse && SETTINGS.endorsement) { endorse.textContent = SETTINGS.endorsement; endorse.hidden = false; }

  /* ---------- ヘッダー：ヒーローを過ぎたら白地に ---------- */
  var head = $('[data-head]');
  var gnavEl = $('#gnav');
  var hero = $('.hero');
  if (head && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      head.classList.toggle('is-solid', !es[0].isIntersecting);
      if (es[0].intersectionRatio > .5 && gnavEl) $$('a', gnavEl).forEach(function (x) { x.removeAttribute('aria-current'); });
    }, { rootMargin: '-72px 0px 0px 0px', threshold: [0, .5] }).observe(hero);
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
  if (gnav && 'IntersectionObserver' in window) {
    var links = {};
    $$('a[href^="#"]', gnav).forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var navIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && links[e.target.id]) {
          $$('a', gnav).forEach(function (x) { x.removeAttribute('aria-current'); });
          links[e.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) navIO.observe(s); });
  }

  /* ---------- 人となり：横スワイプの点 ---------- */
  $$('[data-reel]').forEach(function (reel) {
    var track = $('[data-reel-track]', reel);
    var items = $$('.reel__item', reel);
    var dotsBox = $('[data-reel-dots]', reel);
    var pad = function () { return parseFloat(getComputedStyle(track).paddingLeft) || 0; };
    var dots = items.map(function (it, i) {
      var b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1;
      b.setAttribute('aria-label', (i + 1) + '枚目');
      b.addEventListener('click', function () { track.scrollTo({ left: it.offsetLeft - track.offsetLeft - pad(), behavior: reduce ? 'auto' : 'smooth' }); });
      dotsBox.appendChild(b); return b;
    });
    function mark() {
      var x = track.scrollLeft, best = 0, bd = 1e9;
      items.forEach(function (it, i) { var d = Math.abs(it.offsetLeft - track.offsetLeft - pad() - x); if (d < bd) { bd = d; best = i; } });
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === best ? 'true' : 'false'); });
    }
    track.addEventListener('scroll', function () { window.requestAnimationFrame(mark); }, { passive: true });
    mark();
  });

  /* ---------- 3つの柱：ページができたら押せるようにする ---------- */
  $$('[data-pillar]').forEach(function (p) {
    var url = SETTINGS.pillarUrls[p.getAttribute('data-pillar')];
    if (!url) return;
    var h = $('.pillar__h', p);
    var a = document.createElement('a'); a.className = 'pillar__link'; a.href = url;
    while (h.firstChild) a.appendChild(h.firstChild);
    h.appendChild(a);
    $('.pillar__more', p).hidden = false;
    p.classList.add('is-link');
  });

  /* ---------- 西区の地図 ---------- */
  var atlas = $('[data-atlas]');
  var atlasClose = function () {};
  if (atlas && $('#atlas-data')) {
    var data = JSON.parse($('#atlas-data').textContent);
    var stage = $('[data-atlas-stage]', atlas);
    var pop = $('[data-atlas-pop]', atlas);
    var current = null, lastBtn = null;
    var byId = {};
    data.forEach(function (d) { byId[d.id] = d; });
    function shapesOf(id) { return $$('.m-area[data-area="' + id + '"], [data-tiles="' + id + '"]', stage); }
    function place(d) {
      var r = stage.getBoundingClientRect();
      var W = r.width, H = r.height, vw = document.documentElement.clientWidth;
      var ax = d.x / 100 * W, ay = d.y / 100 * H;
      pop.style.left = '0px'; pop.style.top = '0px';
      var w = pop.offsetWidth, h = pop.offsetHeight;
      // 上の説明文に重ならない範囲で、地域の上に出す。入らなければ下に出す
      var above = ay - 24 - h >= -4;
      if (!above && ay + 24 + h > H + 140) above = true;
      var top = above ? ay - 24 - h : ay + 24;
      var minL = 12 - r.left, maxL = vw - 12 - w - r.left;
      var left = Math.max(minL, Math.min(maxL, ax - w / 2));
      var tail = Math.max(22, Math.min(w - 22, ax - left));
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
      pop.style.setProperty('--tail', tail + 'px');
      pop.style.setProperty('--tx', tail + 'px'); pop.style.setProperty('--ty', above ? '100%' : '0%');
      pop.setAttribute('data-side', above ? 'above' : 'below');
    }
    function select(id, btn) {
      current = id;
      $$('.m-area, [data-tiles]', stage).forEach(function (s) { s.classList.toggle('is-on', !!id && (s.getAttribute('data-area') === id || s.getAttribute('data-tiles') === id)); });
      $$('[data-area-btn]', stage).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-area-btn') === id ? 'true' : 'false'); });
      atlas.classList.toggle('has-on', !!id);
      if (!id) { pop.hidden = true; return; }
      var d = byId[id];
      $('[data-pop-name]', pop).textContent = d.name;
      $('[data-pop-towns]', pop).textContent = d.towns.join('・');
      var pt = $('[data-pop-text]', pop); pt.classList.remove('wb'); setText(pt, d.text); phrase(pt);
      $('[data-pop-st]', pop).textContent = '最寄り駅：' + d.st;
      pop.hidden = false;
      // 動きを毎回出す
      pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = '';
      place(d);
      lastBtn = btn || $('[data-area-btn="' + id + '"]', stage);
    }
    atlasClose = function () { if (current) { select(null); if (lastBtn) lastBtn.focus({ preventScroll: true }); } };
    function press(id, on) { shapesOf(id).forEach(function (s) { s.classList.toggle('is-press', on); }); }
    function hook(el, id) {
      el.addEventListener('pointerdown', function () { press(id, true); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { el.addEventListener(t, function () { press(id, false); }); });
      el.addEventListener('click', function (e) { e.stopPropagation(); select(current === id ? null : id, el.tagName === 'BUTTON' ? el : null); });
    }
    $$('.m-area', stage).forEach(function (s) { hook(s, s.getAttribute('data-area')); });
    $$('[data-tiles]', stage).forEach(function (g) { hook(g, g.getAttribute('data-tiles')); g.style.cursor = 'pointer'; });
    $$('[data-area-btn]', stage).forEach(function (b) { hook(b, b.getAttribute('data-area-btn')); });
    $('[data-atlas-close]', pop).addEventListener('click', function (e) { e.stopPropagation(); atlasClose(); });
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function (e) { if (current && !pop.contains(e.target)) select(null); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') atlasClose(); });
    window.addEventListener('resize', function () { if (current) place(byId[current]); });
  }

  /* ---------- 暮らしの気になる ---------- */
  var WORDS = window.KODAMA_WORDS || [];
  var pond = $('[data-pond]');
  var words = $('#words');
  var stopWords = function () {};
  var shown = WORDS.filter(function (w) { return w.approved || isPreview; });
  if (!shown.length) {
    // 本番で確認済みの言葉が1つも無いときは、欄ごと出さない
    if (words) words.hidden = true;
    doc.classList.add('no-words');
    $$('a[href="#words"]').forEach(function (a) { a.parentNode.hidden = true; });
  } else {
    var src = $('[data-src-words]'); if (src) src.hidden = false;
  }

  function renderWords() {
    stopWords();
    if (!pond || !shown.length) return;
    var variant = doc.getAttribute('data-words') || '1';
    var box = $('[data-pond-items]', pond);
    var card = $('[data-pond-card]', pond);
    var veil = $('[data-pond-veil]', pond);
    var pc = mq('(min-width: 900px)');
    var k = pc ? 1.32 : 1;
    var openItem = null, running = true, visible = true, raf = 0;
    box.textContent = '';
    pond.classList.remove('is-still');
    closeCard(true);

    function fs(w) { return ({ l: 17, m: 15, s: 14 })[w.size] * k; }
    function makeItem(w, cls, dup) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'w-item gl ' + cls; b.textContent = w.word;
      b.setAttribute('role', 'listitem');
      if (dup) { b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1; }
      else { b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-haspopup', 'dialog'); }
      b._w = w;
      return b;
    }
    function openCard(w, el) {
      if (openItem) openItem.setAttribute('aria-expanded', 'false');
      openItem = el; el.setAttribute('aria-expanded', 'true');
      $('[data-pond-word]', card).textContent = w.word;
      var tx = $('[data-pond-text]', card); tx.classList.remove('wb'); setText(tx, w.text); phrase(tx);
      var pl = w.pillar ? w.pillar.replace(/^\d\s*/, '') : '';
      $('[data-pond-pillar]', card).textContent = pl ? '3つの柱：' + pl : '';
      $('[data-pond-badge]', card).hidden = !!w.approved;
      card.hidden = false; veil.hidden = false;
      card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
      pond.classList.add('is-still');
      $('[data-pond-close]', card).focus({ preventScroll: true });
      if (onOpen) onOpen(el);
    }
    function closeCard(silent) {
      if (!card) return;
      card.hidden = true; veil.hidden = true;
      if (openItem) { openItem.setAttribute('aria-expanded', 'false'); if (!silent) openItem.focus({ preventScroll: true }); }
      openItem = null;
      if (!hoverHold) pond.classList.remove('is-still');
      if (onClose) onClose();
    }
    var onOpen = null, onClose = null, hoverHold = false;
    $('[data-pond-close]', card).onclick = function () { closeCard(); };
    veil.onclick = function () { closeCard(); };
    pond.onkeydown = function (e) { if (e.key === 'Escape' && openItem) closeCard(); };

    var W = pond.clientWidth, H = pond.clientHeight;

    if (variant === '1') {
      /* 案1 泡：真ん中に集まって漂う。指で動かせる。押すと大きくなる */
      var bs = shown.map(function (w, i) {
        var f = fs(w);
        var base = ({ l: 108, m: 92, s: 82 })[w.size] * k;
        var r0 = Math.max(base, w.word.length * f + 30) / 2;
        var el = makeItem(w, 'w-bubble');
        el.style.setProperty('--d', (r0 * 2) + 'px'); el.style.setProperty('--fs', f + 'px');
        box.appendChild(el);
        var a = i / shown.length * Math.PI * 2;
        return { el: el, w: w, r0: r0, r: r0, rt: r0, x: W / 2 + Math.cos(a) * W * .3, y: H / 2 + Math.sin(a) * H * .3, vx: 0, vy: 0, i: i };
      });
      var drag = null, t0 = 0;
      function step(t) {
        var cx = W / 2, cy = H / 2;
        bs.forEach(function (b) {
          b.r += (b.rt - b.r) * .18;
          if (b === (drag && drag.b)) return;
          var fx = (cx - b.x) * .0011 + Math.sin(t * .0006 + b.i * 1.7) * .14;
          var fy = (cy - b.y) * .0014 + Math.cos(t * .00052 + b.i * 2.3) * .14;
          b.vx = (b.vx + fx) * .9; b.vy = (b.vy + fy) * .9;
          b.x += b.vx; b.y += b.vy;
        });
        for (var it = 0; it < 3; it++) {
          for (var i = 0; i < bs.length; i++) for (var j = i + 1; j < bs.length; j++) {
            var p = bs[i], q = bs[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || .01, m = p.r + q.r + 5;
            if (d < m) {
              var o = (m - d), nx = dx / d, ny = dy / d;
              var pi = drag && drag.b === p ? 0 : (drag && drag.b === q ? 1 : .5);
              p.x -= nx * o * pi; p.y -= ny * o * pi; q.x += nx * o * (1 - pi); q.y += ny * o * (1 - pi);
            }
          }
        }
        bs.forEach(function (b) {
          b.x = Math.max(b.r + 4, Math.min(W - b.r - 4, b.x));
          b.y = Math.max(b.r + 4, Math.min(H - b.r - 4, b.y));
        });
      }
      function draw() { bs.forEach(function (b) { b.el.style.transform = 'translate(' + (b.x - b.r0).toFixed(1) + 'px,' + (b.y - b.r0).toFixed(1) + 'px) scale(' + (b.r / b.r0).toFixed(3) + ')'; }); }
      function loop(t) { if (!running || !visible) { raf = 0; return; } step(t); draw(); raf = requestAnimationFrame(loop); }
      function kick() { if (!raf && running && visible && !reduce) raf = requestAnimationFrame(loop); }
      for (var n = 0; n < 260; n++) step(n * 16);
      draw();
      bs.forEach(function (b) {
        b.el.addEventListener('pointerdown', function (e) {
          if (reduce) return;
          drag = { b: b, sx: e.clientX, sy: e.clientY, ox: b.x - e.clientX, oy: b.y - e.clientY, moved: 0 };
          if (!openItem) b.rt = b.r0 * 1.1;
          t0 = Date.now(); b.el.setPointerCapture(e.pointerId); kick();
        });
        b.el.addEventListener('pointermove', function (e) {
          if (!drag || drag.b !== b) return;
          drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy));
          var nx = e.clientX + drag.ox, ny = e.clientY + drag.oy;
          b.vx = (nx - b.x) * .4; b.vy = (ny - b.y) * .4; b.x = nx; b.y = ny;
        });
        function end() {
          if (!drag || drag.b !== b) return;
          var tap = drag.moved < 8; drag = null;
          if (tap) { b.rt = b.r0 * 1.3; kick(); setTimeout(function () { openCard(b.w, b.el); }, 260); }
          else if (!openItem) b.rt = b.r0;
        }
        b.el.addEventListener('pointerup', end);
        b.el.addEventListener('pointercancel', function () { drag = null; if (!openItem) b.rt = b.r0; });
        // キーボードと「動きを減らす」設定では、押したらそのまま開く
        b.el.addEventListener('click', function (e) { if (e.detail === 0 || reduce) openCard(b.w, b.el); });
      });
      onOpen = function (el) { bs.forEach(function (b) { b.rt = b.el === el ? b.r0 * 1.3 : b.r0; b.el.classList.toggle('is-sel', b.el === el); }); kick(); };
      onClose = function () { bs.forEach(function (b) { b.rt = b.r0; b.el.classList.remove('is-sel'); }); kick(); };
      var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); });
      io.observe(pond);
      var onResize = function () { W = pond.clientWidth; H = pond.clientHeight; kick(); };
      window.addEventListener('resize', onResize);
      kick();
      stopWords = function () { running = false; cancelAnimationFrame(raf); raf = 0; io.disconnect(); window.removeEventListener('resize', onResize); };
    } else if (variant === '2') {
      /* 案2 夜の川に浮かぶ：1回目の漂う動きを生かす */
      shown.forEach(function (w, i) {
        var el = makeItem(w, 'w-tag');
        var pos = pc ? w.pc : w.sp;
        el.style.setProperty('--x', pos[0] + '%'); el.style.setProperty('--y', (pos[1] * .86 + 7) + '%');
        el.style.setProperty('--h', (({ l: 54, m: 48, s: 44 })[w.size] * (pc ? 1.1 : 1)) + 'px');
        el.style.setProperty('--fs', fs(w) + 'px');
        el.style.setProperty('--r', (w.r || 0) + 'deg');
        el.style.setProperty('--t', (6 + (i * 1.37) % 4) + 's'); el.style.setProperty('--dl', (-i * .9) + 's');
        el.addEventListener('click', function () { openCard(w, el); });
        box.appendChild(el);
      });
      var io2 = new IntersectionObserver(function (es) { pond.classList.toggle('is-still', !es[0].isIntersecting || !!openItem); });
      io2.observe(pond);
      stopWords = function () { io2.disconnect(); };
    } else {
      /* 案3 流れ：3本の流れに乗って左右にゆっくり流れる */
      var lanes = [[], [], []];
      shown.forEach(function (w, i) { lanes[i % 3].push(w); });
      lanes.forEach(function (ws, li) {
        var lane = document.createElement('div');
        lane.className = 'w-lane' + (li === 1 ? ' is-rev' : '');
        var h = (pc ? 60 : 52);
        lane.style.setProperty('--h', h + 'px');
        lane.style.top = 'calc(' + [24, 52, 80][li] + '% - ' + h / 2 + 'px)';
        lane.style.setProperty('--t', [44, 36, 52][li] + 's');
        var copies = reduce ? 1 : (pc ? 4 : 2);
        for (var c = 0; c < copies; c++) ws.forEach(function (w) {
          var el = makeItem(w, '', c > 0);
          el.style.setProperty('--fs', fs(w) + 'px');
          el.addEventListener('click', function () { openCard(w, el); });
          lane.appendChild(el);
        });
        box.appendChild(lane);
      });
      var hold = function (on) { hoverHold = on; pond.classList.toggle('is-still', on || !!openItem); };
      pond.onpointerenter = function (e) { if (e.pointerType === 'mouse') hold(true); };
      pond.onpointerleave = function (e) { if (e.pointerType === 'mouse') hold(false); };
      pond.onpointerdown = function (e) { if (e.pointerType !== 'mouse') hold(true); };
      pond.onpointerup = function (e) { if (e.pointerType !== 'mouse') setTimeout(function () { hold(false); }, 1200); };
      var io3 = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) pond.classList.add('is-still'); else if (!openItem && !hoverHold) pond.classList.remove('is-still'); });
      io3.observe(pond);
      stopWords = function () { io3.disconnect(); pond.onpointerenter = pond.onpointerleave = pond.onpointerdown = pond.onpointerup = null; hoverHold = false; };
    }
  }
  renderWords();

  /* ---------- 新着記事（記事が入ると表示） ---------- */
  var news = $('[data-news]');
  function showNews(items) {
    if (!items || !items.length) return;
    var ul = $('[data-news-list]', news);
    items.slice(0, SETTINGS.newsCount).forEach(function (it) {
      var li = document.createElement('li');
      var a = document.createElement('a'); a.href = it.url;
      var t = document.createElement('time'); t.dateTime = it.date; t.textContent = it.date.replace(/-/g, '.');
      var s = document.createElement('b'); s.textContent = it.title;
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

  /* ---------- SNS（各 SNS の色をうっすら＋アイコン） ---------- */
  var ICONS = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="ig-g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#F9A13A"/><stop offset=".5" stop-color="#E1306C"/><stop offset="1" stop-color="#833AB4"/></linearGradient></defs><rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" fill="none" stroke="url(#ig-g)" stroke-width="2.2"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="url(#ig-g)" stroke-width="2.2"/><circle cx="17.4" cy="6.6" r="1.3" fill="#C13584"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 3h5.1l4.3 5.9L17.6 3h3l-6.6 7.7L21 21h-5.1l-4.7-6.4L5.6 21h-3l7.2-8.3z" fill="#111"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="5" width="21" height="14" rx="4.4" fill="#E62117"/><path d="M10 9.1l5.1 2.9-5.1 2.9z" fill="#fff"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.2 3h3c.3 2.2 1.7 3.7 3.9 4v3c-1.5 0-2.9-.5-3.9-1.2V15a6 6 0 1 1-6-6v3.1a2.9 2.9 0 1 0 3 2.9z" fill="#25F4EE" transform="translate(-.8 .6)"/><path d="M14.2 3h3c.3 2.2 1.7 3.7 3.9 4v3c-1.5 0-2.9-.5-3.9-1.2V15a6 6 0 1 1-6-6v3.1a2.9 2.9 0 1 0 3 2.9z" fill="#FE2C55" transform="translate(.8 -.4)"/><path d="M14.2 3h3c.3 2.2 1.7 3.7 3.9 4v3c-1.5 0-2.9-.5-3.9-1.2V15a6 6 0 1 1-6-6v3.1a2.9 2.9 0 1 0 3 2.9z" fill="#111"/></svg>'
  };
  var snsBox = $('[data-sns]');
  if (snsBox) {
    var pending = false;
    SETTINGS.sns.forEach(function (s) {
      var li = document.createElement('li');
      var el = document.createElement(s.url ? 'a' : 'span');
      el.className = 'sns-btn'; el.setAttribute('data-sns', s.id);
      el.innerHTML = ICONS[s.id] + '<span>' + s.name + '<small>' + s.sub + '</small></span>';
      if (s.url) { el.href = s.url; el.target = '_blank'; el.rel = 'noopener'; } else pending = true;
      li.appendChild(el); snsBox.appendChild(li);
    });
    if (pending) $('[data-sns-note]').hidden = false;
  }

  /* ---------- 案の切り替え（確認用 URL の切り替えボタンから呼ぶ） ---------- */
  window.KODAMA_VARIANT = function () { atlasClose(); renderWords(); };
  var rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    var w0 = window.innerWidth;
    rT = setTimeout(function () { if ((w0 >= 900) !== (window.KODAMA_LASTPC)) { window.KODAMA_LASTPC = w0 >= 900; renderWords(); } }, 300);
  });
  window.KODAMA_LASTPC = window.innerWidth >= 900;
})();
