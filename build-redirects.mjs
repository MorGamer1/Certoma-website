#!/usr/bin/env node
/**
 * Tabela de redirecionamentos 301 (_redirects.json) para o site gerado. Ver redirects.mjs.
 *
 * Uso:  node build-redirects.mjs [--out pasta] [--cms http://127.0.0.1:3000 [--locale pt]]
 *   sem --cms  usa cms/src/seed/catalog.json (produtos) e só as regras de redirects.json
 *   com --cms  junta os Redirecionamentos do CMS e os produtos online com "ID no site antigo"
 *
 * O ficheiro fica na pasta do site mas o nginx não o serve (docker/site-nginx.conf); quem o lê é o
 * docker/site-builder.mjs, para responder aos endereços que não têm página.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { cmsCatalogDocs, cmsGet } from './layout.mjs'
import { buildTable } from './redirects.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const { values: ARGS } = parseArgs({ options: { out: { type: 'string', default: HERE }, cms: { type: 'string' }, locale: { type: 'string', default: 'pt' } } })
const OUT = resolve(ARGS.out)

const FILE = JSON.parse(readFileSync(join(HERE, 'redirects.json'), 'utf8'))
const file = FILE.redirects || []
let cms = []
let products
if (ARGS.cms) {
  // só produtos online e visíveis (os mesmos que têm página gerada)
  const { prods } = await cmsCatalogDocs(ARGS.cms, { locale: ARGS.locale, limit: '1000', depth: '0' })
  products = prods.map((p) => ({ legacyId: p.legacyId, slug: p.slug }))
  cms = (await cmsGet(ARGS.cms, '/api/redirects', { limit: '1000', depth: '0' })).docs || []
} else {
  products = JSON.parse(readFileSync(join(HERE, 'cms', 'src', 'seed', 'catalog.json'), 'utf8')).products
}

const table = buildTable({ cms, file, products, aliases: FILE.produtosIguais || {} })
writeFileSync(join(OUT, '_redirects.json'), JSON.stringify(table), 'utf8')
const n = Object.keys(table.exact).length
console.log(`_redirects.json: ${n} regras (${cms.length} do CMS, ${file.length} de redirects.json) + ${Object.keys(table.products).length} produtos pelo ID antigo, em ${OUT}`)
