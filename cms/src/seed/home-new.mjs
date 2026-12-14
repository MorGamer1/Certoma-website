/**
 * Página "INICIO-NEW" (proposta de nova página inicial, 2026-12-14): os blocos de código e a página que os usa.
 *
 * Um só ficheiro serve duas coisas:
 *   - o CMS: scripts/import-home-new.ts cria estes blocos em Conteúdo › Blocos de código e a página "inicio-new"
 *     (corre no arranque do Docker quando este ficheiro muda; ver docker/cms-entrypoint.sh);
 *   - o site sem CMS: `node build.mjs --slug inicio-new` desenha a página com estes dados.
 *
 * Depois de criados, os blocos e a página editam-se no CMS. Se o André mudar um bloco no CMS, uma nova versão deste
 * ficheiro já não o substitui (o script compara com o que escreveu da última vez).
 *
 * Imagens e vídeos: os do site atual (www.certoma.pt/storage/...), como "enchimento" até haver fotografias novas.
 * Textos entre [ ] estão por preencher.
 */

const FILES = 'https://www.certoma.pt/storage/files/original/'

// ------------------------------------------------------------------ partes comuns
/** Cabeçalho de secção: texto pequeno = título com significado (H1/H2, para o Google); texto grande = frase criativa (<p>). */
const HEAD_HTML = `<div class="hn-head">
  {{#eyebrow}}<{{nivel}} class="hn-eyebrow">{{eyebrow}}</{{nivel}}>{{/eyebrow}}
  {{#titulo}}<p class="hn-display">{{titulo}}</p>{{/titulo}}
  {{#texto}}<p class="hn-intro">{{{texto_html}}}</p>{{/texto}}
</div>`

const HEAD_CSS = `.hn-wrap {
  width: min(83.333vw, 1600px);
  margin: 0 auto;
}
.hn-head {
  text-align: center;
  margin: 0 auto 48px;
  max-width: 900px;
}
.hn-eyebrow {
  font-family: poppins, sans-serif;
  font-size: 13px;
  font-weight: 400;
  line-height: 1.4;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: #1a1a1a;
  margin: 0 0 14px;
}
.hn-display {
  font-family: poppins, sans-serif;
  font-size: clamp(28px, 3.1vw, 50px);
  font-weight: 300;
  line-height: 1.15;
  text-transform: uppercase;
  text-wrap: balance;
  margin: 0;
}
.hn-intro {
  font-size: 18px;
  line-height: 1.6;
  max-width: 62ch;
  margin: 24px auto 0;
  color: #333;
}
@media (max-width: 767px) {
  .hn-wrap { width: calc(100% - 32px); }
  .hn-head { margin-bottom: 32px; }
  .hn-intro { font-size: 16px; }
}`

const HEAD_FIELDS = (eyebrow, titulo, texto = '', nivel = 'h2') => [
  { name: 'nivel', label: 'Nível do texto pequeno', type: 'select', options: ['h2', 'h1'], default: nivel,
    help: 'h1 só num bloco por página (o título principal que o Google lê). Nos outros, h2.' },
  { name: 'eyebrow', label: 'Texto pequeno (título para o Google)', type: 'text', default: eyebrow,
    help: 'Descreve a secção com palavras que as pessoas pesquisam.' },
  { name: 'titulo', label: 'Texto grande (frase criativa)', type: 'text', default: titulo },
  { name: 'texto', label: 'Parágrafo (opcional)', type: 'textarea', default: texto },
]

const json = (x) => JSON.stringify(x, null, 2)

/**
 * Movimento ao estilo da Porsche (valores do Porsche Design System, tokens de motion):
 * durações 0.25s (hover rápido), 0.4s (cartões, carrosséis), 0.6s (movimento longo e controlado);
 * curvas: ease-in-out para mudanças de estado, "in" para o que aparece (entra depressa e abranda),
 * "out" para o que sai (mais rápido do que a entrada).
 */
const MOTION = `--ease: cubic-bezier(.25, .1, .25, 1);
--ease-in: cubic-bezier(0, 0, .2, 1);
--ease-out: cubic-bezier(.4, 0, .5, 1);
--dur-sm: .25s;
--dur-md: .4s;
--dur-lg: .6s;
`

/** Seta fina (SVG) usada nos botões e ligações. */
const ARROW = '<svg class="hn-arrow" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>'

// ------------------------------------------------------------------ 1. hero com vídeo e dois botões
const hero = {
  name: 'Início novo · Hero com vídeo',
  slug: 'hn-hero-video',
  description: 'Vídeo em ecrã inteiro com texto pequeno, título (com uma parte a negrito) e dois botões. O título NÃO é um H1.',
  html: `<section>
  <div class="position-relative">
    <div class="videoBanner">
      <video width="100%" height="100vh" autoplay loop muted playsinline preload="auto" data-banner-video{{#poster}} poster="{{poster}}"{{/poster}}>
        <source data-src="{{video}}" type="video/mp4">
      </video>
    </div>
    <div class="container-fluid videoBannerContent">
      <div class="row justify-content-center"><div class="col-12 col-xxl-10">
        {{#eyebrow}}<p class="hn-hero-eyebrow">{{eyebrow}}</p>{{/eyebrow}}
        <p class="hn-hero-title">{{titulo}}{{#destaque}}<br><strong>{{destaque}}</strong>{{/destaque}}</p>
        <div class="hn-hero-actions">
          {{#botao1}}<a class="btnBlue" href="{{link1}}">{{botao1}}</a>{{/botao1}}
          {{#botao2}}<a class="hn-hero-link" href="{{link2}}"><span>{{botao2}}</span>${ARROW}</a>{{/botao2}}
        </div>
      </div></div>
    </div>
  </div>
</section>`,
  css: `${MOTION}
.videoBanner::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(0deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 45%);
  pointer-events: none;
}
.videoBanner { position: relative; }
.hn-hero-eyebrow {
  color: #fff;
  font-weight: 700;
  font-size: 13px;
  letter-spacing: .06em;
  text-transform: uppercase;
  margin: 0 0 12px;
}
.hn-hero-title {
  color: #fff;
  font-family: poppins, sans-serif;
  font-size: clamp(32px, 3.6vw, 52px);
  font-weight: 100;
  line-height: 1.1;
  text-transform: uppercase;
  margin: 0;
}
.hn-hero-title strong { font-weight: 900; }
.hn-hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 32px;
  margin-top: 28px;
}
/* ligação: sublinhado que se recolhe para a direita e volta da esquerda, seta que avança */
.hn-hero-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #fff;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: .04em;
}
.hn-hero-link > span {
  background: linear-gradient(currentColor, currentColor) 0 100% / 100% 1px no-repeat;
  padding-bottom: 6px;
  transition: background-size var(--dur-md) var(--ease);
}
.hn-hero-link:hover { color: #fff; }
.hn-hero-link:hover > span { background-position: 100% 100%; background-size: 0 1px; transition-duration: var(--dur-sm); }
.hn-hero-link .hn-arrow { transition: transform var(--dur-sm) var(--ease); }
.hn-hero-link:hover .hn-arrow { transform: translateX(4px); }
.hn-hero-link:focus-visible { outline: 2px solid #fff; outline-offset: 6px; }
/* botão azul: só cor, rápido */
.btnBlue { transition: background-color var(--dur-sm) var(--ease), border-color var(--dur-sm) var(--ease); }
@media (prefers-reduced-motion: reduce) {
  .hn-hero-link > span, .hn-arrow { transition: none; }
}`,
  js: '',
  fields: json([
    { name: 'video', label: 'Vídeo (MP4)', type: 'image', help: 'Endereço do vídeo ou ficheiro enviado.' },
    { name: 'poster', label: 'Imagem enquanto o vídeo carrega', type: 'image' },
    { name: 'eyebrow', label: 'Texto pequeno', type: 'text', default: 'Inteligência artificial integrada' },
    { name: 'titulo', label: 'Título', type: 'text', default: 'Lavadora autónoma' },
    { name: 'destaque', label: 'Título: parte a negrito', type: 'text', default: 'Riley Robot' },
    { name: 'botao1', label: 'Botão azul: texto', type: 'text', default: 'Pedir orçamento' },
    { name: 'link1', label: 'Botão azul: ligação', type: 'link' },
    { name: 'botao2', label: 'Ligação sublinhada: texto', type: 'text', default: 'Conhecer o Riley Robot', help: 'Diz o destino ("Conhecer o …"), não "Saiba mais".' },
    { name: 'link2', label: 'Ligação sublinhada: endereço', type: 'link' },
  ]),
}

// ------------------------------------------------------------------ 2. grelha de imagens com hover
const grid = {
  name: 'Início novo · Grelha com hover',
  slug: 'hn-grelha-hover',
  description: 'Cabeçalho (texto pequeno + texto grande) e cartões com imagem, 2 ou 3 por linha. Ao passar o rato o cartão alarga, a imagem escurece e aparecem o texto e o botão. Serve para setores, serviços ou municípios.',
  html: `<section class="hn-section">
  <div class="hn-wrap">
    ${HEAD_HTML}
    <div class="hn-grid" role="list" data-per-row="{{por_linha}}" style="--cols: {{por_linha}}">
      {{#cartoes}}
      <div class="hn-item" role="listitem">
        <a class="hn-card" href="{{link}}">
          <img src="{{imagem}}" alt="{{alt}}">
          <span class="hn-card-body">
            <h3 class="hn-card-title">{{titulo}}</h3>
            <span class="hn-card-more"><span class="hn-card-more-inner">
              {{#texto}}<span class="hn-card-text">{{texto}}</span>{{/texto}}
              {{#botao}}<span class="hn-card-btn">{{botao}}${ARROW}</span>{{/botao}}
            </span></span>
          </span>
        </a>
      </div>
      {{/cartoes}}
    </div>
  </div>
</section>`,
  css: `padding: 90px 0;
${MOTION}
${HEAD_CSS}
.hn-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(var(--cols, 2), 1fr);
  gap: 16px;
}
/* com JavaScript os cartões ficam em linhas, para o cartão por baixo do rato poder alargar */
.hn-grid.is-rows { display: flex; flex-direction: column; }
.hn-row { display: flex; gap: 16px; }
.hn-row > .hn-item {
  flex: 1 1 0;
  min-width: 0;
  transition: flex-grow var(--dur-lg) var(--ease);
}
.hn-row > .hn-item:hover,
.hn-row > .hn-item:focus-within { flex-grow: 1.35; }

.hn-card {
  position: relative;
  display: block;
  height: clamp(260px, 26vw, 420px);
  overflow: hidden;
  background: #e9e9e9;
  color: #fff;
}
.hn-card:focus-visible { outline: 2px solid rgb(28, 61, 118); outline-offset: 4px; }
/* imagem: aproximação lenta e contínua (movimento longo) */
.hn-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.001);
  transition: transform var(--dur-lg) var(--ease);
}
/* escurecimento: gradiente em baixo sempre; ao passar o rato escurece tudo */
.hn-card::before,
.hn-card::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.hn-card::before { background: linear-gradient(0deg, rgba(0,0,0,.5) 0%, rgba(0,0,0,0) 45%); }
.hn-card::after {
  background: rgba(0,0,0,.45);
  opacity: 0;
  transition: opacity var(--dur-sm) var(--ease-out);
}
.hn-card-body {
  position: absolute;
  left: 32px;
  right: 32px;
  bottom: 28px;
  z-index: 1;
}
.hn-card-title {
  font-family: poppins, sans-serif;
  font-size: 20px;
  font-weight: 300;
  line-height: 1.2;
  text-transform: uppercase;
  color: #fff;
  margin: 0;
}
/* texto e botão: a caixa abre de 0 até à altura certa e empurra o título para cima */
.hn-card-more {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--dur-sm) var(--ease-out);
}
.hn-card-more-inner {
  overflow: hidden;
  min-height: 0;
}
.hn-card-text,
.hn-card-btn {
  opacity: 0;
  transform: translateY(16px);
  transition: opacity var(--dur-sm) var(--ease-out), transform var(--dur-sm) var(--ease-out);
}
.hn-card-text {
  display: block;
  font-size: 15px;
  line-height: 1.45;
  max-width: 42ch;
  padding-top: 10px;
}
.hn-card-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  background: rgb(28, 61, 118);
  font-size: 12px;
  letter-spacing: .04em;
  text-transform: uppercase;
  padding: 9px 22px 9px 26px;
  border-radius: 3px;
}
.hn-arrow { transition: transform var(--dur-sm) var(--ease); }

/* entrada (ao passar o rato): curva "in", a aparecer por camadas */
.hn-card:hover img,
.hn-card:focus-visible img { transform: scale(1.06); }
.hn-card:hover::after,
.hn-card:focus-visible::after { opacity: 1; transition: opacity var(--dur-md) var(--ease-in); }
.hn-card:hover .hn-card-more,
.hn-card:focus-visible .hn-card-more { grid-template-rows: 1fr; transition: grid-template-rows var(--dur-md) var(--ease-in); }
.hn-card:hover .hn-card-text,
.hn-card:hover .hn-card-btn,
.hn-card:focus-visible .hn-card-text,
.hn-card:focus-visible .hn-card-btn {
  opacity: 1;
  transform: none;
  transition: opacity var(--dur-md) var(--ease-in), transform var(--dur-md) var(--ease-in);
}
.hn-card:hover .hn-card-text,
.hn-card:focus-visible .hn-card-text { transition-delay: .08s; }
.hn-card:hover .hn-card-btn,
.hn-card:focus-visible .hn-card-btn { transition-delay: .16s; }
.hn-card:hover .hn-arrow,
.hn-card:focus-visible .hn-arrow { transform: translateX(4px); transition-delay: .3s; }

/* ecrãs tácteis (sem rato): texto e botão sempre à vista */
@media (hover: none) {
  .hn-card::after { opacity: .5; }
  .hn-card-more { grid-template-rows: 1fr; }
  .hn-card-text, .hn-card-btn { opacity: 1; transform: none; }
}
@media (max-width: 767px) {
  padding: 60px 0;
  .hn-grid { grid-template-columns: 1fr; }
  .hn-row { flex-direction: column; }
  .hn-card { height: 300px; }
  .hn-card-body { left: 20px; right: 20px; bottom: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .hn-row > .hn-item, .hn-card img, .hn-card::after, .hn-card-more, .hn-card-text, .hn-card-btn, .hn-arrow { transition: none !important; }
  .hn-card:hover img { transform: none; }
}`,
  js: `// junta os cartões em linhas (2 ou 3), para o cartão por baixo do rato alargar dentro da sua linha
var grid = root.querySelector('.hn-grid');
if (!grid) return;
var per = Math.max(1, parseInt(grid.getAttribute('data-per-row'), 10) || 2);
var items = Array.prototype.slice.call(grid.children);
for (var i = 0; i < items.length; i += per) {
  var row = document.createElement('div');
  row.className = 'hn-row';
  row.setAttribute('role', 'none');
  items.slice(i, i + per).forEach(function (it) { row.appendChild(it); });
  grid.appendChild(row);
}
grid.classList.add('is-rows');`,
  fields: json([
    ...HEAD_FIELDS('Título da secção', 'Frase criativa'),
    { name: 'por_linha', label: 'Cartões por linha', type: 'select', options: ['2', '3'], default: '2' },
    {
      name: 'cartoes', label: 'Cartões', type: 'list',
      fields: [
        { name: 'imagem', label: 'Imagem', type: 'image' },
        { name: 'alt', label: 'Texto alternativo da imagem', type: 'text', help: 'O que se vê na fotografia, ex.: "Varredora a limpar uma rua".' },
        { name: 'titulo', label: 'Título (H3)', type: 'text' },
        { name: 'texto', label: 'Texto (1 linha)', type: 'text' },
        { name: 'botao', label: 'Texto do botão', type: 'text', default: 'Descubra' },
        { name: 'link', label: 'Ligação', type: 'link' },
      ],
    },
  ]),
}

// ------------------------------------------------------------------ 3. marcas em carrossel infinito
const brands = {
  name: 'Início novo · Marcas em carrossel',
  slug: 'hn-marcas-carrossel',
  description: 'Cabeçalho e uma faixa de logótipos que passa sem fim (para ao passar o rato). Com "movimento reduzido" ligado no sistema, a faixa fica parada.',
  html: `<section class="hn-section">
  <div class="hn-wrap">
    ${HEAD_HTML}
  </div>
  <div class="hn-marquee">
    <ul class="hn-track">
      {{#marcas}}<li class="hn-logo">{{#link}}<a href="{{link}}">{{/link}}<img src="{{logo}}" alt="{{nome}}">{{#link}}</a>{{/link}}</li>{{/marcas}}
      {{#marcas}}<li class="hn-logo" aria-hidden="true">{{#link}}<a href="{{link}}" tabindex="-1">{{/link}}<img src="{{logo}}" alt="">{{#link}}</a>{{/link}}</li>{{/marcas}}
    </ul>
  </div>
</section>`,
  css: `padding: 90px 0;
${MOTION}
${HEAD_CSS}
.hn-marquee {
  overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
}
.hn-track {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  width: max-content;
  will-change: transform;
}
.hn-logo {
  flex: 0 0 auto;
  width: 200px;
  height: 120px;
  margin-right: 24px;
  background: #f4f4f4;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hn-logo a { display: contents; }
.hn-logo img {
  max-width: 68%;
  max-height: 52%;
  object-fit: contain;
  mix-blend-mode: multiply;
  filter: grayscale(1);
  opacity: .75;
  transition: filter var(--dur-md) var(--ease), opacity var(--dur-md) var(--ease), transform var(--dur-md) var(--ease);
}
.hn-logo { transition: background-color var(--dur-sm) var(--ease); }
.hn-logo:hover { background: #ececec; }
.hn-logo:hover img { filter: none; opacity: 1; transform: scale(1.04); }
@media (max-width: 767px) {
  padding: 60px 0;
  .hn-logo { width: 140px; height: 90px; margin-right: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .hn-marquee { overflow-x: auto; }
  .hn-logo[aria-hidden="true"] { display: none; }
}`,
  js: `// faixa sem fim: a lista está duas vezes seguidas; anda metade da largura e recomeça sem salto
var track = root.querySelector('.hn-track');
if (!track || !track.animate) return;
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
var anim = null;
var SPEED = 45; // píxeis por segundo
function start() {
  var half = track.scrollWidth / 2;
  if (!half) return;
  var t = anim ? anim.currentTime / anim.effect.getTiming().duration : 0;
  if (anim) anim.cancel();
  anim = track.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + half + 'px)' }],
    { duration: (half / SPEED) * 1000, iterations: Infinity, easing: 'linear' });
  anim.currentTime = (t % 1) * anim.effect.getTiming().duration;
  anim.playbackRate = Math.max(rate, 0.0001);
}
// ao passar o rato a faixa abranda até parar (0.6s) e volta a ganhar velocidade ao sair, sem paragens bruscas
var rate = 1, target = 1, from = 1, t0 = 0, raf = 0;
function ease(x) { return 1 - Math.pow(1 - x, 3); }
function tween(now) {
  var k = Math.min(1, (now - t0) / 600);
  rate = from + (target - from) * ease(k);
  if (anim) anim.playbackRate = Math.max(rate, 0.0001);
  raf = k < 1 ? requestAnimationFrame(tween) : 0;
}
function slowTo(v) {
  from = rate; target = v; t0 = performance.now();
  if (!raf) raf = requestAnimationFrame(tween);
}
root.addEventListener('mouseenter', function () { slowTo(0); });
root.addEventListener('mouseleave', function () { slowTo(1); });
root.addEventListener('focusin', function () { slowTo(0); });
root.addEventListener('focusout', function () { slowTo(1); });
window.addEventListener('load', start);
window.addEventListener('resize', function () { clearTimeout(root._hnT); root._hnT = setTimeout(start, 200); });
start();`,
  fields: json([
    ...HEAD_FIELDS('Marcas de equipamentos que representamos', 'As melhores marcas para os melhores resultados'),
    {
      name: 'marcas', label: 'Marcas', type: 'list',
      fields: [
        { name: 'logo', label: 'Logótipo', type: 'image' },
        { name: 'nome', label: 'Nome da marca (texto alternativo)', type: 'text' },
        { name: 'link', label: 'Ligação (opcional)', type: 'link' },
      ],
    },
  ]),
}

// ------------------------------------------------------------------ 4. equipamentos em destaque
const products = {
  name: 'Início novo · Equipamentos em destaque',
  slug: 'hn-equipamentos-destaque',
  description: 'Cabeçalho e cartões de produto (imagem que muda ao passar o rato, nome, uma linha de texto), 3 por linha.',
  html: `<section class="hn-section">
  <div class="hn-wrap">
    ${HEAD_HTML}
    <ul class="hn-products">
      {{#produtos}}
      <li>
        <a class="hn-product" href="{{link}}">
          <span class="hn-product-img">
            <img src="{{imagem}}" alt="{{nome}}">
            {{#imagem_hover}}<img class="hn-product-hover" src="{{imagem_hover}}" alt="">{{/imagem_hover}}
          </span>
          <span class="hn-product-info">
            <span>
              <h3 class="hn-product-name">{{nome}}</h3>
              {{#texto}}<span class="hn-product-text">{{texto}}</span>{{/texto}}
            </span>
            <span class="hn-product-arrow">${ARROW}</span>
          </span>
        </a>
      </li>
      {{/produtos}}
    </ul>
  </div>
</section>`,
  css: `padding: 90px 0;
${MOTION}
${HEAD_CSS}
.hn-products {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.hn-product {
  display: block;
  height: 100%;
  background: #f4f4f4;
  color: #1a1a1a;
  transition: background-color var(--dur-sm) var(--ease);
}
.hn-product:hover { background: #ececec; color: #1a1a1a; }
.hn-product:focus-visible { outline: 2px solid rgb(28, 61, 118); outline-offset: 4px; }
.hn-product-img { position: relative; display: block; aspect-ratio: 1; overflow: hidden; }
.hn-product-img img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.001);
  transition: opacity var(--dur-md) var(--ease), transform var(--dur-lg) var(--ease);
}
.hn-product-hover { opacity: 0; }
.hn-product:hover .hn-product-hover { opacity: 1; }
.hn-product:hover .hn-product-img img { transform: scale(1.05); }
.hn-product-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 24px 28px;
}
/* nome: linha fina que se desenha da esquerda para a direita */
.hn-product-name {
  display: inline;
  font-family: poppins, sans-serif;
  font-size: 18px;
  font-weight: 600;
  text-transform: uppercase;
  margin: 0;
  background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat;
  padding-bottom: 3px;
  transition: background-size var(--dur-sm) var(--ease-out);
}
.hn-product:hover .hn-product-name { background-size: 100% 1px; transition: background-size var(--dur-md) var(--ease-in); }
.hn-product-text { display: block; font-size: 14px; color: #666; margin-top: 6px; }
.hn-product-arrow { display: flex; color: rgb(28, 61, 118); }
.hn-product-arrow .hn-arrow { width: 22px; height: 22px; transition: transform var(--dur-sm) var(--ease); }
.hn-product:hover .hn-product-arrow .hn-arrow { transform: translateX(6px); }
@media (max-width: 991px) { .hn-products { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 575px) {
  padding: 60px 0;
  .hn-products { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .hn-product, .hn-product-img img, .hn-product-name, .hn-arrow { transition: none; }
  .hn-product:hover .hn-product-img img { transform: none; }
}`,
  js: '',
  fields: json([
    ...HEAD_FIELDS('Equipamentos em destaque', 'Os mais procurados pelos nossos clientes'),
    {
      name: 'produtos', label: 'Produtos', type: 'list',
      fields: [
        { name: 'imagem', label: 'Imagem', type: 'image' },
        { name: 'imagem_hover', label: 'Imagem ao passar o rato (opcional)', type: 'image' },
        { name: 'nome', label: 'Nome (H3)', type: 'text' },
        { name: 'texto', label: 'Texto (1 linha)', type: 'text' },
        { name: 'link', label: 'Ligação', type: 'link' },
      ],
    },
  ]),
}

// ------------------------------------------------------------------ 5. banner com vídeo (sobre nós)
const banner = {
  name: 'Início novo · Banner com vídeo',
  slug: 'hn-banner-video',
  description: 'Faixa larga com vídeo (ou imagem) de fundo escurecido, cabeçalho ao centro e um botão. O vídeo só descarrega quando chega perto do ecrã.',
  html: `<section class="hn-banner">
  {{#video}}<video class="hn-banner-media" loop muted playsinline preload="none" data-banner-video data-lazy-video{{#imagem}} poster="{{imagem}}"{{/imagem}}><source data-src="{{video}}" type="video/mp4"></video>{{/video}}
  {{^video}}{{#imagem}}<img class="hn-banner-media" src="{{imagem}}" alt="">{{/imagem}}{{/video}}
  <div class="hn-banner-content">
    ${HEAD_HTML}
    {{#botao}}<a class="btnBlue hn-banner-btn" href="{{link}}">{{botao}}${ARROW}</a>{{/botao}}
  </div>
</section>`,
  css: `${MOTION}
position: relative;
min-height: max(520px, 80vh);
display: flex;
align-items: center;
justify-content: center;
overflow: hidden;
background: #111;
color: #fff;

.hn-banner-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
&::after {
  content: "";
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,.4);
}
.hn-banner-content {
  position: relative;
  z-index: 1;
  text-align: center;
  padding: 90px 16px;
}
.hn-head { text-align: center; margin: 0 auto 32px; max-width: 900px; }
.hn-eyebrow {
  font-family: poppins, sans-serif;
  font-size: 13px;
  font-weight: 400;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: #fff;
  margin: 0 0 14px;
}
.hn-display {
  font-family: poppins, sans-serif;
  font-size: clamp(32px, 3.6vw, 56px);
  font-weight: 300;
  line-height: 1.1;
  text-transform: uppercase;
  text-wrap: balance;
  margin: 0;
}
.hn-intro { font-size: 18px; line-height: 1.6; max-width: 56ch; margin: 20px auto 0; }
.hn-banner-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  transition: background-color var(--dur-sm) var(--ease), border-color var(--dur-sm) var(--ease);
}
.hn-banner-btn .hn-arrow { transition: transform var(--dur-sm) var(--ease); }
.hn-banner-btn:hover .hn-arrow { transform: translateX(4px); }
.hn-banner-btn:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
@media (prefers-reduced-motion: reduce) { .hn-banner-btn, .hn-arrow { transition: none; } }`,
  js: '',
  fields: json([
    ...HEAD_FIELDS('Sobre a Certoma', 'O nosso percurso'),
    { name: 'video', label: 'Vídeo de fundo (MP4, opcional)', type: 'image' },
    { name: 'imagem', label: 'Imagem de fundo (ou enquanto o vídeo carrega)', type: 'image' },
    { name: 'botao', label: 'Texto do botão', type: 'text', default: 'Conhecer a Certoma' },
    { name: 'link', label: 'Ligação do botão', type: 'link' },
  ]),
}

// ------------------------------------------------------------------ 6. scroll suave
const smooth = {
  name: 'Scroll suave',
  slug: 'hn-scroll-suave',
  description: 'Não aparece na página: liga o scroll suave (Lenis) em toda a página. Basta um por página. Desliga-se sozinho com "movimento reduzido" e em ecrãs tácteis (que já têm scroll suave próprio).',
  html: '<span hidden></span>',
  css: '',
  js: `if (window.__certomaLenis) return;
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
window.__certomaLenis = true;
var css = document.createElement('link');
css.rel = 'stylesheet';
css.href = 'assets/js/vendor/lenis.css';
document.head.appendChild(css);
var s = document.createElement('script');
s.src = 'assets/js/vendor/lenis.min.js';
s.onload = function () {
  if (!window.Lenis) return;
  var lenis = new window.Lenis({
    lerp: 0.1,
    smoothWheel: true,
    anchors: true,
    // caixas com scroll próprio (menu de produtos, pesquisa, menu lateral) continuam com o scroll normal
    prevent: function (node) {
      return !!(node && node.closest && node.closest('.scrollMenuProduct, .menuProductContent, #searchModal, .sideMenu, [data-lenis-prevent]'));
    },
  });
  window.__certomaLenis = lenis;
  function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
  // quando um menu ou a pesquisa bloqueiam a página (body.noScroll), o scroll suave para
  new MutationObserver(function () {
    document.body.classList.contains('noScroll') ? lenis.stop() : lenis.start();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
};
document.head.appendChild(s);`,
  fields: '[]',
}

export const homeNewCodeBlocks = [hero, grid, brands, products, banner, smooth]

// ------------------------------------------------------------------ a página
const sectorCard = (img, alt, titulo, texto, link) => ({ imagem: FILES + img, alt, titulo, texto, botao: 'Descubra', link })

export const homeNewPage = {
  title: 'Início (nova versão)',
  slug: 'inicio-new',
  seo: {
    title: 'Início (nova versão em teste) | Certoma',
    description: 'Proposta da nova página inicial da Certoma, em teste. Não indexada.',
  },
  blocks: [
    {
      block: 'hn-hero-video',
      data: {
        video: FILES + 'DSCF6037_3_6af4b2aeee601.mp4',
        poster: '',
        eyebrow: 'Inteligência artificial integrada',
        titulo: 'Lavadora autónoma',
        destaque: 'Riley Robot',
        botao1: 'Pedir orçamento',
        link1: '/pedir-orcamento?produto=riley-robot',
        botao2: 'Conhecer o Riley Robot',
        link2: '/produtos/183/riley-robot',
      },
    },
    {
      block: 'hn-grelha-hover',
      data: {
        nivel: 'h1',
        eyebrow: 'Equipamentos de limpeza urbana e industrial',
        titulo: 'Para um Portugal mais limpo',
        texto: '',
        por_linha: '2',
        cartoes: [
          sectorCard('LimpezaUrbana_64dcd21cb9fd0.jpg', 'Equipamento de limpeza urbana numa rua', 'Limpeza Urbana',
            'Varredoras, lavadoras e aspiradores para ruas mais limpas.', '/categorias/limpeza-urbana'),
          sectorCard('Aguas_64dcde835ac75.jpg', 'Equipamento de saneamento em trabalho', 'Águas e Saneamento',
            'Desobstrução, inspeção vídeo e reabilitação de redes.', '/categorias/aguas-e-saneamento'),
          sectorCard('Verdes_64dce78126d8a.jpg', 'Máquina a cuidar de um espaço verde', 'Espaços Verdes',
            'Limpa-bermas, biotrituradores e limpeza de florestas.', '/categorias/espacos-verdes'),
          sectorCard('Praias_64dce0270e0e4.jpg', 'Máquina de limpeza de praias na areia', 'Praias e Marinas',
            'Máquinas que deixam os areais prontos todos os dias.', '/categorias/praias-e-marinas'),
          sectorCard('Limpezaindustrial_64dcdb08acf91.jpg', 'Equipamento de limpeza industrial num pavilhão', 'Limpeza Industrial',
            'Lavadoras e varredoras de pavimentos para a indústria.', '/categorias/limpeza-industrial'),
          sectorCard('RAVO5_2_65b3cf249b35c.jpg', 'Varredora RAVO 5', 'Aluguer Operacional',
            'Alugue o equipamento de que precisa.', '/aluguer-operacional'),
        ],
      },
    },
    {
      block: 'hn-marcas-carrossel',
      data: {
        nivel: 'h2',
        eyebrow: 'Marcas de equipamentos que representamos',
        titulo: 'As melhores marcas para os melhores resultados',
        texto: 'Ravo, Noremat, Müller, RCM, BeachTech, Glutton e outras marcas líderes.',
        marcas: [
          ['CampanhaAtivo_3_65cc8cc53e989.png', 'RAVO'],
          ['Logo_NOREMAT_(cartouche_gris_7.01.15)_65b90c914a148.jpg', 'Noremat'],
          ['LOGO_MULLER_65b8eb627ca21.png', 'Müller'],
          ['rcmlogo1_65b8eb9896f08.png', 'RCM'],
          ['Logo_BeachTech_rouge_65b90d5644c5e.jpg', 'BeachTech'],
          ['Glutton_65b8eb7c3ec77.jpg', 'Glutton'],
          ['disablogo_65b90dae66fc1.jpg', 'Disab'],
          ['Logo_Rausch_65b90ce9be7d6.png', 'Rausch'],
          ['logo_baroclean_intro_65b8eb9f71c43.png', 'Baroclean'],
          ['enz360x250_65b90d70213b3.jpg', 'ENZ'],
          ['Vonroll_65b90cc4dd966.png', 'Von Roll'],
        ].map(([f, nome]) => ({ logo: FILES + f, nome, link: '' })),
      },
    },
    {
      block: 'hn-grelha-hover',
      data: {
        nivel: 'h2',
        eyebrow: 'Municípios que confiam na Certoma',
        titulo: 'Fazemos a diferença na vida das pessoas',
        texto: 'As nossas soluções fazem parte do dia a dia de milhares de pessoas. Mais de [X] municípios e [Y] empresas confiam na Certoma para manter limpos ruas, redes de água, praias e espaços verdes. Lado a lado com eles, levamos limpeza e eficiência às cidades, às localidades e à indústria, para um Portugal mais limpo e moderno.',
        por_linha: '2',
        cartoes: [
          ['GLUTTON_FAMALICAO_65c51b915092e.jpg', 'Aspirador urbano Glutton numa rua'],
          ['frota_65b3d3760a95f.jpg', 'Frota de equipamentos Certoma'],
          ['EntregaclienteKILO_65b3d3755a747.jpg', 'Entrega de um equipamento a um cliente'],
          ['PADDOCK_2_65b3edd364da1.jpg', 'Limpeza do paddock no Autódromo Internacional do Algarve'],
        ].map(([f, alt]) => ({ imagem: FILES + f, alt, titulo: '[Nome do município]', texto: '[O que fizemos: equipamentos ou serviço]', botao: 'Ver projeto', link: '/noticias' })),
      },
    },
    {
      block: 'hn-equipamentos-destaque',
      data: {
        nivel: 'h2',
        eyebrow: 'Equipamentos em destaque',
        titulo: 'Os mais procurados pelos nossos clientes',
        texto: '',
        produtos: [
          { imagem: FILES + 'cover_659e652fa27f2.png', imagem_hover: FILES + 'GLUTTON_FAMALICAO_65c51b915092e.jpg', nome: 'Glutton H2O', texto: 'Aspirador urbano 100% elétrico', link: '/produtos/29/glutton-h2o' },
          { imagem: FILES + 'cover_icon_69b99f4f228ab.jpg', imagem_hover: FILES + 'icon2_65a7b65b3c789.jpg', nome: 'RCM Icon', texto: 'Lavadora de pavimentos com condutor sentado', link: '/produtos/74/rcm-icon' },
          { imagem: FILES + 'cover_ravor5_65c4bf1f53058.jpg', imagem_hover: '', nome: 'Ravo R5', texto: 'Varredora de 4/5 m³, n.º 1 no mundo', link: '/produtos/16/ravo-r5' },
        ],
      },
    },
    {
      block: 'hn-banner-video',
      data: {
        nivel: 'h2',
        eyebrow: 'Sobre a Certoma',
        titulo: 'O nosso percurso',
        texto: 'Desde 1986 ao lado de municípios e empresas de todo o país.',
        video: FILES + 'Sequencia_01_10_6af5aff952c60.mp4',
        imagem: FILES + 'sobrenos_64523eec2ea00.jpg',
        botao: 'Conhecer a Certoma',
        link: '/sobre-nos',
      },
    },
    { block: 'hn-scroll-suave', data: {} },
  ],
}
