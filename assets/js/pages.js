/* Certoma – comportamentos das páginas interiores (Contactos, Sobre Nós, …).
 * Sem dependências. Os formulários só validam: NÃO enviam nada a lado nenhum. */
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
        if (out) {
          out.className = 'alert ' + (ok ? 'alert-success' : 'alert-danger');
          out.textContent = ok ? 'Recriação: o pedido não foi enviado a lado nenhum.' : 'Preencha os campos obrigatórios.';
          out.style.display = 'block';
          setTimeout(function () { out.style.display = 'none'; }, 3000);
        }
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

  initForms();
  initCategoryFilter();
  initProductPickers();
  initCarousels();
  initProductNav();
})();
