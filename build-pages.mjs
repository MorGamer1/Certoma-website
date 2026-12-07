#!/usr/bin/env node
/**
 * Gera as páginas interiores (Contactos, Sobre Nós, …) como ficheiros .html na pasta do projeto.
 *
 * Uso:  node build-pages.mjs [--only contactos,sobre-nos] [--out pasta] [--cms http://127.0.0.1:3000 [--locale pt]]
 *       (com --cms, os menus e a lista do campo "Produto de interesse" também vêm do CMS)
 *
 * Há duas origens de páginas:
 *   - dados (CMS): as páginas feitas de blocos (contactos, políticas…) vêm de cms/src/seed/inner-pages.json
 *     ou, com --cms, da API do CMS (o que se edita no admin muda a página gerada). Ver page-blocks.mjs.
 *   - módulos: as restantes ainda estão em pages/<nome>.mjs (HTML escrito a partir do site original).
 * Se a mesma página existir nas duas, ganha a dos dados. Todas usam o mesmo cabeçalho, rodapé e botão de chamada
 * da página inicial (layout.mjs). As ligações entre páginas recriadas apontam para os ficheiros locais; as restantes
 * continuam a apontar para o site real.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { ASSET_V, SPRITE, createLayout, loadCmsCatalog, loadFixedData, localLinks, pageLinks } from './layout.mjs'
import { loadAllPages } from './page-blocks.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const { values: ARGS } = parseArgs({ options: { only: { type: 'string' }, out: { type: 'string', default: HERE }, cms: { type: 'string' }, locale: { type: 'string', default: 'pt' }, 'media-base': { type: 'string' }, 'clean-urls': { type: 'boolean', default: false } } })
const OUT = resolve(ARGS.out)
mkdirSync(OUT, { recursive: true })

// setores, categorias e produtos (menus e campo "Produto de interesse"): do CMS com --cms, senão os dados fixos
const { sectors } = ARGS.cms ? await loadCmsCatalog(ARGS.cms, ARGS.locale, ARGS['media-base'] || ARGS.cms) : loadFixedData()
const layout = createLayout(sectors)

// páginas: dados (ficheiro de sementes ou CMS) + módulos que ainda não foram migrados
const pages = await loadAllPages({ cms: ARGS.cms, locale: ARGS.locale })
const only = ARGS.only ? ARGS.only.split(',') : null

// mapa "caminho no site real" -> ficheiro local
const LINKS = pageLinks(pages, sectors)

const SITE = 'Certoma - Comércio Técnico De Máquinas Lda'
const shell = (p) => `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title} - ${SITE}</title>
<meta name="description" content="Recriação da página «${p.title}» da Certoma (teste de fidelidade). Não é o site oficial.">
<meta name="robots" content="noindex,nofollow">
<link rel="stylesheet" href="assets/css/home.css?v=${ASSET_V}">
<link rel="stylesheet" href="assets/css/grid.css?v=${ASSET_V}">
<link rel="stylesheet" href="assets/css/pages.css?v=${ASSET_V}">
</head>
<body data-page="${p.slug}">
${SPRITE}
${p.hero ? '' : '<div class="fakeHeaderSpace"></div>\n'}${layout.header({ inner: !p.hero })}
${p.body({ layout })}
${layout.footer()}
${layout.chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
<script src="assets/js/home.js?v=${ASSET_V}"></script>
<script src="assets/js/pages.js?v=${ASSET_V}"></script>
</body>
</html>
`

for (const p of pages) {
  if (only && !only.includes(p.slug)) continue
  const html = localLinks(shell(p), LINKS, ARGS['clean-urls'])
  const file = join(OUT, LINKS[p.slug])
  writeFileSync(file, html, 'utf8')
  console.log(file, 'escrito:', [...html].length, 'caracteres')
}
