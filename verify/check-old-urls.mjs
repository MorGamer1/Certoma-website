#!/usr/bin/env node
/**
 * Testa os endereços do site antigo contra um site gerado (sem servidor): para cada URL diz se há página,
 * se é redirecionado (e se o destino existe) ou se dá 404. Faz o mesmo que o nginx + site-builder fazem.
 *
 * Uso:  node verify/check-old-urls.mjs <pasta-do-site> [lista.txt]
 *       (lista por omissão: verify/old-sitemap-urls.txt, os 255 endereços do sitemap antigo)
 * Sai com código 1 se algum endereço acabar em cadeia ou num destino sem página.
 */
import { readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizePath, resolveRedirect } from '../redirects.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const DIR = resolve(process.argv[2] || '.')
const LIST = process.argv[3] || join(HERE, 'old-sitemap-urls.txt')
const table = JSON.parse(readFileSync(join(DIR, '_redirects.json'), 'utf8'))
const isFile = (f) => { try { return statSync(f).isFile() } catch { return false } }
const isPage = (p) => p === '/' || isFile(join(DIR, p)) || isFile(join(DIR, p + '.html')) || isFile(join(DIR, p, 'index.html'))

const urls = readFileSync(LIST, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
const out = { page: [], redirect: [], broken: [], notFound: [] }
for (const u of urls) {
  const p = normalizePath(u)
  if (isPage(p)) { out.page.push(u); continue }
  const r = resolveRedirect(table, u)
  if (!r) { out.notFound.push(u); continue }
  const target = normalizePath(r.to)
  if (/^https?:/i.test(r.to) || (isPage(target) && !resolveRedirect(table, target))) out.redirect.push(`${u} → ${r.to}`)
  else out.broken.push(`${u} → ${r.to} (${isPage(target) ? 'cadeia' : 'destino sem página'})`)
}

console.log(`${urls.length} endereços antigos: ${out.page.length} com página, ${out.redirect.length} redirecionados (301 → página), ${out.notFound.length} dão 404, ${out.broken.length} com problema`)
if (out.notFound.length) console.log('\n404 (sem página nem redirecionamento):\n  ' + out.notFound.join('\n  '))
if (out.broken.length) console.log('\nPROBLEMA:\n  ' + out.broken.join('\n  '))
if (process.argv.includes('--all')) console.log('\nRedirecionados:\n  ' + out.redirect.join('\n  '))
process.exit(out.broken.length ? 1 : 0)
