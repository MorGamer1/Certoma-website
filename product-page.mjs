/**
 * Página de produto (/produtos/{slug}): o mesmo aspeto e a mesma ordem de secções da ficha do site original,
 * com as correções de SEO por baixo. Usada por build-categories.mjs.
 *
 * Conteúdo: o CMS (Produtos › Página do produto; ver cms/src/lib/product-page-data.mjs → pageDataFromCms). Os
 * produtos que ainda não o têm, e os builds sem CMS, usam cms/src/seed/product-pages.json (as 150 fichas lidas do
 * www.certoma.pt a 2026-12-10). Nome, frase curta, categoria, SEO e o texto alternativo de cada imagem vêm sempre
 * do CMS (Produtos › Textos alternativos; vazio = texto automático, ver cms/src/lib/product-images.mjs).
 *
 * Secções (como no original): 0 banner · 1 navegação do produto · 2 descrição + características · 3 vídeo ·
 * 4 imagens · 5 destaques · 6 interior · 7 exterior · 8 galeria · 9 relacionados · 10 "Solicite o catálogo".
 *
 * Correções de SEO face ao original (o aspeto não muda):
 *   - H1 com o nome do produto (era um <div>); H2 nos títulos de secção; H3 nos destaques e pontos
 *   - números das características escritos no HTML (o original tinha "0" até o JavaScript contar)
 *   - alt em todas as imagens de conteúdo; vídeo com título e carregamento diferido; imagens fora do ecrã lazy
 *   - "Pedir orçamento" com o produto já escolhido; categoria da barra do produto é uma ligação
 *   - textos do interior/exterior uma só vez no HTML (o original repetia-os para o telemóvel; aqui o JavaScript
 *     monta a versão de telemóvel a partir dos mesmos elementos)
 *   - galeria em ecrã inteiro montada pelo JavaScript a partir das imagens que já estão na página
 *   - título, descrição, canonical, Open Graph e JSON-LD Product + BreadcrumbList (seo.mjs)
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BASE, e, ico } from './layout.mjs'
import { absoluteImage, canonicalUrl } from './seo.mjs'
import { altMap, productImages } from './cms/src/lib/product-images.mjs'
import { normalizeJsonPage, specValueHtml } from './cms/src/lib/product-page-data.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const DATA = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'product-pages.json'), 'utf8'))
const FILES = DATA.filesBase
const BY_ID = new Map(DATA.products.map((p) => [String(p.id), p]))

/** "CAPACIDADE DO CONTENTOR (mm)" -> "Capacidade do contentor (mm)" (só se estiver tudo em maiúsculas). */
const sentence = (t) => {
  const s = String(t).trim()
  if (s !== s.toUpperCase()) return s
  return s.toLowerCase().replace(/^\p{L}/u, (c) => c.toUpperCase()).replace(/\b(m2|m3|kw|kg|km\/h|lts?|mm)\b/gi, (u) => u)
}

/** Conteúdo da ficha original de um produto (pelo ID no site antigo), no formato da página, ou null.
 *  Só para produtos que ainda não têm a página no CMS e para os builds sem CMS. */
export const productPageData = (legacyId) => normalizeJsonPage(BY_ID.get(String(legacyId)) || null)

const sp = (n) => `<div class="spacer${n}"></div>`
const img = (name) => (!name ? '' : /^(https?:|\/)/.test(name) ? name : FILES + name) // ficheiro do CMS (/api/media/…) ou endereço completo ficam como estão
/** Texto simples de um bocado de HTML (para a meta description e o JSON-LD). */
export const plain = (html) => String(html || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|li|div)>/gi, ' ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ').trim()
/** Frase até ~155 caracteres, cortada numa palavra. */
export function snippet(text, max = 155) {
  const t = plain(text)
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…'
}
const fileOf = (u) => String(u || '').split('/').pop()
/** Alt da capa de um produto (cartões): o do CMS ou o automático. */
export const coverAlt = (p) => altMap(productImages(null, p.name, p.cover, p.shortText), p.imageAlts).get('capa:' + fileOf(p.cover)) || p.name
const arrowR = (extra = '') => ico('arrow-right', `t20 fixLongArrow${extra ? ' ' + extra : ''}`)

/**
 * @param {object} o
 * @param {object} o.p        produto do catálogo (name, slug, shortText, cover, legacyId, brand, seo…)
 * @param {object} o.d        productPageData(p.legacyId)
 * @param {object} o.sector, o.sub   setor e subcategoria principais
 * @param {(path:string)=>string} o.link   ligação a uma página do site a partir desta
 * @param {(key:string)=>object|null} o.relatedOf   produto do catálogo por chave ("cms:{id}" ou "legacy:{id}")
 * @returns {{ title, description, image, jsonLd, body }}
 */
export function renderProduct({ p, d, sector, sub, link, relatedOf }) {
  const name = p.name || d.title
  const short = p.shortText || d.short
  const quote = `${link('pedir-orcamento')}?produto=${encodeURIComponent(p.slug)}`
  const subLink = link(`categorias/${sector.slug}/${sub.slug}`)
  const catLabel = d.navCat || sub.name
  // texto alternativo de cada imagem: o do CMS (Textos alternativos das imagens) ou o automático
  const alts = altMap(productImages(d, name, p.cover, short), p.imageAlts)
  const alt = (section, file) => e(alts.get(`${section}:${fileOf(file)}`) || name)

  // ---- 0 banner (H1 = nome do produto)
  const banner = `<section><div class="position-relative">` +
    (d.banner ? `<img src="${e(img(d.banner))}" class="bannerProductImg" alt="${alt('banner', d.banner)}" fetchpriority="high" decoding="async">` : '') +
    '<div class="bannerProductContent"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">' +
    '<div class="md-spacer30"></div>' +
    `<h1 class="hx poppins extralight t80 c-white" data-aos="fade-up">${e(name)}</h1>` +
    sp('60 xs-spacer30') +
    '<a href="#description" class="btnBlue px-80 d-none d-lg-inline" data-aos="fade-up" data-aos-delay="100">SAIBA MAIS</a> ' +
    `<a href="${quote}" class="btnTransparentWhite ms-3 d-none d-lg-inline" data-aos="fade-up" data-aos-delay="200">PEÇA UM ORÇAMENTO ${arrowR()}</a>` +
    (short ? ` <span class="c-white text-uppercase semibold ms-5 d-none d-lg-inline">${e(short)}` +
      (d.video ? '<span class="line28 mx-2 mb-1"></span><a href="#video" class="btnPlay" aria-label="Ver o vídeo">' + ico('play') + '</a>' : '') + '</span>' : '') +
    `<a href="${quote}" class="btnBlue w-100 d-block d-lg-none text-center" data-aos="fade-up" data-aos-delay="300">PEÇA UM ORÇAMENTO ${arrowR('tight')}</a>` +
    `</div></div></div>${sp('90 md-spacer30 xs-spacer15')}</div></div></section>`

  // ---- 1 navegação do produto (fixa ao rolar); as âncoras seguem as secções que existem
  const navLabels = { description: 'DESCRIÇÃO', video: 'VIDEO', highlights: 'HIGHLIGHTS', interior: 'INTERIOR', exterior: 'EXTERIOR', galeria: 'GALERIA' }
  const anchors = ['description', d.video && 'video', d.highlights.length && 'highlights', d.interior && 'interior', d.exterior && 'exterior', d.gallery.length && 'galeria'].filter(Boolean)
  const items = (d.navItems && d.navItems.length ? d.navItems.filter((a) => anchors.includes(a)) : anchors)
  const nav = '<section id="productNav" class="d-none d-lg-block"><div class="productNavFake"></div><div class="container-fluid productNavFix"><div class="row justify-content-center"><div class="col-12 col-xxl-10">' +
    sp('15') + '<div class="d-flex justify-content-between"><div class="d-flex align-items-center">' +
    `<a href="${subLink}" class="text-uppercase productNavCat">${e(catLabel)}</a>&nbsp;|&nbsp;<span class="bold text-uppercase">${e(name)}</span><span class="line180 mx-5"></span>` +
    items.map((a) => `<a href="#${a}" class="productNavItem">${navLabels[a] || a.toUpperCase()}</a>`).join(' ') +
    '</div><div class="d-flex align-items-centers"><div class="c-blue d-flex align-items-center t20">' +
    `<span data-action="wish" data-id="${e(p.slug)}" class="pointer wishlistIcon" role="button" aria-label="Adicionar à lista de desejos">${ico('heart')}</span></div>` +
    `<div class="ms-3"><a href="${quote}" class="btnOrcamentoBar" data-aos="fade-up" data-aos-delay="200">PEÇA UM ORÇAMENTO ${ico('arrow-right', 't20 ms-3')}</a></div>` +
    `</div></div>${sp('15')}</div></div></div></section>`

  // ---- 2 descrição + características (números escritos no HTML; o JavaScript anima a contagem)
  const specs = d.specs.length
    ? `<div class="row justify-content-center">${d.specs.map((s) =>
      '<div class="col-12 col-md-3 mb-5 mb-md-0">' +
      (s.icon ? `<img src="${e(img(s.icon))}" class="d-block mx-auto" height="50" alt="" loading="lazy" decoding="async">` : '') +
      `<div class="t50 poppins light text-center mt-4">${specValueHtml(s.value)}</div>` +
      `<div class="poppins semibold text-center mt-3">${e(s.label)}${s.note ? `<br><small>${e(s.note)}</small>` : ''}</div></div>`).join('')}</div>`
    : '<div class="row justify-content-center"></div>'
  const descSection = '<section id="description"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-7">' +
    sp('90 md-spacer30') +
    (d.descTitle ? `<h2 class="hx t50 poppins light text-uppercase text-center" data-aos="fade-up">${e(d.descTitle)}</h2>` : '') +
    sp('30') + `<div class="t18 text-center" data-aos="fade-up">${d.descHtml}</div>` + sp('90 md-spacer30') + specs +
    `</div></div></div>${sp('60 md-spacer0')}</section>`

  // ---- 3 vídeo (iframe só carrega perto do ecrã)
  // d.video: ID do YouTube; outro endereço (ex.: ficheiro .mp4 carregado) toca num <video>
  const yt = !/^(https?:|\/)/.test(d.video || '')
  const video = d.video ? `<section id="video">${sp('60 xs-spacer30')}<div class="youtube100" data-aos="fade-left">` +
    (yt
      ? `<iframe src="https://www.youtube.com/embed/${e(d.video)}" title="Vídeo: ${e(name)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`
      : `<video src="${e(d.video)}" controls preload="metadata" title="Vídeo: ${e(name)}"></video>`) +
    `</div>${sp('60 xs-spacer15')}</section>` : ''

  // ---- 4 imagens (carrossel centrado)
  const slides = d.slides.length ? `<section>${sp('60 md-spacer30')}<div class="d-flex justify-content-center">` +
    (d.slideTitle ? `<h2 class="hx text-center t50 poppins light" data-aos="fade-up">${e(d.slideTitle)}</h2>` : '<div class="text-center t50 poppins light"></div>') +
    '</div><div class="md-spacer15"></div><div class="slideProduct" data-aos="fade-up" data-aos-delay="200">' +
    d.slides.map((s, i) => `<img src="${e(img(s))}" alt="${alt('imagens', s)}"${i ? ' loading="lazy"' : ''} decoding="async">`).join('') +
    '</div><div class="arrowsMobile"><div class="leftMobile leftProduct" role="button" aria-label="Imagem anterior">' + ico('arrow-left') + '</div>' +
    `<div class="countMobile"><span class="c-blue productCount">1</span><span class="c-gray">/${d.slides.length}</span></div>` +
    '<div class="rightMobile rightProduct" role="button" aria-label="Imagem seguinte">' + ico('arrow-right') + `</div></div>${sp('60 xs-spacer15')}</section>` : ''

  // ---- 5 destaques
  const highlights = d.highlights.length ? `<section id="highlights">${sp('90 md-spacer30')}<div class="container-fluid"><div class="row"><div class="col-12">` +
    (d.highlightsTitle ? `<h2 class="hx text-center text-uppercase poppins t50 light" data-aos="fade-up">${e(d.highlightsTitle)}</h2>` : '') +
    `${sp('60 md-spacer15')}</div></div><div class="row bg-lightGray">` +
    d.highlights.map((h) => '<div class="col-12 col-md p-0">' +
      (h.img ? `<img src="${e(img(h.img))}" class="w-100" alt="${alt('destaques', h.img)}" loading="lazy" decoding="async" data-aos="fade-right">` : '') +
      '<div class="highlightsBox">' + (h.title ? `<h3 class="hx t25 poppins light" data-aos="fade-up">${e(h.title)}</h3>` : '<div class="t25 poppins light"></div>') +
      sp('30') + `<div class="t18 customList" data-aos="fade-up" data-aos-delay="200">${h.html}</div></div></div>`).join('') +
    `</div></div>${sp('60 md-spacer15')}</section>` : ''

  // ---- 6 interior (pontos com o texto ao passar o rato; no telemóvel, painel montado pelo JavaScript)
  const num = (i) => String(i + 1).padStart(2, '0')
  // imagem de um ponto (no original vinha dentro do texto, depois de duas quebras de linha)
  const pointText = (sec, pt) => {
    if (!pt.img) return pt.html
    const tag = `<img src="${e(img(pt.img))}" alt="${alt(sec + '-ponto', pt.img)}" loading="lazy" decoding="async">`
    return /<\/p>\s*$/.test(pt.html) ? pt.html.replace(/<\/p>\s*$/, `<br> <br> ${tag}</p>`) : `${pt.html}<p>${tag}</p>`
  }
  const interior = d.interior ? `<section id="interior">${sp('90 md-spacer30')}` +
    `<h2 class="hx poppins t50 light text-center text-uppercase" data-aos="fade-up">${e(d.interior.title)}</h2>${sp('90 md-spacer15')}` +
    `<div class="position-relative"><img src="${e(img(d.interior.img))}" class="w-100" alt="${alt('interior', d.interior.img)}" loading="lazy" decoding="async">` +
    d.interior.points.map((pt, i) => `<div class="pointsInterior" style="left:${pt.x}%;top:${pt.y}%">${num(i)}` +
      `<div class="contentItem customList ${pt.side === 'left' ? 'left' : 'right'}"><h3 class="hx t25 poppins light">${e(pt.title)}</h3>${sp('15')}<div class="t18">${pointText('interior', pt)}</div></div></div>`).join('') +
    '</div><a href="#interior" data-action="open-mobile-interior" class="btnBlue mx-3 mt-4 d-block d-lg-none text-center" data-aos="fade-up">Explorar o Interior ' + arrowR('tight') + '</a>' +
    '<div class="mobileInterior" aria-label="Interior" role="dialog"></div><div class="md-spacer15"></div></section>' : ''

  // ---- 7 exterior (pontos que abrem um painel; no telemóvel, painel montado pelo JavaScript)
  const ext = d.exterior
  const exterior = ext ? '<section id="exterior"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12">' +
    `${sp('90 md-spacer30')}<h2 class="hx poppins t50 light text-center text-uppercase" data-aos="fade-up">${e(ext.title)}</h2>${sp('90 md-spacer15')}</div>` +
    '<div class="col-12" id="positionScrollExterior"></div>' +
    ext.points.map((pt, i) => `<div class="col-12 col-md-4 exteriorArea bg-lightGray" style="display:none" id="exterior-${i + 1}">` +
      '<div class="row w-100"><div class="col-12 col-md-9 offset-md-3">' + sp('30') +
      `<div class="closeBtn bg-white ms-auto" data-action="close-exterior" role="button" aria-label="Fechar">${ico('times')}</div>${sp('30')}` +
      `<h3 class="hx t25 poppins light d-flex align-items-center"><span class="blueDot">${num(i)}</span>${e(pt.title)}</h3>${sp('15')}` +
      `<div class="t18">${pointText('exterior', pt)}</div>${sp('30')}</div></div></div>`).join('') +
    '<div class="col-12 col-md-8 getHeightExterior"><div class="position-relative w-100">' +
    `<img src="${e(img(ext.img))}" class="w-100" alt="${alt('exterior', ext.img)}" loading="lazy" decoding="async">` +
    ext.points.map((pt, i) => `<div class="pointsExterior" data-id="${i + 1}" data-action="open-exterior" role="button" aria-label="${e(pt.title)}" style="left:${pt.x}%;top:${pt.y}%">${num(i)}</div>`).join('') +
    '</div></div></div></div>' +
    '<a href="#exterior" data-action="open-mobile-exterior" class="btnBlue mx-3 mt-4 d-block d-lg-none text-center" data-aos="fade-up">Explorar o Exterior ' + arrowR('tight') + '</a>' +
    `<div class="mobileExterior" aria-label="Exterior" role="dialog"></div>${sp('90 md-spacer15')}</section>` : ''

  // ---- 8 galeria: 4 imagens no computador (a última com "+N"), carrossel no telemóvel; ecrã inteiro pelo JavaScript
  const G = d.gallery
  const galAlt = (i) => alts.get(`galeria:${fileOf(G[i])}`) || name
  const cell = (cls, i, delay) => G[i] ? `<div class="${cls}" data-aos="fade-up"${delay ? ` data-aos-delay="${delay}"` : ''}>` +
    `<img src="${e(img(G[i]))}" data-gallery="${i}" alt="${e(galAlt(i))}" loading="lazy" decoding="async"></div>` : ''
  const gallery = G.length ? `<section id="galeria">${sp('90 md-spacer30')}<div class="container-fluid imagesPointer d-none d-md-block"><div class="row">` +
    `<div class="col-12 col-md-6 p-0">${cell('squareImgCover', 0)}</div>` +
    '<div class="col-12 col-md-6 p-0"><div class="row m-0">' +
    `<div class="col-12 p-0">${cell('rectangleImgCover', 1, 100)}</div>` +
    `<div class="col-12 col-md-6 p-0">${cell('squareImgCover', 2, 300)}</div>` +
    '<div class="col-12 col-md-6 p-0 position-relative">' +
    (G.length > 4 ? `<div class="galOverlayPlus pointer" data-gallery="3" role="button" aria-label="Ver as ${G.length} imagens" data-aos="fade-up" data-aos-delay="400">+${G.length - 4}</div>` : '') +
    `${cell('squareImgCover', 3, 400)}</div></div></div></div></div>` +
    '<div class="d-md-none"><div class="slideGalProduct">' +
    G.map((g, i) => `<div class="squareImgCover" data-gallery="${i}"><img src="${e(img(g))}" alt="${e(galAlt(i))}" loading="lazy" decoding="async"></div>`).join('') +
    `</div>${sp('15')}<div class="arrowsMobile"><div class="leftMobile leftGalProd" role="button" aria-label="Imagem anterior">${ico('arrow-left')}</div>` +
    `<div class="countMobile"><span class="c-blue galProdCount">1</span><span class="c-gray">/${G.length}</span></div>` +
    `<div class="rightMobile rightGalProd" role="button" aria-label="Imagem seguinte">${ico('arrow-right')}</div></div></div>` +
    '<div class="modalGallery" role="dialog" aria-label="Galeria"></div><div class="md-spacer15"></div></section>' : ''

  // ---- 9 relacionados (mesmo cartão do menu e das categorias)
  const rel = [...new Set((d.related || []).map((k) => relatedOf(k)).filter((r) => r && r.slug !== p.slug))]
  const related = rel.length ? `<section>${sp('90 md-spacer30')}<div class="container-fluid"><div class="row justify-content-center"><div class="col-12">` +
    `<h2 class="hx t50 poppins light text-center text-uppercase" data-aos="fade-up">Produtos Relacionados</h2>${sp('60 md-spacer15')}</div>` +
    '<div class="col-12 col-md-10 col-xxl-8 position-relative"><div class="slideRelated" data-aos="fade-up" data-aos-delay="200">' +
    rel.map((r) => `<div class="m-3"><a href="${link('produtos/' + r.slug)}" class="productMenuItem"><div class="position-relative"><div class="menuProductImg">` +
      (r.cover ? `<img src="${e(r.cover)}" alt="${e(coverAlt(r))}" loading="lazy" decoding="async">` : '') + '</div>' +
      (r.electric === true || r.electric === 'True' ? `<img src="${BASE}/images/eletric.svg" class="eletricIcon" alt="Elétrico" width="30" height="30">` : '') + '</div>' +
      '<div class="d-flex justify-content-between br-t mt-3 pt-3"><div class="me-2 productMenuName">' +
      `<div class="c-gray bold text-uppercase ls4">${e(r.name)}</div>${r.shortText ? `<div class="c-gray">${e(r.shortText)}</div>` : ''}</div>` +
      `<div class="c-gray productMenuWishlist"><span data-action="wish" data-id="${e(r.slug)}" class="pointer wishlistIcon" role="button" aria-label="Adicionar à lista de desejos">${ico('heart')}</span></div></div></a></div>`).join('') +
    `</div><div class="arrowsRelated"><div class="arrowLeft" role="button" aria-label="Anteriores">${ico('arrow-left')}</div>` +
    `<div class="countMobile"><span class="c-blue relatedCount">1</span><span class="c-gray">/${rel.length}</span></div>` +
    `<div class="arrowRight" role="button" aria-label="Seguintes">${ico('arrow-right')}</div></div></div></div></div>${sp('90 md-spacer15')}</section>` : ''

  // ---- 10 catálogo
  const catalogue = '<section><div class="container-fluid br-t">' + sp('90 md-spacer30') +
    '<div class="row justify-content-center"><div class="col-12 col-md-10 col-lg-8 col-xxl-4 text-center">' +
    `<img src="${BASE}/images/Solicite-Catalogo.svg" width="60" alt="" data-aos="fade-up">${sp('30')}` +
    `<h2 class="hx t50 poppins light text-uppercase" data-aos="fade-up" data-aos-delay="100">${e(d.catalogTitle || 'Solicite o catálogo de produto')}</h2>${sp('60')}` +
    `<a href="${BASE}/contactos#contactForm" class="btnBlue" data-aos="fade-up" data-aos-delay="200">Pedir catálogo</a>${sp('30')}` +
    `</div></div>${sp('90 md-spacer30')}</div></section>`

  // ---- SEO
  const text = plain(d.descHtml)
  let title = (p.seo?.title || '').trim()
  if (!title) {
    title = `${name} – ${catLabel} | Certoma`
    if ([...title].length > 60) title = `${name} | Certoma`
  }
  // sem descrição no CMS: o início do texto do produto, com o nome à frente quando o texto não começa por ele
  // (há fichas com o mesmo texto, ex. BeachTech 1500/2000/2500, e cada página precisa da sua descrição)
  const base = text || `${short}. ${catLabel} da Certoma.`
  const named = base.toLowerCase().startsWith(name.toLowerCase()) ? base : `${name}: ${base}`
  const description = (p.seo?.description || '').trim() || snippet(named)
  // imagens do produto (partilha e dados estruturados): banner e carrossel; sem eles, galeria e depois a capa
  const images = [...new Set([d.banner, ...d.slides, ...d.gallery].filter(Boolean).map(img))]
  if (!images.length && p.cover) images.push(p.cover)
  // Passo 6: dados estruturados do produto (schema.org Product). Sem "offers": não há preço público, por isso o
  // Google não mostra resultado enriquecido de produto; o objetivo é perceber bem a entidade (marca, categoria,
  // imagens, características). Nunca inventar avaliações nem preços.
  const url = canonicalUrl(`/produtos/${p.slug}`)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#produto`,
    url,
    name,
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    category: sub?.name || catLabel, // subcategoria, ex. "Lavadoras de pavimentos" (a barra do produto usa maiúsculas)
    ...(images.length ? { image: images.slice(0, 6).map(absoluteImage) } : {}),
    ...(text ? { description: snippet(text, 500) } : {}),
    // características (ícones por baixo da descrição) como propriedades: "Capacidade do contentor" = "1m3"
    ...((d.specs || []).filter((x) => x.value && x.label).length
      ? { additionalProperty: d.specs.filter((x) => x.value && x.label).map((x) => ({ '@type': 'PropertyValue', name: sentence(x.label), value: x.value })) }
      : {}),
    ...(rel.length
      ? { isRelatedTo: rel.slice(0, 8).map((r) => ({ '@type': 'Product', name: r.name, url: canonicalUrl(`/produtos/${r.slug}`) })) }
      : {}),
  }
  return {
    title, description, image: images[0] || p.cover || '', jsonLd,
    body: banner + nav + descSection + video + slides + highlights + interior + exterior + gallery + related + catalogue,
  }
}
