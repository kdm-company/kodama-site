/* こだまゆうき トップページ（2026-12 作り直し）
   ここの SETTINGS を書き換えるだけで、仮の場所を本番の中身に切り替えられる */
(function () {
  'use strict';

  var SETTINGS = {
    // 推薦などの表示。正式に決まるまでは空のまま（空なら何も出ない）
    endorsement: '',
    // 柱ごとのページ（案：/policy/kosodate/・/policy/chusho/・/policy/osakashi/）。URL を入れると、その柱のカード全体が押せるようになり「〜を読む」と矢印が出る
    pillarUrls: { kosodate: '', chusho: '', osakashi: '' },
    // 地区ごとのページ。URL を入れると、地図の窓に「〇〇のページへ」が出る（案：/nishiku/horie/ など）
    areaUrls: { utsubo: '', shinmachi: '', horie: '', kujo: '', honden: '' },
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
  $$('.lead, .vision__why, .flow__step > span, .pillar__msg, .pcard__msg, .pcard__sum, .career__list li, .sns__note, .nishiku__hint, .site-foot__desc, .site-foot__src li').forEach(phrase);

  /* ---------- 推薦の表示枠 ---------- */
  var endorse = $('[data-slot="endorsement"]');
  if (endorse && SETTINGS.endorsement) { endorse.textContent = SETTINGS.endorsement; endorse.hidden = false; }

  /* ---------- ヘッダー：ヒーローの上ではメニューの現在地を消す ---------- */
  var head = $('[data-head]');
  var gnavEl = $('#gnav');
  var hero = $('.hero');
  if (head && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      if (es[0].intersectionRatio > .5 && gnavEl) $$('a', gnavEl).forEach(function (x) { x.removeAttribute('aria-current'); });
    }, { rootMargin: '-72px 0px 0px 0px', threshold: [0, .5] }).observe(hero);
  }

  /* ---------- ヒーロー：PC ではマウスに合わせて街並みが少し動く ---------- */
  if (hero && !reduce && mq('(hover: hover) and (pointer: fine)')) {
    var pars = $$('[data-par]', hero), pr = 0;
    hero.addEventListener('pointermove', function (e) {
      if (pr) return;
      pr = requestAnimationFrame(function () {
        pr = 0;
        var r = hero.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
        pars.forEach(function (el) { var k = +el.getAttribute('data-par'); el.style.transform = 'translate(' + (-dx * k).toFixed(1) + 'px,' + (-dy * k * .4).toFixed(1) + 'px)'; });
      });
    });
    hero.addEventListener('pointerleave', function () { pars.forEach(function (el) { el.style.transform = ''; }); });
  }

  /* ---------- メニュー（スマホ：画面の真ん中に出す） ---------- */
  var menuBtn = $('[data-menu]');
  var gnav = $('#gnav');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    gnav.classList.toggle('is-open', open);
    head.classList.toggle('is-menu', open);
    doc.classList.toggle('is-menu-open', open);
    $('.sr', menuBtn).textContent = open ? 'メニューを閉じる' : 'メニューを開く';
    if (open) { var f = $('a', gnav); if (f) f.focus({ preventScroll: true }); }
  }
  if (menuBtn && gnav) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    $$('a', gnav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    var mClose = $('[data-menu-close]', gnav);
    if (mClose) mClose.addEventListener('click', function () { setMenu(false); menuBtn.focus(); });
    // 板の外（ぼかした背景）を押しても閉じる
    gnav.addEventListener('click', function (e) { if (e.target === gnav) { setMenu(false); menuBtn.focus(); } });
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

  /* ---------- 写真の流れ（取引先のロゴを流す見せ方を写真で）----------
     左へゆっくり流れ続け、川に浮かぶように1枚ずつゆるく上下する。スクロールした分だけ少し速くなり、PC でマウスを乗せると遅くなる。
     動きを減らす設定では止めて、指で横にずらせるだけにする */
  var strip = $('[data-strip]');
  if (strip) {
    var track = $('[data-strip-track]', strip);
    if (reduce) {
      strip.classList.add('is-static'); strip.setAttribute('tabindex', '0');
    } else {
      // 途切れずに流れるように、同じ写真の並びをもう1組つなぐ（読み上げでは2回読まない）
      $$('.strip__item', track).forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); var im = $('img', c); if (im) im.loading = 'eager'; track.appendChild(c); });
      var sItems = $$('.strip__item', track), sx = 0, sw = 0, sv = 0, slow = 0, sRaf = 0, sOn = false, sLast = 0, lastY = window.scrollY;
      var measure = function () { sw = track.scrollWidth / 2; };
      var sStep = function (t) {
        sRaf = 0; if (!sOn) return;
        var dt = Math.min(48, t - (sLast || t)); sLast = t;
        var pc = mq('(min-width: 900px)');
        var base = pc ? 34 : 26; // 1秒に進む px
        sv *= .92; // スクロールで足した速さは少しずつ戻る
        sx -= (base * (1 - slow * .7) + sv) * dt / 1000;
        if (sw && sx <= -sw) sx += sw;
        track.style.transform = 'translate3d(' + sx.toFixed(2) + 'px,0,0)';
        var vw = window.innerWidth, amp = pc ? 14 : 9, off = track.getBoundingClientRect().left;
        for (var i = 0; i < sItems.length; i++) {
          var el = sItems[i], cx = off + el.offsetLeft + el.offsetWidth / 2;
          if (cx < -400 || cx > vw + 400) continue;
          var y = Math.sin(cx / vw * Math.PI * 1.6 + t / 2600) * amp;
          el.firstElementChild.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
        }
        sRaf = requestAnimationFrame(sStep);
      };
      var sKick = function () { if (!sRaf && sOn) { sLast = 0; sRaf = requestAnimationFrame(sStep); } };
      new IntersectionObserver(function (es) { sOn = es[0].isIntersecting; sKick(); }, { rootMargin: '80px 0px' }).observe(strip);
      window.addEventListener('scroll', function () { var y = window.scrollY; sv = Math.min(160, sv + Math.abs(y - lastY) * .9); lastY = y; }, { passive: true });
      strip.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') slow = 1; });
      strip.addEventListener('pointerleave', function () { slow = 0; });
      window.addEventListener('resize', measure);
      $$('img', track).forEach(function (im) { if (!im.complete) im.addEventListener('load', measure); });
      measure();
    }
  }

  /* ---------- 3つの柱：政策のページへの入口（3案）。URL があれば「〜を読む」が出る ----------
     確認用 URL では、ページがまだ無くても出す（押しても移動しない） */
  var pillarSoon = false;
  $$('#pillars [data-pillar]').forEach(function (p) {
    var url = SETTINGS.pillarUrls[p.getAttribute('data-pillar')];
    var go = $('.pz-go', p); if (!go) return;
    if (url) { go.href = url; go.hidden = false; }
    else if (isPreview) { go.href = '#pillars'; go.hidden = false; pillarSoon = true; go.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); }); }
  });
  if (pillarSoon) $('[data-pillar-soon]').hidden = false;

  // 案1：のびる帯。押した帯がのびて開き、ほかはたたまれる（PC はマウスを乗せても開く）
  var acc = $('[data-acc]');
  if (acc) {
    var accP = $$('.acc__p', acc), accT = 0;
    var accOpen = function (p) {
      accP.forEach(function (q) {
        var on = q === p;
        q.classList.toggle('is-open', on);
        $('.acc__tab', q).setAttribute('aria-expanded', String(on));
        $('.acc__body', q).inert = !on;
      });
    };
    accP.forEach(function (p) {
      $('.acc__tab', p).addEventListener('click', function () { accOpen(p); });
      p.addEventListener('mouseenter', function () {
        if (!mq('(hover: hover) and (min-width: 900px)')) return;
        clearTimeout(accT); accT = setTimeout(function () { accOpen(p); }, 140);
      });
      p.addEventListener('mouseleave', function () { clearTimeout(accT); });
    });
    accOpen(accP[0]);
  }

  // 案2：カードの束。いちばん上を押すか横にすべらせると、上のカードが脇へ抜けて束の下へ回る
  var deck = $('[data-deck]');
  if (deck) {
    var order = $$('.deck__c', deck), pills = $$('[data-deck-to]'), deckBusy = false;
    var deckLay = function () {
      order.forEach(function (c, i) { c.style.setProperty('--i', i); c.setAttribute('data-i', i); c.inert = i !== 0; });
      pills.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-deck-to') === order[0].getAttribute('data-pillar'))); });
    };
    var deckNext = function () {
      if (deckBusy) return;
      var f = order[0];
      order.push(order.shift()); deckLay();
      if (reduce) return;
      deckBusy = true; f.classList.add('is-out');
      setTimeout(function () { f.classList.remove('is-out'); deckBusy = false; }, 640);
    };
    pills.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-deck-to'), i = order.findIndex(function (c) { return c.getAttribute('data-pillar') === k; });
        if (i === 1) deckNext();
        else if (i === 2 && !deckBusy) { order.unshift(order.pop()); deckLay(); }
      });
    });
    var sx = null, swiped = false;
    deck.addEventListener('pointerdown', function (e) { sx = e.clientX; swiped = false; });
    deck.addEventListener('pointermove', function (e) { if (sx !== null && Math.abs(e.clientX - sx) > 50 && !swiped) { swiped = true; deckNext(); } });
    deck.addEventListener('pointerup', function () { sx = null; });
    deck.addEventListener('pointercancel', function () { sx = null; });
    deck.addEventListener('click', function (e) {
      if (swiped) { swiped = false; return; }
      if (e.target.closest('.pz-go')) return;
      if (e.target.closest('.deck__c') === order[0]) deckNext();
    });
    deckLay();
  }

  // 案3：丸窓が広がる。下の丸い窓を押すと、その丸がふくらんで柱のカードになる
  var orb = $('[data-orb]');
  if (orb) {
    var stageO = $('.orb__stage', orb), orbP = $$('.orb__p', orb), orbB = $$('.orb__b', orb), orbCur = -1, orbT = 0;
    var orbShow = function (i, anim) {
      if (i === orbCur) return;
      var p = orbP[i], prev = orbP[orbCur];
      var sr = stageO.getBoundingClientRect(), br = $('.orb__c', orbB[i]).getBoundingClientRect();
      p.style.setProperty('--cx', (br.left + br.width / 2 - sr.left).toFixed(1) + 'px');
      p.style.setProperty('--cy', (br.top + br.height / 2 - sr.top).toFixed(1) + 'px');
      p.style.setProperty('--r0', (br.width / 2).toFixed(1) + 'px');
      orbB.forEach(function (b, j) { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; });
      orbP.forEach(function (q, j) { q.inert = j !== i; });
      clearTimeout(orbT);
      orbP.forEach(function (q) { q.classList.remove('is-prev', 'is-anim', 'is-enter'); });
      if (!anim || reduce || !prev) { orbP.forEach(function (q) { q.classList.remove('is-on'); }); p.classList.add('is-on'); orbCur = i; return; }
      prev.classList.remove('is-on'); prev.classList.add('is-prev');
      p.classList.add('is-enter'); void p.offsetWidth;
      p.classList.add('is-anim', 'is-on'); p.classList.remove('is-enter');
      orbCur = i;
      orbT = setTimeout(function () { prev.classList.remove('is-prev'); p.classList.remove('is-anim'); }, 900);
    };
    orbB.forEach(function (b, i) {
      b.addEventListener('click', function () { orbShow(i, true); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        var n = (i + d + orbB.length) % orbB.length; orbShow(n, true); orbB[n].focus(); e.preventDefault();
      });
    });
    orbShow(0, false);
  }

  /* ---------- 西区の地図 ---------- */
  var atlas = $('[data-atlas]');
  var atlasClose = function () {};
  if (atlas && $('#atlas-data')) {
    var data = JSON.parse($('#atlas-data').textContent);
    var stage = $('[data-atlas-stage]', atlas);
    var pop = $('[data-atlas-pop]', atlas);
    var current = null, lastBtn = null, popT = 0;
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
      $$('.m-area, [data-tiles], .m-bld, .m-deco', stage).forEach(function (s) { s.classList.toggle('is-on', !!id && (s.getAttribute('data-area') === id || s.getAttribute('data-tiles') === id || s.getAttribute('data-bld') === id)); });
      $$('[data-area-btn]', stage).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-area-btn') === id ? 'true' : 'false'); });
      atlas.classList.toggle('has-on', !!id);
      if (!id) { clearTimeout(popT); pop.hidden = true; return; }
      var d = byId[id];
      $('[data-pop-name]', pop).textContent = d.name;
      $('[data-pop-towns]', pop).textContent = d.towns.join('・');
      var pt = $('[data-pop-text]', pop); pt.classList.remove('wb'); setText(pt, d.text); phrase(pt);
      $('[data-pop-st]', pop).textContent = '最寄り駅：' + d.st;
      // その地区のページへ。URL が入っていれば押せる。確認用 URL だけ、まだ押せない形で見せる
      var link = $('[data-pop-link]', pop), soon = $('[data-pop-soon]', pop), url = SETTINGS.areaUrls[id];
      if (link) {
        if (url) { link.href = url; link.classList.remove('is-soon'); link.removeAttribute('aria-disabled'); }
        else { link.removeAttribute('href'); link.classList.add('is-soon'); link.setAttribute('aria-disabled', 'true'); }
        $('[data-pop-link-t]', link).textContent = d.name + 'のページへ';
        link.hidden = !url && !isPreview;
        if (soon) soon.hidden = !!url || !isPreview;
      }
      clearTimeout(popT);
      var show = function () {
        pop.hidden = false;
        // 動きを毎回出す
        pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = '';
        place(d);
        // 窓がヘッダーの下や画面の外に隠れるときは、その分だけ画面を送る
        var sr = stage.getBoundingClientRect(), pt = sr.top + pop.offsetTop;
        var pr = { top: pt, bottom: pt + pop.offsetHeight }, top0 = (head ? head.offsetHeight : 64) + 10;
        var dy = pr.top < top0 ? pr.top - top0 : (pr.bottom > window.innerHeight - 10 ? Math.min(pr.bottom - window.innerHeight + 10, pr.top - top0) : 0);
        if (dy) window.scrollBy({ top: dy, behavior: reduce ? 'auto' : 'smooth' });
      };
      // 建物が起き上がるのを見せてから、説明の窓を出す
      if (!reduce && $('.m-bld[data-bld="' + id + '"]', stage)) { pop.hidden = true; popT = setTimeout(show, 650); } else show();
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

    /* 小さな建物。東は高層の住まいと商業地、西はものづくりの企業と商店街（本文の説明に合わせた形だけ） */
    var NS = 'http://www.w3.org/2000/svg';
    var SHAPES = {
      tower: '<rect class="b-wall" x="-8" y="-44" width="16" height="44" rx="2"/><path class="b-win" d="M-3.5 -37v3M3.5 -37v3M-3.5 -28v3M3.5 -28v3M-3.5 -19v3M3.5 -19v3M-3.5 -10v3M3.5 -10v3"/>',
      tower2: '<rect class="b-wall2" x="-7" y="-32" width="14" height="32" rx="2"/><path class="b-win" d="M-2.5 -25v3M2.5 -25v3M-2.5 -16v3M2.5 -16v3"/>',
      factory: '<path class="b-wall" d="M-14 0V-14L-6 -21V-14L2 -21V-14L10 -21V0Z"/><rect class="b-roof" x="11" y="-30" width="6" height="30" rx="1"/>',
      shop: '<rect class="b-wall2" x="-10" y="-15" width="20" height="15" rx="1.5"/><path class="b-roof" d="M-12 -15h24l-2.5 -7h-19z"/>',
      tree: '<circle class="b-tree" cx="0" cy="-15" r="9"/><rect class="b-trunk" x="-1.5" y="-7" width="3" height="7" rx="1"/>'
    };
    // 置き場所（地図の座標。各地域の、名前の札と重ならない空いた所）
    var SETS = {
      utsubo: { at: [427, 195], list: ['tower', 'tower2', 'tower'] },
      honden: { at: [318, 240], list: ['factory', 'shop', 'tower2'] },
      kujo: { at: [164, 370], list: ['factory', 'shop', 'factory'] },
      horie: { at: [534, 436], list: ['shop', 'tower2'] }
    };
    var ORDER = ['utsubo', 'honden', 'shinmachi', 'kujo', 'horie'];
    var svgEl = $('.atlas__svg', stage);
    $$('.m-area', stage).forEach(function (s) { s.style.setProperty('--i', ORDER.indexOf(s.getAttribute('data-area'))); });
    $$('.m-side path', stage).forEach(function (s) { s.style.setProperty('--i', ORDER.indexOf(s.getAttribute('data-side'))); });
    function buildTown() {
      var old = $('.m-blds', svgEl); if (old) old.parentNode.removeChild(old);
      var all = document.createElementNS(NS, 'g'); all.setAttribute('class', 'm-blds');
      Object.keys(SETS).forEach(function (id) {
        var list = SETS[id].list, step = 23, x0 = SETS[id].at[0], base = SETS[id].at[1];
        if (!list.length) return;
        var g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'm-bld'); g.setAttribute('data-bld', id);
        g.style.setProperty('--i', ORDER.indexOf(id));
        if (current === id) g.classList.add('is-on');
        var html = '<g class="b-lift">';
        list.forEach(function (t, i) { html += '<g transform="translate(' + (x0 + i * step).toFixed(1) + ' ' + base.toFixed(1) + ')"><g class="b-pop" style="--k:' + i + '">' + SHAPES[t] + '</g></g>'; });
        g.innerHTML = html + '</g>';
        all.appendChild(g);
      });
      svgEl.appendChild(all);
    }
    // 最初に見えたとき：地域が順に降りてくる
    var introDone = false;
    function intro() {
      if (reduce) return;
      atlas.classList.remove('is-intro'); void atlas.offsetWidth; atlas.classList.add('is-intro');
      setTimeout(function () { atlas.classList.remove('is-intro'); }, 2200);
    }
    if ('IntersectionObserver' in window) {
      var aio = new IntersectionObserver(function (es) { if (es[0].isIntersecting && !introDone) { introDone = true; intro(); aio.disconnect(); } }, { threshold: .35 });
      aio.observe(stage);
    }
    var tT;
    window.addEventListener('resize', function () { clearTimeout(tT); tT = setTimeout(buildTown, 200); });
    buildTown();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildTown);
    window.KODAMA_MAP = function () { buildTown(); intro(); };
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
    var box = $('[data-pond-items]', pond);
    var card = $('[data-pond-card]', pond);
    var veil = $('[data-pond-veil]', pond);
    var pc = mq('(min-width: 900px)');
    var k = pc ? 1.32 : 1;
    var openItem = null, running = true, visible = true, raf = 0;
    box.textContent = '';
    pond.classList.remove('is-still');
    closeCard(true);

    // 言葉の長さと大きさの目安（l・m・s）から泡の大きさを決める。2行の言葉は「\n」で折る
    function fs(w) { return (pc ? { l: 16.5, m: 14.5, s: 13.5 } : { l: 15.5, m: 14, s: 13 })[w.size] * k; }
    function makeItem(w) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'w-bubble';
      var t = document.createElement('span'); t.className = 'w-bubble__t'; t.textContent = w.word; b.appendChild(t);
      b.setAttribute('role', 'listitem');
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-haspopup', 'dialog');
      b.setAttribute('aria-label', w.word.replace(/\n/g, ''));
      return b;
    }
    function openCard(w, el) {
      if (openItem) openItem.setAttribute('aria-expanded', 'false');
      openItem = el; el.setAttribute('aria-expanded', 'true');
      $('[data-pond-word]', card).textContent = w.word.replace(/\n/g, '');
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
      pond.classList.remove('is-still');
      if (onClose) onClose();
    }
    var onOpen = null, onClose = null;
    $('[data-pond-close]', card).onclick = function () { closeCard(); };
    veil.onclick = function () { closeCard(); };
    pond.onkeydown = function (e) { if (e.key === 'Escape' && openItem) closeCard(); };

    var W = pond.clientWidth, H;
    // 決まった順に少しずつ違う値（泡ごとの大きさのゆらぎ・動きの速さ）
    function rnd(i, n) { var x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }

    /* 泡：セクションの中に広く浮かび、それぞれゆっくりふくらんだり縮んだりする。指で動かせる。押すと大きくなる */
    var area = 0;
    var bs = shown.map(function (w, i) {
      var f = fs(w), lines = w.word.split('\n'), len = Math.max.apply(null, lines.map(function (l) { return l.length; }));
      var base = (pc ? { l: 104, m: 88, s: 76 } : { l: 94, m: 80, s: 70 })[w.size] * k * (0.94 + rnd(i, 1) * 0.14);
      var d = Math.max(base, len * f + (pc ? 34 : 28) * k, lines.length > 1 ? lines.length * f * 1.32 + 44 * k : 0);
      var r0 = d / 2;
      area += Math.PI * (r0 + 4) * (r0 + 4);
      var el = makeItem(w);
      el.style.setProperty('--d', d.toFixed(1) + 'px'); el.style.setProperty('--fs', f.toFixed(1) + 'px');
      el.style.setProperty('--i', i);
      el.style.setProperty('--h', Math.round(rnd(i, 2) * 360) + 'deg');
      el.style.setProperty('--ft', (12 + rnd(i, 3) * 10).toFixed(1) + 's');
      box.appendChild(el);
      return { el: el, w: w, r0: r0, r: r0, m: 1, mt: 1, x: 0, y: 0, vx: 0, vy: 0, i: i,
        bw: .0007 + rnd(i, 4) * .0007, bp: rnd(i, 5) * 6.28, ww: .0011 + rnd(i, 6) * .0008, wp: rnd(i, 7) * 6.28 };
    });
    // 泡の数に合わせて高さを決める（ぎゅうぎゅうにも、すかすかにもならないように）
    H = Math.round(Math.max(pc ? 560 : 620, Math.min(pc ? 820 : 1100, area / W / (pc ? .5 : .62))));
    pond.style.setProperty('--ph', H + 'px');
    // 最初は全体に散らして置く
    var cols = Math.max(3, Math.round(Math.sqrt(bs.length * W / H))), rows = Math.ceil(bs.length / cols);
    bs.forEach(function (b, i) {
      b.x = (i % cols + .5 + (rnd(i, 8) - .5) * .6) * W / cols;
      b.y = (Math.floor(i / cols) + .5 + (rnd(i, 9) - .5) * .6) * H / rows;
    });
    var drag = null;
    function step(t) {
      var cx = W / 2, cy = H / 2;
      bs.forEach(function (b) {
        b.m += (b.mt - b.m) * .16;
        // ゆっくりふくらんだり縮んだり（6％ほど）
        var br = reduce ? 1 : 1 + Math.sin(t * b.bw + b.bp) * .06;
        b.r = b.r0 * b.m * br;
        if (b === (drag && drag.b)) return;
        var fx = (cx - b.x) * .0005 + Math.sin(t * .0005 + b.i * 1.7) * .12;
        var fy = (cy - b.y) * .0008 + Math.cos(t * .00043 + b.i * 2.3) * .12 - .015;
        b.vx = (b.vx + fx) * .9; b.vy = (b.vy + fy) * .9;
        b.x += b.vx; b.y += b.vy;
      });
      for (var it = 0; it < 3; it++) {
        for (var i = 0; i < bs.length; i++) for (var j = i + 1; j < bs.length; j++) {
          var p = bs[i], q = bs[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || .01, m = p.r + q.r + 6;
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
    // 膜がやわらかくゆれる：縦横がわずかに入れ替わるようにのびる
    function draw(t) {
      bs.forEach(function (b) {
        var s = b.r / b.r0, wv = reduce ? 0 : Math.sin(t * b.ww + b.wp) * .028;
        b.el.style.transform = 'translate(' + (b.x - b.r0).toFixed(1) + 'px,' + (b.y - b.r0).toFixed(1) + 'px) scale(' + (s * (1 + wv)).toFixed(3) + ',' + (s * (1 - wv)).toFixed(3) + ')';
      });
    }
    var settle = 0;
    function loop(t) {
      if (!running || !visible) { raf = 0; return; }
      step(t); draw(t);
      // 動きを減らす設定：落ち着くまで動かして止める
      if (reduce && ++settle > 90) { raf = 0; return; }
      raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && running && visible) { settle = 0; raf = requestAnimationFrame(loop); } }
    for (var n = 0; n < 320; n++) step(n * 16);
    draw(0);
    bs.forEach(function (b) {
      b.el.addEventListener('pointerdown', function (e) {
        if (reduce) return;
        drag = { b: b, sx: e.clientX, sy: e.clientY, ox: b.x - e.clientX, oy: b.y - e.clientY, moved: 0 };
        if (!openItem) b.mt = 1.1;
        b.el.setPointerCapture(e.pointerId); kick();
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
        if (tap) { b.mt = 1.3; kick(); setTimeout(function () { openCard(b.w, b.el); }, 260); }
        else if (!openItem) b.mt = 1;
      }
      b.el.addEventListener('pointerup', end);
      b.el.addEventListener('pointercancel', function () { drag = null; if (!openItem) b.mt = 1; });
      // キーボードと「動きを減らす」設定では、押したらそのまま開く
      b.el.addEventListener('click', function (e) { if (e.detail === 0 || reduce) openCard(b.w, b.el); });
    });
    onOpen = function (el) {
      bs.forEach(function (b) {
        b.mt = b.el === el ? 1.3 : 1; b.el.classList.toggle('is-sel', b.el === el);
        // 窓は押した泡の高さに出す（泡の欄が縦に長いので、真ん中に出すと画面の外になることがある）
        if (b.el === el) { var ch = card.offsetHeight, y = Math.max(ch / 2 + 12, Math.min(H - ch / 2 - 12, b.y)); card.style.top = y + 'px'; }
      });
      kick();
      var cr = card.getBoundingClientRect(), top0 = (head ? head.offsetHeight : 64) + 10;
      var dy = cr.top < top0 ? cr.top - top0 : (cr.bottom > window.innerHeight - 10 ? cr.bottom - window.innerHeight + 10 : 0);
      if (dy) window.scrollBy({ top: dy, behavior: reduce ? 'auto' : 'smooth' });
    };
    onClose = function () { bs.forEach(function (b) { b.mt = 1; b.el.classList.remove('is-sel'); }); kick(); };

    var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (!reduce) kick(); });
    io.observe(pond);
    // 幅が大きく変わったら（向きを変えたなど）、泡を置き直す
    var w0 = W, rzT = 0;
    var onResize = function () { clearTimeout(rzT); rzT = setTimeout(function () { if (Math.abs(pond.clientWidth - w0) > 40) renderWords(); else { W = pond.clientWidth; kick(); } }, 200); };
    window.addEventListener('resize', onResize);
    if (!reduce) kick();
    stopWords = function () { running = false; cancelAnimationFrame(raf); raf = 0; io.disconnect(); clearTimeout(rzT); window.removeEventListener('resize', onResize); };
  }
  renderWords();

  /* ---------- プロフィール（名刺をめくる） ---------- */
  var pcard = $('[data-pcard]');
  // 表と裏は同じ升に重ねて、高いほうの大きさにそろえる（CSS）。押しても長さは変わらない
  function setProfile() {
    if (!pcard) return;
    pcard.classList.remove('is-flipped');
    $$('[data-pcard-face]', pcard).forEach(function (f) {
      var hide = f.getAttribute('data-pcard-face') === 'back';
      f.inert = hide; if (hide) f.setAttribute('aria-hidden', 'true'); else f.removeAttribute('aria-hidden');
    });
  }
  if (pcard) {
    $$('[data-pcard-flip]', pcard).forEach(function (b) {
      b.addEventListener('click', function () {
        var on = !pcard.classList.contains('is-flipped');
        pcard.classList.toggle('is-flipped', on);
        $$('[data-pcard-face]', pcard).forEach(function (f) {
          var hide = (f.getAttribute('data-pcard-face') === 'back') !== on;
          f.inert = hide; if (hide) f.setAttribute('aria-hidden', 'true'); else f.removeAttribute('aria-hidden');
        });
        var to = $('[data-pcard-face="' + (on ? 'back' : 'front') + '"] [data-pcard-flip]', pcard);
        if (to) setTimeout(function () { to.focus({ preventScroll: true }); }, reduce ? 0 : 400);
      });
    });
    setProfile();
  }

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

  /* ---------- 境目と中身の出方 ----------
     中身：見出し・文・中身の順に1回だけ浮かび上がる。境目の街並み：見えたら1回だけ立ち上がり、奥の列はスクロールでわずかに横へ */
  if (!reduce && 'IntersectionObserver' in window) {
    var RV = [
      ['#message', '.letter__h, .letter__body .ln'],
      ['#vision', '.vision__head > *, .flow__step'],
      ['#pillars', '.pillars__head > *, .pz'],
      ['#nishiku', '.nishiku__head > *'],
      ['#words', '.words__head > *'],
      ['#news', '#news-h, .news__list'],
      ['#profile', '#profile-h, .pcard'],
      ['#sns', '.sns__text > *, .sns__list > li, .sns__note']
    ];
    var rvEls = [];
    RV.forEach(function (r) {
      var sec = document.querySelector(r[0]); if (!sec) return;
      var list = Array.prototype.slice.call(sec.querySelectorAll(r[1]));
      list.forEach(function (el) { el.setAttribute('data-rv', ''); el.rvList = list; rvEls.push(el); });
    });
    // ある中身が見えたら、それより前（見出し・文）のまだ出ていないものも一緒に、前から順に出す（PC で右の枠が見出しより先に出ないように）
    var showUpTo = function (el) {
      var list = el.rvList, n = 0;
      for (var i = 0; i <= list.indexOf(el); i++) {
        if (list[i].classList.contains('is-in')) continue;
        list[i].style.setProperty('--rv', Math.min(n++, 6)); list[i].classList.add('is-in'); rvIO.unobserve(list[i]);
      }
    };
    var edges = Array.prototype.slice.call(document.querySelectorAll('.vision > .edge, .nishiku > .edge'));
    doc.classList.add('rv-on');
    var rvIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) return; if (e.target.rvList) showUpTo(e.target); else { e.target.classList.add('is-in'); rvIO.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    rvEls.concat(edges).forEach(function (el) { rvIO.observe(el); });
    // 奥の列：画面の下から上へ通り過ぎる間に、右から左へ 36px だけずれる
    var edgeT = 0;
    var moveFar = function () {
      edgeT = 0;
      var vh = window.innerHeight;
      edges.forEach(function (el) {
        var r = el.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) return;
        var k = Math.max(-1, Math.min(1, (r.top + r.height / 2) / vh * 2 - 1));
        el.style.setProperty('--px', (k * 18).toFixed(1));
      });
    };
    window.addEventListener('scroll', function () { if (!edgeT) edgeT = window.requestAnimationFrame(moveFar); }, { passive: true });
    moveFar();
  }

  /* ---------- フッターの街並み：左から右へゆっくり流れる（見えている間だけ動かす） ---------- */
  var footEdge = $('.site-foot > .edge');
  if (footEdge && !reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { footEdge.classList.toggle('is-run', es[0].isIntersecting); }).observe(footEdge);
  }

  /* ---------- 案の切り替え（確認用 URL の切り替えボタンから呼ぶ） ---------- */
  window.KODAMA_VARIANT = function () { atlasClose(); Array.prototype.forEach.call(document.querySelectorAll('[data-rv]'), function (el) { el.classList.add('is-in'); }); };
  var rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    var w0 = window.innerWidth;
    rT = setTimeout(function () { if ((w0 >= 900) !== (window.KODAMA_LASTPC)) { window.KODAMA_LASTPC = w0 >= 900; renderWords(); } }, 300);
  });
  window.KODAMA_LASTPC = window.innerWidth >= 900;
})();
