#!/usr/bin/env node
/**
 * Gera as páginas interiores (Contactos, Sobre Nós, …) como ficheiros .html na pasta do projeto.
 *
 * Uso:  node build-pages.mjs [--only contactos,sobre-nos] [--out pasta] [--cms http://127.0.0.1:3000 [--locale pt]]
 *       (com --cms, os menus e a lista do campo "Produto de interesse" também vêm do CMS)
 *       --indexable  meta robots "index,follow" (só no lançamento); por omissão "noindex,nofollow" (site de testes)
 *
 * Gera também 404.html (página "não encontrada"; o nginx serve-a com o código 404), exceto com --only.
 *
 * Há duas origens de páginas:
 *   - dados (CMS): as páginas feitas de blocos (contactos, políticas…) vêm de cms/src/seed/inner-pages.json
 *     ou, com --cms, da API do CMS (o que se edita no admin muda a página gerada). Ver page-blocks.mjs.
 *   - módulos: as restantes ainda estão em pages/<nome>.mjs (HTML escrito a partir do site original).
 * Se a mesma página existir nas duas, ganha a dos dados. Todas usam o mesmo cabeçalho, rodapé e botão de chamada
 * da página inicial (layout.mjs). As ligações entre páginas recriadas apontam para os ficheiros locais; as restantes
 * continuam a apontar para o site real.
 */
import './cms-preview.mjs' // pré-visualização do admin (só com CMS_PREVIEW_TOKEN)
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { ASSET_V, SPRITE, cmsGet, createLayout, loadCmsCatalog, loadFixedData, localLinks, pageLinks } from './layout.mjs'
import { loadAllPages, loadFaqs } from './page-blocks.mjs'
import { resolveSeo, seoHead } from './seo.mjs'
import { semanticHeadings } from './headings.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const { values: ARGS } = parseArgs({ options: { only: { type: 'string' }, out: { type: 'string', default: HERE }, cms: { type: 'string' }, locale: { type: 'string', default: 'pt' }, 'media-base': { type: 'string' }, 'clean-urls': { type: 'boolean', default: false }, indexable: { type: 'boolean', default: false } } })
const OUT = resolve(ARGS.out)
mkdirSync(OUT, { recursive: true })

// setores, categorias e produtos (menus e campo "Produto de interesse"): do CMS com --cms, senão os dados fixos
const { sectors } = ARGS.cms ? await loadCmsCatalog(ARGS.cms, ARGS.locale, ARGS['media-base'] || ARGS.cms) : loadFixedData()
const layout = createLayout(sectors)
// ofertas de emprego abertas (passo 8) para a secção "Ofertas" de /recrutamento; as páginas de cada oferta vêm do build-categories.mjs
layout.jobs = ARGS.cms
  ? ((await cmsGet(ARGS.cms, '/api/jobs', { limit: '100', depth: '0', locale: ARGS.locale, 'where[open][equals]': 'true', sort: '-date' })).docs || [])
  : []
layout.link = (path) => (ARGS['clean-urls'] ? '/' + path : path + '.html')

// perguntas frequentes (bloco "Perguntas frequentes" e "Mostrar também em" de cada pergunta)
const FAQS = await loadFaqs(ARGS.cms, ARGS.locale)
// páginas: dados (ficheiro de sementes ou CMS) + módulos que ainda não foram migrados
const pages = await loadAllPages({ cms: ARGS.cms, locale: ARGS.locale })
const only = ARGS.only ? ARGS.only.split(',') : null

// mapa "caminho no site real" -> ficheiro local
const LINKS = pageLinks(pages, sectors)

const STYLES = `<link rel="stylesheet" href="assets/css/home.css?v=${ASSET_V}">
<link rel="stylesheet" href="assets/css/grid.css?v=${ASSET_V}">
<link rel="stylesheet" href="assets/css/pages.css?v=${ASSET_V}">`
const SCRIPTS = `<script src="assets/js/home.js?v=${ASSET_V}"></script>
<script src="assets/js/pages.js?v=${ASSET_V}"></script>`

// título, descrição, canonical e redes sociais: campos SEO da página no CMS → propostas em seo.mjs → "{título} | Certoma"
const shell = (p) => {
  const { title, description, image } = resolveSeo({ slug: p.slug, name: p.title, seo: p.seo })
  const path = LINKS[p.slug].replace(/\.html$/, '')
  return `<!DOCTYPE html>
<html lang="pt-PT">
<head>
${seoHead({ title, description, path, image, indexable: ARGS.indexable })}
${STYLES}
</head>
<body data-page="${p.slug}">
${SPRITE}
${p.hero ? '' : '<div class="fakeHeaderSpace"></div>\n'}${layout.header({ inner: !p.hero })}
<main>
${semanticHeadings(p.body({ layout, faqs: FAQS, mediaBase: ARGS['media-base'] || ARGS.cms || '' }))}
</main>
${layout.footer()}
${layout.chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
${SCRIPTS}
</body>
</html>
`
}

/**
 * Página "não encontrada". O nginx serve-a com o código 404 (error_page em docker/site-nginx.conf).
 * Sempre noindex, sem canonical: não tem endereço próprio. As ligações absolutas são as do site real e passam pelo
 * localLinks, como nas outras páginas (setores, contactos, início).
 */
const notFound = () => {
  // recursos a partir da raiz: a página 404 aparece em qualquer endereço (/a/b/c), não só na raiz
  const fromRoot = (html) => html.replace(/"assets\//g, '"/assets/')
  const sectorLinks = sectors.map((s) => `<li><a href="${s[6]}">${s[1]}</a></li>`).join('')
  return `<!DOCTYPE html>
<html lang="pt-PT">
<head>
${seoHead({ title: 'Página não encontrada | Certoma', canonical: false, indexable: false })}
${fromRoot(STYLES)}
</head>
<body data-page="404">
${SPRITE}
<div class="fakeHeaderSpace"></div>
${layout.header({ inner: true })}
<main><section>
<div class="spacer90 md-spacer30"></div>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-md-10 col-xxl-6 text-center">
<h1 class="t80 poppins extralight text-uppercase">Página não encontrada</h1>
<div class="spacer30"></div>
<p>O endereço que procura não existe ou mudou de lugar. Use a pesquisa no topo da página ou escolha um dos setores:</p>
<div class="spacer30"></div>
<ul class="list-unstyled t25 poppins light text-uppercase">${sectorLinks}</ul>
<div class="spacer30"></div>
<p><a class="btnTransparent" href="https://www.certoma.pt/">Página inicial</a> &nbsp; <a class="btnTransparent" href="https://www.certoma.pt/contactos">Contactos</a></p>
</div></div></div>
<div class="spacer90 md-spacer30"></div>
</section></main>
${layout.footer()}
${layout.chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
${fromRoot(SCRIPTS)}
</body>
</html>
`
}

for (const p of pages) {
  if (only && !only.includes(p.slug)) continue
  // páginas com banner/setores/destaques/blocos de código: geradas por build.mjs --slug <página> --page
  if (p.homeStyle) {
    console.log(`(${p.slug}: gerada por build.mjs --page)`)
    continue
  }
  const html = localLinks(shell(p), LINKS, ARGS['clean-urls'])
  const file = join(OUT, LINKS[p.slug])
  writeFileSync(file, html, 'utf8')
  console.log(file, 'escrito:', [...html].length, 'caracteres')
}

if (!only) {
  const file = join(OUT, '404.html')
  // ligações a partir da raiz ("/categorias/x"): a página aparece em qualquer endereço inexistente
  writeFileSync(file, localLinks(notFound(), LINKS, true), 'utf8')
  console.log(file, 'escrito (página 404)')
}
