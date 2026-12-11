/**
 * Passo 8 do guião SEO: Notícias, Catálogos, Usados e Ofertas de emprego.
 *
 * HTML copiado do site original (lido a 2026-12-10: cms/src/seed/content-passo8.json), com as correções de SEO:
 * H1 próprio em cada página (nos catálogos o original repetia "Catálogos" em todas), títulos dos cartões em <h2>,
 * texto alternativo nas imagens, datas em <time>, e dados estruturados (NewsArticle, JobPosting, ItemList).
 *
 * As funções recebem já os dados normalizados (ver loadContent em build-categories.mjs) e um "ctx":
 *   ctx.link(from, path)  ligação relativa/limpa entre páginas      ctx.root(from)  prefixo até à raiz (assets)
 */
import { BASE, e, ico } from './layout.mjs'
import { canonicalUrl, absoluteImage } from './seo.mjs'

const sp = (n) => `<div class="spacer${n}"></div>`
const aos = (dir = 'up', delay) => ` data-aos="fade-${dir}"${delay ? ` data-aos-delay="${delay}"` : ''}`
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** "2023-12-29" -> "29 dezembro, 2023" (como no original). */
export function ptDate(iso) {
  const d = new Date(String(iso || '').slice(0, 10) + 'T12:00:00Z')
  return isNaN(d) ? '' : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${d.getUTCFullYear()}`
}
const day = (iso) => String(iso || '').slice(0, 10)
const time = (iso, cls) => `<time datetime="${day(iso)}" class="${cls}">${ptDate(iso)}</time>`

export const NEWS_PER_PAGE = 9
export const newsListPath = (page) => (page <= 1 ? 'noticias' : `noticias/pagina/${page}`)

const PUBLISHER = {
  '@type': 'Organization',
  '@id': canonicalUrl('/') + '#organizacao', // a mesma empresa descrita na página inicial (org-data.mjs, passo 9)
  name: 'Certoma - Comércio Técnico de Máquinas, Lda.',
  url: canonicalUrl('/'),
  // logótipo ainda no site antigo (entra na tarefa "imagens do site antigo → CMS" antes do lançamento)
  logo: { '@type': 'ImageObject', url: `${BASE}/storage/company/certoma-azul-menu_2023-02-07-16-41-14.svg` },
}

// ---------------------------------------------------------------- notícias
function newsCard(ctx, from, n) {
  return `<div class="col-12 col-md-6 col-lg-4"><a href="${ctx.link(from, 'noticias/' + n.slug)}">${sp('15')}` +
    `<div class="cubeImg"${aos('right')}>${n.cover ? `<img src="${e(n.cover)}" alt="${e(n.coverAlt || n.title)}" loading="lazy" decoding="async">` : ''}</div>` +
    `<div class="m-3 m-lg-4">${time(n.date, 'd-block bold c-darkGray text-uppercase')}${sp('15')}` +
    `<h2 class="t25 poppins text-uppercase light hx"${aos('up', 100)}>${e(n.title)}</h2></div>${sp('15')}</a></div>`
}

function pagination(ctx, from, page, pages) {
  if (pages <= 1) return ''
  const item = (p, label, extra = '') => p === page
    ? `<li class="page-item active" aria-current="page"><span class="page-link">${label}</span></li>`
    : `<li class="page-item${extra}"><a class="page-link" href="${ctx.link(from, newsListPath(p))}"${label === '‹' ? ' rel="prev" aria-label="Anterior"' : label === '›' ? ' rel="next" aria-label="Seguinte"' : ''}>${label}</a></li>`
  const prev = page > 1 ? item(page - 1, '‹') : '<li class="page-item disabled" aria-disabled="true"><span class="page-link" aria-hidden="true">‹</span></li>'
  const next = page < pages ? item(page + 1, '›') : '<li class="page-item disabled" aria-disabled="true"><span class="page-link" aria-hidden="true">›</span></li>'
  const nums = Array.from({ length: pages }, (_, i) => item(i + 1, String(i + 1))).join('')
  return `<div class="d-flex justify-content-center"><nav aria-label="Páginas de notícias"><ul class="pagination">${prev}${nums}${next}</ul></nav></div>`
}

/** /noticias e /noticias/pagina/N: 9 por página, as mais recentes primeiro. */
export function newsListPage(ctx, list, page, pages) {
  const from = newsListPath(page)
  const items = list.slice((page - 1) * NEWS_PER_PAGE, page * NEWS_PER_PAGE)
  const body = `<section>${sp('90 xs-spacer30')}<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">` +
    `<div class="row justify-content-center"><div class="col-12 col-xxl-8"><h1 class="t80 poppins extralight text-center text-uppercase hx"${aos()}>Notícias</h1></div></div>` +
    `${sp('60 xs-spacer15')}<div class="row">${items.map((n) => newsCard(ctx, from, n)).join('')}</div>` +
    `${pagination(ctx, from, page, pages)}</div></div></div>${sp('90 xs-spacer30')}</section>`
  return {
    path: from,
    title: page > 1 ? `Notícias (página ${page}) | Certoma` : 'Notícias | Certoma',
    description: page > 1
      ? `Notícias da Certoma, página ${page}: eventos, entregas de equipamentos e novidades da empresa.`
      : 'Notícias da Certoma: presença em feiras e eventos do setor, entregas de equipamentos de limpeza urbana e industrial e novidades da empresa.',
    image: items[0]?.cover,
    body,
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Notícias', url: canonicalUrl('/' + from),
      mainEntity: { '@type': 'ItemList', itemListElement: items.map((n, i) => ({ '@type': 'ListItem', position: (page - 1) * NEWS_PER_PAGE + i + 1, url: canonicalUrl('/noticias/' + n.slug), name: n.title })) },
    }],
    trail: [['Início', ''], ['Notícias', 'noticias'], ...(page > 1 ? [[`Página ${page}`, from]] : [])],
  }
}

/** /noticias/{slug}: notícia + "Outras notícias" (as 3 mais recentes, sem esta). */
export function newsArticlePage(ctx, n, others) {
  const from = 'noticias/' + n.slug
  const photos = n.gallery.length
    ? `<p class="newsPhotos">${n.gallery.map((g) => `<img src="${e(g.src)}" alt="${e(g.alt || n.title)}" loading="lazy" decoding="async">`).join(' ')}</p>`
    : ''
  const related = others.map((o) => `<div class="newsRelatedItem"><a href="${ctx.link(from, 'noticias/' + o.slug)}">${sp('15')}` +
    `<div class="squareImg">${o.cover ? `<img src="${e(o.cover)}" alt="${e(o.coverAlt || o.title)}" loading="lazy" decoding="async">` : ''}</div>` +
    `<div class="m-3 m-md-5">${time(o.date, 'd-block bold c-darkGray')}${sp('15')}<h3 class="t25 poppins text-uppercase light hx">${e(o.title)}</h3></div>${sp('15')}</a></div>`).join('')
  const body = `<section><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">` +
    `${sp('90 md-spacer30')}<a href="${ctx.link(from, 'noticias')}" class="btnVoltar"${aos()}><span class="bold text-uppercase text-center">Voltar</span><br>${ico('arrow-left')}</a>` +
    `<div class="md-spacer15"></div><article class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-8">` +
    `<h1 class="t80 poppins extralight text-center text-uppercase hx"${aos()}>${e(n.title)}</h1>` +
    `<div class="text-center bold c-darkGray text-uppercase mt-3">${time(n.date, '')}</div>` +
    `${sp('15 md-spacer0')}${sp('60 md-spacer15')}` +
    (n.cover ? `<img src="${e(n.cover)}" class="w-100" alt="${e(n.coverAlt || n.title)}"${aos('right')} fetchpriority="high" decoding="async">` : '') +
    `${sp('30 md-spacer15')}<div class="t18 customList"${aos()}>${n.bodyHtml}${photos}</div></div></article>` +
    (others.length
      ? `${sp('90 md-spacer30')}<div class="text-end d-none d-md-block"><a href="${ctx.link(from, 'noticias')}" class="btnTransparent"${aos()}>Ver todas ${ico('arrow-right', 't20 fixLongArrow')}</a></div>` +
        `<h2 class="t50 poppins light text-uppercase text-center text-md-start hx"${aos()}>Outras Notícias</h2>${sp('30')}` +
        `<div class="slideNews"${aos()}>${related}</div>` +
        `<div class="arrowsMobile"><div class="leftMobile leftNews" role="button" aria-label="Anterior">${ico('arrow-left')}</div>` +
        `<div class="countMobile"><span class="c-blue newsCount">1</span><span class="c-gray">/${others.length}</span></div>` +
        `<div class="rightMobile rightNews" role="button" aria-label="Seguinte">${ico('arrow-right')}</div></div>`
      : '') +
    `${sp('60 md-spacer30')}</div></div></div></section>`
  const text = n.bodyText || ''
  return {
    path: from,
    title: n.seoTitle || fitTitle(n.titleForSeo || n.title, ['Notícias Certoma', 'Certoma']),
    description: n.seoDescription || snippet(text || n.title, 155),
    image: n.cover,
    type: 'article',
    body,
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'NewsArticle',
      '@id': canonicalUrl('/' + from) + '#noticia',
      mainEntityOfPage: canonicalUrl('/' + from),
      headline: n.title.slice(0, 110),
      datePublished: day(n.date),
      ...(n.updatedAt ? { dateModified: day(n.updatedAt) } : {}),
      image: [n.cover, ...n.gallery.map((g) => g.src)].filter(Boolean).slice(0, 6).map(absoluteImage),
      author: { '@type': 'Organization', name: 'Certoma', url: canonicalUrl('/') },
      publisher: PUBLISHER,
      ...(text ? { description: snippet(text, 300) } : {}),
    }],
    trail: [['Início', ''], ['Notícias', 'noticias'], [n.title, from]],
  }
}

// ---------------------------------------------------------------- catálogos
export function catalogListPage(ctx, cats) {
  const from = 'catalogos'
  const cards = cats.map((c) => `<div class="col-12 col-md-4"><a href="${ctx.link(from, 'catalogos/' + c.slug)}">${sp('15')}` +
    `<div class="squareImg">${c.cover ? `<img src="${e(c.cover)}" alt="Capa do catálogo ${e(c.name)}" loading="lazy" decoding="async">` : ''}</div>` +
    `<div class="m-3 m-lg-4"><h2 class="t25 poppins text-uppercase light hx">${e(c.name)}</h2></div>${sp('15')}</a></div>`).join('')
  return {
    path: from,
    title: 'Catálogos de equipamentos | Certoma',
    description: 'Peça os catálogos Certoma: limpeza urbana, soluções para coletores (deteção de fugas e inspeção vídeo) e outros equipamentos.',
    image: cats[0]?.cover,
    body: `<section>${sp('60')}<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">` +
      `<h1 class="t80 poppins extralight text-center text-uppercase hx">Catálogos</h1>${sp('60')}<div class="row">${cards}</div>` +
      `</div></div></div>${sp('60')}</section>`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Catálogos', url: canonicalUrl('/catalogos'),
      mainEntity: { '@type': 'ItemList', itemListElement: cats.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: canonicalUrl('/catalogos/' + c.slug), name: c.name })) } }],
    trail: [['Início', ''], ['Catálogos', 'catalogos']],
  }
}

/** /catalogos/{slug}: pedido do catálogo (o original tinha só o formulário, com o título "Catálogos" repetido). */
export function catalogPage(ctx, c) {
  const from = 'catalogos/' + c.slug
  const f = (id, label, type = 'text', extra = '') => {
    const input = type === 'textarea'
      ? `<textarea name="${id}" id="${id}" rows="5"${extra}></textarea>`
      : `<input type="${type}" name="${id}" id="${id}"${extra}>`
    return `<div class="formBuild-input"${aos()}><label for="${id}">${label}</label>${input}</div>`
  }
  const form = `<form class="formBuild" id="formBuild-5" novalidate data-form="catalog">` +
    `<input type="hidden" name="formid" value="5">` +
    f('f5-nome', 'NOME*', 'text', ' data-required autocomplete="name"') +
    f('f5-email', 'EMAIL*', 'email', ' data-required autocomplete="email"') +
    f('f5-telefone', 'TELEFONE*', 'tel', ' data-required autocomplete="tel"') +
    f('f5-entidade', 'ENTIDADE*', 'text', ' data-required autocomplete="organization"') +
    f('f5-catalogo', 'CATÁLOGO*', 'text', ` value="${e(c.name)}" readonly`) +
    f('f5-mensagem', 'MENSAGEM*', 'textarea', ' data-required') +
    `<div class="formBuild-input rgpd"${aos()}><label for="f5-rgpd">Autorizo o uso dos meus dados pessoais de acordo com a ` +
    `<a href="${ctx.link(from, 'politica-de-privacidade')}" class="c-blue text-decoration-underline">política de privacidade</a>.</label>` +
    `<input type="checkbox" name="f5-rgpd" id="f5-rgpd" data-required></div>` +
    `<button type="submit" id="submitForm-5"${aos()}>Enviar</button>${sp('15')}<div class="alert" id="returnResult-5" style="display:none" role="status"></div></form>`
  return {
    path: from,
    title: `Catálogo ${c.name} | Certoma`.length <= 65 ? `Catálogo ${c.name} | Certoma` : `${c.name} | Catálogos Certoma`,
    description: c.seoDescription || `Peça o catálogo Certoma ${c.name}: preencha o formulário e enviamos-lhe o catálogo com os equipamentos e as soluções desta área.`,
    image: c.cover,
    body: `<section><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">` +
      `${sp('60 md-spacer15')}<a href="${ctx.link(from, 'catalogos')}" class="btnVoltar"><span class="bold text-uppercase text-center">Voltar</span><br>${ico('arrow-left')}</a>` +
      `<h1 class="t80 poppins extralight text-center text-uppercase hx"${aos()}>${e(c.name)}</h1>` +
      `<div class="text-center bold c-darkGray text-uppercase mt-3">Pedido de catálogo</div>${sp('30')}</div></div>` +
      `<div class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-3">` +
      (c.description ? `<div class="t18 text-center"${aos()}>${e(c.description)}</div>${sp('30')}` : '') +
      `${form}</div></div></div>${sp('60')}</section>`,
    jsonLd: [],
    trail: [['Início', ''], ['Catálogos', 'catalogos'], [c.name, from]],
  }
}

// ---------------------------------------------------------------- usados
/** /usados: cartões iguais aos do menu (productMenuItem), como no original. */
export function usedListPage(ctx, products, coverAlt) {
  const from = 'usados'
  const cards = products.map((p) => `<div class="col-12 col-md-3 productMenuOff">${sp('30')}` +
    `<a href="${ctx.link(from, 'produtos/' + p.slug)}" class="productMenuItem"><div class="position-relative"><div class="menuProductImg">` +
    (p.cover ? `<img src="${e(p.cover)}" alt="${e(coverAlt(p))}" loading="lazy" decoding="async">` : '') + '</div></div>' +
    '<div class="d-flex justify-content-between br-t mt-3 pt-3"><div class="me-2 productMenuName">' +
    `<h2 class="c-gray bold text-uppercase ls4 hx">${e(p.name)}</h2><div class="c-gray">${e(p.usedLabel || p.shortText || 'Usada')}</div></div></div></a>${sp('30')}</div>`).join('')
  return {
    path: from,
    title: 'Equipamentos usados | Certoma',
    description: 'Equipamentos de limpeza urbana e industrial usados, revistos pela Certoma. Peça informações e orçamento.',
    image: products[0]?.cover,
    body: `<section>${sp('120')}<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">` +
      `<h1 class="t80 poppins extralight text-center text-uppercase hx">Usados</h1>${sp('60')}` +
      (cards ? `<div class="row">${cards}</div>` : `<p class="t18 text-center">Neste momento não temos equipamentos usados disponíveis. <a class="c-blue text-decoration-underline" href="${ctx.link(from, 'contactos')}">Fale connosco</a>.</p>`) +
      `</div></div></div>${sp('120')}</section>`,
    jsonLd: products.length ? [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Usados', url: canonicalUrl('/usados'),
      mainEntity: { '@type': 'ItemList', itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: canonicalUrl('/produtos/' + p.slug), name: p.name })) } }] : [],
    trail: [['Início', ''], ['Usados', 'usados']],
  }
}

// ---------------------------------------------------------------- ofertas de emprego
const JOB_TYPES = { FULL_TIME: 'Tempo inteiro', PART_TIME: 'Tempo parcial', INTERN: 'Estágio', TEMPORARY: 'Temporário' }

/** Cartões da secção "Ofertas" de /recrutamento (vazia no original quando não há ofertas). */
export function jobCards(ctx, from, jobs) {
  return jobs.map((j) => `<div class="col-12 col-md-6 col-lg-4"><a href="${ctx.link(from, 'recrutamento/' + j.slug)}" class="jobItem d-block">${sp('15')}` +
    `<div class="m-3 m-lg-4"><div class="bold c-darkGray text-uppercase">${e([j.location, JOB_TYPES[j.type]].filter(Boolean).join(' · '))}</div>${sp('15')}` +
    `<h3 class="t25 poppins text-uppercase light hx">${e(j.title)}</h3>` +
    (j.summary ? `${sp('15')}<div class="t18">${e(j.summary)}</div>` : '') +
    `${sp('15')}<span class="btnTransparent">Ver oferta ${ico('arrow-right', 't20 fixLongArrow')}</span></div>${sp('15')}</a></div>`).join('')
}

/** /recrutamento/{slug}: a oferta, com JobPosting para o Google Empregos. */
export function jobPage(ctx, j) {
  const from = 'recrutamento/' + j.slug
  const meta = [j.location, JOB_TYPES[j.type], j.date ? `Publicada a ${ptDate(j.date)}` : ''].filter(Boolean).join(' · ')
  return {
    path: from,
    title: `${j.title} | Recrutamento Certoma`.length <= 65 ? `${j.title} | Recrutamento Certoma` : `${j.title} | Certoma`,
    description: j.seoDescription || snippet(j.summary || j.bodyText || `Oferta de emprego na Certoma: ${j.title}.`, 155),
    body: `<section><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">` +
      `${sp('90 md-spacer30')}<a href="${ctx.link(from, 'recrutamento')}" class="btnVoltar"${aos()}><span class="bold text-uppercase text-center">Voltar</span><br>${ico('arrow-left')}</a>` +
      `<div class="md-spacer15"></div><article class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-8">` +
      `<h1 class="t80 poppins extralight text-center text-uppercase hx"${aos()}>${e(j.title)}</h1>` +
      (meta ? `<div class="text-center bold c-darkGray text-uppercase mt-3">${e(meta)}</div>` : '') +
      `${sp('60 md-spacer15')}<div class="t18 customList"${aos()}>${j.bodyHtml || (j.summary ? `<p>${e(j.summary)}</p>` : '')}</div>` +
      `${sp('30')}<a class="btnBlue" href="${ctx.link(from, 'recrutamento-candidatura')}?oferta=${encodeURIComponent(j.slug)}"${aos()}>Enviar candidatura</a>` +
      `</div></article>${sp('90 md-spacer30')}</div></div></div></section>`,
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'JobPosting',
      title: j.title,
      description: j.bodyHtml || `<p>${e(j.summary || j.title)}</p>`,
      datePosted: day(j.date || j.createdAt),
      ...(j.validThrough ? { validThrough: day(j.validThrough) + 'T23:59:59+00:00' } : {}),
      ...(j.type ? { employmentType: j.type } : {}),
      hiringOrganization: { '@type': 'Organization', name: 'Certoma', sameAs: canonicalUrl('/'), logo: PUBLISHER.logo.url },
      jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.location || 'Mealhada', addressCountry: 'PT' } },
      directApply: true,
    }],
    trail: [['Início', ''], ['Recrutamento', 'recrutamento'], [j.title, from]],
  }
}

/** "{texto} | {marca}" até 60 caracteres: tenta cada marca; se nem a mais curta cabe, corta o texto numa palavra (…). */
function fitTitle(text, brands, max = 60) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '')
  for (const b of brands) if (`${t} | ${b}`.length <= max) return `${t} | ${b}`
  const b = brands[brands.length - 1]
  const room = max - b.length - 4 // " | " + "…"
  const cut = t.slice(0, room)
  return `${cut.slice(0, cut.lastIndexOf(' ') > room * 0.5 ? cut.lastIndexOf(' ') : room).replace(/[\s,.;:–-]+$/, '')}… | ${b}`
}

function snippet(text, max) {
  const s = String(text || '').replace(/\s+/g, ' ').trim()
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  return cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : cut.length).replace(/[,.;:]$/, '') + '…'
}
