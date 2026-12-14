/**
 * Partes comuns a todas as páginas: ícones, cabeçalho (com menus), rodapé e botão de chamada.
 * Usado por build.mjs (página inicial) e build-pages.mjs (páginas interiores).
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

/** Versão dos ficheiros CSS/JS (resumo do conteúdo): vai no endereço (?v=…), para o browser e o Cloudflare
 *  irem buscar a versão nova sempre que um ficheiro muda, em vez de mostrarem a antiga guardada em cache. */
export const ASSET_V = (() => {
  const h = createHash('sha1')
  for (const f of ['css/home.css', 'css/grid.css', 'css/pages.css', 'js/home.js', 'js/pages.js']) {
    const p = join(HERE, 'assets', f)
    if (existsSync(p)) h.update(readFileSync(p))
  }
  return h.digest('hex').slice(0, 10)
})()
export const BASE = 'https://www.certoma.pt'

// ---------------------------------------------------------------- ícones
const ICONS = JSON.parse(readFileSync(join(HERE, 'assets', 'icons-cache.json'), 'utf8')) // nome -> [viewBox, path]

// ícones de traço fino desenhados à mão (o original usa Font Awesome Pro "light"/"regular").
// Atributos de apresentação diretamente nos elementos: as regras CSS do documento não alcançam o conteúdo de <symbol> dentro de <use>.
const strokeIcon = (id, vb, body, sw) =>
  `<symbol id="i-${id}" viewBox="${vb}"><g fill="none" stroke="currentColor" stroke-width="${sw}" ` +
  `stroke-linecap="round" stroke-linejoin="round">${body}</g></symbol>`
// calibrados contra os glifos do original (FA7 Pro: long-arrow / xmark Light, magnifying-glass Regular); viewBox 200x160 = caixa 1.25em x 1em
const VB = '0 0 200 160'
export const SPRITE =
  '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
  Object.entries(ICONS).map(([k, [vb, d]]) => `<symbol id="i-${k}" viewBox="${vb}"><path d="${d}"/></symbol>`).join('') +
  [
    strokeIcon('arrow-right', VB, '<path d="M15 79.5H185M140.5 35 185 79.5 140.5 124"/>', 10),
    strokeIcon('arrow-left', VB, '<path d="M185 79.5H15M59.5 35 15 79.5 59.5 124"/>', 10),
    strokeIcon('times', VB, '<path d="M45 25 155 135M45 135 155 25"/>', 10),
    strokeIcon('file', VB, '<path d="M62 12H112L142 42V148H62ZM112 12V42H142"/>', 8),
    strokeIcon('search', VB, '<circle cx="84.5" cy="64.5" r="57"/><path d="M124.8 104.8 171.5 151.5"/>', 15),
    strokeIcon('sliders', '0 0 24 24', '<path d="M3 7h9M16 7h5M3 17h5M12 17h9"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>', 1.3),
    strokeIcon('play', '0 0 24 24', '<path d="M7.5 4.8v14.4L19 12Z"/>', 1.4),
    strokeIcon('chevron-left', VB, '<path d="M125 25 70 80l55 55"/>', 10),
    strokeIcon('chevron-right', VB, '<path d="M75 25l55 55-55 55"/>', 10),
    strokeIcon('phone', '0 0 24 24', '<path d="M5 3.5h4l1.6 4.2-2.3 1.5a11 11 0 0 0 6.5 6.5l1.5-2.3 4.2 1.6v4a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z"/>', 1.3),
  ].join('') +
  '</defs></svg>'

export const ico = (name, extra = '') => `<i class="${('fa ' + extra).trim()}"><svg aria-hidden="true"><use href="#i-${name}"/></svg></i>`

// mesmo comportamento do html.escape do Python (&, <, >, aspas simples e duplas)
export const e = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')


// ---------------------------------------------------------------- catálogo a partir do CMS
export async function cmsGet(base, path, params) {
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
export const refId = (x) => (x && typeof x === 'object' ? x.id : x)

/**
 * Lê categorias e produtos do CMS e devolve os setores na mesma forma que loadFixedData():
 * [[id, nome, subcategorias, título da lista, filtros, produtos], …]; cada produto leva ainda, em 7.º, o id da
 * subcategoria a que pertence (ou null: aparece na lista por omissão do setor, a 1.ª categoria).
 */
/** Categorias e produtos do CMS pela ordem de arrastar do admin: setores (lista das Categorias), subcategorias
 *  (lista "Subcategorias" de cada setor) e produtos (lista "Produtos" de cada subcategoria; entre subcategorias
 *  diferentes, pela ordem das subcategorias). Usado pelo menu, pela página inicial e pelas páginas de categoria. */
export async function cmsCatalogDocs(cms, q) {
  // só o que está Online (campo "online"; vazio conta como online). Um setor offline esconde as suas
  // subcategorias; um produto só aparece se estiver online e em pelo menos uma categoria visível.
  const allCats = (await cmsGet(cms, '/api/categories', { sort: '_order', ...q })).docs
  const visible = new Set()
  for (const c of allCats) if (c.online !== false && !refId(c.parent)) visible.add(c.id)
  for (const c of allCats) if (c.online !== false && visible.has(refId(c.parent))) visible.add(c.id)
  const cats = allCats.filter((c) => visible.has(c.id))
  const prods = (await cmsGet(cms, '/api/products', { sort: '_products_products_order', ...q })).docs
    .filter((p) => p.online !== false && (p.categories || []).some((x) => visible.has(refId(x))))
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)   // chaves de ordem: comparar como texto simples
  const key = (k) => k ?? '\uffff'                       // sem chave = no fim
  const sectors = cats.filter((c) => !c.parent)
  const ordered = []
  for (const s of sectors) {
    ordered.push(s)
    ordered.push(...cats.filter((c) => refId(c.parent) === s.id).sort((a, b) => cmp(key(a._categories_subcategories_order), key(b._categories_subcategories_order))))
  }
  for (const c of cats) if (!ordered.includes(c)) ordered.push(c)
  const pos = new Map(ordered.map((c, i) => [c.id, i]))
  const rank = (p) => Math.min(...(p.categories || []).map((x) => pos.get(refId(x)) ?? 1e9), 1e9)
  prods.sort((a, b) => rank(a) - rank(b) || cmp(key(a._products_products_order), key(b._products_products_order)))
  return { cats: ordered, prods }
}

export async function loadCmsCatalog(cms, locale, mediaBase) {
  const q = { locale, limit: '1000', depth: '1' }
  const { cats, prods } = await cmsCatalogDocs(cms, q)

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

  const productRow = (p, own) => [
    `${p.legacyId || p.id}/${p.slug}`, p.name, p.shortText || '', media(p.cover, p.legacyCoverUrl), p.filterLabel || '', p.electric ? 1 : 0, own ? domId(own) : null,
  ]

  const sectors = sectorDocs.map((sec) => {
    const kids = children.get(sec.id) || []
    const ids = new Set([sec.id, ...kids.map((k) => k.id)])
    const items = prods
      .filter((p) => (p.categories || []).some((x) => ids.has(refId(x))))
      .map((p) => productRow(p, kids.find((k) => (p.categories || []).some((x) => refId(x) === k.id))))
    const title = sec.menuListTitle || (kids.length ? kids[0].name : sec.name)
    const filters = ['TUDO', ...(sec.menuFilters || []).map((f) => f.label)]
    const catHref = (k) => `${BASE}/categorias/${sec.slug}/${k.slug}`
    return [domId(sec), sec.name, kids.map((k) => [domId(k), k.name, catHref(k)]), title, filters, items, `${BASE}/categorias/${sec.slug}`]
  })

  return { cats, prods, sectors, media, domId, byId, prodById: new Map(prods.map((p) => [p.id, p])) }
}

/** Setores do menu a partir dos dados fixos (os mesmos que o seed põe no CMS): [[id, nome, categorias, título, filtros, produtos], …] */
export function loadFixedData() {
  const d = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'home-data.json'), 'utf8'))
  const FILES = d.filesBase
  // catálogo completo (todas as subcategorias e produtos, com endereços novos): cms/src/seed/catalog.json
  const catFile = join(HERE, 'cms', 'src', 'seed', 'catalog.json')
  const cat = existsSync(catFile) ? JSON.parse(readFileSync(catFile, 'utf8')) : null
  const sectors = d.sectors.map((s) => {
    const cs = cat?.sectors.find((x) => x.legacyId === s.legacyId)
    if (!cs) {
      return [s.legacyId, s.name, s.categories.map((c) => [c.legacyId, c.name]), s.menuListTitle, ['TUDO', ...s.menuFilters],
        s.products.map((p) => [p.path, p.name, p.shortText || '', FILES + p.cover, p.filterLabel || '', p.electric ? 1 : 0])]
    }
    const subIds = new Set(cs.subcategories.map((c) => c.legacyId))
    const menuName = new Map(s.categories.map((c) => [c.legacyId, c.name])) // o menu mostra os nomes como no site
    return [
      s.legacyId,
      s.name,
      cs.subcategories.map((c) => [c.legacyId, menuName.get(c.legacyId) || c.name, `${BASE}/categorias/${cs.slug}/${c.slug}`]),
      s.menuListTitle,
      ['TUDO', ...s.menuFilters],
      cat.products.filter((p) => subIds.has(p.subcategory) || (p.alsoIn || []).some((x) => subIds.has(x))).map((p) => [
        `${p.legacyId}/${p.slug}`, p.name, p.shortText || '', p.cover ? cat.filesBase + p.cover : '', p.filterLabel || '', p.electric ? 1 : 0,
        subIds.has(p.subcategory) ? p.subcategory : (p.alsoIn || []).find((x) => subIds.has(x)), // subcategoria neste setor
      ]),
      `${BASE}/categorias/${cs.slug}`,
    ]
  })
  return { data: d, FILES, sectors }
}

/** Devolve cabeçalho, rodapé e botão de chamada. SECTORS = [[id, nome, categorias, título, filtros, produtos], …] */
export function createLayout(SECTORS) {
  // ---------------------------------------------------------------- cabeçalho
  function megaMenu(sec) {
    const [sid, , cats, title, filters, items] = sec
    const out = []
    out.push(`<div class="menuProductContent" id="menuProduct-${sid}"><div class="menuProductLeft">`)
    out.push(`<div class="menuProductClose closeBtn" data-action="close-product" role="button" aria-label="Fechar">${ico('times')}</div>`)
    out.push('<div class="container-fluid h-100"><div class="row h-100"><div class="col-12 col-xxl-11 offset-xxl-1"><div class="row h-100">')
    out.push(`<div class="col-4" id="subMenu-${sid}"><div class="spacer60"></div>`)
    cats.forEach(([cid, cname, chref], i) => {
      out.push(`<div class="mb30"><span class="linkLine${i === 0 ? ' active' : ''}" data-action="load-products" data-cat="${cid}" data-sector="${sid}" data-first="${i === 0 ? 1 : 0}"${chref ? ` data-href="${chref}"` : ''}>${e(cname)}</span></div>`)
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
    // a lista mostra os produtos da subcategoria escolhida à esquerda (a 1.ª ao abrir); o título liga à página dela
    const firstCat = cats[0] ? String(cats[0][0]) : ''
    const firstHref = cats[0] && cats[0][2]
    out.push(`<div class="col-12 scrollMenuProduct"><div class="row filterProducts" data-sub="${e(firstCat)}">`)
    out.push(`<div class="col-12"><div class="spacer60"></div><div class="text-center poppins light t50 text-uppercase">` +
      (firstHref ? `<a href="${firstHref}" data-role="list-title">${e(title)}</a>` : `<span data-role="list-title">${e(title)}</span>`) + '</div></div>')
    for (const [href, pname, sub, img, flt, ele, own] of items) {
      const ownId = own == null ? firstCat : String(own)
      out.push(`<div class="col-12 col-md-4 productMenuOff" data-filter="${e(flt)}" data-sub="${e(ownId)}"${ownId !== firstCat ? ' hidden' : ''}><div class="spacer30"></div>` +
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

  function header({ inner = false } = {}) {
    const h = []
    h.push(`<header${inner ? ' data-solid' : ' class="navWhite"'} id="siteHeader">`)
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
    // pesquisa (assets/js/home.js; índice em search-index.js e texto dos produtos em search-content.js, de build-categories.mjs)
    //  1) barra vazia: carrossel de produtos em destaque   2) a escrever: categorias por baixo da barra
    //  3) Enter/lupa: vista de resultados com os produtos que contêm o que se pesquisou
    h.push('<div class="searchModal" id="searchModal"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">' +
      '<div class="spacer30 md-spacer0"></div>' +
      `<div class="closeBtn searchClose ms-auto hiddenTablet" data-action="close-search" role="button" aria-label="Fechar">${ico('times')}</div>` +
      '<div class="searchStartView"><div class="row justify-content-center"><div class="col-12 col-xxl-8"><div class="spacer60 md-spacer0"></div>' +
      '<form action="#" class="searchForm" role="search"><div class="mobileSearchTitle">' +
      `<div class="closeBtn" data-action="close-search" role="button" aria-label="Fechar">${ico('times')}</div>` +
      '<label class="t25 light text-uppercase" for="searchInput">Pesquisar</label></div>' +
      `<div class="formSearchInput"><input id="searchInput" type="text" placeholder="O que procura?" autocomplete="off" aria-controls="searchDrop"><button type="submit" aria-label="Pesquisar">${ico('search')}</button></div>` +
      '<div class="searchDrop" id="searchDrop" hidden></div></form>' +
      '</div></div>' +
      '<div class="searchResults" id="searchResults"></div></div>' +
      '<div class="searchView" id="searchView" hidden aria-live="polite"></div>' +
      '</div></div></div></div>')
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
      for (const [, cname, chref] of cats) h.push(chref ? `<a class="itemMenuMobile finalItem" href="${chref}">${e(cname)}</a>` : `<div class="itemMenuMobile finalItem">${e(cname)}</div>`)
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

  // ---------------------------------------------------------------- rodapé
  function footer() {
    const f = []
    f.push('<footer class="bg-lightGray"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">' +
      '<div class="spacer90 xs-spacer60"></div><div class="row">')
    f.push('<div class="col-md-6 col-lg-3">' +
      `<img loading="lazy" decoding="async" src="${BASE}/storage/company/certoma-footer_2023-02-08-11-06-37.svg" class="logo d-block mx-auto mx-md-0" alt="Certoma - Comércio Técnico De Máquinas Lda Logo Footer" data-aos="fade-right">` +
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
      `<img loading="lazy" decoding="async" src="${BASE}/images/Logo-Empresas-Familiares-Preto.png" width="260" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="Logo Empresas Familiares" data-aos="fade-up"></div>`)
    f.push('<div class="col-lg-2 order-4 order-sm-2" style="padding-right:20px"><div class="md-spacer30 xs-spacer0"></div>' +
      `<img loading="lazy" decoding="async" src="${BASE}/images/SGS-PME.svg" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="SGS PME" data-aos="fade-up"></div>`)
    f.push('<div class="col-lg-2 order-2 order-sm-3"><div class="md-spacer30 xs-spacer0"></div><a href="https://www.livroreclamacoes.pt/INICIO/" target="_blank" rel="noopener">' +
      `<img loading="lazy" decoding="async" src="${BASE}/images/Livro-Reclamacoes.svg" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="Livro de Reclamações" data-aos="fade-up"></a><div class="md-spacer30 xs-spacer0"></div></div>`)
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


  return { header, footer, chatWidget, socials, sectors: SECTORS }
}

/** Troca ligações para o site real por ficheiros locais, para as páginas já recriadas navegarem entre si.
 *  clean = true (servidor): endereços limpos, "/" para o início e "/contactos" em vez de "contactos.html". */
export function localLinks(html, files, clean = false) {
  // files: { 'contactos': 'contactos.html', '': 'index.html', … }
  // rel="canonical" fica sempre absoluto (https://www.certoma.pt/…): o Google pede endereços completos
  return html.replace(/href="\/(produtos\/\d+\/[^"#?/]+)\/?"/g, (m, path) => `href="${BASE}/${path}"`) // "/produtos/{id}/{slug}" (ex.: botões do CMS) trata-se como o endereço completo
    // ?query fica (ex.: /pedir-orcamento?produto=riley-robot escolhe o produto no formulário)
    .replace(/(?<!rel="canonical" )href="https:\/\/www\.certoma\.pt(\/[^"#?]*)?(\?[^"#]*)?(#[^"]*)?"/g, (m, path, query, hash) => {
    const key = linkKey(path)
    const f = files[key]
    if (!f) return m
    return `href="${clean ? '/' + f.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '') : f}${query || ''}${hash || ''}"`
  })
}

/** Caminho do site antigo -> chave do mapa de ligações. Os produtos no site antigo são /produtos/{id}/{slug};
 *  no novo são /produtos/{slug}, por isso o id cai (menu, destaques do início, textos do CMS com endereços antigos). */
export function linkKey(path) {
  return (path || '').replace(/^\//, '').replace(/\/+$/, '').replace(/^produtos\/\d+\/([^/]+)$/, 'produtos/$1')
}

/** Importa todas as páginas interiores (pages/*.mjs; os ficheiros que começam por "_" são ajudas). */
export async function loadPages() {
  const dir = join(HERE, 'pages')
  const pages = []
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.mjs') && !f.startsWith('_')).sort())
    pages.push((await import(pathToFileURL(join(dir, f)).href)).default)
  return pages
}

/** Mapa "caminho no site real" -> ficheiro local, para localLinks(). */
export function pageLinks(pages, sectors = []) {
  const links = { '': 'index.html' }
  for (const p of pages) links[p.slug] = p.file || p.slug + '.html'
  links['assistencia-e-manutenção'] = links['assistencia-e-manutencao'] || links['assistencia-e-manutenção']
  // passo 8 (build-categories.mjs → content-pages.mjs): notícias, catálogos e usados passam a ser páginas do site novo
  for (const slug of ['noticias', 'catalogos', 'usados']) links[slug] = slug + '.html'
  // páginas de categoria (build-categories.mjs): /categorias/{setor} e /categorias/{setor}/{subcategoria}
  for (const [sid, , cats = [], , , , shref] of sectors) {
    if (shref) links[shref.replace(BASE + '/', '')] = shref.replace(BASE + '/', '') + '.html'
    for (const [, , chref] of cats) if (chref) links[chref.replace(BASE + '/', '')] = chref.replace(BASE + '/', '') + '.html'
  }
  // páginas de produto (build-categories.mjs): /produtos/{slug}; os itens do menu trazem "{id}/{slug}"
  for (const sec of sectors) for (const [href] of sec[5] || []) {
    const slug = String(href).split('/').pop()
    if (slug) links['produtos/' + slug] = 'produtos/' + slug + '.html'
  }
  return links
}
