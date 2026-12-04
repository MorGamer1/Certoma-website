#!/usr/bin/env node
/**
 * Gera index.html (página inicial da Certoma).
 *
 * Uso (precisa só de Node 18 ou mais recente, o mesmo do CMS):
 *   node build.mjs                              # dados fixos (os medidos no site original)
 *   node build.mjs --cms http://127.0.0.1:3000  # dados vindos do CMS local (cms/)
 * Opções: --out ficheiro.html   --locale pt   --media-base URL
 *
 * Com --cms, a página lê do CMS: os blocos da página "inicio" (pela ordem do CMS), os setores, as
 * categorias e os produtos (menus grandes, slider, destaques). O resto (rodapé, menu lateral) ainda é fixo.
 * Os dados fixos vêm de cms/src/seed/home-data.json (os mesmos que o seed põe no CMS).
 * Os ícones vêm do Font Awesome Free (CC BY 4.0), guardados em assets/icons-cache.json.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { renderBlockHtml, scopedCss, scopedJs } from './cms/src/lib/render-block.mjs'
import { BASE, SPRITE, ico, e, createLayout, loadFixedData, localLinks, pageLinks } from './layout.mjs'
import { loadAllPages } from './page-blocks.mjs'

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

// ---------------------------------------------------------------- dados do CMS
async function cmsGet(base, path, params) {
  const url = base.replace(/\/+$/, '') + path + '?' + new URLSearchParams(params).toString()
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30000) })
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
    return await r.json()
  } catch (ex) {
    console.error(`Não consegui ler o CMS em ${url}\n  ${ex.cause?.code ?? ex.message}\n  (o CMS está ligado? corre 'npm run dev' na pasta cms/)`)
    process.exit(1)
  }
}

/** Uma relação vem como número/texto (profundidade 0) ou como documento (profundidade 1). */
const refId = (x) => (x && typeof x === 'object' ? x.id : x)

/** Lê categorias, produtos e a página "inicio" do CMS e devolve { sectors, blocks } na forma que o resto do script usa. */
async function loadCms(cms, locale, mediaBase) {
  const q = { locale, limit: '1000', depth: '1' }
  const cats = (await cmsGet(cms, '/api/categories', { sort: 'order', ...q })).docs
  const prods = (await cmsGet(cms, '/api/products', { sort: 'order', ...q })).docs
  const pages = (await cmsGet(cms, '/api/pages', { 'where[slug][equals]': 'inicio', ...q })).docs
  if (!pages.length) {
    console.error("O CMS não tem a página 'inicio' publicada (corre 'npm run seed' na pasta cms/).")
    process.exit(1)
  }

  const media = (m, legacy = '') => {
    if (m && typeof m === 'object' && m.url) return m.url.startsWith('http') ? m.url : mediaBase.replace(/\/+$/, '') + m.url
    return legacy || ''
  }
  // o front-end usa estes valores em ids de HTML e em data-*; a 1.ª escolha é o ID do site antigo
  const domId = (c) => c.legacyId || `n${c.id}`

  const byId = new Map(cats.map((c) => [c.id, c]))
  const sectorDocs = cats.filter((c) => !c.parent)
  const children = new Map()
  for (const c of cats) {
    if (!c.parent) continue
    const k = refId(c.parent)
    if (!children.has(k)) children.set(k, [])
    children.get(k).push(c)
  }

  const productRow = (p) => [
    `${p.legacyId || p.id}/${p.slug}`, p.name, p.shortText || '', media(p.cover, p.legacyCoverUrl), p.filterLabel || '', p.electric ? 1 : 0,
  ]

  const sectors = sectorDocs.map((sec) => {
    const kids = children.get(sec.id) || []
    const ids = new Set([sec.id, ...kids.map((k) => k.id)])
    const items = prods.filter((p) => (p.categories || []).some((x) => ids.has(refId(x)))).map(productRow)
    const title = sec.menuListTitle || (kids.length ? kids[0].name : sec.name)
    const filters = ['TUDO', ...(sec.menuFilters || []).map((f) => f.label)]
    return [domId(sec), sec.name, kids.map((k) => [domId(k), k.name]), title, filters, items]
  })

  const prodById = new Map(prods.map((p) => [p.id, p]))
  const blocks = []
  for (const b of pages[0].blocks || []) {
    const t = b.blockType
    if (t === 'videoBanner') {
      blocks.push({
        type: t, video: media(b.video, b.videoUrl), eyebrow: b.eyebrow || '', heading: b.heading || '', emphasis: b.emphasis || '',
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
    } else {
      blocks.push({ type: t })
    }
  }
  return { sectors, blocks }
}

// ---------------------------------------------------------------- argumentos e dados
const { values: ARGS } = parseArgs({
  options: {
    cms: { type: 'string' },
    locale: { type: 'string', default: 'pt' },
    'media-base': { type: 'string' },
    out: { type: 'string', default: join(HERE, 'index.html') },
  },
})
const { sectors: SECTORS, blocks: BLOCKS } = ARGS.cms ? await loadCms(ARGS.cms, ARGS.locale, ARGS['media-base'] || ARGS.cms) : loadFixed()
const { header, footer, chatWidget } = createLayout(SECTORS)

// ---------------------------------------------------------------- secções
/** Ligações do CMS começam por "/" (relativas ao site); as completas ficam como estão. */
function link(u) {
  u = (u || '').trim()
  return u.startsWith('/') ? BASE + u : u || '#'
}

/** Banner com vídeo. O primeiro da página é o <h1>; "emphasis" vai numa linha própria, a negrito. */
function banner(b, first) {
  const lines = (b.heading || '').split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean).map(e)
  let hHtml = lines.join('<br> ')
  let hStyle = 'font-family:poppins;font-size:52px'
  if (b.emphasis) {
    hHtml += ' <br><strong style="font-weight:900">' + e(b.emphasis) + '</strong>'
    hStyle += ';font-weight:100;'
  }
  const hTag = first ? 'h1' : 'h2'
  return '<section><div class="position-relative"><div class="videoBanner"><video width="100%" height="100vh" autobuffer autoplay loop muted playsinline>' +
    `<source src="${e(b.video || '')}" type="video/mp4"></video></div>` +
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
    if (b.type === 'videoBanner') {
      out.push(banner(b, firstBanner))
      firstBanner = false
    } else if (b.type === 'categorySlider') out.push(sectorsSection(b))
    else if (b.type === 'featuredProducts') out.push(destaquesSection(b))
    else if (b.type === 'discover') out.push(worldSection(b))
    else if (b.type === 'codeBlock') out.push(codeBlockSection(b))
    else if (b.type === 'codeBlockMissing') out.push('<!-- bloco de código em falta -->')
    else {
      // blocos que o CMS já tem mas o front-end ainda não desenha (cta, textImage...)
      console.error(`aviso: o bloco '${b.type}' ainda não tem desenho no front-end; foi ignorado`)
      out.push(`<!-- bloco '${b.type}' sem desenho no front-end -->`)
    }
  }
  return out.join('\n')
}

// ---------------------------------------------------------------- página
const BODY_BLOCKS = renderBlocks(BLOCKS)
const cbJoin = (m) => [...m.values()].filter(Boolean).join('\n\n')
const CB_STYLE = cbJoin(CB_CSS) ? `<style data-code-blocks>\n${cbJoin(CB_CSS).replace(/<\/style/gi, '<\\/style')}\n</style>\n` : ''
const CB_SCRIPT = cbJoin(CB_JS) ? `<script data-code-blocks>\n${cbJoin(CB_JS).replace(/<\/script/gi, '<\\/script')}\n</script>\n` : ''
const PAGE = `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Início - Certoma - Comércio Técnico De Máquinas Lda</title>
<meta name="description" content="Recriação da página inicial da Certoma (teste de fidelidade). Não é o site oficial.">
<meta name="robots" content="noindex,nofollow">
<link rel="stylesheet" href="assets/css/home.css">
${CB_STYLE}</head>
<body>
${SPRITE}
${header()}
${BODY_BLOCKS}
${footer()}
${chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
<script src="assets/js/home.js"></script>
${CB_SCRIPT}</body>
</html>
`

const out = resolve(ARGS.out)
// as páginas interiores já recriadas (pages/*.mjs) navegam localmente; o resto continua a apontar para o site real
const HTML = localLinks(PAGE, pageLinks(await loadAllPages({ cms: ARGS.cms, locale: ARGS.locale })))
writeFileSync(out, HTML, 'utf8')
console.log(out, 'escrito:', [...HTML].length, 'caracteres', ARGS.cms ? `(CMS: ${ARGS.cms})` : '(dados fixos)')
