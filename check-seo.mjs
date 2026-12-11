#!/usr/bin/env node
/**
 * Verificação das páginas geradas. Corre no fim de cada build (docker/site-builder.mjs).
 *
 * Regra: um problema de conteúdo nunca deita o site abaixo. Só um ERRO impede a publicação, e ERRO é só o que
 * deixaria o site partido ou perigoso; tudo o resto é AVISO (aparece no registo do build e em /__build/status,
 * e o site publica na mesma).
 *
 * Uso:  node check-seo.mjs [pasta]      (por omissão, a pasta do projeto)
 *
 * ERRO (não publica; o site anterior continua no ar)
 *   - falta uma página essencial: início, 404, contactos, pedir orçamento, pelo menos uma categoria e um produto
 *   - falta sitemap.xml ou robots.txt; sitemap vazio, com endereços fora de SITE_URL ou sem página gerada
 *   - página indexável com canonical fora de https://www.certoma.pt (SITE_URL de testes esquecida no lançamento)
 *   - páginas indexáveis com um robots.txt que bloqueia o site todo
 *   - redirecionamento em ciclo (A → B → A)
 *
 * AVISO (publica na mesma; corrigir no CMS)
 *   - título ou meta description em falta, repetidos ou longos; canonical em falta, relativo ou repetido
 *   - nenhum ou mais de um H1; <html lang> diferente de "pt-PT"; 404 sem noindex
 *   - redirecionamento em cadeia ou para uma página que ainda não existe; páginas com robots diferentes
 *
 * Ignora as páginas provisórias de produto (marca certoma:product-stub), a página "Em breve" (manutencao.html)
 * e a 404 (só confirma que existe).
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
  if (lang !== 'pt-PT') warnings.push(`${page}: <html lang> é "${lang ?? '(vazio)'}", devia ser "pt-PT"`)

  const title = unescape(((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').trim())
  if (!title) warnings.push(`${page}: sem <title>`)
  else {
    if ([...title].length > 60) warnings.push(`${page}: título com ${[...title].length} caracteres (ideal até 60): "${title}"`)
    if (seen.title.has(title)) warnings.push(`${page}: título igual ao de ${seen.title.get(title)}: "${title}"`)
    else seen.title.set(title, page)
  }

  const desc = metaContent(html, 'description')
  if (!desc) warnings.push(`${page}: sem meta description`)
  else {
    if ([...desc].length > 160) warnings.push(`${page}: meta description com ${[...desc].length} caracteres (ideal até 160)`)
    if (seen.description.has(desc)) warnings.push(`${page}: meta description igual à de ${seen.description.get(desc)}`)
    else seen.description.set(desc, page)
  }

  const canonTag = (html.match(/<link[^>]+rel="canonical"[^>]*>/i) || [])[0]
  const canon = canonTag && attr(canonTag, 'href')
  if (!canon) warnings.push(`${page}: sem <link rel="canonical">`)
  else if (!canon.startsWith(SITE)) warnings.push(`${page}: canonical não é um endereço completo de ${SITE}: "${canon}"`)
  else if (seen.canonical.has(canon)) warnings.push(`${page}: canonical igual ao de ${seen.canonical.get(canon)}: ${canon}`)
  else seen.canonical.set(canon, page)

  // só conta H1 fora de comentários e de <template> (que não aparecem na página)
  const visible = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<template[\s\S]*?<\/template>/gi, '')
  const h1 = (visible.match(/<h1[\s>]/gi) || []).length
  if (h1 > 1) warnings.push(`${page}: ${h1} H1 (devia ser um só)`)
  else if (h1 === 0) warnings.push(`${page}: sem H1`)

  // dados estruturados (JSON-LD, passo 6): têm de ser JSON válido e usar endereços completos; aviso, não bloqueia
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    let ld
    try { ld = JSON.parse(m[1]) } catch { warnings.push(`${page}: JSON-LD inválido`); continue }
    const relative = JSON.stringify(ld).match(/"(?:url|item|image|@id)":"(?!https?:\/\/)[^"]*"|"image":\["(?!https?:\/\/)[^"]*"/)
    if (relative) warnings.push(`${page}: JSON-LD com endereço incompleto (${relative[0].slice(0, 80)})`)
    if (ld['@type'] === 'LocalBusiness') { // passo 9: cada instalação precisa de morada completa e coordenadas
      const a = ld.address || {}
      const miss = [!a.streetAddress && 'morada', !a.postalCode && 'código postal', !a.addressLocality && 'localidade', !ld.geo && 'coordenadas', !ld.telephone && 'telefone'].filter(Boolean)
      if (miss.length) warnings.push(`${page}: ${ld.name || 'LocalBusiness'} sem ${miss.join(', ')} (CMS › Definições do site › Instalações)`)
    }
    if (ld['@type'] === 'Product') {
      if (!ld.name) warnings.push(`${page}: Product sem name`)
      if (!ld.image || !ld.image.length) warnings.push(`${page}: Product sem imagem`)
      if (canon && ld.url && ld.url !== canon) warnings.push(`${page}: Product.url (${ld.url}) diferente do canonical`)
      if (ld.offers || ld.aggregateRating || ld.review) warnings.push(`${page}: Product com preço/avaliações: confirmar que são reais`)
    }
  }

  const robots = metaContent(html, 'robots') ?? '(sem meta robots)'
  robotsValues.add(robots)
  if (canon && !/noindex/i.test(robots) && !canon.startsWith(PRODUCTION_URL + '/'))
    errors.push(`${page}: página indexável com canonical fora de ${PRODUCTION_URL} (${canon}): tira a variável SITE_URL do stack`)
}

// ---- páginas essenciais: sem elas o site está partido (ex.: o CMS respondeu vazio)
const has = (f) => { try { return statSync(join(DIR, f)).isFile() } catch { return false } }
const listHtml = (d) => { try { return readdirSync(join(DIR, d)).filter((f) => f.endsWith('.html')).length } catch { return 0 } }
for (const f of ['index.html', '404.html', 'contactos.html', 'pedir-orcamento.html']) if (!has(f)) errors.push(`falta a página essencial ${f}`)
if (!listHtml('categorias')) errors.push('não foi gerada nenhuma página de categoria')
if (!listHtml('produtos')) errors.push('não foi gerada nenhuma página de produto')

// ---- 404, sitemap.xml e robots.txt (build-pages.mjs e build-seo-files.mjs)
const read = (f) => { try { return readFileSync(join(DIR, f), 'utf8') } catch { return null } }
const page404 = read('404.html')
if (page404 === null) errors.push('falta 404.html (build-pages.mjs)')
else if (!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(page404)) warnings.push('404.html sem noindex')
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
    if (t.exact[p]) {
      const back = normalizePath(t.exact[p].to) === normalizePath(from)
      ;(back ? errors : warnings).push(back
        ? `redirecionamento em ciclo: ${from} → ${p} → ${from}`
        : `redirecionamento em cadeia: ${from} → ${p} → ${t.exact[p].to} (aponta diretamente para o destino final)`)
    }
    else if (!isPage(p)) missing.push(`${from} → ${p}`)
  }
  for (const [from, r] of Object.entries(t.exact)) check(from, r.to)
  for (const [id, slug] of Object.entries(t.products)) check(`/produtos/${id}/…`, `/produtos/${slug}`)
  if (missing.length) warnings.push(`${missing.length} redirecionamento(s) para páginas que ainda não existem, ex.: ${missing.slice(0, 3).join('; ')}`)
}

if (robotsValues.size > 1) warnings.push(`as páginas não têm todas o mesmo meta robots: ${[...robotsValues].join(' | ')}`)

const label = `verificação SEO: ${checked} páginas`
for (const w of warnings.slice(0, 40)) console.log('  aviso:', w)
if (warnings.length > 40) console.log(`  … e mais ${warnings.length - 40} aviso(s)`)
if (errors.length) {
  for (const x of errors) console.error('  ERRO:', x)
  console.error(`${label}, ${errors.length} erro(s), ${warnings.length} aviso(s). Nada foi publicado; o site anterior continua no ar.`)
  process.exit(1)
}
console.log(`${label}, 0 erros, ${warnings.length} aviso(s). Robots: ${[...robotsValues].join(' | ')}`)
