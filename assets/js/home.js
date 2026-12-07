/* Certoma – recriação da página inicial
 * JavaScript sem dependências (o original usa jQuery + Slick + AOS + Fancybox).
 * Comportamentos medidos no site real: ver comentários.
 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var header = $('#siteHeader');
  var body = document.body;
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
   * 1) Revelação ao fazer scroll (equivalente ao AOS: 400 ms, ease,
   *    deslocamento 100 px, offset 120 px, repete ao voltar a subir).
   * ------------------------------------------------------------------ */
  function initReveal() {
    var els = $$('[data-aos]');
    if (reduceMotion) {
      els.forEach(function (el) { el.classList.add('aos-animate'); });
      return;
    }
    // Posição "sem transformação": a soma dos offsetTop não é afetada pelo translate do próprio efeito
    function topOf(el) {
      var y = 0;
      while (el && !isNaN(el.offsetTop)) { y += el.offsetTop - el.scrollTop; el = el.offsetParent; }
      return y;
    }
    var tops = [];
    function measure() { tops = els.map(topOf); check(); }
    function check() {
      var line = window.pageYOffset + window.innerHeight - 120;
      els.forEach(function (el, i) {
        if (line > tops[i]) el.classList.add('aos-animate');
        else if (el.classList.contains('aos-animate')) el.classList.remove('aos-animate'); // abaixo do ecrã: repõe
      });
    }
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    measure();
  }

  /* ------------------------------------------------------------------
   * 2) Cabeçalho: transparente + logo branco até 255 px de scroll
   * ------------------------------------------------------------------ */
  function updateHeader() {
    var open = $('.menuProductContent.active');
    if (header.hasAttribute('data-solid')) return; // páginas interiores: cabeçalho branco desde o início
    header.classList.toggle('navWhite', !open && window.scrollY <= 255);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ------------------------------------------------------------------
   * 3) Painéis: mega menu / lista de desejos / menu lateral / pesquisa
   * ------------------------------------------------------------------ */
  function closeProduct() {
    $$('.menuProductContent.active').forEach(function (m) { m.classList.remove('active'); });
    body.classList.remove('noScroll');
    updateHeader();
  }
  function toggleProduct(n) {
    var panel = $('#menuProduct-' + n);
    if (!panel) return;
    var was = panel.classList.contains('active');
    closeProduct();
    closeMenu();
    if (!was) {
      panel.classList.add('active');
      body.classList.add('noScroll');
      loadDesktopImg(n);
      updateHeader();
    }
  }
  function loadDesktopImg(n) { // imagens do mega menu só carregam ao abrir
    $$('#loadProductsList-' + n + ' .menuProductImg img').forEach(function (img) {
      if (!img.getAttribute('src') && img.dataset.src) img.setAttribute('src', img.dataset.src);
    });
  }
  function openMenu() {
    $('.desktopMenu .menuBtn').classList.add('open');
    $('.menuRight').classList.add('active');
    closeProduct();
  }
  function closeMenu() {
    $$('.menuBtn.open').forEach(function (b) { b.classList.remove('open'); });
    $('.menuRight').classList.remove('active');
  }
  function openSearch() { var s = $('#searchModal'); s.classList.add('active'); body.classList.add('noScroll'); loadSearchIndex(function () { if (!$('#searchInput').value.trim()) renderSearchStart(); }); setTimeout(function () { $('#searchInput').focus(); }, 50); }
  function closeSearch() { $('#searchModal').classList.remove('active'); body.classList.remove('noScroll'); }

  // menu grande: mostra os produtos da subcategoria escolhida (data-sub) e liga o título à página dela
  function showMenuList(pane) {
    var v = pane.dataset.filter || '', sub = pane.dataset.sub || '';
    $$('[data-filter]', pane).forEach(function (c) {
      c.hidden = !((c.dataset.sub || '') === sub && (v === '' || c.dataset.filter === v));
    });
  }
  function loadProducts(el) {
    var sector = el.dataset.sector, wrap = $('#subMenu-' + sector);
    $$('.linkLine', wrap).forEach(function (l) { l.classList.remove('active'); });
    el.classList.add('active');
    var pane = $('#loadProductsList-' + sector + ' .filterProducts');
    var title = $('[data-role=list-title]', pane);
    if (!pane.dataset.title) pane.dataset.title = title.textContent;
    title.textContent = el.dataset.first === '1' ? pane.dataset.title : el.textContent;
    if (el.dataset.href && title.tagName === 'A') title.href = el.dataset.href;
    pane.dataset.sub = el.dataset.cat;
    showMenuList(pane);
    loadDesktopImg(sector);
  }
  function filterProducts(radio) {
    var pane = $('#loadProductsList-' + radio.dataset.sector + ' .filterProducts');
    pane.dataset.filter = radio.value;
    showMenuList(pane);
  }

  // ---------------------------------------------------------------- pesquisa de produtos
  // Índice gerado por build-categories.mjs (search-index.js, na raiz do site): categorias e produtos com palavras-chave
  // (nome, marca, setor, subcategoria, grupo, filtro e sinónimos do CMS). Sem acentos, singular/plural e 1 letra trocada.
  var searchIndex = null, searchLoading = false;
  function siteRoot() {
    var s = $('script[src$="assets/js/home.js"]');
    return s ? s.src.replace(/assets\/js\/home\.js(\?.*)?$/, '') : location.origin + '/';
  }
  function loadSearchIndex(cb) {
    if (searchIndex) return cb();
    if (window.CERTOMA_SEARCH) { searchIndex = prepareIndex(window.CERTOMA_SEARCH); return cb(); }
    if (searchLoading) return;
    searchLoading = true;
    var sc = document.createElement('script');
    sc.src = siteRoot() + 'search-index.js';
    sc.onload = function () { searchIndex = prepareIndex(window.CERTOMA_SEARCH || { items: [] }); cb(); };
    sc.onerror = function () { searchIndex = { items: [] }; cb(); };
    document.head.appendChild(sc);
  }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function stem(w) { return w.length > 4 ? w.replace(/(oes|aes|ais|eis|res|zes|ns|s)$/, function (m) { return m === 'ns' ? 'm' : m === 'oes' || m === 'aes' ? 'ao' : m === 'ais' ? 'al' : m === 'eis' ? 'el' : m === 'res' ? 'r' : m === 'zes' ? 'z' : ''; }) : w; }
  function prepareIndex(data) {
    (data.items || []).forEach(function (it) {
      it.words = norm(it.k).split(' ').filter(Boolean).map(stem);
      it.nameWords = norm(it.t).split(' ').filter(Boolean).map(stem);
    });
    return data;
  }
  function near(a, b) { // distância de edição <= 1
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }
  function wordScore(q, words, nameWords) {
    var best = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i], sc = 0;
      if (w === q) sc = 3; else if (w.indexOf(q) === 0 && q.length >= 2) sc = 2; else if (q.length >= 5 && near(q, w)) sc = 1;
      if (sc > best) best = sc;
    }
    for (var n = 0; n < nameWords.length; n++) if (nameWords[n] === q || (nameWords[n].indexOf(q) === 0 && q.length >= 2)) { best += 2; break; }
    return best;
  }
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function searchHref(u) { return /^https?:|^\//.test(u) ? u : siteRoot() + u; }
  function productLink(it, cls) {
    return '<a class="searchItem ' + cls + '" href="' + searchHref(it.u) + '"><span class="searchThumb">' + (it.i ? '<img src="' + esc(it.i) + '" alt="" loading="lazy">' : '') +
      '</span><span><span class="searchName">' + esc(it.t) + '</span><span class="searchPath">' + esc(it.s) + '</span></span></a>';
  }
  // barra vazia: sugestões e produtos em destaque (Definições › Pesquisa no CMS)
  // Vista inicial (campo vazio): sugestões + carrossel de produtos em destaque, igual ao "Destaques"/"Produtos Relacionados".
  // É construída uma vez e só se esconde/mostra, para o carrossel não ser recriado a cada tecla.
  var searchStartEl = null, searchSlider = null;
  function buildSearchStart() {
    var wrap = document.createElement('div'); wrap.className = 'searchStart';
    var html = '', sug = searchIndex.suggestions || [];
    if (sug.length) html += '<div class="searchSuggestions" role="group" aria-label="Sugestões de pesquisa">' + sug.map(function (t) {
      return '<button type="button" class="searchChip" data-term="' + esc(t) + '">' + esc(t) + '</button>';
    }).join('') + '</div>';
    var byUrl = {};
    searchIndex.items.forEach(function (it) { byUrl[it.u] = it; });
    var feat = (searchIndex.featured || []).map(function (u) { return byUrl[u]; }).filter(Boolean);
    var icon = function (n) { return '<i class="fa"><svg aria-hidden="true"><use href="#i-' + n + '"/></svg></i>'; };
    if (feat.length) html += '<div class="searchFeatured"><div class="slideDestaque" id="searchSlider">' + feat.map(function (it) {
        return '<div class="itemDestaque"><div class="bg-lightGray"><a href="' + searchHref(it.u) + '" class="productMenuItem" style="height:100%;display:flow-root">' +
          '<div class="position-relative"><div class="squareImg">' + (it.i ? '<img src="' + esc(it.i) + '" class="prodImg imgProdDefault" alt="' + esc(it.t) + '" loading="lazy">' : '') + '</div>' +
          (it.e ? '<img src="https://www.certoma.pt/images/eletric.svg" class="eletricIcon m-3" alt="Elétrico">' : '') + '</div>' +
          '<div class="d-flex justify-content-between align-items-center m-3"><div class="t20 bold text-uppercase me-2">' + esc(it.t) + '</div>' +
          '<div class="arrowProductDestaque">' + icon('arrow-right') + '</div></div></a></div></div>';
      }).join('') + '</div>' +
      '<div class="arrowsMobile"><div class="leftMobile searchPrev" role="button" tabindex="0" aria-label="Anterior">' + icon('arrow-left') + '</div>' +
      '<div class="countMobile"><span class="c-blue searchCount">1</span><span class="c-gray">/<span class="searchTotal">' + feat.length + '</span></span></div>' +
      '<div class="rightMobile searchNext" role="button" tabindex="0" aria-label="Seguinte">' + icon('arrow-right') + '</div></div></div>';
    wrap.innerHTML = html;
    return wrap;
  }
  function renderSearchStart() {
    var out = $('#searchResults');
    if (!searchStartEl) searchStartEl = buildSearchStart();
    $$(':scope > :not(.searchStart)', out).forEach(function (n) { n.remove(); });
    if (searchStartEl.parentNode !== out) out.appendChild(searchStartEl);
    searchStartEl.hidden = false;
    var el = $('#searchSlider', searchStartEl);
    if (!el || !window.CertomaCarousel) return;
    if (searchSlider) { searchSlider.layout(); return; }
    var count = $('.searchCount', searchStartEl), total = $('.searchTotal', searchStartEl),
      l = $('.searchPrev', searchStartEl), r = $('.searchNext', searchStartEl);
    searchSlider = new window.CertomaCarousel(el, {
      show: 3, infinite: false, speed: 500, pauseOnHover: false,
      responsive: [{ breakpoint: 800, settings: { show: 2 } }, { breakpoint: 500, settings: { show: 1 } }],
      onChange: function (c) {
        if (count) count.textContent = c.cur + 1;
        if (total) total.textContent = c.max + 1;
        if (l) l.classList.toggle('slick-disabled', c.cur <= 0);
        if (r) r.classList.toggle('slick-disabled', c.cur >= c.max);
      }
    });
    [[l, 'prev'], [r, 'next']].forEach(function (p) {
      if (!p[0]) return;
      p[0].addEventListener('click', function () { searchSlider[p[1]](); });
      p[0].addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); searchSlider[p[1]](); } });
    });
  }
  function runSearch(text) {
    var out = $('#searchResults');
    var qs = norm(text).split(' ').filter(Boolean).map(stem);
    if (!qs.length) { renderSearchStart(); return; }
    var hits = [];
    searchIndex.items.forEach(function (it) {
      var total = 0;
      for (var i = 0; i < qs.length; i++) { var sc = wordScore(qs[i], it.words, it.nameWords); if (!sc) return; total += sc; }
      hits.push({ it: it, score: total + (it.type === 'c' ? 1 : 0) });
    });
    hits.sort(function (a, b) { return b.score - a.score || a.it.t.localeCompare(b.it.t); });
    var cats = hits.filter(function (h) { return h.it.type === 'c'; }).slice(0, 6);
    var prods = hits.filter(function (h) { return h.it.type === 'p'; });
    var MAX = 6, html = '';
    if (!hits.length) {
      html = '<p class="searchEmpty t18">Sem resultados para «' + esc(text) + '». Experimente outra palavra (ex.: varredora, aspirador, praias) ou <a href="' + searchHref(searchIndex.contact || 'contactos') + '">fale connosco</a>.</p>';
    } else {
      if (cats.length) html += '<div class="searchGroup"><div class="searchGroupTitle t14 bold text-uppercase ls4">Categorias</div>' + cats.map(function (h) {
        return '<a class="searchItem searchCat" href="' + searchHref(h.it.u) + '"><span class="searchName">' + esc(h.it.t) + '</span><span class="searchPath">' + esc(h.it.s) + '</span></a>';
      }).join('') + '</div>';
      if (prods.length) html += '<div class="searchGroup"><div class="searchGroupTitle t14 bold text-uppercase ls4">Produtos</div><div class="searchGrid">' +
        prods.slice(0, MAX).map(function (h) { return productLink(h.it, 'searchProd'); }).join('') + '</div>' +
        (prods.length > MAX ? '<p class="c-gray t14">Mais ' + (prods.length - MAX) + ' produto' + (prods.length - MAX === 1 ? '' : 's') + (cats.length ? ' nas categorias acima' : '') + '. Escreva mais uma palavra para afinar.</p>' : '') + '</div>';
    }
    out.innerHTML = html;
  }
  var searchTimer = null;
  function onSearchInput() {
    var v = $('#searchInput').value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { loadSearchIndex(function () { runSearch(v); }); }, 120);
  }

  function wish(el) {
    var on = el.classList.toggle('on');
    el.querySelector('use').setAttribute('href', on ? '#i-heart-solid' : '#i-heart');
    el.style.color = on ? 'rgb(28,61,118)' : '';
    var n = $$('.wishlistIcon.on').length;
    var empty = $('[data-role=wish-empty]');
    if (empty) empty.textContent = n ? n + (n === 1 ? ' produto na lista (apenas nesta página).' : ' produtos na lista (apenas nesta página).') : 'Ainda não adicionou produtos à lista.';
  }
  function mobileTab(id) {
    $$('.mobileMenuTab').forEach(function (t) { t.classList.toggle('active', t.id === id); });
  }
  function mobileMenu() {
    var main = $('#mainMobile');
    var open = $$('.mobileMenuTab.active').length > 0;
    $$('.mobileMenuTab').forEach(function (t) { t.classList.remove('active'); });
    if (!open) main.classList.add('active');
    $$('.mobileMenu .menuBtn').forEach(function (b) { b.classList.toggle('open', !open); });
    body.classList.toggle('noScroll', !open);
  }

  function chatSend() {
    var n = $('#chatNome').value.trim(), t = $('#chatTel').value.trim(), out = $('#returnResult-2');
    var msg = !n || !t ? 'Campo Vazio!' : null;
    out.className = 'alert ' + (msg ? 'alert-danger' : 'alert-success');
    out.textContent = msg || 'Recriação: o pedido não foi enviado a lado nenhum.';
    out.style.display = 'block';
    setTimeout(function () { out.style.display = 'none'; }, 3000);
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-action]');
    if (!t) return;
    var a = t.dataset.action;
    switch (a) {
      case 'toggle-product': toggleProduct(t.dataset.n); break;
      case 'close-product': closeProduct(); break;
      case 'open-menu': openMenu(); break;
      case 'close-menu': closeMenu(); break;
      case 'open-search': openSearch(); break;
      case 'close-search': closeSearch(); break;
      case 'load-products': loadProducts(t); break;
      case 'open-chat': $('.chatContent').classList.add('active'); break;
      case 'close-chat': $('.chatContent').classList.remove('active'); break;
      case 'chat-send': chatSend(); break;
      case 'wish': ev.preventDefault(); ev.stopPropagation(); wish(t); break;
      case 'mobile-menu': mobileMenu(); break;
      case 'mobile-tab': mobileTab(t.dataset.tab); break;
      case 'toggle-filter': var mf = t.parentNode.querySelector('.mobileFilter'); mf.style.display = mf.style.display === 'flex' ? '' : 'flex'; break;
      case 'collapse-footer': if (window.innerWidth <= 500) t.closest('.mobileCollapseFooter').classList.toggle('open'); break;
    }
  });
  document.addEventListener('change', function (ev) {
    if (ev.target.matches('[data-action=filter]')) filterProducts(ev.target);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { closeProduct(); closeMenu(); closeSearch(); }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role=button][data-action]')) { ev.preventDefault(); ev.target.click(); }
  });

  /* ------------------------------------------------------------------
   * 4) Carrossel (substitui o Slick; mesmos parâmetros e mesma geometria)
   *    Setores: 3,67 slides, centrado (50 px), infinito, autoplay 2 s,
   *             transição 500 ms, pausa ao passar o rato, arrasto livre.
   *    Destaques: 3 slides, finito, sem autoplay; setas só em ecrã pequeno.
   * ------------------------------------------------------------------ */
  function Carousel(el, o) {
    this.el = el;
    this.o = o;
    this.src = $$(':scope > *', el);
    this.N = this.src.length;
    this.cur = 0;
    this.paused = false;
    this.timer = null;
    this.build();
    this.layout();
    this.bind();
    if (o.autoplay && !reduceMotion) this.play();
  }
  Carousel.prototype.settings = function () {
    var w = window.innerWidth, s = { show: this.o.show, arrows: false }, bp = (this.o.responsive || []).slice().sort(function (a, b) { return a.breakpoint - b.breakpoint; });
    for (var i = 0; i < bp.length; i++) { if (w < bp[i].breakpoint) { for (var k in bp[i].settings) s[k] = bp[i].settings[k]; break; } }
    return s;
  };
  Carousel.prototype.build = function () {
    var el = this.el;
    el.classList.add('slick-initialized', 'slick-slider');
    this.list = document.createElement('div'); this.list.className = 'slick-list';
    this.track = document.createElement('div'); this.track.className = 'slick-track';
    this.src.forEach(function (s) { s.classList.add('slick-slide'); this.track.appendChild(s); }, this);
    this.list.appendChild(this.track);
    el.appendChild(this.list);
  };
  Carousel.prototype.layout = function () {
    var o = this.o, st = this.settings(), self = this;
    this.show = st.show;
    this.arrows = !!st.arrows;
    $$('.slick-cloned', this.track).forEach(function (c) { c.remove(); });
    this.clones = 0; this.before = 0; this.after = 0;
    if (o.infinite && this.N > Math.ceil(this.show)) {
      // Mesma contagem de clones que o Slick: antes = ceil(show [+1 se centrado]); depois = todos os slides
      this.before = Math.min(this.N, Math.ceil(this.show + (o.center ? 1 : 0)));
      this.after = this.N;
      this.clones = this.before;
      var mark = function (c) { c.classList.add('slick-cloned'); c.setAttribute('aria-hidden', 'true'); return c; };
      for (var k = this.before; k >= 1; k--) {      // clones antes: últimos slides, por ordem
        this.track.insertBefore(mark(this.src[((this.N - k) % this.N + this.N) % this.N].cloneNode(true)), this.src[0]);
      }
      for (var j = 0; j < this.after; j++) {        // clones depois: todos os slides, por ordem
        this.track.appendChild(mark(this.src[j % this.N].cloneNode(true)));
      }
    }
    this.list.style.padding = o.center ? '0 ' + o.centerPadding + 'px' : '';
    var cs = getComputedStyle(this.list);
    var listW = this.list.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    this.W = Math.ceil(listW / this.show);
    var first = this.src[0], fs = getComputedStyle(first);
    var margin = parseFloat(fs.marginLeft) + parseFloat(fs.marginRight);
    $$('.slick-slide', this.track).forEach(function (s) { s.style.width = (self.W - margin) + 'px'; });
    this.track.style.width = Math.ceil(this.W * (this.N + this.before + this.after)) + 'px';
    this.listW = listW;
    this.max = o.infinite ? this.N : Math.max(0, Math.ceil(this.N - this.show));
    if (this.cur > this.max) this.cur = this.max;
    this.go(this.cur, false);
  };
  Carousel.prototype.x = function (i) {
    var o = this.o;
    if (o.infinite && this.clones) {
      // Deslocamento do Slick (infinito + centrado): -W*show + W*floor(show/2) - W
      var off = -this.W * this.show + (o.center ? this.W * Math.floor(this.show / 2) - this.W : 0);
      return Math.ceil(-this.W * i + off);
    }
    // Finito: o último slide encosta ao fim da lista (como o Slick com `show` fracionário, ex. 2,3)
    return -Math.min(this.W * i, Math.max(0, this.W * this.N - this.listW));
  };
  Carousel.prototype.go = function (i, animate, opt) {
    var o = this.o, self = this, dur = (opt && opt.duration) || o.speed, ease = (opt && opt.easing) || 'ease';
    if (!o.infinite) i = Math.max(0, Math.min(this.max, i));
    this.cur = i;
    this.tx = this.x(i);
    this.busyUntil = animate ? Date.now() + dur : 0;
    this.track.style.transition = animate ? 'transform ' + dur + 'ms ' + ease : 'none';
    this.track.style.transform = 'translate3d(' + this.tx + 'px,0,0)';
    clearTimeout(this.snap);
    if (o.infinite && this.clones && (i >= this.N || i < 0)) {
      this.snap = setTimeout(function () { self.go(((i % self.N) + self.N) % self.N, false); }, animate ? dur : 0);
    }
    this.update();
  };
  Carousel.prototype.update = function () {
    if (this.o.onChange) this.o.onChange(this);
  };
  Carousel.prototype.next = function () { this.go(this.cur + 1, true); };
  Carousel.prototype.prev = function () { this.go(this.cur - 1, true); };
  Carousel.prototype.play = function () {
    var self = this; clearInterval(this.timer);
    this.timer = setInterval(function () { if (!self.paused && !self.dragging && !document.hidden && Date.now() >= (self.busyUntil || 0)) self.next(); }, this.o.autoplaySpeed);
  };
  Carousel.prototype.pause = function () { this.paused = true; };
  Carousel.prototype.resume = function () { this.paused = false; };
  Carousel.prototype.bind = function () {
    var self = this, list = this.list, d = null;
    if (this.o.pauseOnHover) {
      this.el.addEventListener('mouseenter', function () { self.pause(); });
      this.el.addEventListener('mouseleave', function () { self.resume(); });
    }
    /* Arrastar: acompanha o dedo/rato, e ao largar usa a velocidade (inércia) para deslizar mais longe,
     * em vez de depender só da distância. Se se agarra o carrossel a meio de uma animação, parte da posição
     * visual real (sem saltos) e o salto do "loop infinito" é normalizado sem se notar. */
    function visualTx() {
      var m = getComputedStyle(self.track).transform;
      if (!m || m === 'none') return self.tx;
      try { return new DOMMatrixReadOnly(m).m41; } catch (_) { return self.tx; }
    }
    function bounds() {      // limites de translação para nunca mostrar a pista vazia (clones esgotados)
      var cs = getComputedStyle(list), padL = parseFloat(cs.paddingLeft) || 0;
      var outer = list.clientWidth, trackW = parseFloat(self.track.style.width) || self.track.scrollWidth;
      return { max: -padL, min: outer - padL - trackW };
    }
    list.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var vis = visualTx(), interrupted = Math.abs(vis - self.tx) > 1;
      clearTimeout(self.snap);
      if (self.o.infinite && self.clones) {   // posição lógica fora de 0..N-1 → equivalente dentro do intervalo
        var p = (self.x(0) - vis) / self.W, k = p >= self.N ? -Math.floor(p / self.N) : (p < 0 ? Math.ceil(-p / self.N) : 0);
        if (k) { vis += -k * self.N * self.W; self.cur += k * self.N; }
      }
      self.track.style.transition = 'none';
      self.track.style.transform = 'translate3d(' + vis + 'px,0,0)';
      self.tx = self.x(self.cur);
      d = { x: e.clientX, id: e.pointerId, dx: 0, moved: false, tx: vis, interrupted: interrupted, cur: self.cur, s: [{ t: e.timeStamp, x: e.clientX }] };
    });
    list.addEventListener('pointermove', function (e) {
      if (!d) return;
      d.dx = e.clientX - d.x;
      d.s.push({ t: e.timeStamp, x: e.clientX });
      while (d.s.length > 2 && e.timeStamp - d.s[0].t > 100) d.s.shift();
      if (!d.moved && Math.abs(d.dx) > 6) { d.moved = true; self.dragging = true; list.classList.add('dragging'); try { list.setPointerCapture(d.id); } catch (_) {} }
      if (d.moved) {
        var b = bounds(), tx = d.tx + d.dx;
        if (self.o.infinite) tx = Math.max(b.min, Math.min(b.max, tx));
        else { var lo = self.x(self.max), hi = self.x(0); tx = tx > hi ? hi + (tx - hi) * 0.35 : (tx < lo ? lo + (tx - lo) * 0.35 : tx); }  // resistência nos extremos
        d.now = tx;
        self.track.style.transition = 'none';
        self.track.style.transform = 'translate3d(' + tx + 'px,0,0)';
      }
    });
    function end(e) {
      if (!d) return;
      var st = d; d = null; self.dragging = false; list.classList.remove('dragging');
      if (!st.moved) { if (st.interrupted) self.go(self.cur, true); return; }
      self.justDragged = true; setTimeout(function () { self.justDragged = false; }, 0);
      // velocidade (px/ms) nos últimos ~100 ms; se parou antes de largar, não há inércia
      var s = st.s, last = s[s.length - 1], first = s[0], v = 0;
      if (e && e.timeStamp - last.t < 80 && last.t > first.t) v = (last.x - first.x) / (last.t - first.t);
      v = Math.max(-4, Math.min(4, v));
      var tx = st.now != null ? st.now : st.tx, W = self.W, x0 = self.x(0);
      var pNow = (x0 - tx) / W, start = Math.round((x0 - st.tx) / W);
      var proj = (x0 - (tx + v * 300)) / W;                  // para onde chegaria com inércia (300 ms de deslize)
      var target = Math.round(proj);
      var dir = st.dx < 0 ? 1 : -1, fast = Math.abs(v) > 0.25 || Math.abs(st.dx) > 40;
      if (fast && (target - start) * dir <= 0) target = start + dir;     // um toque rápido avança sempre pelo menos 1
      var cap = 4; target = Math.max(start - cap, Math.min(start + cap, target));
      if (self.o.infinite) {
        var b = bounds(); target = Math.max(Math.ceil((x0 - b.max) / W), Math.min(Math.floor((x0 - b.min) / W), target));
      }
      var dist = Math.abs(target - pNow);
      self.lastDrag = { v: v, dx: st.dx, from: start, to: target };
      self.go(target, true, { duration: Math.round(Math.min(950, 360 + dist * 170)), easing: 'cubic-bezier(.22,.61,.36,1)' });
    }
    list.addEventListener('pointerup', end);
    list.addEventListener('pointercancel', end);
    list.addEventListener('click', function (e) { if (self.justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { self.layout(); }, 120); });
    $$('a,img', list).forEach(function (n) { n.setAttribute('draggable', 'false'); });
  };

  window.CertomaCarousel = Carousel; // usado pelas páginas interiores (assets/js/pages.js)

  function initCarousels() {
    var cats = $('#slideCats');
    if (cats) window.catSlider = new Carousel(cats, {
      show: 3.67, center: true, centerPadding: 50, infinite: true,
      autoplay: true, autoplaySpeed: 2000, speed: 500, pauseOnHover: true,
      responsive: [{ breakpoint: 800, settings: { show: 2 } }, { breakpoint: 500, settings: { show: 1 } }]
    });
    var dest = $('#slideDestaque');
    if (dest) {
      var count = $('.destaqueCount'), l = $('.leftDestaque'), r = $('.rightDestaque');
      window.destSlider = new Carousel(dest, {
        show: 3, infinite: false, speed: 500, pauseOnHover: false,
        responsive: [{ breakpoint: 800, settings: { show: 2, arrows: true } }, { breakpoint: 500, settings: { show: 1, arrows: true } }],
        onChange: function (c) {
          if (count) count.textContent = c.cur + 1;
          if (l) l.classList.toggle('slick-disabled', c.cur <= 0);
          if (r) r.classList.toggle('slick-disabled', c.cur >= c.max);
        }
      });
      if (l) l.addEventListener('click', function () { window.destSlider.prev(); });
      if (r) r.addEventListener('click', function () { window.destSlider.next(); });
    }
  }

  /* ------------------------------------------------------------------
   * 5) "Descubra o nosso mundo": a imagem revela-se com o scroll
   *    (mesma fórmula do original: 20 % de margem inferior da janela)
   * ------------------------------------------------------------------ */
  function initWorld() {
    var box = $('.animateWorld'), img = $('#animateWordImg');
    if (!box || !img) return;
    function onScroll() {
      var max = img.getBoundingClientRect().height || img.offsetHeight;
      var h = window.scrollY + window.innerHeight * 0.8 - (box.getBoundingClientRect().top + window.scrollY);
      // Igual ao original: dentro do intervalo acompanha o scroll; acima volta a 0; abaixo mantém o último valor
      if (h <= 0) box.style.height = '0px';
      else if (h < max) box.style.height = h + 'px';
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* ------------------------------------------------------------------
   * 6) Newsletter (só validação local: NÃO envia nada ao site real)
   * ------------------------------------------------------------------ */
  function initNewsletter() {
    var f = $('#newsletter'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.elements.email.value.trim(), ok = f.elements.rgpd.checked;
      var out = $('#returnNewsletter');
      var msg = !email ? 'Campo Vazio!' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'Email Inválido!' : !ok ? 'Campo Vazio! (aceite a política de privacidade)' : null;
      out.className = 'alert ' + (msg ? 'alert-danger' : 'alert-success');
      out.textContent = msg || 'Recriação: o email não foi enviado a lado nenhum.';
      out.style.display = 'block';
      setTimeout(function () { out.style.display = 'none'; }, 3000);
    });
  }

  /* Sector cards: ao passar o rato num card, os restantes ficam com opacidade .35 (classe "hovered", como no original) */
  function initCatHover() {
    var track = $('.slideCats');
    if (!track) return;
    track.addEventListener('mouseover', function (e) {
      var item = e.target.closest && e.target.closest('.catItem');
      if (!item || !track.contains(item)) return;
      $$('.catItem', track).forEach(function (c) { c.classList.toggle('hovered', c !== item); });
    });
    track.addEventListener('mouseleave', function () {
      $$('.catItem', track).forEach(function (c) { c.classList.remove('hovered'); });
    });
  }

  /* ------------------------------------------------------------------ */
  function init() {
    initReveal();
    updateHeader();
    initCarousels();
    initCatHover();
    initWorld();
    initNewsletter();
    var si = $('#searchInput');
    if (si) {
      si.addEventListener('input', onSearchInput);
      $('#searchResults').addEventListener('click', function (ev) {
        var chip = ev.target.closest && ev.target.closest('.searchChip');
        if (!chip) return;
        si.value = chip.dataset.term; si.focus(); onSearchInput();
      });
      si.form.addEventListener('submit', function (ev) { ev.preventDefault(); onSearchInput(); var first = $('#searchResults a'); if (first && si.value.trim()) first.focus(); });
      // ?pesquisa=… abre a pesquisa com o termo (útil para ligações e para a caixa de pesquisa do Google)
      var q = new URLSearchParams(location.search).get('pesquisa');
      if (q) { si.value = q; openSearch(); onSearchInput(); }
    }
    $$('video').forEach(function (v) { var p = v.play && v.play(); if (p && p.catch) p.catch(function () {}); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
