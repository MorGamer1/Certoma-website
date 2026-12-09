#!/usr/bin/env node
/**
 * Verificação SEO das páginas geradas. Corre no fim de cada build (docker/site-builder.mjs):
 * se encontrar um ERRO, sai com código 1 e o site anterior continua no ar.
 *
 * Uso:  node check-seo.mjs [pasta]      (por omissão, a pasta do projeto)
 *
 * ERRO (bloqueia a publicação)                  AVISO (só fica no registo do build)
 *   - página sem <title>                           - título com mais de 60 caracteres
 *   - título repetido noutra página                - página sem meta description
 *   - meta description repetida noutra página      - meta description com mais de 160 caracteres
 *   - sem canonical, ou canonical não absoluto     - página sem H1
 *   - canonical repetido noutra página             - páginas com robots diferentes entre si
 *   - mais de um H1
 *   - <html lang> diferente de "pt-PT"
 *   - página indexável com canonical fora de https://www.certoma.pt (variável SITE_URL esquecida)
 *
 * Redirecionamentos (_redirects.json, build-redirects.mjs): ERRO se um destino for também origem de outro
 * redirecionamento (cadeia ou ciclo); AVISO se o destino não tiver página gerada.
 *
 * Ficheiros (ERRO): falta 404.html, sitemap.xml ou robots.txt; a 404 sem noindex; sitemap vazio ou com endereços
 * fora de SITE_URL; páginas indexáveis com um robots.txt que bloqueia o site todo.
 *
 * Ignora as páginas provisórias de produto (marca certoma:product-stub), a página "Em breve" (manutencao.html)
 * e a 404 (só confirma que existe e tem noindex).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRODUCTION_URL, SITE_URL } from './seo.mjs'
import { normalizePath } from './redirects.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const DIR = resolve(process.argv[2] || HERE)
const SKIP_DIRS = new Set(['node_modules', 'assets', 'cms', 'verify', 'docker', '.git'])
const SITE = SITE_URL + '/'

function htmlFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) { if (!SKIP_DIRS.has(name)) out.push(...htmlFiles(full)) }
    else if (name.endsWith('.html')) out.push(full)
  }
  return out
}

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const attr = (tag, name) => (tag.match(new RegExp(`${name}="([^"]*)"`, 'i')) || [])[1]
const metaContent = (html, name) => {
  const tag = (html.match(new RegExp(`<meta[^>]+name="${name}"[^>]*>`, 'i')) || [])[0]
  return tag ? unescape(attr(tag, 'content') || '') : null
}

const errors = []
const warnings = []
const seen = { title: new Map(), description: new Map(), canonical: new Map() }
const robotsValues = new Set()
let checked = 0

for (const file of htmlFiles(DIR).sort()) {
  const html = readFileSync(file, 'utf8')
  const page = relative(DIR, file)
  if (html.includes('<!-- certoma:product-stub -->') || page === 'manutencao.html' || page === '404.html') continue
  checked++

  const lang = (html.match(/<html[^>]*\blang="([^"]*)"/i) || [])[1]
  if (lang !== 'pt-PT') errors.push(`${page}: <html lang> é "${lang ?? '(vazio)'}", devia ser "pt-PT"`)

  const title = unescape(((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').trim())
  if (!title) errors.push(`${page}: sem <title>`)
  else {
    if ([...title].length > 60) warnings.push(`${page}: título com ${[...title].length} caracteres (ideal até 60): "${title}"`)
    if (seen.title.has(title)) errors.push(`${page}: título igual ao de ${seen.title.get(title)}: "${title}"`)
    else seen.title.set(title, page)
  }

  const desc = metaContent(html, 'description')
  if (!desc) warnings.push(`${page}: sem meta description`)
  else {
    if ([...desc].length > 160) warnings.push(`${page}: meta description com ${[...desc].length} caracteres (ideal até 160)`)
    if (seen.description.has(desc)) errors.push(`${page}: meta description igual à de ${seen.description.get(desc)}`)
    else seen.description.set(desc, page)
  }

  const canonTag = (html.match(/<link[^>]+rel="canonical"[^>]*>/i) || [])[0]
  const canon = canonTag && attr(canonTag, 'href')
  if (!canon) errors.push(`${page}: sem <link rel="canonical">`)
  else if (!canon.startsWith(SITE)) errors.push(`${page}: canonical não é um endereço completo de ${SITE}: "${canon}"`)
  else if (seen.canonical.has(canon)) errors.push(`${page}: canonical igual ao de ${seen.canonical.get(canon)}: ${canon}`)
  else seen.canonical.set(canon, page)

  // só conta H1 fora de comentários e de <template> (que não aparecem na página)
  const visible = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<template[\s\S]*?<\/template>/gi, '')
  const h1 = (visible.match(/<h1[\s>]/gi) || []).length
  if (h1 > 1) errors.push(`${page}: ${h1} H1 (devia ser um só)`)
  else if (h1 === 0) warnings.push(`${page}: sem H1`)

  const robots = metaContent(html, 'robots') ?? '(sem meta robots)'
  robotsValues.add(robots)
  if (canon && !/noindex/i.test(robots) && !canon.startsWith(PRODUCTION_URL + '/'))
    errors.push(`${page}: página indexável com canonical fora de ${PRODUCTION_URL} (${canon}): tira a variável SITE_URL do stack`)
}

// ---- 404, sitemap.xml e robots.txt (build-pages.mjs e build-seo-files.mjs)
const read = (f) => { try { return readFileSync(join(DIR, f), 'utf8') } catch { return null } }
const page404 = read('404.html')
if (page404 === null) errors.push('falta 404.html (build-pages.mjs)')
else if (!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(page404)) errors.push('404.html sem noindex')
const sitemap = read('sitemap.xml')
if (sitemap === null) errors.push('falta sitemap.xml (build-seo-files.mjs)')
else {
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'))
  if (!locs.length) errors.push('sitemap.xml sem endereços')
  for (const u of locs) if (!u.startsWith(SITE)) errors.push(`sitemap.xml: endereço fora de ${SITE}: ${u}`)
  const missing = locs.filter((u) => !seen.canonical.has(u))
  if (missing.length) errors.push(`sitemap.xml: ${missing.length} endereço(s) sem página gerada, ex.: ${missing[0]}`)
}
const robotsTxt = read('robots.txt')
if (robotsTxt === null) errors.push('falta robots.txt (build-seo-files.mjs)')
else if ([...robotsValues].some((r) => !/noindex/i.test(r)) && /^Disallow:\s*\/\s*$/m.test(robotsTxt))
  errors.push('há páginas indexáveis mas o robots.txt bloqueia o site todo (falta --indexable no build-seo-files.mjs?)')

// ---- redirecionamentos
const redirectsRaw = read('_redirects.json')
if (redirectsRaw !== null) {
  const t = JSON.parse(redirectsRaw)
  const isPage = (path) => path === '/' || [join(DIR, path + '.html'), join(DIR, path, 'index.html')].some((f) => { try { return statSync(f).isFile() } catch { return false } })
  const missing = []
  const check = (from, to) => {
    if (/^https?:/i.test(to)) return
    const p = normalizePath(to)
    if (t.exact[p]) errors.push(`redirecionamento em cadeia: ${from} → ${p} → ${t.exact[p].to} (aponta diretamente para o destino final)`)
    else if (!isPage(p)) missing.push(`${from} → ${p}`)
  }
  for (const [from, r] of Object.entries(t.exact)) check(from, r.to)
  for (const [id, slug] of Object.entries(t.products)) check(`/produtos/${id}/…`, `/produtos/${slug}`)
  if (missing.length) warnings.push(`${missing.length} redirecionamento(s) para páginas que ainda não existem, ex.: ${missing.slice(0, 3).join('; ')}`)
}

if (robotsValues.size > 1) warnings.push(`as páginas não têm todas o mesmo meta robots: ${[...robotsValues].join(' | ')}`)

const label = `verificação SEO: ${checked} páginas`
for (const w of warnings) console.log('  aviso:', w)
if (errors.length) {
  for (const x of errors) console.error('  ERRO:', x)
  console.error(`${label}, ${errors.length} erro(s), ${warnings.length} aviso(s). Nada foi publicado.`)
  process.exit(1)
}
console.log(`${label}, 0 erros, ${warnings.length} aviso(s). Robots: ${[...robotsValues].join(' | ')}`)
