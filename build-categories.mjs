#!/usr/bin/env node
/**
 * Páginas de categoria do catálogo, o índice da pesquisa e as páginas provisórias de produto.
 *
 *   /categorias/{setor}                 5 páginas  (H1 = setor)
 *   /categorias/{setor}/{subcategoria}  29 páginas (H1 = subcategoria; grupos como H2; filtros na página)
 *   search-index.js                     índice da pesquisa do cabeçalho (categorias + produtos + palavras-chave)
 *   search-content.js                   texto das páginas de produto, para a pesquisa com Enter
 *   /produtos/{slug}                    página de produto (product-page.mjs, conteúdo em data/product-pages.json);
 *                                       só um produto sem esse conteúdo leva a página provisória que reencaminha para o site atual
 *
 * Uso:  node build-categories.mjs [--out pasta] [--cms http://127.0.0.1:3000 [--locale pt]] [--media-base URL]
 *                                 [--clean-urls] [--indexable]
 *   sem --cms      usa cms/src/seed/catalog.json (os mesmos dados que o "npm run seed" põe no CMS)
 *   --clean-urls   ligações /categorias/x (servidor); sem isto, ficheiros .html relativos (abrir no PC com duplo clique)
 *   --indexable    meta robots "index,follow" (só no lançamento); por omissão "noindex,nofollow" (site de testes)
 *
 * Título, descrição e introdução vêm dos campos SEO de cada categoria no CMS (ou do catalog.json).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { ASSET_V, BASE, SPRITE, cmsCatalogDocs, cmsGet, createLayout, e, loadCmsCatalog, linkKey, loadFixedData, pageLinks, refId } from './layout.mjs'
import { loadAllPages } from './page-blocks.mjs'
import { canonicalUrl, resolveSeo, seoHead } from './seo.mjs'
import { coverAlt, plain, productPageData, renderProduct } from './product-page.mjs'
import { hasCmsPage, pageDataFromCms } from './cms/src/lib/product-page-data.mjs'
import { htmlToLexical, lexicalToHtml, lexicalToPlain } from './cms/src/lib/rich-text.mjs'
import { NEWS_PER_PAGE, catalogListPage, catalogPage, jobPage, newsArticlePage, newsListPage, usedListPage } from './content-pages.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const { values: ARGS } = parseArgs({
  options: {
    out: { type: 'string', default: HERE }, cms: { type: 'string' }, locale: { type: 'string', default: 'pt' },
    'media-base': { type: 'string' }, 'clean-urls': { type: 'boolean', default: false }, indexable: { type: 'boolean', default: false },
  },
})
const OUT = resolve(ARGS.out)
const CLEAN = ARGS['clean-urls']
const STUB_MARK = '<!-- certoma:product-stub -->'

// ---------------------------------------------------------------- dados
/** Catálogo normalizado: [{ name, slug, seo, intro, tags, subs: [{ …, products }] }] */
async function loadCatalog() {
  if (!ARGS.cms) {
    const c = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'catalog.json'), 'utf8'))
    // imagem de cada setor = a do cartão do slider da página inicial (home-data.json)
    const home = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'home-data.json'), 'utf8'))
    const sectorImage = (s) => {
      const h = home.sectors.find((x) => x.legacyId === s.legacyId || x.name === s.name)
      return h?.image ? home.filesBase + h.image : ''
    }
    return c.sectors.map((s) => ({
      name: s.name, slug: s.slug, seo: { title: s.seoTitle, description: s.seoDescription }, intro: s.intro, tags: s.searchTags,
      pageTitle: '', banner: '', image: sectorImage(s),
      subs: s.subcategories.map((sub) => ({
        name: sub.name, slug: sub.slug, seo: { title: sub.seoTitle, description: sub.seoDescription }, intro: sub.intro, tags: sub.searchTags,
        pageTitle: '', banner: '',
        // um produto pode estar em várias subcategorias (alsoIn); o grupo só conta na principal
        products: c.products.filter((p) => p.subcategory === sub.legacyId || (p.alsoIn || []).includes(sub.legacyId)).map((p) => ({
          name: p.name, slug: p.slug, legacyId: p.legacyId, shortText: p.shortText, cover: p.cover ? c.filesBase + p.cover : '',
          filter: p.filterLabel, group: p.subcategory === sub.legacyId ? p.group : '', brand: p.brand, tags: p.searchTags, electric: p.electric, content: p.content || '',
          seo: { title: p.seoTitle || '', description: p.seoDescription || '' },
          used: !!p.used, usedLabel: p.used ? 'Usada' : '',
        })),
      })),
    }))
  }
  const mediaBase = (ARGS['media-base'] || ARGS.cms).replace(/\/+$/, '')
  const q = { locale: ARGS.locale, limit: '1000', depth: '1' }
  const { cats, prods } = await cmsCatalogDocs(ARGS.cms, q)
  const media = (m, legacy) => (m && typeof m === 'object' && m.url ? (m.url.startsWith('http') ? m.url : mediaBase + m.url) : legacy || '')
  const tags = (t) => String(t || '').split(',').map((x) => x.trim()).filter(Boolean)
  const sectors = cats.filter((c) => !c.parent)
  return sectors.map((s) => {
    const subs = cats.filter((c) => refId(c.parent) === s.id)
    return {
      name: s.name, slug: s.slug, seo: s.seo || {}, intro: s.intro || '', tags: tags(s.searchTags),
      pageTitle: s.pageTitle || '', banner: media((s.banner || [])[0]), image: media(s.image, s.legacyImageUrl),
      subs: subs.map((sub) => ({
        name: sub.name, slug: sub.slug, seo: sub.seo || {}, intro: sub.intro || '', tags: tags(sub.searchTags),
        pageTitle: sub.pageTitle || '', banner: media((sub.banner || [])[0]),
        // produto principal (CMS): a imagem dele representa a subcategoria noutras páginas
        mainCover: (() => {
          const id = refId((sub.mainProduct || [])[0])
          const p = id != null && prods.find((x) => x.id === id)
          return p ? media(p.cover, p.legacyCoverUrl) : ''
        })(),
        products: prods.filter((p) => (p.categories || []).some((x) => refId(x) === sub.id)).map((p) => ({
          name: p.name, slug: p.slug, legacyId: p.legacyId, shortText: p.shortText || '', cover: media(p.cover, p.legacyCoverUrl),
          filter: p.filterLabel || '', group: refId((p.categories || [])[0]) === sub.id ? p.groupLabel || '' : '', // grupo só na 1.ª categoria
          brand: p.brand && typeof p.brand === 'object' ? p.brand.name : '',
          tags: tags(p.searchTags), electric: p.electric, content: richTextToPlain(p.description), seo: p.seo || {},
          imageAlts: p.imageAlts || [], id: p.id,
          // usados (passo 8): aparecem em /usados; a linha por baixo do nome diz "Usada · 2019 · 3500 h"
          used: !!p.isUsed, usedLabel: p.isUsed ? ['Usada', p.usedYear, p.usedHours ? `${p.usedHours} h` : ''].filter(Boolean).join(' · ') : '',
          // conteúdo da página (separador "Página do produto"); sem ele, a página usa a ficha antiga (product-pages.json)
          page: hasCmsPage(p) ? pageDataFromCms(p, media) : null,
        })),
      })),
    }
  })
}

/** Campo de texto rico do Payload (Lexical) -> texto simples, um parágrafo por linha. */
function richTextToPlain(rt) {
  const out = []
  const walk = (n) => {
    if (!n || typeof n !== 'object') return
    if (n.type === 'text' && n.text) out.push(n.text)
    for (const c of n.children || []) walk(c)
    if (['paragraph', 'heading', 'listitem', 'quote'].includes(n.type)) out.push('\n')
  }
  walk(rt?.root)
  return out.join('').replace(/[ \t]*\n+/g, '\n').trim()
}

/** Pesquisa (Definições › Pesquisa no CMS): produtos em destaque (slugs, pela ordem do admin). */
async function loadSearchSettings() {
  if (!ARGS.cms) {
    const c = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'catalog.json'), 'utf8'))
    const bySlug = new Map(c.products.map((p) => [p.legacyId, p.slug]))
    return { featured: (c.search?.featured || []).map((id) => bySlug.get(id)).filter(Boolean) }
  }
  const g = await cmsGet(ARGS.cms, '/api/globals/search-settings', { locale: ARGS.locale, depth: '1' })
  return { featured: (g.featuredProducts || []).map((p) => (p && typeof p === 'object' ? p.slug : null)).filter(Boolean) }
}

const catalog = await loadCatalog()
const searchSettings = await loadSearchSettings()
const { sectors: MENU } = ARGS.cms ? await loadCmsCatalog(ARGS.cms, ARGS.locale, ARGS['media-base'] || ARGS.cms) : loadFixedData()
const layout = createLayout(MENU)
const LINKS = pageLinks(await loadAllPages({ cms: ARGS.cms, locale: ARGS.locale }), MENU)

// ---------------------------------------------------------------- endereços
const depthOf = (path) => path.split('/').length - 1
/** Ligação a uma página do site recriado, a partir de uma página em `from`. path sem barra inicial ('' = início). */
const linkTo = (from, path) => {
  if (CLEAN) return '/' + path
  const root = '../'.repeat(depthOf(from))
  return root + (path ? path + '.html' : 'index.html')
}
const canonical = canonicalUrl
const rootOf = (from) => (CLEAN ? '/' : '../'.repeat(depthOf(from)))

/** Ligações do cabeçalho/rodapé (https://www.certoma.pt/…): páginas recriadas vão para o ficheiro/endereço local. */
function rewriteLinks(html, from) {
  return html.replace(/href="\/(produtos\/\d+\/[^"#?/]+)\/?"/g, (m, path) => `href="${BASE}/${path}"`) // "/produtos/{id}/{slug}" (ex.: botões do CMS) trata-se como o endereço completo
    .replace(/(?<!rel="canonical" )href="https:\/\/www\.certoma\.pt(\/[^"#]*)?(#[^"]*)?"/g, (m, path, hash) => {
    const key = linkKey(path)
    if (!(key in LINKS)) return m
    if (CLEAN) return `href="/${LINKS[key].replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}${hash || ''}"`
    return `href="${rootOf(from)}${LINKS[key]}${hash || ''}"`
  })
}

// ---------------------------------------------------------------- blocos de página
const sp = (n) => `<div class="spacer${n}"></div>`

/** Caminho (Início › Setor › Subcategoria), pequeno, por cima do título no topo da página. */
function breadcrumbs(from, trail) {
  const items = trail.map(([name, path], i) =>
    i === trail.length - 1 ? `<li aria-current="page">${e(name)}</li>` : `<li><a href="${linkTo(from, path)}">${e(name)}</a></li>`)
  return `<nav aria-label="Caminho"><ol class="breadcrumbs">${items.join('')}</ol></nav>`
}

/** Topo da página: imagem larga (CMS › Categorias › Imagem do topo; senão a do setor) com o caminho,
 *  o nome do setor (nas subcategorias), o título H1 e a introdução por cima. */
function hero(from, { trail, image, eyebrow, title, intro }) {
  return `<section class="categoryHero">${image ? `<img class="categoryHeroImg" src="${e(image)}" alt="" fetchpriority="high" decoding="async">` : ''}` +
    '<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10 categoryHeroContent">' +
    `${breadcrumbs(from, trail)}<div class="categoryHeroText">` +
    `${eyebrow ? `<div class="categoryEyebrow">${e(eyebrow)}</div>` : ''}<h1 class="pageTitle">${e(title)}</h1>` +
    `${intro ? `<p class="categoryIntro">${e(intro)}</p>` : ''}</div></div></div></div></section>`
}

function breadcrumbJsonLd(trail) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: canonical(path) })),
  }
}

function productCard(from, p) {
  const alt = coverAlt(p) // CMS › Produtos › Textos alternativos das imagens (vazio = nome e frase curta)
  return `<div class="col-12 col-md-6 col-lg-4" data-filter="${e(p.filter || '')}">${sp('30')}` +
    `<a href="${linkTo(from, 'produtos/' + p.slug)}" class="productMenuItem">` +
    `<div class="menuProductImg">${p.cover ? `<img src="${e(p.cover)}" alt="${e(alt)}" width="600" height="312" loading="lazy" decoding="async">` : ''}</div>` +
    '<div class="d-flex justify-content-between br-t mt-3 pt-3"><div class="me-2 productMenuName">' +
    `<div class="c-gray bold text-uppercase ls4">${e(p.name)}</div>${p.shortText ? `<div class="c-gray">${e(p.shortText)}</div>` : ''}</div></div></a>${sp('30')}</div>`
}

/** Cartões de subcategorias (imagem 16:9 do produto principal + nome), para "Mais em …" e a navegação dos setores. */
function categoryTiles(from, sectorSlug, subs, label) {
  return `<nav aria-label="${e(label)}" class="categoryTiles">${subs.map((x) => {
    const img = x.mainCover || x.products[0]?.cover || ''
    return `<a class="categoryTile" href="${linkTo(from, `categorias/${sectorSlug}/${x.slug}`)}">` +
      `<div class="categoryTileImg">${img ? `<img src="${e(img)}" alt="" loading="lazy" decoding="async">` : ''}</div>` +
      `<div class="categoryTileName">${e(x.name)}</div></a>`
  }).join('')}</nav>`
}

const grid = (from, products) => `<div class="row categoryGrid">${products.map((p) => productCard(from, p)).join('')}</div>`

function filterBar(products) {
  const values = [...new Set(products.map((p) => p.filter).filter(Boolean))]
  if (values.length < 2) return ''
  const radios = [['TUDO', ''], ...values.map((v) => [v, v])].map(([label, v], j) =>
    `<div class="d-flex align-items-center mx-md-3"><input type="radio" name="categoryFilter" id="categoryFilter-${j}" data-action="category-filter" value="${e(v)}"${j === 0 ? ' checked' : ''}><label for="categoryFilter-${j}">${e(label.toUpperCase())}</label></div>`)
  return `<div class="categoryFilter" role="group" aria-label="Filtrar produtos"><div class="align-items-center filterDesktop me-3">Filtrar por</div><div class="mobileFilter">${radios.join('')}</div></div>${sp('30')}`
}

const cta = (from) => `${sp('90 md-spacer60')}<div class="text-center"><p class="t25 poppins light text-uppercase">Precisa de ajuda a escolher?</p>${sp('30')}` +
  `<a class="btnBlue" href="${linkTo(from, 'pedir-orcamento')}">Pedir orçamento</a> <a class="btnTransparent" href="${linkTo(from, 'contactos')}#contactForm">Falar connosco</a></div>`


function sectorPage(s) {
  const path = `categorias/${s.slug}`
  const trail = [['Início', ''], [s.name, path]]
  const nav = s.subs.length > 1 ? `${sp('30')}${categoryTiles(path, s.slug, s.subs, `Subcategorias de ${s.name}`)}` : ''
  const sections = s.subs.map((sub) => {
    const href = linkTo(path, `${path}/${sub.slug}`)
    return `${sp('90 md-spacer60')}<div class="sectionHead"><h2 class="sectionTitle t50 poppins light text-uppercase"><a href="${href}">${e(sub.name)}</a></h2>` +
      `<a class="seeAll productNavItem" href="${href}">Ver ${sub.products.length === 1 ? 'o produto' : `os ${sub.products.length} produtos`}</a></div>${grid(path, sub.products)}`
  }).join('')
  const image = s.banner || s.image || s.subs.flatMap((x) => x.products)[0]?.cover
  return { path, trail, seo: s.seo, name: s.name, description: s.seo.description, image,
    hero: hero(path, { trail, image, title: s.pageTitle || s.name, intro: s.intro }),
    body: `${nav}${sections}${cta(path)}` }
}

function subPage(s, sub) {
  const path = `categorias/${s.slug}/${sub.slug}`
  const trail = [['Início', ''], [s.name, `categorias/${s.slug}`], [sub.name, path]]
  const groups = [...new Set(sub.products.map((p) => p.group || ''))]
  const content = groups.length > 1
    ? groups.map((g) => `${sp('60 md-spacer30')}<div class="sectionHead"><h2 class="sectionTitle t50 poppins light text-uppercase">${e(g || 'Outros')}</h2></div>` +
      grid(path, sub.products.filter((p) => (p.group || '') === g))).join('')
    : `${sp('30')}${grid(path, sub.products)}`
  const siblings = s.subs.filter((x) => x !== sub)
  const more = siblings.length
    ? `${sp('90 md-spacer60')}<div class="sectionHead"><h2 class="sectionTitle t25 poppins light text-uppercase">Mais em ${e(s.name)}</h2></div>${sp('30')}` +
      categoryTiles(path, s.slug, siblings, `Outras subcategorias de ${s.name}`) : ''
  const image = sub.banner || s.banner || s.image || sub.products[0]?.cover
  return { path, trail, seo: sub.seo, name: sub.name, description: sub.seo.description, image,
    hero: hero(path, { trail, image, eyebrow: s.name, title: sub.pageTitle || sub.name, intro: sub.intro }),
    body: `${filterBar(sub.products)}${content}${more}${cta(path)}` }
}

function shell(pg) {
  const root = rootOf(pg.path)
  const { title, description } = resolveSeo({ name: pg.name, seo: pg.seo })
  return `<!DOCTYPE html>
<html lang="pt-PT">
<head>
${seoHead({ title, description, path: pg.path, image: pg.image, indexable: ARGS.indexable, jsonLd: [breadcrumbJsonLd(pg.trail)] })}
<link rel="stylesheet" href="${root}assets/css/home.css?v=${ASSET_V}">
<link rel="stylesheet" href="${root}assets/css/grid.css?v=${ASSET_V}">
<link rel="stylesheet" href="${root}assets/css/pages.css?v=${ASSET_V}">
</head>
<body data-page="categoria">
${SPRITE}
<div class="fakeHeaderSpace"></div>
${layout.header({ inner: true })}
<main>${pg.hero}<section>${sp('30')}<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${pg.body}
${sp('90 md-spacer60')}</div></div></div></section></main>
${layout.footer()}
${layout.chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
<script src="${root}assets/js/home.js?v=${ASSET_V}"></script>
<script src="${root}assets/js/pages.js?v=${ASSET_V}"></script>
</body>
</html>
`
}

/** Página provisória de produto: reencaminha para a página atual no certoma.pt (substituída na Tarefa 2). */
function productStub(p, sector, sub) {
  // BASE = o site atual da critec (onde as páginas de produto ainda existem), não o endereço deste site
  const live = p.legacyId ? `${BASE}/produtos/${p.legacyId}/${p.slug}` : `${BASE}/categorias/${sector.slug}/${sub.slug}`
  return `<!DOCTYPE html>
<html lang="pt-PT"><head><meta charset="utf-8">${STUB_MARK}
<title>${e(p.name)} | Certoma</title>
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="refresh" content="0; url=${e(live)}">
</head><body><p>A página de ${e(p.name)} ainda está a ser recriada. <a href="${e(live)}">Ver no site atual</a>.</p></body></html>
`
}

// ---------------------------------------------------------------- escrever
function write(path, html) {
  const file = join(OUT, path + '.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html, 'utf8')
  return file
}

let n = 0
for (const s of catalog) {
  const pg = sectorPage(s)
  write(pg.path, rewriteLinks(shell(pg), pg.path)); n++
  for (const sub of s.subs) {
    const sp2 = subPage(s, sub)
    write(sp2.path, rewriteLinks(shell(sp2), sp2.path)); n++
  }
}

// páginas de produto: a primeira subcategoria onde o produto aparece é a principal (caminho e "Mais em")
const firstOf = new Map()
for (const s of catalog) for (const sub of s.subs) for (const p of sub.products) if (!firstOf.has(p.slug)) firstOf.set(p.slug, { p, s, sub })
// produtos que eram repetidos no site antigo (ex.: 163 = 10): os "relacionados" que apontavam para a cópia passam a apontar para o produto único
const SAME_AS = (() => { try { return JSON.parse(readFileSync(new URL('./redirects.json', import.meta.url), 'utf8')).produtosIguais || {} } catch { return {} } })()
const byLegacy = new Map([...firstOf.values()].filter((x) => x.p.legacyId != null).map((x) => [String(x.p.legacyId), x.p]))
const byCmsId = new Map([...firstOf.values()].filter((x) => x.p.id != null).map((x) => [String(x.p.id), x.p]))
/** Produto relacionado por chave: "cms:{id}" (CMS) ou "legacy:{id}" (ID no site antigo). */
const relatedOf = (key) => {
  const [kind, id] = String(key).split(':')
  if (kind === 'cms') return byCmsId.get(id) || null
  return byLegacy.get(id) || byLegacy.get(String(SAME_AS[id] ?? '')) || null
}

function productShell(path, trail, r) {
  const root = rootOf(path)
  return `<!DOCTYPE html>
<html lang="pt-PT">
<head>
${seoHead({ title: r.title, description: r.description, path, image: r.image, type: 'product', indexable: ARGS.indexable, jsonLd: [r.jsonLd, breadcrumbJsonLd(trail)] })}
<link rel="stylesheet" href="${root}assets/css/home.css?v=${ASSET_V}">
<link rel="stylesheet" href="${root}assets/css/grid.css?v=${ASSET_V}">
<link rel="stylesheet" href="${root}assets/css/pages.css?v=${ASSET_V}">
</head>
<body data-page="produto">
${SPRITE}
${layout.header({ inner: false })}
<main>
${r.body}
</main>
${layout.footer()}
${layout.chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
<script src="${root}assets/js/home.js?v=${ASSET_V}"></script>
<script src="${root}assets/js/pages.js?v=${ASSET_V}"></script>
</body>
</html>
`
}

let products = 0, stubs = 0
const named = new Set()
for (const { p, s, sub } of firstOf.values()) {
  const path = 'produtos/' + p.slug
  const d = p.page || productPageData(p.legacyId)
  // Produto repetido no CMS (o mesmo nome noutra subcategoria, ex. Macro M40 / macro-m40-2): fica com a página
  // provisória, como antes do passo 4. Uma segunda página igual repetia título e descrição e a verificação SEO
  // bloqueava a publicação do site inteiro.
  const dup = named.has(p.name.trim().toLowerCase())
  named.add(p.name.trim().toLowerCase())
  if (!d || dup) { write(path, productStub(p, s, sub)); stubs++; continue }
  const trail = [['Início', ''], [s.name, `categorias/${s.slug}`], [sub.name, `categorias/${s.slug}/${sub.slug}`], [p.name, path]]
  const r = renderProduct({ p, d, sector: s, sub, link: (to) => linkTo(path, to), relatedOf })
  write(path, rewriteLinks(productShell(path, trail, r), path)); products++
}


// ---------------------------------------------------------------- passo 8: notícias, catálogos, usados, ofertas
// Do CMS (Notícias, Catálogos, Ofertas de emprego; produtos marcados "Usado") ou, sem --cms, do que foi lido do
// site antigo (cms/src/seed/content-passo8.json). HTML em content-pages.mjs.
const content8 = await loadContent()
const ctx = { link: linkTo, root: rootOf }
function contentShell(pg) {
  const root = rootOf(pg.path)
  return `<!DOCTYPE html>
<html lang="pt-PT">
<head>
${seoHead({ title: pg.title, description: pg.description, path: pg.path, image: pg.image, type: pg.type || 'website', indexable: ARGS.indexable, jsonLd: [...pg.jsonLd, breadcrumbJsonLd(pg.trail)] })}
<link rel="stylesheet" href="${root}assets/css/home.css?v=${ASSET_V}">
<link rel="stylesheet" href="${root}assets/css/grid.css?v=${ASSET_V}">
<link rel="stylesheet" href="${root}assets/css/pages.css?v=${ASSET_V}">
</head>
<body data-page="${pg.path.split('/')[0]}">
${SPRITE}
<div class="fakeHeaderSpace"></div>
${layout.header({ inner: true })}
<main>
${pg.body}
</main>
${layout.footer()}
${layout.chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
<script src="${root}assets/js/home.js?v=${ASSET_V}"></script>
<script src="${root}assets/js/pages.js?v=${ASSET_V}"></script>
</body>
</html>
`
}
const put = (pg) => { write(pg.path, rewriteLinks(contentShell(pg), pg.path)); return 1 }
let extra = 0
const news = content8.news
// notícias com o mesmo título (ex.: "Estamos lá em seu apoio!" em 2023 e 2024): as mais antigas levam o ano no título da página
const seenTitle = new Set()
for (const n of news) { // já vêm da mais recente para a mais antiga
  const k = n.title.trim().toLowerCase().replace(/[\s.!?…]+$/, '') // "Estamos cá!" = "Estamos cá"
  if (seenTitle.has(k)) n.titleForSeo = `${n.title.trim().replace(/[.!]+$/, '')} (${String(n.date).slice(0, 4)})`
  seenTitle.add(k)
}
const newsPages = Math.max(1, Math.ceil(news.length / NEWS_PER_PAGE))
for (let i = 1; i <= newsPages; i++) extra += put(newsListPage(ctx, news, i, newsPages))
for (const n of news) extra += put(newsArticlePage(ctx, n, news.filter((o) => o.slug !== n.slug).slice(0, 3)))
extra += put(catalogListPage(ctx, content8.catalogs))
for (const c of content8.catalogs) extra += put(catalogPage(ctx, c))
const usedProducts = [...firstOf.values()].map((x) => x.p).filter((p) => p.used)
extra += put(usedListPage(ctx, usedProducts, coverAlt))
for (const j of content8.jobs) extra += put(jobPage(ctx, j))
// a lista de ofertas de /recrutamento é gerada por build-pages.mjs (lê as mesmas ofertas)
console.log(`passo 8: ${extra} páginas (${news.length} notícias em ${newsPages} página(s) de lista, ${content8.catalogs.length} catálogos, ${usedProducts.length} usado(s), ${content8.jobs.length} oferta(s))`)

async function loadContent() {
  if (!ARGS.cms) {
    const c = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'content-passo8.json'), 'utf8'))
    return {
      news: c.news.filter((n) => n.online !== false).map((n) => {
        const rt = htmlToLexical(n.bodyHtml).value // o mesmo caminho do CMS: <h1> do texto passa a <h2>, sem spans/estilos
        return { ...n, cover: n.coverUrl, gallery: n.gallery.map((g) => ({ src: g.imageUrl, alt: g.alt || '' })), bodyHtml: lexicalToHtml(rt), bodyText: lexicalToPlain(rt) }
      }),
      catalogs: c.catalogs.map((x) => ({ ...x, cover: x.coverUrl })),
      jobs: [],
    }
  }
  const base = ARGS['media-base'] || ARGS.cms
  const media = (m, fallback = '') => (m && typeof m === 'object' && m.url ? (/^https?:/.test(m.url) ? m.url : base.replace(/\/+$/, '') + m.url) : fallback)
  const get = async (col, params) => (await cmsGet(ARGS.cms, `/api/${col}`, { limit: '1000', depth: '1', locale: ARGS.locale, ...params })).docs || []
  const news = await get('news', { 'where[online][equals]': 'true', sort: '-date' })
  const catalogs = await get('catalogs', { 'where[online][equals]': 'true', sort: '_order' })
  const jobs = await get('jobs', { 'where[open][equals]': 'true', sort: '-date' })
  return {
    news: news.map((n) => ({
      slug: n.slug, title: n.title, date: n.date, updatedAt: n.updatedAt, legacyId: n.legacyId,
      cover: media((n.cover || [])[0]?.image, (n.cover || [])[0]?.imageUrl || ''),
      gallery: (n.gallery || []).map((g) => ({ src: media(g.image, g.imageUrl || ''), alt: g.alt || '' })).filter((g) => g.src),
      bodyHtml: lexicalToHtml(n.body), bodyText: lexicalToPlain(n.body), seoTitle: n.seo?.title || '', seoDescription: n.seo?.description || '',
    })),
    catalogs: catalogs.map((c) => ({ slug: c.slug, name: c.name, cover: media(c.cover, c.coverUrl || ''), description: c.description || '', seoDescription: c.seo?.description || '', legacyId: c.legacyId })),
    jobs: jobs.map((j) => ({ ...j, bodyHtml: lexicalToHtml(j.body), bodyText: lexicalToPlain(j.body), seoDescription: j.seo?.description || '' })),
  }
}

// índice da pesquisa: endereços relativos à raiz do site (o home.js junta a raiz certa)
const rootRel = (path) => (CLEAN ? '/' + path : path + '.html')
const items = []
const seenInSearch = new Set()
for (const s of catalog) {
  items.push({ type: 'c', t: s.name, s: 'Setor', u: rootRel(`categorias/${s.slug}`), k: [s.name, ...s.tags].join(' ') })
  for (const sub of s.subs) {
    items.push({ type: 'c', t: sub.name, s: s.name, u: rootRel(`categorias/${s.slug}/${sub.slug}`), k: [sub.name, s.name, ...sub.tags, ...s.tags].join(' ') })
    for (const p of sub.products) {
      if (seenInSearch.has(p.slug)) continue // produto em várias subcategorias: uma só entrada na pesquisa
      seenInSearch.add(p.slug)
      items.push({
        type: 'p', t: p.name, s: `${s.name} › ${sub.name}${p.group && p.group !== sub.name ? ' › ' + p.group : ''}`,
        u: rootRel('produtos/' + p.slug), i: p.cover, d: p.shortText || sub.name,
        k: [p.name, p.brand, p.shortText, p.group, p.filter, sub.name, s.name, ...(p.tags || []), ...sub.tags, ...s.tags].filter(Boolean).join(' '),
      })
    }
  }
}
// produtos em destaque da pesquisa: só os que existem no catálogo publicado, pela ordem escolhida no CMS
const featured = searchSettings.featured.map((slug) => rootRel('produtos/' + slug)).filter((u) => items.some((it) => it.u === u))
const index = { contact: rootRel('contactos'), featured, items }
// texto das páginas de produto (descrição no CMS), só para a pesquisa com Enter: ficheiro à parte, carregado quando é preciso
const content = {}
for (const s of catalog) for (const sub of s.subs) for (const p of sub.products) {
  // texto do CMS (Descrição); sem ele, o texto da ficha (cms/src/seed/product-pages.json)
  const d = productPageData(p.legacyId)
  const t = p.content || (d ? plain(d.descHtml) : '')
  if (t) content[rootRel('produtos/' + p.slug)] = t.replace(/\s+/g, ' ')
}
writeFileSync(join(OUT, 'search-content.js'), `/* Gerado por build-categories.mjs — não editar */\nwindow.CERTOMA_SEARCH_CONTENT=${JSON.stringify(content)};\n`, 'utf8')
writeFileSync(join(OUT, 'search-index.js'), `/* Gerado por build-categories.mjs — não editar */\nwindow.CERTOMA_SEARCH=${JSON.stringify(index)};\n`, 'utf8')

console.log(`${n} páginas de categoria, ${products} páginas de produto, ${stubs} provisórias e search-index.js (${items.length} entradas, ${Object.keys(content).length} com texto do produto) em ${OUT}` +
  `${CLEAN ? ' [endereços limpos]' : ''}${ARGS.indexable ? ' [indexável]' : ' [noindex]'}`)
