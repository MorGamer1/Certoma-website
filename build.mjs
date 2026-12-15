#!/usr/bin/env node
/**
 * Gera index.html (página inicial da Certoma).
 *
 * Uso (precisa só de Node 18 ou mais recente, o mesmo do CMS):
 *   node build.mjs                              # dados fixos (os medidos no site original)
 *   node build.mjs --cms http://127.0.0.1:3000  # dados vindos do CMS local (cms/)
 * Opções: --out ficheiro.html   --locale pt   --media-base URL   --clean-urls
 *         --indexable  meta robots "index,follow" (só no lançamento); por omissão "noindex,nofollow" (site de testes)
 *         --slug inicio-new  desenha outra página feita de blocos com o mesmo cabeçalho transparente da inicial
 *                    (ex.: a proposta de nova página inicial). Fica sempre "noindex" e fora do sitemap.
 *                    Sem --cms usa cms/src/seed/home-new.mjs.
 *         --optional  com --slug: se a página não existir no CMS, termina sem erro (o gerador do Docker corre sempre)
 *         --page      com --slug: página normal do site (ex.: feita com o modelo "Serviço"): indexável com --indexable,
 *                     no sitemap. Sem --page, uma página --slug é uma proposta em teste (sempre noindex, fora do sitemap).
 * Título e descrição: campos SEO da página "inicio" no CMS; se estiverem vazios, as propostas de seo.mjs.
 *
 * Com --cms, a página lê do CMS: os blocos da página "inicio" (pela ordem do CMS), os setores, as
 * categorias e os produtos (menus grandes, slider, destaques). O resto (rodapé, menu lateral) ainda é fixo.
 * Os dados fixos vêm de cms/src/seed/home-data.json (os mesmos que o seed põe no CMS).
 * Os ícones vêm do Font Awesome Free (CC BY 4.0), guardados em assets/icons-cache.json.
 */
import { lexicalToInline } from './cms/src/lib/rich-text.mjs'
import { withBlockCode } from './cms/src/lib/block-code.mjs'
import { analyticsConfig } from './analytics-config.mjs'
import './cms-preview.mjs' // pré-visualização do admin (só com CMS_PREVIEW_TOKEN)
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { renderBlockHtml, scopedCss, scopedJs } from './cms/src/lib/render-block.mjs'
import { ASSET_V, BASE, SPRITE, ico, e, createLayout, loadFixedData, loadCmsCatalog, cmsGet, refId, localLinks, pageLinks } from './layout.mjs'
import { faqsAlsoOn, loadAllPages, loadFaqs, renderPageBlock } from './page-blocks.mjs'
import { absoluteImage, resolveSeo, seoHead } from './seo.mjs'
import { organizationJsonLd } from './org-data.mjs'
import { semanticHeadings } from './headings.mjs'
import { homeNewCodeBlocks, homeNewPage } from './cms/src/seed/home-new.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

// ---------------------------------------------------------------- dados fixos
// Mesma forma que o CMS entrega: setores [id, nome, subcategorias, título da lista, filtros, produtos] e blocos da página.
function loadFixed() {
  const { data: d, FILES, sectors } = loadFixedData()
  const destaques = d.featured.map((f) => [f.path, f.name, FILES + f.cover, FILES + f.hover, f.electric])
  const blocks = [
    {
      type: 'videoBanner', video: FILES + 'DSCF6037_3_6af4b2aeee601.mp4', eyebrow: 'INTELIGÊNCIA ARTIFICIAL INTEGRADA',
      heading: 'LAVADORA AUTÓNOMA', emphasis: 'RILEY ROBOT', button_label: 'Saiba Mais', button_link: '/produtos/183/riley-robot',
    },
    {
      type: 'videoBanner', video: FILES + 'Sequencia_01_10_6af5aff952c60.mp4', eyebrow: '1986 - 2026',
      heading: 'A QUALIDADE APROXIMA-NOS\nHÁ 40 ANOS', emphasis: '', button_label: 'Saiba Mais', button_link: '/sobre-nos',
    },
    { type: 'categorySlider', cards: d.sectors.map((s) => ({ id: s.legacyId, name: s.name, image: FILES + s.image })) },
    { type: 'featuredProducts', title: 'Destaques', counter_total: 4, items: destaques },
    {
      type: 'discover', title: 'Descubra o nosso mundo', button_label: 'Saiba Mais', button_link: '/sobre-nos',
      image: FILES + 'DescubraMundoCertoma_6475f6f9537c6.jpg', width: 1920, height: 406,
    },
  ]
  return { sectors, blocks }
}

/** Sem CMS, para --slug: a página de cms/src/seed/home-new.mjs, com os blocos de código do mesmo ficheiro. */
function loadFixedPage(slug) {
  if (slug !== homeNewPage.slug) {
    console.error(`Sem CMS só conheço a página "${homeNewPage.slug}" (cms/src/seed/home-new.mjs); use --cms para "${slug}".`)
    process.exit(1)
  }
  const { sectors } = loadFixedData()
  const bySlug = new Map(homeNewCodeBlocks.map((cb) => [cb.slug, cb]))
  const blocks = homeNewPage.blocks.map((b) => {
    const cb = bySlug.get(b.block)
    if (!cb) return { type: 'codeBlockMissing' }
    return { type: 'codeBlock', slug: cb.slug, name: cb.name, html: cb.html, css: cb.css, js: cb.js, fields: cb.fields, data: b.data, ctx: { siteBase: BASE, mediaBase: '' } }
  })
  return { sectors, blocks, seo: homeNewPage.seo, title: homeNewPage.title }
}

// ---------------------------------------------------------------- dados do CMS
// (a leitura de categorias e produtos está em layout.mjs: também serve as páginas interiores)

/** Lê categorias, produtos e a página "inicio" do CMS e devolve { sectors, blocks } na forma que o resto do script usa. */
async function loadCms(cms, locale, mediaBase, slug = 'inicio', optional = false) {
  const { sectors, prods, media, domId, byId } = await loadCmsCatalog(cms, locale, mediaBase)
  const pages = (await cmsGet(cms, '/api/pages', { 'where[slug][equals]': slug, locale, limit: '1000', depth: '1' })).docs
  if (!pages.length) {
    if (optional) {
      console.log(`(a página '${slug}' não está publicada no CMS: nada a gerar)`)
      process.exit(0)
    }
    console.error(`O CMS não tem a página '${slug}' publicada (corre 'npm run seed' na pasta cms/).`)
    process.exit(1)
  }

  const prodById = new Map(prods.map((p) => [p.id, p]))
  const blocks = []
  for (const b of pages[0].blocks || []) {
    const t = b.blockType
    if (t === 'videoBanner') {
      blocks.push({
        type: t, video: media(b.video, b.videoUrl), eyebrow: b.eyebrow || '', title: b.title || null, heading: b.heading || '', emphasis: b.emphasis || '',
        button_label: b.buttonLabel || 'Saiba Mais', button_link: b.buttonLink || '',
      })
    } else if (t === 'categorySlider') {
      const cards = []
      for (const r of b.categories || []) {
        const c = byId.get(refId(r))
        if (c) cards.push({ id: domId(c), name: c.name, image: media(c.image, c.legacyImageUrl) })
      }
      blocks.push({ type: t, cards })
    } else if (t === 'featuredProducts') {
      const refs = (b.products || []).map(refId)
      const chosen = refs.length ? refs.filter((i) => prodById.has(i)).map((i) => prodById.get(i)) : prods.filter((p) => p.featured)
      const items = chosen.map((p) => {
        const cover = media(p.cover, p.legacyCoverUrl)
        return [`${p.legacyId || p.id}/${p.slug}`, p.name, cover, media(p.hoverImage, p.legacyHoverUrl) || cover, Boolean(p.electric)]
      })
      blocks.push({ type: t, title: b.title || '', counter_total: items.length, items })
    } else if (t === 'discover') {
      const img = b.image
      const isDoc = img && typeof img === 'object'
      blocks.push({
        type: t, title: b.title || '', button_label: b.buttonLabel || 'Saiba Mais', button_link: b.buttonLink || '',
        image: media(img, b.legacyImageUrl), width: isDoc ? img.width : null, height: isDoc ? img.height : null,
      })
    } else if (t === 'codeBlock') {
      // "Bloco de código": o código (html, css, js, campos) vem junto, porque a página é lida com depth=1
      const cb = b.block
      if (!cb || typeof cb !== 'object') {
        console.error('aviso: um "Bloco de código" da página aponta para um bloco que já não existe; foi ignorado')
        blocks.push({ type: 'codeBlockMissing' })
      } else {
        blocks.push({
          type: t, slug: cb.slug, name: cb.name, html: cb.html || '', css: cb.css || '', js: cb.js || '', fields: cb.fields || '',
          data: b.data && typeof b.data === 'object' ? b.data : {}, ctx: { siteBase: BASE, mediaBase },
        })
      }
    } else if (t === 'cta' || t === 'textImage' || t === 'faqList' || t === 'pageText' || t === 'contactForm' || t === 'contactsOverview') {
      // blocos das páginas interiores: desenhados por page-blocks.mjs
      blocks.push({ type: 'inner', raw: b })
    } else {
      blocks.push({ type: t })
    }
    // código próprio do bloco (separador "Código"): os blocos interiores tratam-no em page-blocks.mjs
    const last = blocks[blocks.length - 1]
    if (last && last.type !== 'inner') last.code = { id: b.id, customHtml: b.customHtml, customCss: b.customCss, customJs: b.customJs }
  }
  return { sectors, blocks, seo: { ...(pages[0].seo || {}), h1: pages[0].h1 || '' }, title: pages[0].title || '', id: pages[0].id }
}

// ---------------------------------------------------------------- argumentos e dados
const { values: ARGS } = parseArgs({
  options: {
    cms: { type: 'string' },
    locale: { type: 'string', default: 'pt' },
    'media-base': { type: 'string' },
    out: { type: 'string' },
    slug: { type: 'string', default: 'inicio' },
    optional: { type: 'boolean', default: false },
    page: { type: 'boolean', default: false },
    'clean-urls': { type: 'boolean', default: false },
    indexable: { type: 'boolean', default: false },
  },
})
const SLUG = ARGS.slug
const IS_HOME = SLUG === 'inicio'
const IS_PAGE = !IS_HOME && ARGS.page
const { sectors: SECTORS, blocks: BLOCKS, seo: HOME_SEO = {}, title: PAGE_TITLE = '', id: PAGE_ID } = ARGS.cms
  ? await loadCms(ARGS.cms, ARGS.locale, ARGS['media-base'] || ARGS.cms, SLUG, ARGS.optional)
  : IS_HOME ? loadFixed() : loadFixedPage(SLUG)
// páginas que não são a inicial (ex.: inicio-new, proposta em teste): nunca indexáveis, fora do sitemap
const INDEXABLE = (IS_HOME || IS_PAGE) && ARGS.indexable
const LAYOUT = createLayout(SECTORS)
const { header, footer, chatWidget } = LAYOUT
// perguntas frequentes e imagens dos blocos das páginas interiores (cta, texto e imagem, perguntas frequentes)
const INNER_CTX = { layout: LAYOUT, faqs: await loadFaqs(ARGS.cms, ARGS.locale), mediaBase: ARGS['media-base'] || ARGS.cms || '' }

// passo 9: dados da empresa e das instalações para o Google (Organization + LocalBusiness), de Definições do site
const SETTINGS = ARGS.cms
  ? await cmsGet(ARGS.cms, '/api/globals/site-settings', { locale: ARGS.locale, depth: '1' }).catch(() => ({}))
  : {}
const settingsMedia = (m) => {
  if (!m || typeof m !== 'object' || !m.url) return ''
  return /^https?:/.test(m.url) ? m.url : absoluteImage((ARGS['media-base'] || '').replace(/\/+$/, '') + m.url)
}
const ORG_JSONLD = organizationJsonLd(SETTINGS, settingsMedia)

// ---------------------------------------------------------------- secções
/** Ligações do CMS começam por "/" (relativas ao site); as completas ficam como estão. */
function link(u) {
  u = (u || '').trim()
  return u.startsWith('/') ? BASE + u : u || '#'
}

/** Passo 11: imagens sem loading="lazy" passam a tê-lo (a página inicial abre com o banner de vídeo; as imagens estão todas abaixo). */
function lazyImages(html) {
  return html.replace(/<img\b(?![^>]*\sloading=)/g, '<img loading="lazy" decoding="async"')
}

/** Banner com vídeo (título em <h2>: o H1 da página é o título principal, ver HOME_H1); "emphasis" vai numa linha própria, a negrito. */
function banner(b, first) {
  // título em texto rico (negrito/itálico no próprio campo); sem ele, o formato antigo: título + "parte a negrito"
  const rich = lexicalToInline(b.title)
  const lines = (b.heading || '').split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean).map(e)
  let hHtml = rich.html || lines.join('<br> ')
  let hStyle = 'font-family:poppins;font-size:52px'
  if (rich.html) {
    if (rich.bold) hStyle += ';font-weight:100;'
  } else if (b.emphasis) {
    hHtml += ' <br><strong style="font-weight:900">' + e(b.emphasis) + '</strong>'
    hStyle += ';font-weight:100;'
  }
  const hTag = 'h2'
  // passo 11: o 1.º banner toca logo; os outros só descarregam o vídeo quando chegam perto do ecrã (home.js, data-lazy-video).
  // Com "poupança de dados" ligada no telemóvel, home.js não carrega nenhum vídeo (fica o fundo do banner).
  const video = first
    ? `<video width="100%" height="100vh" autoplay loop muted playsinline preload="auto" data-banner-video><source data-src="${e(b.video || '')}" type="video/mp4"></video><noscript><video width="100%" height="100vh" autoplay loop muted playsinline><source src="${e(b.video || '')}" type="video/mp4"></video></noscript>`
    : `<video width="100%" height="100vh" loop muted playsinline preload="none" data-banner-video data-lazy-video><source data-src="${e(b.video || '')}" type="video/mp4"></video>`
  return `<section><div class="position-relative"><div class="videoBanner">${video}</div>` +
    '<div class="container-fluid videoBannerContent"><div class="row justify-content-center"><div class="col-12 col-xxl-10">' +
    `<div class="bold c-white" data-aos="fade-up">${e(b.eyebrow || '')}</div><div class="spacer15 xs-spacer0"></div>` +
    `<div class="c-white" data-aos="fade-up" data-aos-delay="100"><${hTag} style="${hStyle}">${hHtml}</${hTag}></div>` +
    `<div class="spacer30 xs-spacer15"></div><a href="${e(link(b.button_link))}" class="btnBlue btnLarge d-inline-block" data-aos="fade-up" data-aos-delay="200">${e(b.button_label || 'Saiba Mais')}</a>` +
    '</div></div></div></div></section>'
}

function sectorsSection(b) {
  const out = ['<section><div class="spacer90 md-spacer30"></div><div class="slideCats" id="slideCats">']
  for (const c of b.cards) {
    const strips = Array.from({ length: 10 }, () => `<div class="scrolling">${(e(c.name) + '&emsp;').repeat(3)}</div>`).join('')
    out.push(`<div class="catSlide"><div class="catItem" data-cat="${c.id}">` +
      `<img src="${e(c.image)}" class="w-100" width="400" height="530" alt="${e(c.name)}">` +
      `<div class="textCat" aria-hidden="true">${strips}</div>` +
      `<div class="catSlideText"><span>${e(c.name)}</span><div class="arrowCatSlide">${ico('arrow-right')}</div></div></div></div>`)
  }
  out.push('</div></section>')
  return out.join('')
}

function destaquesSection(b) {
  const out = ['<section><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">' +
    `<div class="spacer30"></div><div class="t50 poppins light text-center text-uppercase" data-aos="fade-up">${e(b.title || '')}</div><div class="spacer30"></div>` +
    '<div class="slideDestaque" id="slideDestaque" data-aos="fade-up" data-aos-delay="200">']
  for (const [href, name, img, hover, ele] of b.items) {
    out.push('<div class="itemDestaque"><div class="spacer30"></div><div class="bg-lightGray">' +
      `<a href="${BASE}/produtos/${href}" class="productMenuItem" style="height:100%;display:flow-root">` +
      '<div class="position-relative"><div class="squareImg">' +
      `<img src="${e(img)}" class="prodImg imgProdDefault" alt="${e(name)}"><img src="${e(hover)}" class="prodImg imgProdHover" alt="">` +
      '</div>' + (ele ? `<img src="${BASE}/images/eletric.svg" class="eletricIcon m-3 m-lg-4" alt="">` : '') + '</div>' +
      '<div class="d-flex justify-content-between align-items-center m-3 m-lg-4">' +
      `<div class="t20 bold text-uppercase me-2">${e(name)}</div><div class="arrowProductDestaque">${ico('arrow-right')}</div></div></a></div>` +
      '<div class="spacer30"></div></div>')
  }
  out.push('</div>' +
    `<div class="arrowsMobile"><div class="leftMobile leftDestaque" role="button" aria-label="Anterior">${ico('arrow-left')}</div>` +
    `<div class="countMobile"><span class="c-blue destaqueCount">1</span><span class="c-gray">/${b.counter_total}</span></div>` +
    `<div class="rightMobile rightDestaque" role="button" aria-label="Seguinte">${ico('arrow-right')}</div></div>` +
    '<div class="spacer90"></div></div></div></div></section>')
  return out.join('')
}

function worldSection(b) {
  return '<section><div class="spacer60"></div><div class="text-center">' +
    `<div class="t50 poppins text-uppercase light" data-aos="fade-up">${e(b.title || '')}</div>` +
    '<div class="spacer60"></div>' +
    `<a href="${e(link(b.button_link))}" class="btnBlue" data-aos="fade-up" data-aos-delay="200">${e(b.button_label || 'Saiba Mais')}</a></div><div class="spacer60"></div>` +
    `<div class="animateWorld"><img src="${e(b.image || '')}" id="animateWordImg" width="${b.width || 1920}" height="${b.height || 406}" alt=""></div></section>`
}

// CSS e JS dos blocos de código usados na página: uma vez por bloco, mesmo que apareça várias vezes
const CB_CSS = new Map()
const CB_JS = new Map()
const safeComment = (t) => String(t).replace(/--+/g, '-')

function codeBlockSection(b) {
  const r = renderBlockHtml({ slug: b.slug, html: b.html, fields: b.fields }, b.data, b.ctx)
  if (r.error) {
    console.error(`aviso: o bloco de código "${b.name}" tem um erro e não foi desenhado: ${r.error}`)
    return `<!-- bloco de código "${safeComment(b.name)}" com erro: ${safeComment(r.error)} -->`
  }
  if (!CB_CSS.has(b.slug)) {
    CB_CSS.set(b.slug, scopedCss(b.slug, b.css))
    CB_JS.set(b.slug, scopedJs(b.slug, b.js))
  }
  return r.html
}

/** Um bloco do CMS -> uma secção da página, pela ordem recebida. */
function renderBlocks(blocks) {
  const out = []
  let firstBanner = true
  for (const b of blocks) {
    const before = out.length
    if (b.type === 'videoBanner') {
      out.push(banner(b, firstBanner))
      firstBanner = false
    } else if (b.type === 'categorySlider') out.push(sectorsSection(b))
    else if (b.type === 'featuredProducts') out.push(destaquesSection(b))
    else if (b.type === 'discover') out.push(worldSection(b))
    else if (b.type === 'codeBlock') out.push(codeBlockSection(b))
    else if (b.type === 'codeBlockMissing') out.push('<!-- bloco de código em falta -->')
    else if (b.type === 'inner') out.push(renderPageBlock(b.raw, INNER_CTX))
    else {
      // blocos que o CMS já tem mas o front-end ainda não desenha (cta, textImage...)
      console.error(`aviso: o bloco '${b.type}' ainda não tem desenho no front-end; foi ignorado`)
      out.push(`<!-- bloco '${b.type}' sem desenho no front-end -->`)
    }
    // HTML/CSS/JS do separador "Código" do bloco (os blocos interiores já o trazem de page-blocks.mjs)
    if (b.code && out.length > before) out[out.length - 1] = withBlockCode(b.code, out[out.length - 1])
  }
  return out.join('\n')
}

// ---------------------------------------------------------------- página
const BODY_BLOCKS = [renderBlocks(BLOCKS), faqsAlsoOn(PAGE_ID, INNER_CTX)].filter(Boolean).join('\n')
const cbJoin = (m) => [...m.values()].filter(Boolean).join('\n\n')
const CB_STYLE = cbJoin(CB_CSS) ? `<style data-code-blocks>\n${cbJoin(CB_CSS).replace(/<\/style/gi, '<\\/style')}\n</style>\n` : ''
const CB_SCRIPT = cbJoin(CB_JS) ? `<script data-code-blocks>\n${cbJoin(CB_JS).replace(/<\/script/gi, '<\\/script')}\n</script>\n` : ''
const HOME = resolveSeo({ slug: SLUG, name: PAGE_TITLE || 'Início', seo: HOME_SEO })
// H1 da página inicial (passo 7): o que a Certoma faz, não o produto do primeiro banner. Fica escondido (só para o Google
// e leitores de ecrã) para não mudar o aspeto; o texto vem de Páginas › Início › SEO › "Título principal (H1)".
const HOME_H1 = (HOME_SEO.h1 || '').trim() || 'Certoma: equipamentos de limpeza urbana, industrial e de saneamento' // [A VALIDAR]
// se um bloco já traz o seu H1 visível (ex.: "Grelha com hover" com o texto pequeno em h1), não se junta o escondido
const BODY_HAS_H1 = /<h1[\s>]/i.test(BODY_BLOCKS)
const H1_LINE = BODY_HAS_H1 ? '' : `<h1 class="visually-hidden">${e(HOME_H1)}</h1>\n`
const PAGE = `<!DOCTYPE html>
<html lang="pt-PT">
<head>
${seoHead({ ...HOME, path: IS_HOME ? '' : SLUG, indexable: INDEXABLE, jsonLd: IS_HOME ? ORG_JSONLD : [] })}${IS_HOME || IS_PAGE ? '' : '\n<!-- certoma:draft-page -->'}
<link rel="stylesheet" href="assets/css/home.css?v=${ASSET_V}">
${CB_STYLE}</head>
<body>
${SPRITE}
${header()}
<main>
${H1_LINE}${lazyImages(semanticHeadings(BODY_BLOCKS, { hasH1: true }))}
</main>
${footer()}
${chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
<script src="assets/js/home.js?v=${ASSET_V}"></script>
${CB_SCRIPT}</body>
</html>
`

const out = resolve(ARGS.out || join(HERE, IS_HOME ? 'index.html' : `${SLUG}.html`))
// as páginas interiores já recriadas (pages/*.mjs) navegam localmente; o resto continua a apontar para o site real
const HTML = localLinks(PAGE, pageLinks(await loadAllPages({ cms: ARGS.cms, locale: ARGS.locale }), SECTORS), ARGS['clean-urls'])
writeFileSync(out, HTML, 'utf8')
// medição (CMS › Definições › Análise e cookies): o que o browser precisa (home.js lê-o). Desligado = sem GA4, sem
// Tag Manager e sem aviso de cookies.
if (IS_HOME) {
  // sem a coleção (CMS antigo) ou sem rede: sem medição nova (fica o ID antigo das Definições, se houver)
  const ANALYTICS = ARGS.cms
    ? await fetch(ARGS.cms.replace(/\/+$/, '') + '/api/globals/analytics?locale=all&depth=0', { signal: AbortSignal.timeout(30000) })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}))
    : {}
  writeFileSync(resolve(dirname(out), 'site-config.json'), JSON.stringify(analyticsConfig(ANALYTICS, SETTINGS)) + '\n', 'utf8')
}
console.log(out, 'escrito:', [...HTML].length, 'caracteres', ARGS.cms ? `(CMS: ${ARGS.cms})` : '(dados fixos)')
