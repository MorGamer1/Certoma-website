#!/usr/bin/env node
/**
 * Gera as páginas interiores (Contactos, Sobre Nós, …) como ficheiros .html na pasta do projeto.
 *
 * Uso:  node build-pages.mjs [--only contactos,sobre-nos] [--out pasta]
 * Cada página está em pages/<nome>.mjs (HTML escrito a partir do site original) e usa o mesmo cabeçalho,
 * rodapé e botão de chamada da página inicial (layout.mjs). As ligações entre páginas recriadas apontam
 * para os ficheiros locais; as restantes continuam a apontar para o site real.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { SPRITE, createLayout, loadFixedData, loadPages, localLinks, pageLinks } from './layout.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const { values: ARGS } = parseArgs({ options: { only: { type: 'string' }, out: { type: 'string', default: HERE } } })
const OUT = resolve(ARGS.out)
mkdirSync(OUT, { recursive: true })

const { sectors } = loadFixedData()
const layout = createLayout(sectors)

// páginas
const pages = await loadPages()
const only = ARGS.only ? ARGS.only.split(',') : null

// mapa "caminho no site real" -> ficheiro local
const LINKS = pageLinks(pages)

const SITE = 'Certoma - Comércio Técnico De Máquinas Lda'
const shell = (p) => `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title} - ${SITE}</title>
<meta name="description" content="Recriação da página «${p.title}» da Certoma (teste de fidelidade). Não é o site oficial.">
<meta name="robots" content="noindex,nofollow">
<link rel="stylesheet" href="assets/css/home.css">
<link rel="stylesheet" href="assets/css/grid.css">
<link rel="stylesheet" href="assets/css/pages.css">
</head>
<body data-page="${p.slug}">
${SPRITE}
${p.hero ? '' : '<div class="fakeHeaderSpace"></div>\n'}${layout.header({ inner: !p.hero })}
${p.body({ layout })}
${layout.footer()}
${layout.chatWidget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
<script src="assets/js/home.js"></script>
<script src="assets/js/pages.js"></script>
</body>
</html>
`

for (const p of pages) {
  if (only && !only.includes(p.slug)) continue
  const html = localLinks(shell(p), LINKS)
  const file = join(OUT, LINKS[p.slug])
  writeFileSync(file, html, 'utf8')
  console.log(file, 'escrito:', [...html].length, 'caracteres')
}
