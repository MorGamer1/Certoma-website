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

  initForms();
  initCarousels();
  initProductNav();
})();
