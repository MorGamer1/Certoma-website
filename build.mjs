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

const HERE = dirname(fileURLToPath(import.meta.url))
const BASE = 'https://www.certoma.pt'

// ---------------------------------------------------------------- ícones
const ICONS = JSON.parse(readFileSync(join(HERE, 'assets', 'icons-cache.json'), 'utf8')) // nome -> [viewBox, path]

// ícones de traço fino desenhados à mão (o original usa Font Awesome Pro "light"/"regular").
// Atributos de apresentação diretamente nos elementos: as regras CSS do documento não alcançam o conteúdo de <symbol> dentro de <use>.
const strokeIcon = (id, vb, body, sw) =>
  `<symbol id="i-${id}" viewBox="${vb}"><g fill="none" stroke="currentColor" stroke-width="${sw}" ` +
  `stroke-linecap="round" stroke-linejoin="round">${body}</g></symbol>`
// calibrados contra os glifos do original (FA7 Pro: long-arrow / xmark Light, magnifying-glass Regular); viewBox 200x160 = caixa 1.25em x 1em
const VB = '0 0 200 160'
const SPRITE =
  '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
  Object.entries(ICONS).map(([k, [vb, d]]) => `<symbol id="i-${k}" viewBox="${vb}"><path d="${d}"/></symbol>`).join('') +
  [
    strokeIcon('arrow-right', VB, '<path d="M15 79.5H185M140.5 35 185 79.5 140.5 124"/>', 10),
    strokeIcon('arrow-left', VB, '<path d="M185 79.5H15M59.5 35 15 79.5 59.5 124"/>', 10),
    strokeIcon('times', VB, '<path d="M45 25 155 135M45 135 155 25"/>', 10),
    strokeIcon('search', VB, '<circle cx="84.5" cy="64.5" r="57"/><path d="M124.8 104.8 171.5 151.5"/>', 15),
    strokeIcon('sliders', '0 0 24 24', '<path d="M3 7h9M16 7h5M3 17h5M12 17h9"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>', 1.3),
    strokeIcon('phone', '0 0 24 24', '<path d="M5 3.5h4l1.6 4.2-2.3 1.5a11 11 0 0 0 6.5 6.5l1.5-2.3 4.2 1.6v4a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z"/>', 1.3),
  ].join('') +
  '</defs></svg>'

const ico = (name, extra = '') => `<i class="${('fa ' + extra).trim()}"><svg aria-hidden="true"><use href="#i-${name}"/></svg></i>`

// mesmo comportamento do html.escape do Python (&, <, >, aspas simples e duplas)
const e = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')

// ---------------------------------------------------------------- dados fixos
// Mesma forma que o CMS entrega: setores [id, nome, subcategorias, título da lista, filtros, produtos] e blocos da página.
function loadFixed() {
  const d = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'home-data.json'), 'utf8'))
  const FILES = d.filesBase
  const sectors = d.sectors.map((s) => [
    s.legacyId,
    s.name,
    s.categories.map((c) => [c.legacyId, c.name]),
    s.menuListTitle,
    ['TUDO', ...s.menuFilters],
    s.products.map((p) => [p.path, p.name, p.shortText || '', FILES + p.cover, p.filterLabel || '', p.electric ? 1 : 0]),
  ])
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

// ---------------------------------------------------------------- cabeçalho
function megaMenu(sec) {
  const [sid, , cats, title, filters, items] = sec
  const out = []
  out.push(`<div class="menuProductContent" id="menuProduct-${sid}"><div class="menuProductLeft">`)
  out.push(`<div class="menuProductClose closeBtn" data-action="close-product" role="button" aria-label="Fechar">${ico('times')}</div>`)
  out.push('<div class="container-fluid h-100"><div class="row h-100"><div class="col-12 col-xxl-11 offset-xxl-1"><div class="row h-100">')
  out.push(`<div class="col-4" id="subMenu-${sid}"><div class="spacer60"></div>`)
  cats.forEach(([cid, cname], i) => {
    out.push(`<div class="mb30"><span class="linkLine${i === 0 ? ' active' : ''}" data-action="load-products" data-cat="${cid}" data-sector="${sid}" data-first="${i === 0 ? 1 : 0}">${e(cname)}</span></div>`)
  })
  out.push('<div class="spacer60"></div></div>')
  out.push(`<div class="col-8 br-l" id="loadProductsList-${sid}"><div class="row">`)
  out.push('<div class="col-10 m-3 d-flex flex-column flex-md-row"><div class="align-items-center filterDesktop">Filtrar por</div>' +
    `<div class="t20 align-items-center filterMobile" data-action="toggle-filter">${ico('sliders', 'me-3')} FILTRAR</div>` +
    '<div class="mobileFilter">')
  filters.forEach((f, j) => {
    const val = j === 0 ? '' : f
    const fid = `filter-${sid}-${j}`
    out.push(`<div class="d-flex align-items-center mx-md-3"><input type="radio" name="filter-${sid}" id="${fid}" data-action="filter" data-sector="${sid}" value="${e(val)}"${j === 0 ? ' checked' : ''}><label for="${fid}">${e(f)}</label></div>`)
  })
  out.push('</div></div><div class="col-12 br-b"></div>')
  out.push('<div class="col-12 scrollMenuProduct"><div class="row filterProducts">')
  out.push(`<div class="col-12"><div class="spacer60"></div><div class="text-center poppins light t50 text-uppercase" data-role="list-title">${e(title)}</div></div>`)
  for (const [href, pname, sub, img, flt, ele] of items) {
    out.push(`<div class="col-12 col-md-4 productMenuOff" data-filter="${e(flt)}"><div class="spacer30"></div>` +
      `<a href="${BASE}/produtos/${href}" class="productMenuItem"><div class="position-relative"><div class="menuProductImg">` +
      `<img data-src="${img}" alt="${e(pname)}"></div>` +
      (ele ? `<img src="${BASE}/images/eletric.svg" class="eletricIcon m-3 m-lg-4" alt="">` : '') +
      '</div>' +
      '<div class="d-flex justify-content-between br-t mt-3 pt-3"><div class="me-2 productMenuName">' +
      `<div class="c-gray bold text-uppercase ls4">${e(pname)}</div><div class="c-gray">${e(sub)}</div></div>` +
      `<div class="c-gray productMenuWishlist"><span data-action="wish" data-id="${href.split('/')[0]}" class="pointer wishlistIcon" role="button" aria-label="Adicionar à lista de desejos">${ico('heart')}</span></div></div></a>` +
      '<div class="spacer30"></div></div>')
  }
  out.push('</div></div></div></div></div></div></div></div></div></div>')
  return out.join('')
}

const SIDE_LINKS = [['Sobre Nós', 'sobre-nos'], ['Notícias', 'noticias'], ['Elétricos', 'eletricos'], ['Usados', 'usados'],
  ['Aluguer Operacional', 'aluguer-operacional'], ['Recrutamento', 'recrutamento'], ['Merchandising', 'merchandising'], ['Contactos', 'contactos']]

function header() {
  const h = []
  h.push('<header class="navWhite" id="siteHeader">')
  // barra desktop
  h.push('<div class="container-fluid desktopMenu"><div class="row justify-content-center"><div class="col-12 col-xxl-10 headerBarCol"><div class="navMenu">' +
    `<a href="${BASE}"><img src="${BASE}/storage/company/certoma-azul-menu_2023-02-07-16-41-14.svg" class="logo" alt="Certoma">` +
    `<img src="${BASE}/storage/company/certoma-branco-menu_2023-02-07-16-41-14.svg" class="logoAlternative" alt="Certoma"></a>` +
    '<div class="navList">')
  for (const [sid, name] of SECTORS) {
    h.push(`<a class="navItem ls4" role="button" tabindex="0" data-action="toggle-product" data-n="${sid}">${e(name)}</a>`)
  }
  h.push(`<a href="${BASE}/pedir-orcamento" class="btnOrcamento">Pedir Orçamento</a>` +
    `<a class="navItem icon20" role="button" tabindex="0" aria-label="Lista de desejos" data-action="toggle-product" data-n="0">${ico('heart')}</a>` +
    `<a class="navItem icon20" role="button" tabindex="0" aria-label="Pesquisar" data-action="open-search">${ico('search')}</a>` +
    '<div class="menuBtn" role="button" tabindex="0" aria-label="Menu" data-action="open-menu"><div class="icon-left"></div><div class="icon-right"></div></div>' +
    '</div></div></div></div></div>')
  // painel lateral
  h.push(`<div class="menuRight"><div class="closeBtn ms-auto" data-action="close-menu" role="button" aria-label="Fechar">${ico('times')}</div><div class="spacer30"></div>`)
  for (const [label, path] of SIDE_LINKS) h.push(`<div class="rightItem ls4"><a href="${BASE}/${path}">${label}</a></div>`)
  h.push('<div class="spacer30"></div>' +
    `<div class="bold d-flex align-items-center"><span class="phoneIcon">${ico('phone')}</span>` +
    '<a href="tel:+351231947620" class="ms-3 t18"><span class="regular">(+351)</span> 231 947 620<br><small class="light t12">Chamada para rede fixa nacional</small></a></div>' +
    '<div class="spacer30"></div>' +
    `<div class="rightItem"><small class="light t12"><a href="${BASE}/contactos#contactForm" class="t14 poppins semibold">FORMULÁRIO DE CONTACTO</a></small></div>` +
    '<div class="spacer30"></div>' + socials(true) + '</div>')
  // mega menus
  h.push('<div class="menuProduct">' + SECTORS.map(megaMenu).join('') + '</div>')
  // lista de desejos
  h.push('<div class="menuProduct"><div class="menuProductContent" id="menuProduct-0"><div class="menuProductLeft"><div class="menuProductClose closeBtn" data-action="close-product" role="button" aria-label="Fechar">' + ico('times') + '</div>' +
    '<div class="container-fluid h-100"><div class="row justify-content-center"><div class="col-12 col-xxl-8 col-lg-10"><div>' +
    '<div class="spacer60 md-spacer0"></div>' +
    '<div class="t80 poppins extralight text-center text-uppercase">Lista de desejos</div>' +
    '<div class="spacer60 md-spacer30 xs-spacer30"></div>' +
    '<p class="text-center c-gray" data-role="wish-empty">Ainda não adicionou produtos à lista.</p>' +
    '<div class="row mt-4"><div class="col-12 d-flex justify-content-center">' +
    '<a class="btnTransparent mobileWidth100 d-flex align-items-center" href="#">Enviar a um amigo</a></div></div>' +
    '<div class="spacer60 md-spacer30"></div>' +
    `<div class="row mt-4"><div class="col-12 text-center"><a class="btnBlue printBtn" href="#">Imprimir lista</a> <a class="btnBlue printBtn" href="${BASE}/contactos#contactForm">Pedir mais informações</a></div></div>` +
    '</div></div></div></div></div></div></div>')
  // pesquisa
  h.push('<div class="searchModal" id="searchModal"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">' +
    '<div class="spacer30 md-spacer0"></div>' +
    `<div class="closeBtn ms-auto hiddenTablet" data-action="close-search" role="button" aria-label="Fechar">${ico('times')}</div>` +
    '<div class="row justify-content-center"><div class="col-12 col-xxl-8"><div class="spacer60 md-spacer0"></div>' +
    '<form action="#" onsubmit="return false"><div class="mobileSearchTitle">' +
    `<div class="closeBtn" data-action="close-search" role="button" aria-label="Fechar">${ico('times')}</div>` +
    '<label class="t25 light text-uppercase" for="searchInput">Pesquisar</label></div>' +
    `<div class="formSearchInput"><input id="searchInput" type="text" placeholder="O que procura?" autocomplete="off"><button type="submit" aria-label="Pesquisar">${ico('search')}</button></div></form>` +
    '</div></div></div></div></div></div>')
  // barra móvel
  h.push('<div class="mobileMenu">' +
    `<a href="${BASE}"><img src="${BASE}/storage/company/certoma-azul-menu_2023-02-07-16-41-14.svg" class="logo" alt="Certoma">` +
    `<img src="${BASE}/storage/company/certoma-branco-menu_2023-02-07-16-41-14.svg" class="logoAlternative" alt="Certoma"></a>` +
    '<div class="mobileIconList">' +
    `<a class="iconMobile" role="button" tabindex="0" aria-label="Lista de desejos" data-action="toggle-product" data-n="0">${ico('heart')}</a>` +
    `<a class="iconMobile" role="button" tabindex="0" aria-label="Pesquisar" data-action="open-search">${ico('search')}</a>` +
    '<div class="menuBtn" role="button" tabindex="0" aria-label="Menu" data-action="mobile-menu"><div class="icon-left"></div><div class="icon-right"></div></div>' +
    '</div></div>')
  h.push('<div id="mainMobile" class="mobileMenuTab">')
  for (const [sid, name] of SECTORS) {
    h.push(`<div class="itemMenuMobile" role="button" tabindex="0" data-action="mobile-tab" data-tab="product-${sid}">${e(name)}</div>`)
  }
  h.push('<div class="itemMenuMobile" role="button" tabindex="0" data-action="mobile-tab" data-tab="aCertoma">A Certoma</div></div>')
  h.push('<div id="aCertoma" class="mobileMenuTab"><div class="mobileTabTitle"><div class="closeBtn" data-action="mobile-tab" data-tab="mainMobile" role="button" aria-label="Voltar">' + ico('arrow-left') + '</div>A Certoma</div>')
  for (const [label, path] of SIDE_LINKS) h.push(`<a class="itemMenuMobile" href="${BASE}/${path}">${label}</a>`)
  h.push('</div>')
  for (const [sid, name, cats] of SECTORS) {
    h.push(`<div id="product-${sid}" class="mobileMenuTab"><div class="mobileTabTitle"><div class="closeBtn" data-action="mobile-tab" data-tab="mainMobile" role="button" aria-label="Voltar">${ico('arrow-left')}</div>${e(name)}</div>`)
    for (const [, cname] of cats) h.push(`<div class="itemMenuMobile finalItem">${e(cname)}</div>`)
    h.push('</div>')
  }
  h.push('</header>')
  return h.join('')
}

function socials(menu = false) {
  const items = [['facebook', 'facebook-f', 'https://www.facebook.com/CertomaPt', 'Facebook'],
    ['instagram', 'instagram', 'https://www.instagram.com/certoma/', 'Instagram'],
    ['linkedin', 'linkedin-in', 'https://www.linkedin.com/company/certoma/', 'LinkedIn'],
    ['twitter', 'twitter', 'https://twitter.com/certomapt', 'Twitter'],
    ['youtube', 'youtube', 'https://www.youtube.com/channel/UC48nqUNgckrjeb3-yc0xo7g', 'YouTube']]
  const out = ['<div class="d-flex align-items-center' + (menu ? '' : ' justify-content-center justify-content-md-start') + '">']
  items.forEach(([cls, icon, url, label], i) => {
    const me = i === items.length - 1 ? '' : ' me-2'
    const aos = menu ? '' : ' data-aos="fade-up"' + (i ? ` data-aos-delay="${i * 100}"` : '')
    out.push(`<a href="${url}" target="_blank" rel="noopener" aria-label="${label}" class="socialIcon ${cls}${me}"${aos}>${ico(icon)}</a>`)
  })
  out.push('</div>')
  return out.join('')
}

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

// ---------------------------------------------------------------- rodapé
function footer() {
  const f = []
  f.push('<footer class="bg-lightGray"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">' +
    '<div class="spacer90 xs-spacer60"></div><div class="row">')
  f.push('<div class="col-md-6 col-lg-3">' +
    `<img src="${BASE}/storage/company/certoma-footer_2023-02-08-11-06-37.svg" class="logo d-block mx-auto mx-md-0" alt="Certoma - Comércio Técnico De Máquinas Lda Logo Footer" data-aos="fade-right">` +
    '<div class="spacer60 xs-spacer30"></div>' + socials() + '<div class="xs-spacer30"></div></div>')
  const col = (title, body, first = false) =>
    '<div class="col-md-6 col-lg mobileCollapseFooter' + (first ? ' firstCollapse' : '') + '"><div class="md-spacer30 xs-spacer0"></div>' +
    `<p class="t14 text-uppercase bold ls4" data-action="collapse-footer" data-aos="fade-up">${title}</p><div class="spacer30 xs-spacer0"></div>${body}</div>`
  const links = (items) =>
    '<ul class="footerItemList t14 text-uppercase ls4">' + items.map(([t, u]) => `<li><a href="${u}" data-aos="fade-up">${t}</a></li>`).join('') + '</ul>'
  f.push(col('Serviços', links([['Assistência e Manutenção', BASE + '/assistencia-e-manutenção'], ['Aluguer Operacional', BASE + '/aluguer-operacional']]), true))
  f.push(col('Informações', links([['Notícias', BASE + '/noticias'], ['Catálogos', BASE + '/catalogos'], ['Marcas', BASE + '/sobre-nos#brands'],
    ['CAMPANHAS', BASE + '/campanhas'], ['AVALIAÇÃO DE FORNECEDORES', BASE + '/avaliacao-de-fornecedores']])))
  const contacts = [['Comercial', 'vendas@certoma.pt'], ['Marketing', 'marketing@certoma.pt'], ['Administrativo', 'contabilidade@certoma.pt'], ['Assistência Técnica', 'posvenda@certoma.pt']]
  f.push(col('Contactos', '<ul class="footerItemList t14 ls4">' + contacts.map(([n, m]) => `<li data-aos="fade-up">${n}<br><a href="mailto:${m}" class="linkBlue">${m}</a></li>`).join('') + '</ul>'))
  f.push('<div class="col-md-12 col-lg mt-3 mt-md-0 newsletterMobile"><div class="md-spacer30 xs-spacer0"></div>' +
    '<p class="t14 text-uppercase bold ls4" data-aos="fade-up">Subscreva a nossa newsletter</p><div class="spacer30"></div>' +
    '<form id="newsletter" novalidate><div class="position-relative" data-aos="fade-up">' +
    '<input class="footerInput t18" type="text" placeholder="Email" name="email" aria-label="Email" autocomplete="email">' +
    `<button type="submit" id="submitNewsletter" aria-label="Subscrever">${ico('arrow-right')}</button></div><div class="spacer15"></div>` +
    '<label class="main t14 position-relative" data-aos="fade-up"><input type="checkbox" name="rgpd" class="me-2" id="rgpd"> Aceito os&nbsp;' +
    `<a href="${BASE}/politica-de-privacidade" target="_blank" rel="noopener">Política de Privacidade</a></label><div class="spacer15"></div>` +
    '<div id="returnNewsletter" class="alert" style="display:none" role="status"></div></form></div></div>')
  f.push('<div class="spacer60 md-spacer30"></div><div class="row certificados align-items-center gx-0 gx-xxl-5">')
  f.push('<div class="col-lg-2 order-3 order-sm-1"><div class="md-spacer30 xs-spacer0"></div>' +
    `<img src="${BASE}/images/Logo-Empresas-Familiares-Preto.png" width="260" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="Logo Empresas Familiares" data-aos="fade-up"></div>`)
  f.push('<div class="col-lg-2 order-4 order-sm-2" style="padding-right:20px"><div class="md-spacer30 xs-spacer0"></div>' +
    `<img src="${BASE}/images/SGS-PME.svg" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="SGS PME" data-aos="fade-up"></div>`)
  f.push('<div class="col-lg-2 order-2 order-sm-3"><div class="md-spacer30 xs-spacer0"></div><a href="https://www.livroreclamacoes.pt/INICIO/" target="_blank" rel="noopener">' +
    `<img src="${BASE}/images/Livro-Reclamacoes.svg" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="Livro de Reclamações" data-aos="fade-up"></a><div class="md-spacer30 xs-spacer0"></div></div>`)
  f.push('<div class="col-lg-6 order-1 order-sm-4 text-center text-xxl-start">' +
    `<a href="${BASE}/politica-de-privacidade" class="mb-0 text-uppercase t14 medium c-black me-4" data-aos="fade-up">Política de Privacidade</a> ` +
    `<a href="${BASE}/cookies" class="mb-0 text-uppercase t14 medium c-black me-4" data-aos="fade-up">Política de qualidade</a></div></div>`)
  f.push('<div class="spacer60 md-spacer30"></div><hr class="footerHr"><div class="spacer30 md-spacer15"></div>' +
    '<div class="d-flex justify-content-between align-items-center copyrights"><div><p class="c-black t12 regular">© Copyright 2023 Certoma - Comércio Técnico De Máquinas Lda | Todos os direitos reservados.</p></div>' +
    '<div><p class="c-black t12 regular"> developed by <a href="https://critec.pt" target="_blank" rel="noopener" class="critec">critec</a></p></div></div>' +
    '<div class="spacer30 md-spacer15"></div></div></div></div></footer>')
  return f.join('')
}

/** Botão flutuante "Liguem-me grátis" (o ícone do original está partido, por isso o botão é invisível). */
function chatWidget() {
  const icon = `${BASE}/images/iconphone.svg`
  return '<div class="btnChat">' +
    `<img src="${icon}" class="pointer" alt="" data-action="open-chat">` +
    '<div class="chatContent">' +
    `<div class="d-flex t25 poppins light"><img src="${icon}" height="25" class="me-4" alt="">Liguem-me grátis</div>` +
    '<div class="spacer15"></div><div class="t18 c-darkGray">Dias úteis<br> 09h00-12h30 às 14h00-18h30</div><div class="spacer15"></div>' +
    '<form class="formBuild" id="formBuild-2" novalidate>' +
    '<div class="formBuild-input" data-aos="fade-up"><label for="chatNome">Nome</label><input type="text" name="nome" id="chatNome"></div>' +
    '<div class="formBuild-input" data-aos="fade-up"><label for="chatTel">Telefone</label><input type="number" name="telefone" id="chatTel"></div>' +
    '<button type="button" id="submitForm-2" data-action="chat-send" data-aos="fade-up">Enviar</button>' +
    '<div class="spacer15"></div><div id="returnResult-2" class="alert" style="display:none" role="status"></div></form>' +
    '<div class="spacer15"></div>' +
    `<div class="closeBtn ms-auto" data-action="close-chat" role="button" tabindex="0" aria-label="Fechar">${ico('times')}</div>` +
    '</div></div>'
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
writeFileSync(out, PAGE, 'utf8')
console.log(out, 'escrito:', [...PAGE].length, 'caracteres', ARGS.cms ? `(CMS: ${ARGS.cms})` : '(dados fixos)')
