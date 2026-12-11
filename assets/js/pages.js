/* Certoma – comportamentos das páginas interiores (Contactos, Sobre Nós, …).
 * Sem dependências. Os formulários validam e enviam para o CMS (Pedidos) através de home.js (CertomaForms). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------------
   * Formulários (.formBuild[data-form]): campos com data-required, email válido
   * ------------------------------------------------------------------ */
  function initForms() {
    $$('form.formBuild[data-form]').forEach(function (f) {
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        $$('label.error', f).forEach(function (l) { l.remove(); });
        var ok = true;
        $$('[data-required]', f).forEach(function (c) {
          var box = c.closest('.formBuild-input');
          var bad = c.type === 'checkbox' ? !c.checked : !String(c.value).trim();
          if (!bad && c.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.value.trim())) bad = 'Email Inválido!';
          if (bad && box) {
            var l = document.createElement('label'); l.className = 'error'; l.textContent = bad === true ? 'Campo Vazio!' : bad;
            box.appendChild(l); ok = false;
          }
        });
        var out = $('.alert', f);
        var F = window.CertomaForms;
        if (!ok) { if (F) F.show(out, false, 'Preencha os campos obrigatórios.'); return; }
        // tipo do pedido: data-form (quote, contact, catalog, application); produto escolhido, para a medição
        var label = $('.ppInput', f);
        if (label && label.value) { var h = document.createElement('input'); h.type = 'hidden'; h.name = '_productLabel'; h.value = label.value; f.appendChild(h); }
        if (F) F.send(f, f.getAttribute('data-form'), out);
      });
    });
  }

  /* ------------------------------------------------------------------
   * Sobre Nós: painéis da história (#history-N)
   * ------------------------------------------------------------------ */
  window.openHistory = function (n) {
    $$('.historiaFull.active').forEach(function (p) { p.classList.remove('active'); });
    var p = document.getElementById('history-' + n);
    if (!p) return;
    p.classList.add('active');
    var area = $('.historiaArea', p); if (area) { area.scrollLeft = 0; area.scrollTop = 0; }
    document.body.classList.add('noScroll');
  };
  window.closeHistory = function () {
    $$('.historiaFull.active').forEach(function (p) { p.classList.remove('active'); });
    document.body.classList.remove('noScroll');
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') window.closeHistory(); });

  /* ------------------------------------------------------------------
   * Carrosséis (mesmos parâmetros do Slick no original)
   * ------------------------------------------------------------------ */
  function initCarousels() {
    var C = window.CertomaCarousel; if (!C) return;
    var brands = $('.slideBrands');
    if (brands) new C(brands, {
      show: 6, infinite: true, autoplay: true, autoplaySpeed: 2000, speed: 500, pauseOnHover: false,
      responsive: [{ breakpoint: 768, settings: { show: 3 } }, { breakpoint: 500, settings: { show: 2 } }]
    });
    // Aluguer Operacional: "Vantagens" (2,3 slides em ecrã largo, setas e contador no telemóvel)
    var vant = $('.slideVantagensAluguer');
    if (vant) {
      var count = $('.vantagensCount'), l = $('.leftVantages'), r = $('.rightVantages');
      var slider = new C(vant, {
        show: 2.3, infinite: false, speed: 500, pauseOnHover: false,
        responsive: [{ breakpoint: 800, settings: { show: 2, arrows: true } }, { breakpoint: 500, settings: { show: 1, arrows: true } }],
        onChange: function (c) {
          if (count) count.textContent = c.cur + 1;
          if (l) l.classList.toggle('slick-disabled', c.cur <= 0);
          if (r) r.classList.toggle('slick-disabled', c.cur >= c.max);
        }
      });
      if (l) l.addEventListener('click', function () { slider.prev(); });
      if (r) r.addEventListener('click', function () { slider.next(); });
    }
  }

  /* ------------------------------------------------------------------
   * Navegação de produto (#productNav): fixa-se no topo quando o scroll chega à sua posição.
   * No original fica por baixo do cabeçalho (z-index 50 < 99) e não marca o item ativo ao rolar.
   * ------------------------------------------------------------------ */
  function initProductNav() {
    var nav = $('#productNav'); if (!nav) return;
    var fix = $('.productNavFix', nav), fake = $('.productNavFake', nav);
    function onScroll() {
      if (!nav.offsetParent) return;
      var top = nav.getBoundingClientRect().top + window.pageYOffset;
      if (window.pageYOffset >= top) { fake.style.height = fix.offsetHeight + 'px'; fix.style.position = 'fixed'; }
      else { fake.style.height = '0px'; fix.style.position = 'relative'; }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }

  /* ------------------------------------------------------------------
   * "Produto de interesse" (.productPicker): escreve-se para pesquisar ou abre-se a lista por categorias.
   * Combobox com aria-activedescendant. Guarda a escolha no <input type="hidden"> e o texto livre no campo visível.
   * Teclado: setas ↓↑ percorrem, → ← abrem/fecham grupos, Enter escolhe, Esc fecha (e, fechado, limpa).
   * ------------------------------------------------------------------ */
  function plain(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  function initProductPickers() {
    $$('[data-picker]').forEach(function (root) {
      var input = $('.ppInput', root), hidden = $('input[type=hidden]', root), panel = $('.ppPanel', root);
      var tree = $('.ppTree', panel), results = $('.ppResults', panel), status = $('.ppStatus', root);
      var clearBtn = $('.ppClear', root), toggleBtn = $('.ppToggle', root), pathEl = $('.ppPath', root);
      var options = $$('.ppOption', tree).map(function (el) {
        return { el: el, value: el.dataset.value, label: el.dataset.label, path: el.dataset.path, search: el.dataset.search, kind: el.dataset.kind, sub: ($('.ppSub', el) || {}).textContent || '' };
      });
      var open = false, active = null, searching = false, chosen = null, seq = 0;

      function rows() {
        if (searching) return $$('.ppOption', results);
        return $$('[role=treeitem]', tree).filter(function (el) { return !el.closest('[hidden]'); });
      }
      function setActive(el) {
        if (active) active.classList.remove('ppActive');
        active = el;
        if (el) { el.classList.add('ppActive'); input.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); }
        else input.removeAttribute('aria-activedescendant');
      }
      function say(t) { status.textContent = t; }

      function showTree() {
        searching = false; panel.setAttribute('role', 'tree');
        tree.hidden = false; results.hidden = true;
        if (chosen) {  // abre o caminho até ao item escolhido
          var el = $('[aria-selected=true]', tree);
          if (el) { var g = el.parentElement.closest('ul[role=group]'); while (g) { g.hidden = false; var h = g.previousElementSibling; if (h) h.setAttribute('aria-expanded', 'true'); g = g.parentElement.closest('ul[role=group]'); } setActive(el); }
        }
      }
      function mark(text, tokens) {
        var frag = document.createDocumentFragment(), norm = plain(text);
        if (norm.length !== text.length) { frag.appendChild(document.createTextNode(text)); return frag; }
        var flags = new Array(text.length + 1).join('0').split('');
        tokens.forEach(function (t) { for (var i = norm.indexOf(t); i !== -1; i = norm.indexOf(t, i + 1)) for (var k = i; k < i + t.length; k++) flags[k] = '1'; });
        var i = 0;
        while (i < text.length) {
          var j = i; while (j < text.length && flags[j] === flags[i]) j++;
          if (flags[i] === '1') { var m = document.createElement('mark'); m.textContent = text.slice(i, j); frag.appendChild(m); }
          else frag.appendChild(document.createTextNode(text.slice(i, j)));
          i = j;
        }
        return frag;
      }
      function showResults(q) {
        var tokens = plain(q).split(/\s+/).filter(Boolean);
        var hits = [];
        options.forEach(function (o, idx) {
          if (!tokens.every(function (t) { return o.search.indexOf(t) !== -1; })) return;
          var lab = plain(o.label), score = 3;
          if (lab.indexOf(tokens[0]) === 0) score = 0;
          else if (tokens.every(function (t) { return (' ' + lab).indexOf(' ' + t) !== -1; })) score = 1;
          else if (tokens.every(function (t) { return lab.indexOf(t) !== -1; })) score = 2;
          hits.push({ o: o, score: score, idx: idx });
        });
        hits.sort(function (a, b) { return a.score - b.score || a.idx - b.idx; });
        searching = true; panel.setAttribute('role', 'listbox');
        tree.hidden = true; results.hidden = false; results.textContent = ''; setActive(null);
        if (!hits.length) {
          var none = document.createElement('div'); none.className = 'ppNone';
          none.textContent = 'Sem resultados para «' + q.trim() + '». Pode enviar na mesma: o texto fica registado como escreveu.';
          results.appendChild(none); say('Sem resultados'); return;
        }
        hits.slice(0, 40).forEach(function (h, n) {
          var o = h.o, r = document.createElement('div');
          r.className = 'ppRow ppOption ppResult'; r.setAttribute('role', 'option'); r.id = input.id + '-r' + (++seq);
          r.setAttribute('aria-selected', String(chosen && chosen.value === o.value)); r.dataset.idx = String(options.indexOf(o));
          var main = document.createElement('span'); main.className = 'ppLabel'; main.appendChild(mark(o.label, tokens)); r.appendChild(main);
          if (o.sub) { var sub = document.createElement('span'); sub.className = 'ppSub'; sub.textContent = o.sub; r.appendChild(sub); }
          if (o.kind === 'category') { var tag = document.createElement('span'); tag.className = 'ppTag'; tag.textContent = 'categoria'; r.appendChild(tag); }
          var p = document.createElement('span'); p.className = 'ppCrumb'; p.textContent = o.path; r.appendChild(p);
          results.appendChild(r);
        });
        say(hits.length + (hits.length === 1 ? ' resultado' : ' resultados'));
        fit();
      }
      function render() {
        var q = input.value.trim();
        if (!q || (chosen && input.value === chosen.label)) showTree(); else showResults(q);
      }
      function openPanel() {
        if (open) return;
        open = true; panel.hidden = false; root.classList.add('ppOpen'); input.setAttribute('aria-expanded', 'true');
        render(); fit();
      }
      // se a lista passar do fundo do ecrã, rola a página o suficiente (sem tirar o campo de vista)
      function fit() {
        var r = panel.getBoundingClientRect();
        if (r.bottom > window.innerHeight) window.scrollBy(0, Math.min(r.bottom - window.innerHeight + 16, Math.max(0, input.getBoundingClientRect().top - 130)));
      }
      function closePanel() {
        if (!open) return;
        open = false; panel.hidden = true; root.classList.remove('ppOpen'); input.setAttribute('aria-expanded', 'false'); setActive(null);
      }
      function choose(o) {
        chosen = o; input.value = o.label; hidden.value = o.value;
        $$('[aria-selected=true]', tree).forEach(function (x) { x.setAttribute('aria-selected', 'false'); });
        o.el.setAttribute('aria-selected', 'true');
        pathEl.textContent = o.path; pathEl.hidden = false; clearBtn.hidden = false; root.classList.add('ppHasValue');
        $$('label.error', root).forEach(function (l) { l.remove(); });
        say('Escolhido: ' + o.label);
        hidden.dispatchEvent(new Event('change', { bubbles: true }));
        closePanel();
      }
      function reset(keepText) {
        chosen = null; hidden.value = ''; pathEl.hidden = true; pathEl.textContent = ''; clearBtn.hidden = !input.value && !keepText;
        root.classList.remove('ppHasValue');
        $$('[aria-selected=true]', tree).forEach(function (x) { x.setAttribute('aria-selected', 'false'); });
      }
      function toggleRow(el) {
        var g = el.nextElementSibling; if (!g || g.tagName !== 'UL') return;
        var openNow = el.getAttribute('aria-expanded') !== 'true';
        el.setAttribute('aria-expanded', String(openNow)); g.hidden = !openNow;
        if (openNow) fit();
      }
      // se o que está escrito é exatamente um produto/categoria da lista, escolhe-o
      function commit() {
        if (chosen || !input.value.trim()) return;
        var q = plain(input.value.trim()), same = options.filter(function (o) { return plain(o.label) === q; });
        if (same.length === 1) choose(same[0]);
      }
      function activate(el) {
        if (!el) return;
        if (el.hasAttribute('aria-expanded')) { toggleRow(el); return; }
        var o = searching ? options[Number(el.dataset.idx)] : options.filter(function (x) { return x.el === el; })[0];
        if (o) choose(o);
      }

      input.addEventListener('input', function () {
        if (chosen && input.value !== chosen.label) reset(true);
        clearBtn.hidden = !input.value && !chosen;
        openPanel(); render();
      });
      input.addEventListener('click', openPanel);
      input.addEventListener('keydown', function (ev) {
        var k = ev.key, list;
        if (k === 'ArrowDown' || k === 'ArrowUp') {
          ev.preventDefault();
          if (!open) { openPanel(); if (k === 'ArrowUp') return; }
          list = rows(); if (!list.length) return;
          var i = list.indexOf(active);
          setActive(list[k === 'ArrowDown' ? Math.min(i + 1, list.length - 1) : Math.max(i - 1, 0)]);
        } else if (k === 'ArrowRight' && open && active && active.hasAttribute('aria-expanded')) {
          ev.preventDefault();
          if (active.getAttribute('aria-expanded') !== 'true') toggleRow(active);
          else { list = rows(); var n = list[list.indexOf(active) + 1]; if (n) setActive(n); }
        } else if (k === 'ArrowLeft' && open && active && !searching) {
          if (active.getAttribute('aria-expanded') === 'true') { ev.preventDefault(); toggleRow(active); }
          else { var up = active.parentElement.closest('ul[role=group]'); if (up && up.previousElementSibling) { ev.preventDefault(); setActive(up.previousElementSibling); } }
        } else if (k === 'Enter' && open) {
          ev.preventDefault();
          if (active) activate(active);
          else if (searching && $$('.ppOption', results).length === 1) activate($('.ppOption', results));
          else closePanel();
        } else if (k === 'Escape') {
          if (open) { ev.preventDefault(); closePanel(); }
          else if (input.value || chosen) { ev.preventDefault(); input.value = ''; reset(); }
        } else if (k === 'Tab') { commit(); closePanel(); }
      });
      // o painel não tira o foco ao campo (senão o clique fecharia a lista antes de escolher)
      panel.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
      panel.addEventListener('click', function (ev) { var r = ev.target.closest('.ppRow'); if (r) { activate(r); setActive(r); } });
      toggleBtn.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
      toggleBtn.addEventListener('click', function () { if (open) closePanel(); else { searching = false; openPanel(); } });
      clearBtn.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
      clearBtn.addEventListener('click', function () { input.value = ''; reset(); closePanel(); input.focus(); say('Escolha limpa'); });
      root.addEventListener('focusout', function (ev) { if (!root.contains(ev.relatedTarget)) { commit(); closePanel(); } });
      document.addEventListener('mousedown', function (ev) { if (open && !root.contains(ev.target)) { commit(); closePanel(); } });
      var form = root.closest('form'); if (form) form.addEventListener('submit', commit, true);
      // vindo de uma ficha de produto ou de um endereço antigo (/pedir-orcamento?produto=ravo-r5e): já escolhido.
      // O valor de cada opção termina no slug do produto (ex. ".../produtos/1/ravo-r5e" ou "1/ravo-r5e").
      var want = (new URLSearchParams(location.search).get('produto') || '').trim().toLowerCase();
      if (want) {
        var hit = options.filter(function (o) { return o.kind === 'product' && (o.value || '').replace(/[?#].*$/, '').split('/').pop().toLowerCase() === want; })[0];
        if (hit) choose(hit);
      }
    });
  }

  /* ------------------------------------------------------------------
   * Páginas de categoria: filtro da grelha (capacidade, condutor, tipo…); sem JavaScript vê-se tudo
   * ------------------------------------------------------------------ */
  function initCategoryFilter() {
    document.addEventListener('change', function (ev) {
      var r = ev.target;
      if (!r.matches || !r.matches('[data-action="category-filter"]')) return;
      $$('.categoryGrid [data-filter]').forEach(function (c) { c.hidden = !(r.value === '' || c.dataset.filter === r.value); });
      $$('.categoryGrid').forEach(function (g) { // esconde o título de um grupo que ficou vazio
        var head = g.previousElementSibling;
        if (head && head.classList.contains('sectionHead')) head.hidden = !$$('[data-filter]:not([hidden])', g).length;
      });
    });
  }


  /* ------------------------------------------------------------------
   * Página de produto (product-page.mjs): contagem dos números, carrosséis (mesmos parâmetros do Slick no
   * original), galeria em ecrã inteiro, interior/exterior e os painéis de telemóvel montados a partir da página.
   * ------------------------------------------------------------------ */
  function initProductPage() {
    // também nas notícias: o carrossel "Outras notícias" usa as mesmas setas/contador (o resto só existe nos produtos)
    if (document.body.getAttribute('data-page') !== 'produto' && !$('.slideNews')) return;
    var C = window.CertomaCarousel;
    var icon = function (n) { return '<i class="fa"><svg aria-hidden="true"><use href="#i-' + n + '"/></svg></i>'; };
    function lockScroll(on) { document.body.classList.toggle('noScroll', !!on); }

    // números das características: o HTML já traz o valor final (para o Google); aqui contam de 0 até lá ao aparecer
    var nums = $$('.animateNum');
    if (nums.length && 'IntersectionObserver' in window) {
      nums.forEach(function (n) { n.setAttribute('data-counter-target', n.textContent.trim()); n.textContent = '0'; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          // à vista, ou já passou para cima (scroll rápido): conta
          if (!en.isIntersecting && en.boundingClientRect.top > 0) return;
          io.unobserve(en.target);
          var el = en.target, to = parseFloat(el.getAttribute('data-counter-target')) || 0, t0 = performance.now();
          (function step(t) {
            var k = Math.min(1, (t - t0) / 2000);
            el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
            if (k < 1) requestAnimationFrame(step);
          })(t0);
        });
      }, { threshold: 0.3 });
      nums.forEach(function (n) { io.observe(n); });
    }

    // setas com contador e estado "desativado" (como os arrows do Slick)
    function wire(slider, left, right, count) {
      var l = $(left), r = $(right), c = $(count);
      if (l) l.addEventListener('click', function () { slider.prev(); });
      if (r) r.addEventListener('click', function () { slider.next(); });
      return function (s) {
        if (c) c.textContent = (((s.cur % s.N) + s.N) % s.N) + 1;
        if (!s.o.infinite) {
          if (l) l.classList.toggle('slick-disabled', s.cur <= 0);
          if (r) r.classList.toggle('slick-disabled', s.cur >= s.max);
        }
      };
    }
    function make(el, opts, left, right, count) {
      var hook = null;
      opts.onChange = function (s) { if (opts._current) opts._current(s); if (hook) hook(s); };
      var slider = new C(el, opts);
      hook = wire(slider, left, right, count);
      hook(slider);
      return slider;
    }

    // imagens do produto: centrado, 24% de margem de cada lado, a imagem do meio em destaque
    var sp = $('.slideProduct');
    if (sp && C) make(sp, {
      show: 1, center: true, centerPadding: '24%', infinite: true, autoplay: true, autoplaySpeed: 2000, speed: 300, pauseOnHover: false,
      responsive: [{ breakpoint: 500, settings: { show: 1, centerPadding: 0, arrows: true } }, { breakpoint: 768, settings: { show: 2, centerPadding: 0, arrows: true } }],
      _current: function (s) {
        var kids = s.track.children, at = s.cur + (s.before || 0);
        for (var i = 0; i < kids.length; i++) kids[i].classList.toggle('slick-current', i === at);
      }
    }, '.leftProduct', '.rightProduct', '.productCount');

    // "Outras notícias" (passo 8): 3 / 2 / 1 por ecrã, sem loop; setas e contador no telemóvel
    var nw = $('.slideNews');
    if (nw && C) make(nw, {
      show: 3, infinite: false, speed: 300, responsive: [{ breakpoint: 768, settings: { show: 1 } }, { breakpoint: 1000, settings: { show: 2 } }]
    }, '.leftNews', '.rightNews', '.newsCount');

    // relacionados: 4 / 2 / 1 por ecrã, sem loop
    var rel = $('.slideRelated');
    if (rel && C) make(rel, {
      show: 4, infinite: false, speed: 300, responsive: [{ breakpoint: 500, settings: { show: 1 } }, { breakpoint: 800, settings: { show: 2 } }]
    }, '.arrowsRelated .arrowLeft', '.arrowsRelated .arrowRight', '.relatedCount');

    // galeria no telemóvel: uma imagem, autoplay, sem loop
    var gp = $('.slideGalProduct');
    if (gp && C) make(gp, { show: 1, infinite: false, autoplay: true, autoplaySpeed: 2000, speed: 300, pauseOnHover: false }, '.leftGalProd', '.rightGalProd', '.galProdCount');

    // galeria em ecrã inteiro: montada a partir das imagens da página (não repete o HTML), só quando se abre
    // (passo 11: montada à entrada, as cópias das imagens eram descarregadas mesmo sem ninguém abrir a galeria)
    var modal = $('.modalGallery'), big = null, built = false;
    function buildGallery() {
      if (built || !modal || !C) return;
      built = true;
      var srcs = $$('.slideGalProduct img').map(function (i) { return { src: i.getAttribute('src'), alt: ($('#galeria [data-gallery="' + $$('.slideGalProduct img').indexOf(i) + '"] img') || {}).alt || '' }; });
      modal.innerHTML = '<div class="closeBtn" data-action="close-gallery" role="button" aria-label="Fechar">' + icon('times') + '</div>' +
        '<div class="galleryContent"><div class="slideGallery">' + srcs.map(function (x) { return '<div><img src="' + x.src + '" alt="' + (x.alt || '').replace(/"/g, '&quot;') + '" loading="lazy"></div>'; }).join('') + '</div>' +
        '<div class="galleryLeft" role="button" aria-label="Anterior">' + icon('chevron-left') + '</div><div class="galleryRight" role="button" aria-label="Seguinte">' + icon('chevron-right') + '</div>' +
        '<div class="gallerySlidePosition"><span class="posCurrent">1</span>/' + srcs.length + '</div></div>';
    }
    function openGallery(i) {
      if (!modal) return;
      buildGallery();
      modal.classList.add('active'); lockScroll(true);
      if (!big) big = make($('.slideGallery', modal), { show: 1, infinite: false, speed: 300 }, '.galleryLeft', '.galleryRight', '.posCurrent');
      else big.layout();
      big.go(i, false);
    }
    function closeGallery() { if (modal) modal.classList.remove('active'); lockScroll(false); }

    // interior e exterior no telemóvel: painel com os mesmos títulos e textos dos pontos
    function mobilePanel(sel, items, closeAction) {
      var panel = $(sel); if (!panel) return;
      panel.innerHTML = '<div class="closeBlueBtn" data-action="' + closeAction + '" role="button" aria-label="Fechar">' + icon('times') + '</div>' +
        items.map(function (it, i) {
          return '<div class="mobileItem"><div class="numberIconMobile">' + ('0' + (i + 1)).slice(-2) + '</div>' +
            '<div class="t25 poppins light text-center text-uppercase my-2">' + it.title + '</div><div class="t18 customList">' + it.html + '</div></div>';
        }).join('');
    }
    // montados só quando se abrem (passo 11: copiam as imagens dos pontos, que assim não se descarregam à entrada)
    var panelsBuilt = {};
    function buildPanel(which) {
      if (panelsBuilt[which]) return;
      panelsBuilt[which] = true;
      if (which === 'interior') mobilePanel('.mobileInterior', $$('#interior .pointsInterior .contentItem').map(function (c) {
        return { title: ($('h3', c) || {}).innerHTML || '', html: ($('.t18', c) || {}).innerHTML || '' };
      }), 'close-mobile-interior');
      else mobilePanel('.mobileExterior', $$('#exterior .exteriorArea').map(function (a) {
        var h = $('h3', a), t = h ? h.cloneNode(true) : null; if (t) { var dot = $('.blueDot', t); if (dot) dot.remove(); }
        return { title: t ? t.innerHTML : '', html: ($('.t18', a) || {}).innerHTML || '' };
      }), 'close-mobile-exterior');
    }

    // exterior no computador: um ponto abre o seu painel à esquerda da imagem
    function closeExterior() {
      $$('.pointsExterior').forEach(function (p) { p.classList.remove('active'); });
      $$('.exteriorArea').forEach(function (a) { a.style.display = 'none'; });
      lockScroll(false);
    }
    function openExterior(pt) {
      var was = pt.classList.contains('active');
      closeExterior();
      if (was) return;
      pt.classList.add('active');
      var area = document.getElementById('exterior-' + pt.getAttribute('data-id'));
      if (area) area.style.display = 'flex';
      var mark = document.getElementById('positionScrollExterior');
      if (mark) window.scrollTo(0, mark.getBoundingClientRect().top + window.pageYOffset - 72);
      lockScroll(true);
    }

    document.addEventListener('click', function (ev) {
      var g = ev.target.closest('[data-gallery]');
      if (g && !ev.target.closest('.modalGallery')) {
        if (g.closest('.slideGalProduct') && g.closest('.slick-list.dragging')) return;
        ev.preventDefault(); openGallery(parseInt(g.getAttribute('data-gallery'), 10) || 0); return;
      }
      var a = ev.target.closest('[data-action]'); if (!a) return;
      var act = a.getAttribute('data-action');
      if (act === 'close-gallery') closeGallery();
      else if (act === 'open-exterior') openExterior(a);
      else if (act === 'close-exterior') closeExterior();
      else if (act === 'open-mobile-interior' || act === 'open-mobile-exterior') {
        ev.preventDefault();
        buildPanel(act === 'open-mobile-interior' ? 'interior' : 'exterior');
        var pn = $(act === 'open-mobile-interior' ? '.mobileInterior' : '.mobileExterior');
        if (pn) { pn.classList.add('active'); lockScroll(true); }
      } else if (act === 'close-mobile-interior' || act === 'close-mobile-exterior') {
        var pc = $(act === 'close-mobile-interior' ? '.mobileInterior' : '.mobileExterior');
        if (pc) pc.classList.remove('active'); lockScroll(false);
      } else return;
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      closeGallery(); closeExterior();
      $$('.mobileInterior.active,.mobileExterior.active').forEach(function (p) { p.classList.remove('active'); }); lockScroll(false);
    });
  }

  initForms();
  initCategoryFilter();
  initProductPickers();
  initCarousels();
  initProductNav();
  initProductPage();
})();
