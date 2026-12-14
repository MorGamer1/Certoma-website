/**
 * Blocos das páginas interiores: transformam os dados de uma página (os mesmos que o CMS guarda) em HTML.
 * Usado por build-pages.mjs. Os dados vêm de cms/src/seed/inner-pages.json (sem CMS) ou da API do CMS (--cms).
 *
 * Blocos: pageText (título + texto), contactsOverview (moradas, mapas, departamentos), contactForm (formulário),
 *         cta (chamada para ação), textImage (texto e imagem), faqList (perguntas frequentes, com dados para o Google).
 * Os blocos da página inicial (banner, setores, destaques, "descubra", blocos de código) são desenhados por build.mjs:
 * as páginas que os usam são geradas com "build.mjs --slug <página> --page" (HOME_BLOCKS abaixo).
 */
import { readFileSync } from 'node:fs'
import { lexicalToHtml, lexicalToPlain } from './cms/src/lib/rich-text.mjs'
import { withBlockCode } from './cms/src/lib/block-code.mjs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadPages } from './layout.mjs'
import { BASE, aos, sp, socialsRow, field, recaptchaBox, mapEmbed, productPicker, e } from './pages/_helpers.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

const T = (x) => (x == null ? '' : String(x))
/** Escapa texto simples (não mexe nas aspas, que em texto corrido não precisam de escape). */
const esc = (s) => T(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** Texto com linhas → linhas separadas por <br>, escapado. */
const lines = (s) => T(s).split(/\r\n|\r|\n/).map(esc).join('<br>')
const num = (x, d = 0) => (Number.isFinite(Number(x)) && x !== '' && x != null ? Number(x) : d)

/**
 * O HTML escrito no CMS é do próprio site (como no editor do critec), mas nunca deve trazer código a correr:
 * tira <script>, atributos on…= e endereços javascript:. Não é um sanitizador completo.
 */
export function cleanHtml(html) {
  return T(html)
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*>/gi, '')
    .replace(/(<[^>]*?)\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '$1')
    .replace(/(href|src|action|formaction)\s*=\s*(["']?)\s*javascript:/gi, '$1=$2#blocked:')
}

// ---------------------------------------------------------------- blocos
/** Título + texto (HTML do editor). Usado na política de privacidade, na de qualidade, na avaliação de fornecedores. */
function pageText(b) {
  return `<section>
${sp('90')}
<div class="container"><div class="row"><div class="col-12">
<div class="poppins t50 light text-uppercase"${aos('left')}>${esc(b.title)}</div>
${sp('30')}
<div${aos('left')}>${cleanHtml(b.html)}</div>
</div></div></div>
${sp('60')}
</section>`
}

const office = (side, o, last) => {
  const tel = T(o.phone), fax = T(o.fax)
  return `<div class="col-12 col-md-6"><div class="iframeMap"${aos(side)}><iframe src="${mapEmbed(num(o.lat), num(o.lng))}" style="border:0;" loading="lazy" title="Mapa - ${e(o.name)}"></iframe></div>` +
    sp('60 md-spacer15') +
    '<div class="row justify-content-center"><div class="col-12 col-xxl-8">' +
    `<div class="t25 poppins light text-uppercase"${aos()}>${esc(o.name)}</div>` + sp('30 md-spacer15') +
    `<div class="t18"${aos()}>${lines(o.address)}</div>` +
    `<div class="t18"${aos()}><span class="semibold">GPS</span> ${esc(o.gps)}</div>` + sp('30 md-spacer15') +
    `<div class="bold text-uppercase"${aos()}>SHOWROOM</div>` + sp('15 md-spacer0') +
    `<div class="t18"${aos()}>${lines(o.hours)}</div>` + sp('30 md-spacer15') +
    `<div class="bold text-uppercase"${aos()}>TELEFONE</div>` + sp('15 md-spacer0') +
    `<div class="t18"${aos()}><a href="tel:+351${e(tel.replace(/\s/g, ''))}"><span class="c-gray">(+351)</span> ${esc(tel)}</a><br><span class="c-gray">Chamada para rede fixa nacional</span></div>` + sp('30 md-spacer15') +
    `<div class="bold text-uppercase"${aos()}>FAX</div>` + sp('15 md-spacer0') +
    `<div class="t18"${aos()}><a href="fax:+351${e(fax.replace(/\s/g, ''))}"><span class="c-gray">(+351)</span> ${esc(fax)}</a></div>` +
    (last ? '' : '<div class="md-spacer30"></div>') + '</div></div></div>'
}

/** Parte de cima da página de contactos: título, sede/filial com mapa, texto de apresentação, redes sociais e departamentos. */
function contactsOverview(b, { layout }) {
  const offices = (b.offices || []).map((o, i, all) => office(i % 2 ? 'left' : 'right', o, i === all.length - 1)).join('\n')
  const departments = (b.departments || []).map((d, i) =>
    `<div class="col-12 col-md-6 col-lg-3 d-flex align-items-center mb-3 text-start"${aos('up', i * 100)}><div class="contactIcon"><img src="${BASE}/images/${e(d.icon)}.svg" alt=""></div><div class="ms-4"><div class="bold text-uppercase mb-2">${esc(d.name)}</div><a class="c-blue text-decoration-underline" href="mailto:${e(d.email)}">${esc(d.email)}</a></div></div>`).join('\n')
  return `<section>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${sp('60 md-spacer0')}
<div class="t80 poppins extralight text-uppercase text-center d-none d-md-block"${aos()}>${esc(b.title)}</div>
${sp('60 md-spacer15')}
<div class="row">
${offices}
</div>
${sp('90 md-spacer60')}
</div></div></div>
<div class="container-fluid bg-lightGray text-center text-md-start"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${sp('90 md-spacer60')}
<div class="row">
<div class="col-12 col-md-6"><div class="row justify-content-center"><div class="col-12 col-xxl-8">
<div class="t50 poppins light text-uppercase"${aos()}>${esc(b.introTitle)}</div>
${sp('30 md-spacer15')}
<div class="t18"${aos()}><p>${esc(b.introText)}</p></div>
</div></div></div>
<div class="col-12 col-md-6"><div class="row justify-content-center"><div class="col-12 col-xxl-8">
<div class="md-spacer30"></div>
<div class="bold text-start"${aos()}>${esc(b.socialLabel)}</div>
${sp('15')}
${socialsRow(layout)}
${sp('60 md-spacer30')}
<div class="d-flex d-md-block"${aos()}><a class="btnTransparent w-100" href="${e(T(b.formButtonLink) || '#contactForm')}">${esc(b.formButtonLabel)}</a></div>
</div></div></div>
<div class="col-12 col-xxl-10 offset-xxl-1">
${sp('90 md-spacer30')}
<div class="row">
${departments}
</div>
</div>
</div>
${sp('90 md-spacer60')}
</div></div></div>
${sp('30')}
</section>`
}

/** O <form>: campos, consentimento, reCAPTCHA (marcador) e botão. Só valida no navegador (a recriação não envia nada). */
function formHtml(b, { layout }) {
  const id = num(b.formId, 1)
  const fields = (b.fields || []).map((f) => {
    const fid = `f${id}-${f.name}`
    if (f.type === 'productSelect') {
      return productPicker({ id: fid, label: T(f.label), required: f.required === true, sectors: layout?.sectors || [],
        ...(T(f.placeholder) ? { placeholder: T(f.placeholder) } : {}), ...(T(f.hint) ? { hint: T(f.hint) } : {}) })
    }
    const kind = ['text', 'email', 'number', 'textarea'].includes(f.type) ? f.type : 'text'
    return field(fid, esc(f.label), kind, f.required === false ? '' : ' data-required')
  }).join('\n')
  const consentLink = T(b.consentLinkLabel)
    ? ` <a class="c-blue text-decoration-underline" href="${e(T(b.consentLinkUrl).startsWith('/') ? BASE + b.consentLinkUrl : T(b.consentLinkUrl) || '#')}">${esc(b.consentLinkLabel)}</a>`
    : ''
  return `<form class="formBuild" id="formBuild-${id}" novalidate data-form="${e(T(b.formKind) || 'contact')}">
<input type="hidden" name="formid" value="${id}">
${fields}
<div class="formBuild-input rgpd"${aos()}><label for="f${id}-rgpd">${esc(b.consentText)}${consentLink}${esc(b.consentEnd)}</label><input id="f${id}-rgpd" type="checkbox" name="f${id}-rgpd" data-required></div>
${recaptchaBox}
<button type="submit" id="submitForm-${id}"${aos()}>${esc(b.submitLabel)}</button>
${sp('15')}
<div class="alert" id="returnResult-${id}" style="display:none" role="status"></div>
</form>`
}

/**
 * Formulário. variant "page" (por omissão): secção com título grande, como em Contactos.
 * variant "narrow": coluna estreita com dois títulos, como em Pedir orçamento.
 */
function contactForm(b, ctx) {
  if (b.variant === 'narrow') {
    return `<section>
${sp('90')}
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-md-10 col-lg-8 col-xxl-3">
<div class="t25 poppins light text-center text-uppercase"${aos()}>${esc(b.title)}</div>
${sp('30')}
<div class="t18 text-center"${aos('up', 100)}>${esc(b.intro)}</div>
${sp('30')}
<div class="t25 poppins light text-center text-uppercase"${aos('up', 300)}>${esc(b.subtitle)}</div>
${sp('30')}
${formHtml(b, ctx)}
</div></div></div>
${sp('90')}
</section>`
  }
  return `<section id="${e(T(b.anchor) || 'contactForm')}">
${sp('90 md-spacer30')}
<div class="container-fluid">
<div class="row justify-content-center text-center"><div class="col-12 col-lg-10 col-xxl-5 text-center">
<div class="t50 poppins light text-uppercase"${aos()}>${esc(b.title)}</div>
${sp('30')}
<div class="t18"${aos()}>${esc(b.intro)}</div>
${sp('30')}
</div></div>
<div class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-3">
${formHtml(b, ctx)}
</div></div>
</div>
${sp('60')}
</section>`
}

/** Ligação do CMS: "/x" fica no site; completas ficam como estão. */
const href = (u) => {
  u = T(u).trim()
  return u.startsWith('/') ? BASE + u : u || '#'
}
/** Imagem enviada no CMS (objeto com url) → endereço. ctx.mediaBase: de onde vêm os ficheiros (/ no Docker). */
const mediaUrl = (m, ctx = {}) => {
  if (!m || typeof m !== 'object' || !m.url) return ''
  return /^https?:/.test(m.url) ? m.url : T(ctx.mediaBase).replace(/\/+$/, '') + m.url
}

/** Chamada para ação: título grande, texto curto e botão, em fundo cinzento claro. */
function cta(b) {
  return `<section class="ctaBlock bg-lightGray">
${sp('90 md-spacer60')}
<div class="container"><div class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-8 text-center">
<div class="t50 poppins light text-uppercase"${aos()}>${esc(b.title)}</div>
${T(b.text) ? `${sp('30')}<div class="t18"${aos('up', 100)}>${lines(b.text)}</div>` : ''}
${T(b.buttonLabel) ? `${sp('30')}<a class="btnBlue d-inline-block" href="${e(href(b.buttonLink))}"${aos('up', 200)}>${esc(b.buttonLabel)}</a>` : ''}
</div></div></div>
${sp('90 md-spacer60')}
</section>`
}

/** Texto e imagem lado a lado (no telemóvel: imagem em cima). side: "right" (imagem à direita) ou "left". */
function textImage(b, ctx) {
  const img = mediaUrl(b.image, ctx)
  const left = b.side === 'left'
  const alt = b.image && typeof b.image === 'object' ? T(b.image.alt) : ''
  const pic = img
    ? `<div class="col-12 col-lg-6${left ? '' : ' order-lg-2'}"><div class="textImage__img"${aos(left ? 'right' : 'left')}><img src="${e(img)}" alt="${e(alt)}" loading="lazy" decoding="async"${b.image.width ? ` width="${num(b.image.width)}" height="${num(b.image.height)}"` : ''}></div></div>`
    : ''
  return `<section class="textImage">
${sp('90 md-spacer30')}
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
<div class="row align-items-center g-5">
${pic}
<div class="col-12 ${img ? 'col-lg-6' : 'col-lg-10'}${left ? '' : ' order-lg-1'}">
${T(b.heading) ? `<div class="t50 poppins light text-uppercase"${aos()}>${esc(b.heading)}</div>${sp('30')}` : ''}
<div class="t18 customList"${aos('up', 100)}>${cleanHtml(lexicalToHtml(b.text))}</div>
</div>
</div>
</div></div></div>
${sp('60 md-spacer30')}
</section>`
}

export const FAQ_CATEGORIES = {
  geral: 'Geral', orcamentos: 'Orçamentos e compra', aluguer: 'Aluguer (Renting)', assistencia: 'Assistência e peças', recrutamento: 'Recrutamento',
}

/** Perguntas abertas/fechadas sem JavaScript (<details>), com os dados estruturados FAQPage para o Google. */
export function faqSection(faqs, { title = 'Perguntas frequentes', intro = '', grouped = true, id = 'faq' } = {}) {
  if (!faqs.length) return ''
  const item = (f) => {
    const more = T(f.moreLink) ? `<p class="faqList__more"><a class="c-blue text-decoration-underline" href="${e(href(f.moreLink))}">Saber mais</a></p>` : ''
    return `<details class="faqList__item"${aos()}><summary><span>${esc(f.question)}</span>${'<i aria-hidden="true"></i>'}</summary><div class="faqList__answer t18">${cleanHtml(lexicalToHtml(f.answer))}${more}</div></details>`
  }
  const groups = new Map()
  for (const f of faqs) {
    const k = grouped ? T(f.category) : ''
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(f)
  }
  const body = [...groups].map(([k, list]) =>
    (k && groups.size > 1 ? `<div class="faqList__group t25 poppins light text-uppercase"${aos()}>${esc(FAQ_CATEGORIES[k] || k)}</div>` : '') + list.map(item).join('\n')).join('\n')
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: T(f.question), acceptedAnswer: { '@type': 'Answer', text: lexicalToPlain(f.answer) } })),
  }
  return `<section class="faqList" id="${e(id)}">
${sp('90 md-spacer30')}
<div class="container"><div class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-8">
${T(title) ? `<div class="t50 poppins light text-uppercase text-center"${aos()}>${esc(title)}</div>${sp('30')}` : ''}
${T(intro) ? `<div class="t18 text-center"${aos()}>${lines(intro)}</div>${sp('30')}` : ''}
${body}
</div></div></div>
${sp('60')}
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</section>`
}

/** Bloco "Perguntas frequentes": as perguntas online (todas, ou só das categorias escolhidas), pela ordem do CMS. */
function faqList(b, ctx = {}) {
  const cats = Array.isArray(b.categories) ? b.categories : []
  const faqs = (ctx.faqs || []).filter((f) => !cats.length || cats.includes(f.category))
  return faqSection(faqs, { title: b.title, intro: b.intro, grouped: b.grouped !== false }) || '<!-- perguntas frequentes: nenhuma online -->'
}

/** Perguntas frequentes online do CMS, pela ordem da lista. Sem CMS ou sem a coleção (CMS antigo): nenhuma. */
export async function loadFaqs(cms, locale = 'pt') {
  if (!cms) return []
  const url = cms.replace(/\/+$/, '') + '/api/faqs?' + new URLSearchParams({ limit: '500', depth: '0', locale, sort: '_order', 'where[online][equals]': 'true' })
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30000) })
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
    return (await r.json()).docs || []
  } catch (ex) {
    console.error(`aviso: não consegui ler as perguntas frequentes (${ex.message}); ficam de fora`)
    return []
  }
}

/** Perguntas marcadas com "Mostrar também em" esta página: vão no fim dela. */
export function faqsAlsoOn(pageId, ctx = {}) {
  if (pageId == null) return ''
  const list = (ctx.faqs || []).filter((f) => (f.alsoOn || []).some((r) => String(r && typeof r === 'object' ? r.id : r) === String(pageId)))
  return faqSection(list, { grouped: false, id: 'faq-pagina' })
}

export const BLOCK_RENDERERS = { pageText, contactsOverview, contactForm, cta, textImage, faqList }
/** Blocos que só a página inicial (build.mjs) sabe desenhar: uma página com algum destes é gerada por build.mjs --page. */
export const HOME_BLOCKS = new Set(['videoBanner', 'categorySlider', 'featuredProducts', 'discover', 'codeBlock'])
export const supportsBlocks = (blocks) => (blocks || []).length > 0 && blocks.every((b) => b.blockType in BLOCK_RENDERERS)

export function renderPageBlock(block, ctx) {
  const fn = BLOCK_RENDERERS[block.blockType]
  // HTML/CSS/JS escritos no separador "Código" do bloco (cms/src/lib/block-code.mjs)
  return withBlockCode(block, fn ? fn(block, ctx) : `<!-- bloco não suportado: ${esc(block.blockType)} -->`)
}

// ---------------------------------------------------------------- páginas
const localFile = (slug) => slug.replace(/\//g, '-') + '.html'

/** Uma página com blocos → o mesmo formato dos módulos de pages/ ({ slug, title, seo, file, body }). */
export function dataPage(p) {
  return {
    slug: p.slug,
    title: p.title,
    seo: p.seo || {},
    file: localFile(p.slug),
    hero: Boolean(p.hero),
    fromData: true,
    id: p.id,
    body: (ctx) => [...(p.blocks || []).map((b) => renderPageBlock(b, ctx)), faqsAlsoOn(p.id, ctx)].filter(Boolean).join('\n'),
  }
}

/** Páginas guardadas no ficheiro de sementes do CMS (a forma é a mesma que a API do CMS devolve). */
export function loadFixedPages() {
  const d = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'inner-pages.json'), 'utf8'))
  return d.pages.map(dataPage)
}

/** Páginas publicadas no CMS (menos a inicial e a inicio-new, que são geradas por build.mjs). Só as que só têm blocos conhecidos. */
export async function loadCmsPages(cms, locale = 'pt') {
  const url = cms.replace(/\/+$/, '') + '/api/pages?' + new URLSearchParams({ locale, limit: '1000', depth: '1', 'where[slug][not_in]': 'inicio,inicio-new' })
  let docs
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30000) })
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
    docs = (await r.json()).docs
  } catch (ex) {
    console.error(`Não consegui ler as páginas do CMS em ${cms}\n  ${ex.cause?.code ?? ex.message}\n  (o CMS está ligado? corre 'npm run dev' na pasta cms/)`)
    process.exit(1)
  }
  const pages = []
  for (const d of docs) {
    // páginas com blocos da página inicial: geradas à parte por build.mjs --page (mantêm-se na lista para as ligações)
    if ((d.blocks || []).some((b) => HOME_BLOCKS.has(b.blockType))) {
      pages.push({ ...dataPage(d), homeStyle: true })
      continue
    }
    if (!supportsBlocks(d.blocks)) {
      console.error(`aviso: a página "${d.slug}" do CMS tem blocos que esta recriação ainda não desenha; foi ignorada`)
      continue
    }
    pages.push(dataPage(d))
  }
  return pages
}

/**
 * Todas as páginas interiores: as de dados (sementes ou CMS) e os módulos de pages/ que ainda não foram migrados.
 * Se a mesma página existir nas duas, ganha a dos dados. Usado por build-pages.mjs e por build.mjs (para as ligações locais).
 */
export async function loadAllPages({ cms, locale = 'pt' } = {}) {
  const dataPages = cms ? await loadCmsPages(cms, locale) : loadFixedPages()
  const dataSlugs = new Set(dataPages.map((p) => p.slug))
  return [...(await loadPages()).filter((p) => !dataSlugs.has(p.slug)), ...dataPages]
}
