/**
 * Blocos das páginas interiores: transformam os dados de uma página (os mesmos que o CMS guarda) em HTML.
 * Usado por build-pages.mjs. Os dados vêm de cms/src/seed/inner-pages.json (sem CMS) ou da API do CMS (--cms).
 *
 * Blocos: pageText (título + texto), contactsOverview (moradas, mapas, departamentos), contactForm (formulário).
 */
import { readFileSync } from 'node:fs'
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

export const BLOCK_RENDERERS = { pageText, contactsOverview, contactForm }
export const supportsBlocks = (blocks) => (blocks || []).length > 0 && blocks.every((b) => b.blockType in BLOCK_RENDERERS)

export function renderPageBlock(block, ctx) {
  const fn = BLOCK_RENDERERS[block.blockType]
  return fn ? fn(block, ctx) : `<!-- bloco não suportado: ${esc(block.blockType)} -->`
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
    body: (ctx) => (p.blocks || []).map((b) => renderPageBlock(b, ctx)).join('\n'),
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
