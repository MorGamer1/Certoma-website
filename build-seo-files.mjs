#!/usr/bin/env node
/**
 * sitemap.xml e robots.txt, gerados a partir das páginas que os outros builders acabaram de escrever.
 * Corre depois de build.mjs, build-pages.mjs e build-categories.mjs (docker/site-builder.mjs).
 *
 * Uso:  node build-seo-files.mjs [--out pasta] [--indexable]
 *
 * sitemap.xml: o canonical de cada página gerada (o mesmo endereço que a página declara), exceto
 *   - as páginas provisórias de produto (reencaminham para o site antigo),
 *   - a página "Em breve" (manutencao.html) e a 404,
 *   - o formulário de orçamento (/pedir-orcamento: página de formulário, não de pesquisa),
 *   - com --indexable, qualquer página que ainda diga noindex.
 *   Sem <lastmod> por agora: o Google só o usa quando é sempre exato, e as datas do CMS ainda não chegam às
 *   páginas geradas. Acrescentar quando as páginas de produto trouxerem o updatedAt do CMS.
 *
 * robots.txt:
 *   - site de testes (sem --indexable): "Disallow: /" para todos. O endereço temporário não deve aparecer no Google.
 *   - lançamento (--indexable): tudo permitido menos admin, API, gerador e pré-visualização; as imagens enviadas
 *     no CMS (/api/media/) continuam permitidas, para aparecerem no Google Imagens; linha Sitemap.
 *
 * O endereço vem de SITE_URL (seo.mjs): no site de testes, https://certoma.navegamoreira.casa.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { SITE_URL } from './seo.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const { values: ARGS } = parseArgs({ options: { out: { type: 'string', default: HERE }, indexable: { type: 'boolean', default: false } } })
const OUT = resolve(ARGS.out)
const SKIP_DIRS = new Set(['node_modules', 'assets', 'cms', 'verify', 'docker', 'pages', '.git'])
const SKIP_FILES = new Set(['manutencao.html', '404.html', 'pedir-orcamento.html'])

function htmlFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) { if (!SKIP_DIRS.has(name)) out.push(...htmlFiles(full)) }
    else if (name.endsWith('.html')) out.push(full)
  }
  return out
}

const xmlEscape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

const urls = new Set()
for (const file of htmlFiles(OUT)) {
  const page = relative(OUT, file)
  if (SKIP_FILES.has(page)) continue
  const html = readFileSync(file, 'utf8')
  if (html.includes('<!-- certoma:product-stub -->')) continue
  if (html.includes('<!-- certoma:draft-page -->')) continue // páginas em teste (ex.: /inicio-new): fora do sitemap
  const robots = (html.match(/<meta[^>]+name="robots"[^>]+content="([^"]*)"/i) || [])[1] || ''
  if (ARGS.indexable && /noindex/i.test(robots)) continue
  const canon = (html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i) || [])[1]
  if (!canon || !canon.startsWith(SITE_URL + '/')) continue // sem canonical, ou de outro endereço: fica de fora
  urls.add(canon)
}

// página inicial primeiro, depois por ordem alfabética (setores antes das suas subcategorias)
const sorted = [...urls].sort((a, b) => (a === SITE_URL + '/' ? -1 : b === SITE_URL + '/' ? 1 : a.localeCompare(b)))
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Gerado por build-seo-files.mjs a partir das páginas publicadas. Não editar. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sorted.map((u) => `  <url><loc>${xmlEscape(u)}</loc></url>`).join('\n')}
</urlset>
`
writeFileSync(join(OUT, 'sitemap.xml'), sitemap, 'utf8')

const robots = ARGS.indexable
  ? `# Gerado por build-seo-files.mjs. Não editar.
User-agent: *
Allow: /
Allow: /api/media/
Disallow: /admin
Disallow: /api/
Disallow: /_next/
Disallow: /__build/
Disallow: /__preview

Sitemap: ${SITE_URL}/sitemap.xml
`
  : `# Gerado por build-seo-files.mjs. Não editar.
# Site de testes: nenhum motor de pesquisa deve rastrear este endereço.
# No lançamento (INDEXABLE=1) este ficheiro passa a permitir o site e a indicar o sitemap.
User-agent: *
Disallow: /
`
writeFileSync(join(OUT, 'robots.txt'), robots, 'utf8')

console.log(`sitemap.xml (${sorted.length} endereços) e robots.txt (${ARGS.indexable ? 'produção' : 'site de testes: Disallow /'}) em ${OUT}`)
