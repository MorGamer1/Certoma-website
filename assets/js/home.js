/* Certoma – recriação da página inicial
 * JavaScript sem dependências (o original usa jQuery + Slick + AOS + Fancybox).
 * Comportamentos medidos no site real: ver comentários.
 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  // raiz do site: este ficheiro está em assets/js/home.js
  var SITE_ROOT = (document.currentScript && document.currentScript.src) ? new URL('../../', document.currentScript.src).href : '/';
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
  function openSearch() {
    $('#searchModal').classList.add('active'); body.classList.add('noScroll');
    loadSearchIndex(function () { renderSearchStart(); });
    setTimeout(function () { $('#searchInput').focus(); }, 50);
  }
  function closeSearch() {
    var m = $('#searchModal'); if (!m.classList.contains('active')) return;
    m.classList.remove('active'); body.classList.remove('noScroll');
    showSearchStart(); setSearchParam('');
  }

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
  // search-index.js (build-categories.mjs): categorias e produtos com palavras-chave (nome, marca, setor, subcategoria,
  // grupo, filtro, sinónimos do CMS) e os destaques. search-content.js: o texto das páginas de produto, carregado só na
  // primeira pesquisa com Enter. Ignora acentos e maiúsculas; aceita singular/plural e uma letra trocada nas palavras;
  // os números têm de ser iguais ("4.000 m²/h" = "4000 m2/h").
  var searchIndex = null, searchWaiting = null, searchContent = null;
  function siteRoot() {
    var s = $('script[src*="assets/js/home.js"]');
    return s ? s.src.replace(/assets\/js\/home\.js(\?.*)?$/, '') : location.origin + '/';
  }
  function loadScript(file, cb) {
    var sc = document.createElement('script');
    sc.src = siteRoot() + file; sc.onload = cb; sc.onerror = cb;
    document.head.appendChild(sc);
  }
  function loadSearchIndex(cb) {
    if (searchIndex) return cb();
    if (searchWaiting) return void searchWaiting.push(cb);   // já a carregar: corre quando chegar
    searchWaiting = [cb];
    var ready = function () {
      searchIndex = prepareIndex(window.CERTOMA_SEARCH || { items: [] });
      var w = searchWaiting; searchWaiting = null; w.forEach(function (f) { f(); });
    };
    if (window.CERTOMA_SEARCH) ready(); else loadScript('search-index.js', ready);
  }
  function loadSearchContent(cb) {
    if (searchContent) return cb();
    loadScript('search-content.js', function () {
      searchContent = {};
      var c = window.CERTOMA_SEARCH_CONTENT || {};
      for (var u in c) searchContent[u] = tokens(c[u]);
      cb();
    });
  }
  // palavras e números de um texto: sem acentos, ²→2, "4.000"→"4000", "4000m2/h" → 4000, m2
  var STOP = ' a o e as os de do da dos das em no na nos nas um uma uns umas ao aos para por com sem ate que se ou mais the and ';
  function stem(w) { return w.length > 4 ? w.replace(/(oes|aes|ais|eis|res|zes|ns|s)$/, function (m) { return m === 'ns' ? 'm' : m === 'oes' || m === 'aes' ? 'ao' : m === 'ais' ? 'al' : m === 'eis' ? 'el' : m === 'res' ? 'r' : m === 'zes' ? 'z' : ''; }) : w; }
  function tokens(t) {
    t = String(t || '').toLowerCase().replace(/\u00b2/g, '2').replace(/\u00b3/g, '3').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (var i = 0; i < 3; i++) t = t.replace(/(\d)[.\s](\d{3})(?!\d)/g, '$1$2');
    t = t.replace(/(\d),(\d)/g, '$1.$2');
    return (t.match(/\d+(?:\.\d+)?|[a-z]+\d*/g) || []).filter(function (w) {
      return /^\d/.test(w) || (w.length > 1 && STOP.indexOf(' ' + w + ' ') < 0);
    }).map(function (w) { return /^\d/.test(w) ? w : stem(w); });
  }
  function prepareIndex(data) {
    (data.items || []).forEach(function (it) { it.words = tokens(it.k); it.nameWords = tokens(it.t); });
    data.byUrl = {};
    (data.items || []).forEach(function (it) { data.byUrl[it.u] = it; });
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
  // 3 = igual, 2 = começa por (3+ letras), 1 = uma letra trocada (5+ letras); números só iguais
  function wordHit(q, words) {
    var best = 0, num = /^\d/.test(q);
    for (var i = 0; i < words.length && best < 3; i++) {
      var w = words[i];
      if (w === q) best = 3;
      else if (!num && q.length >= 3 && w.indexOf(q) === 0) best = Math.max(best, 2);
      else if (!num && q.length >= 5 && near(q, w)) best = Math.max(best, 1);
    }
    return best;
  }
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function searchHref(u) { return /^https?:|^\//.test(u) ? u : siteRoot() + u; }
  var svg = function (n) { return '<i class="fa"><svg aria-hidden="true"><use href="#i-' + n + '"/></svg></i>'; };
  // cartão de produto igual ao do menu e do "Produtos Relacionados": imagem, linha, nome, frase curta, coração
  function productCard(it) {
    var id = it.u.replace(/^.*produtos\//, '').replace(/\.html$/, '');
    return '<a href="' + searchHref(it.u) + '" class="productMenuItem">' +
      '<div class="menuProductImg">' + (it.i ? '<img src="' + esc(it.i) + '" alt="' + esc(it.t) + '" loading="lazy">' : '') + '</div>' +
      '<div class="d-flex justify-content-between br-t mt-3 pt-3"><div class="me-2 productMenuName">' +
      '<div class="c-gray bold text-uppercase ls4">' + esc(it.t) + '</div><div class="c-gray text-uppercase">' + esc(it.d || '') + '</div></div>' +
      '<div class="c-gray productMenuWishlist"><span data-action="wish" data-id="' + esc(id) + '" class="pointer wishlistIcon" role="button" aria-label="Adicionar à lista de desejos">' + svg('heart') + '</span></div></div></a>';
  }

  // 1) barra vazia: carrossel dos produtos em destaque (CMS › Definições › Pesquisa), construído uma vez
  var searchSlider = null;
  function renderSearchStart() {
    var out = $('#searchResults');
    if (!out.firstChild) {
      var feat = (searchIndex.featured || []).map(function (u) { return searchIndex.byUrl[u]; }).filter(Boolean);
      if (!feat.length) return;
      out.innerHTML = '<div class="searchFeatured"><div class="searchSlider" id="searchSlider">' +
        feat.map(function (it) { return '<div class="searchSlide">' + productCard(it) + '</div>'; }).join('') + '</div></div>';
    }
    var el = $('#searchSlider');
    if (!el || !window.CertomaCarousel) return;
    if (searchSlider) { searchSlider.layout(); return; }
    searchSlider = new window.CertomaCarousel(el, {
      show: 4, infinite: false, speed: 500, pauseOnHover: false,
      responsive: [{ breakpoint: 1100, settings: { show: 3 } }, { breakpoint: 800, settings: { show: 2 } }, { breakpoint: 500, settings: { show: 1.2 } }]
    });
  }

  // 2) a escrever: categorias que correspondem, numa lista por baixo da barra
  function runSuggest(text) {
    var drop = $('#searchDrop'), qs = tokens(text);
    if (!qs.length) { drop.hidden = true; drop.innerHTML = ''; return; }
    var hits = [];
    searchIndex.items.forEach(function (it) {
      if (it.type !== 'c') return;
      var total = 0;
      for (var i = 0; i < qs.length; i++) { var sc = wordHit(qs[i], it.words); if (!sc) return; total += sc + (wordHit(qs[i], it.nameWords) ? 2 : 0); }
      hits.push({ it: it, score: total });
    });
    hits.sort(function (a, b) { return b.score - a.score || a.it.t.localeCompare(b.it.t); });
    drop.innerHTML = hits.length ? hits.slice(0, 6).map(function (h) {
      return '<a class="searchItem" href="' + searchHref(h.it.u) + '"><span class="searchName">' + esc(h.it.t) + '</span><span class="searchPath">' + esc(h.it.s) + '</span></a>';
    }).join('') : '<p class="searchHint">Prima Enter para procurar «' + esc(text.trim()) + '» em todos os produtos.</p>';
    drop.hidden = false;
  }
  var searchTimer = null;
  function onSearchInput() {
    var v = $('#searchInput').value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { loadSearchIndex(function () { runSuggest(v); }); }, 100);
  }

  // 3) Enter/lupa: produtos que contêm todas as palavras e números pesquisados (nome, categoria, marca ou texto da página)
  function findProducts(qs) {
    var all = [], max = 0;
    searchIndex.items.forEach(function (it) {
      if (it.type !== 'p') return;
      var content = searchContent[it.u] || [], found = 0, score = 0;
      qs.forEach(function (q) {
        var n = wordHit(q, it.nameWords), k = wordHit(q, it.words), c = wordHit(q, content);
        if (n || k || c) { found++; score += n * 3 + k * 2 + c; }
      });
      if (found) { all.push({ it: it, found: found, score: score }); if (found > max) max = found; }
    });
    var byScore = function (a, b) { return b.found - a.found || b.score - a.score || a.it.t.localeCompare(b.it.t); };
    var exact = all.filter(function (h) { return h.found === qs.length; }).sort(byScore);
    if (exact.length || qs.length < 2) return { exact: true, list: exact };
    // nenhum contém tudo: mostra os que contêm quase tudo (todas as palavras menos uma)
    return { exact: false, list: all.filter(function (h) { return h.found >= qs.length - 1; }).sort(byScore) };
  }
  function runResults(text) {
    var view = $('#searchView'), qs = tokens(text);
    if (!qs.length) return;
    var r = findProducts(qs), n = r.list.length;
    var count = r.exact
      ? (n ? n + (n === 1 ? ' produto contém' : ' produtos contêm') + ' o que pesquisou' : 'Nenhum produto contém o que pesquisou')
      : (n ? 'Nenhum produto contém tudo o que pesquisou. ' + (n === 1 ? 'Este contém' : 'Estes ' + n + ' contêm') + ' quase tudo' : 'Nenhum produto contém o que pesquisou');
    var rows = '';
    for (var i = 0; i < n; i += 3) {
      rows += '<div class="searchRow">' + r.list.slice(i, i + 3).map(function (h) { return '<div class="searchCell">' + productCard(h.it) + '</div>'; }).join('') + '</div>';
    }
    view.innerHTML = '<div class="searchViewHead">' +
      '<div class="t25 poppins extralight text-uppercase c-gray">Pesquisa</div>' +
      '<h2 class="searchTerm poppins regular text-uppercase">' + esc(text.trim()) + '</h2>' +
      '<p class="searchCount poppins extralight">' + count + '</p>' +
      '<button type="button" class="searchAgain" data-search-again>' + svg('arrow-left') + ' Nova pesquisa</button></div>' +
      (n ? '<div class="searchRows">' + rows + '</div>'
         : '<p class="searchEmpty t18">Experimente outra palavra (ex.: varredora, aspirador, praias) ou <a href="' + searchHref(searchIndex.contact || 'contactos') + '">fale connosco</a>.</p>');
    $('#searchModal').classList.add('showResults');
    $('#searchDrop').hidden = true;
    view.hidden = false;
    $('#searchModal').scrollTop = 0;
  }
  function submitSearch(text) {
    if (!tokens(text).length) return;
    setSearchParam(text.trim());
    track('search', { search_term: text.trim().slice(0, 100) });
    loadSearchIndex(function () { loadSearchContent(function () { runResults(text); }); });
  }
  function showSearchStart() {
    var m = $('#searchModal');
    m.classList.remove('showResults');
    $('#searchView').hidden = true;
    if (searchSlider) searchSlider.layout();
  }
  // ?pesquisa=… no endereço: a pesquisa pode ser partilhada ou guardada
  function setSearchParam(v) {
    try {
      var u = new URL(location.href);
      if (v) u.searchParams.set('pesquisa', v); else u.searchParams.delete('pesquisa');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (_) {}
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
    var f = $('#formBuild-2'), n = $('#chatNome').value.trim(), t = $('#chatTel').value.trim(), out = $('#returnResult-2');
    if (!n || !t) { showResult(out, false, 'Campo Vazio!'); return; }
    sendForm(f, 'callback', out);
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
    // autoplay como no site original, mesmo com "reduzir animações" ligado no sistema (muitos PCs de empresa têm
    // essa opção ligada sem o utilizador saber, e o slider ficava parado)
    if (o.autoplay) this.play();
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
    // modo centrado e margem lateral podem mudar por largura (responsive), e a margem pode ser "24%" da largura
    this.center = st.center != null ? st.center : !!o.center;
    var cp = st.centerPadding != null ? st.centerPadding : (o.centerPadding || 0);
    this.cpad = typeof cp === 'string' && /%$/.test(cp) ? Math.round(this.el.clientWidth * parseFloat(cp) / 100) : parseFloat(cp) || 0;
    this.arrows = !!st.arrows;
    $$('.slick-cloned', this.track).forEach(function (c) { c.remove(); });
    this.clones = 0; this.before = 0; this.after = 0;
    if (o.infinite && this.N > Math.ceil(this.show)) {
      // Mesma contagem de clones que o Slick: antes = ceil(show [+1 se centrado]); depois = todos os slides
      this.before = Math.min(this.N, Math.ceil(this.show + (this.center ? 1 : 0)));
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
    this.list.style.padding = this.center && this.cpad ? '0 ' + this.cpad + 'px' : '';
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
      var off = -this.W * this.show + (this.center ? this.W * Math.floor(this.show / 2) - this.W : 0);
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
      // pausa só com o rato em cima de um cartão (pauseOnHover: '.seletor') ou do carrossel todo (true)
      var hoverSel = typeof this.o.pauseOnHover === 'string' ? this.o.pauseOnHover : null;
      this.el.addEventListener(hoverSel ? 'mouseover' : 'mouseenter', function (e) {
        if (!hoverSel || (e.target.closest && e.target.closest(hoverSel))) self.pause(); else self.resume();
      });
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
      autoplay: true, autoplaySpeed: 2000, speed: 500, pauseOnHover: '.catItem',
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
      if (msg) { showResult(out, false, msg); return; }
      sendForm(f, 'newsletter', out, 'Obrigado! Ficou inscrito na nossa newsletter.');
    });
  }

  /* ------------------------------------------------------------------
   * 7) Envio dos formulários (passo 10): POST para /api/requests/submit (CMS › Pedidos / Newsletter).
   *    Filtro anti-spam invisível: campo "website" escondido + hora a que o formulário ficou pronto (_t).
   *    Também usado por pages.js (orçamento, contacto, catálogo, candidatura): window.CertomaForms.send().
   * ------------------------------------------------------------------ */
  var OK_MSG = 'Obrigado! Recebemos o seu pedido e entraremos em contacto brevemente.';
  var FAIL_MSG = 'Não foi possível enviar. Tente de novo ou contacte-nos por telefone (231 947 620) ou email (vendas@certoma.pt).';
  function showResult(out, ok, msg, keep) {
    if (!out) return;
    out.className = 'alert ' + (ok ? 'alert-success' : 'alert-danger');
    out.textContent = msg; out.style.display = 'block';
    if (!keep) setTimeout(function () { out.style.display = 'none'; }, ok ? 8000 : 5000);
  }
  function armForm(f) {
    if (!f || f.dataset.armed) return;
    f.dataset.armed = '1';
    f.dataset.t = String(Date.now());
    var hp = document.createElement('input');
    hp.type = 'text'; hp.name = 'website'; hp.tabIndex = -1; hp.autocomplete = 'off'; hp.className = 'hpField'; hp.setAttribute('aria-hidden', 'true');
    f.appendChild(hp);
  }
  function sendForm(f, kind, out, okMsg) {
    armForm(f);
    var btn = $('button[type=submit], button[data-action=chat-send]', f);
    var fd = new FormData(f);
    fd.append('_kind', kind); fd.append('_t', f.dataset.t); fd.append('_source', location.pathname); fd.append('_lang', document.documentElement.lang === 'en' ? 'en' : 'pt');
    if (btn) btn.disabled = true;
    return fetch(SITE_ROOT + 'api/requests/submit', { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (res) {
        if (res.j && res.j.ok) {
          showResult(out, true, okMsg || OK_MSG, true);
          f.reset(); f.dataset.t = String(Date.now());
          track(kind === 'newsletter' ? 'sign_up' : 'generate_lead', { form_type: kind, product: (fd.get('_productLabel') || '') });
          return true;
        }
        showResult(out, false, (res.j && res.j.error) || FAIL_MSG);
        return false;
      })
      .catch(function () { showResult(out, false, FAIL_MSG); return false; })
      .then(function (ok) { if (btn) btn.disabled = false; return ok; });
  }
  window.CertomaForms = { send: sendForm, show: showResult, arm: armForm };

  /* ------------------------------------------------------------------
   * 8) Medição (CMS › Definições › Análise e cookies; lida de site-config.json)
   *    Google Analytics 4 e/ou Google Tag Manager com Consent Mode v2 no modo BÁSICO: nada é carregado nem enviado à
   *    Google antes de a pessoa aceitar. Categorias: estatística (analytics_storage) e marketing (ad_storage,
   *    ad_user_data, ad_personalization; só aparece com Tag Manager). A escolha vale 6 meses ou até a "versão do
   *    consentimento" mudar no CMS. Só mede nos domínios do CMS (o site de testes não mede).
   *    Eventos: vão para o dataLayer (GA4 e Tag Manager leem-no) se estiverem ligados no CMS.
   * ------------------------------------------------------------------ */
  window.dataLayer = window.dataLayer || [];
  var AN = null; // site-config.json (quando lido)
  var EVENT_OF = { generate_lead: 'leads', sign_up: 'leads', click_quote: 'quoteClick', click_phone: 'phone', click_email: 'email',
    click_whatsapp: 'whatsapp', download_catalogue: 'downloads', view_item: 'productView', search: 'search' };
  var pendingEvents = [];
  function track(name, params) {
    var p = params || {};
    if (!AN) { pendingEvents.push([name, p]); return; } // antes de ler a configuração: guarda
    if (!AN.on) return;
    var key = EVENT_OF[name];
    if (key && AN.events && AN.events[key] === false) return;
    window.dataLayer.push(Object.assign({ event: name }, p));
    if (typeof window.gtag === 'function' && AN.ga4Id && window.__certomaGa) window.gtag('event', name, p);
    else beforeGa.push([name, p]); // ex.: produto visto antes de aceitar: vai para o GA4 quando ele carregar
  }
  var beforeGa = [];
  window.CertomaTrack = track;
  function initTracking() {
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href]');
      if (!a) return;
      var h = a.getAttribute('href') || '';
      var label = (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      if (/^tel:/i.test(h)) track('click_phone', { phone: h.slice(4) });
      else if (/^mailto:/i.test(h)) track('click_email', { email: h.slice(7).split('?')[0] });
      else if (/(wa\.me|api\.whatsapp\.com|whatsapp:)/i.test(h)) track('click_whatsapp', { link_text: label });
      else if (/\.pdf(\?|#|$)/i.test(h)) track('download_catalogue', { file_name: decodeURIComponent(h.split(/[?#]/)[0].split('/').pop() || ''), link_text: label });
      else if (/pedir-orcamento/.test(h)) track('click_quote', { link_text: label.slice(0, 60), product: (h.split('produto=')[1] || '').split('&')[0] });
    }, true);
    // página de produto: os dados do produto vêm do JSON-LD (Product) que a página já tem para o Google
    $$('script[type="application/ld+json"]').some(function (sc) {
      try {
        var d = JSON.parse(sc.textContent || '{}'), list = Array.isArray(d['@graph']) ? d['@graph'] : [d];
        var prod = list.filter(function (x) { return x && x['@type'] === 'Product'; })[0];
        if (!prod) return false;
        var brand = prod.brand && (prod.brand.name || prod.brand);
        track('view_item', { items: [{ item_id: String(prod.sku || prod.mpn || prod.name || ''), item_name: String(prod.name || ''), item_brand: String(brand || ''), item_category: String(prod.category || '') }] });
        return true;
      } catch (e) { return false; }
    });
  }

  var CONSENT_KEY = 'certoma-cookies';
  var CONSENT_DAYS = 182; // 6 meses: depois pergunta de novo
  function readConsent() {
    try {
      var c = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
      if (!c || typeof c !== 'object' || c.v !== AN.version || !c.t || Date.now() - c.t > CONSENT_DAYS * 864e5) return null;
      return { a: !!c.a, m: !!c.m };
    } catch (e) { return null; } // inclui o formato antigo ("granted"/"denied"): pergunta de novo
  }
  function saveConsent(c) { try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: AN.version, a: !!c.a, m: !!c.m, t: Date.now() })); } catch (e) {} }
  function consentState(c) {
    var g = function (b) { return b ? 'granted' : 'denied'; };
    return { analytics_storage: g(c.a), ad_storage: g(c.m), ad_user_data: g(c.m), ad_personalization: g(c.m), functionality_storage: 'granted', security_storage: 'granted' };
  }
  function loadScript2(src) { var sc = document.createElement('script'); sc.async = true; sc.src = src; document.head.appendChild(sc); }
  /** Aplica a escolha: na 1.ª vez carrega o que foi autorizado; depois só atualiza o consentimento. */
  function applyConsent(c) {
    if (!window.gtag) window.gtag = function () { window.dataLayer.push(arguments); };
    if (window.__certomaConsent) {
      window.gtag('consent', 'update', consentState(c));
      if (!c.a) clearGaCookies();
    } else if (c.a || c.m) {
      window.__certomaConsent = true;
      window.gtag('consent', 'default', consentState(c));
      window.gtag('set', 'ads_data_redaction', !c.m);
    } else return; // recusou tudo e nada foi carregado: não carrega nada
    if (AN.ga4Id && c.a && !window.__certomaGa) {
      window.__certomaGa = true;
      window.gtag('js', new Date());
      window.gtag('config', AN.ga4Id, AN.debug ? { debug_mode: true } : {});
      beforeGa.splice(0).forEach(function (e) { window.gtag('event', e[0], e[1]); });
      loadScript2('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(AN.ga4Id));
    }
    if (AN.gtmId && (c.a || c.m) && !window.__certomaGtm) {
      window.__certomaGtm = true;
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      loadScript2('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(AN.gtmId));
    }
  }
  /** Ao retirar a autorização: apaga os cookies do Google Analytics deste site. */
  function clearGaCookies() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (k) {
      var n = k.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl)/.test(n)) return;
      ['', '.' + host, host].forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : ''); });
    });
  }
  function cookieBanner(open) {
    var old = $('#cookieBanner'); if (old) old.remove();
    var en = /^en/i.test(document.documentElement.lang || ''), L = (AN.text && AN.text[en ? 'en' : 'pt']) || {};
    var cur = readConsent() || { a: false, m: false };
    var policy = /^https?:/.test(AN.policy) ? AN.policy : SITE_ROOT + String(AN.policy || '').replace(/^\/+/, '');
    var b = document.createElement('div');
    b.id = 'cookieBanner'; b.className = 'cookieBanner'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-live', 'polite'); b.setAttribute('aria-label', 'Cookies');
    b.innerHTML = '<p class="t14 mb-0">' + esc(L.text || '') + ' <a class="c-blue text-decoration-underline" href="' + esc(policy) + '">' + esc(L.policy || '') + '</a></p>' +
      '<div class="cookieChoices"' + (open ? '' : ' hidden') + '>' +
      '<label><input type="checkbox" checked disabled> ' + (en ? 'Necessary (always on)' : 'Necessários (sempre ativos)') + '</label>' +
      '<label><input type="checkbox" data-cat="a"' + (cur.a ? ' checked' : '') + '> ' + esc(L.analytics || '') + '</label>' +
      (AN.gtmId ? '<label><input type="checkbox" data-cat="m"' + (cur.m ? ' checked' : '') + '> ' + esc(L.marketing || '') + '</label>' : '') +
      '</div>' +
      '<div class="cookieButtons"><button type="button" class="btnTransparent" data-consent="reject">' + esc(L.reject || '') + '</button>' +
      '<button type="button" class="btnTransparent" data-consent="' + (open ? 'save' : 'customize') + '">' + esc(open ? L.save : L.customize) + '</button>' +
      '<button type="button" class="btnBlue" data-consent="accept">' + esc(L.accept || '') + '</button></div>';
    b.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-consent]'); if (!btn) return;
      var act = btn.dataset.consent, c;
      if (act === 'customize') { $('.cookieChoices', b).hidden = false; btn.dataset.consent = 'save'; btn.textContent = L.save || ''; return; }
      if (act === 'accept') c = { a: true, m: !!AN.gtmId };
      else if (act === 'reject') c = { a: false, m: false };
      else c = { a: !!($('[data-cat="a"]', b) || {}).checked, m: !!($('[data-cat="m"]', b) || {}).checked };
      saveConsent(c);
      applyConsent(c);
      b.remove();
    });
    document.body.appendChild(b);
  }
  function onDomain(list) {
    var h = location.hostname.toLowerCase();
    return (list || []).some(function (d) { return d === '*' || h === d || h.slice(-(d.length + 1)) === '.' + d; });
  }
  function initAnalytics() {
    fetch(SITE_ROOT + 'site-config.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (cfg) {
      AN = cfg && cfg.enabled && onDomain(cfg.domains) ? cfg : { on: false };
      if (AN.enabled) AN.on = true;
      var queued = pendingEvents; pendingEvents = [];
      if (!AN.on) return; // desligado, sem ID ou noutro domínio: sem aviso, sem cookies, sem eventos
      var c = readConsent();
      if (c) applyConsent(c); else cookieBanner(false);
      queued.forEach(function (e) { track(e[0], e[1]); });
      // ligação no rodapé para mudar a escolha
      var spot = $('footer .certificados .col-lg-6');
      if (spot && !$('#cookiePrefs')) {
        var en = /^en/i.test(document.documentElement.lang || '');
        var a = document.createElement('a'); a.href = '#'; a.id = 'cookiePrefs'; a.className = 'mb-0 text-uppercase t14 medium c-black me-4';
        a.textContent = (AN.text && AN.text[en ? 'en' : 'pt'] && AN.text[en ? 'en' : 'pt'].prefs) || 'Preferências de cookies';
        a.addEventListener('click', function (ev) { ev.preventDefault(); cookieBanner(true); });
        spot.appendChild(a);
      }
    });
  }

  /* Sector cards: ao passar o rato num card, os restantes ficam com opacidade .35 (classe "hovered", como no original).
     A zona ativa é a do próprio card (a mesma do :hover do CSS, que mostra o texto e aumenta a imagem): ao sair do card
     para o espaço entre cards, tudo volta ao normal. Delegação de eventos, porque o carrossel tem cópias dos cards. */
  function initCatHover() {
    var track = $('.slideCats');
    if (!track) return;
    var clear = function () { $$('.catItem.hovered', track).forEach(function (c) { c.classList.remove('hovered'); }); };
    track.addEventListener('mouseover', function (e) {
      var item = e.target.closest && e.target.closest('.catItem');
      if (!item || !track.contains(item)) return;
      $$('.catItem', track).forEach(function (c) { c.classList.toggle('hovered', c !== item); });
    });
    track.addEventListener('mouseout', function (e) {
      var from = e.target.closest && e.target.closest('.catItem');
      var to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.catItem');
      if (from && from !== to) clear();
    });
    track.addEventListener('mouseleave', clear);
  }

  /* ------------------------------------------------------------------ */
  function init() {
    initReveal();
    updateHeader();
    initCarousels();
    initCatHover();
    initWorld();
    initNewsletter();
    initTracking();
    initAnalytics();
    $$('form.formBuild, #newsletter').forEach(armForm);
    var si = $('#searchInput');
    if (si) {
      si.addEventListener('input', onSearchInput);
      si.form.addEventListener('submit', function (ev) { ev.preventDefault(); submitSearch(si.value); });
      $('#searchView').addEventListener('click', function (ev) {
        if (!ev.target.closest('[data-search-again]')) return;
        showSearchStart(); setSearchParam(''); si.value = ''; runSuggest(''); si.focus();
      });
      // ?pesquisa=… abre a pesquisa com os resultados (útil para ligações e para a caixa de pesquisa do Google)
      var q = new URLSearchParams(location.search).get('pesquisa');
      if (q) { si.value = q; openSearch(); submitSearch(q); }
    }
    initVideos();
  }
  /* Passo 11: vídeos dos banners. O 1.º toca logo; os outros só descarregam quando chegam perto do ecrã.
     Com "poupança de dados" (Save-Data) nenhum vídeo é descarregado: fica o fundo do banner. */
  function initVideos() {
    var save = navigator.connection && navigator.connection.saveData;
    var vids = $$('video[data-banner-video]');
    if (save) {
      vids.forEach(function (v) { v.removeAttribute('autoplay'); v.pause && v.pause(); $$('source', v).forEach(function (s) { s.removeAttribute('src'); }); v.load && v.load(); });
      return;
    }
    function start(v) {
      var changed = false;
      $$('source[data-src]', v).forEach(function (s) { s.setAttribute('src', s.getAttribute('data-src')); s.removeAttribute('data-src'); changed = true; });
      v.removeAttribute('data-lazy-video');
      if (changed) v.load();
      var p = v.play && v.play(); if (p && p.catch) p.catch(function () {});
    }
    var lazy = vids.filter(function (v) { return v.hasAttribute('data-lazy-video'); });
    vids.filter(function (v) { return !v.hasAttribute('data-lazy-video'); }).forEach(start);
    $$('video:not([data-banner-video])').forEach(function (v) { var p = v.play && v.play(); if (p && p.catch) p.catch(function () {}); });
    if (!lazy.length) return;
    if (!('IntersectionObserver' in window)) { lazy.forEach(start); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); start(en.target); } });
    }, { threshold: 0.15 }); // só quando ~15% do banner já está à vista (os banners estão colados)
    lazy.forEach(function (v) { io.observe(v); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
