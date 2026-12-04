/**
 * Confirma que a home e as páginas interiores geradas a partir do CMS são iguais às geradas com os dados fixos
 * (cms/src/seed/home-data.json e cms/src/seed/inner-pages.json).
 *
 * Precisa do CMS a correr (cd cms && npm run dev) e do seed feito (npm run seed).
 * A única diferença aceite é o contador do slider de destaques em ecrãs pequenos ("/4" no original, copiado
 * nos dados fixos; com o CMS é o número real de destaques).
 *
 *   node verify/cmsparity.mjs [http://127.0.0.1:3000]
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const build = join(here, '..', 'build.mjs')
const cms = process.argv[2] || 'http://127.0.0.1:3000'
const tmp = mkdtempSync(join(tmpdir(), 'certoma-'))
const fixed = join(tmp, 'fixed.html')
const fromCms = join(tmp, 'cms.html')
execFileSync(process.execPath, [build, '--out', fixed], { stdio: 'pipe' })
execFileSync(process.execPath, [build, '--cms', cms, '--out', fromCms], { stdio: 'pipe' })

const buildPages = join(here, '..', 'build-pages.mjs')
const norm = (t) => t.replace(/(<span class="c-gray">)\/\d+(<\/span>)/g, '$1/N$2')
let failed = false
function compare(nome, a, b, extra = '') {
  if (a === b) {
    console.log(`OK: ${nome} igual (${a.length} caracteres${extra})`)
    return
  }
  failed = true
  let i = 0
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++
  console.log(`DIFERENTE: ${nome}, a partir do caractere`, i)
  console.log('  fixo:', a.slice(Math.max(0, i - 80), i + 120).replace(/\n/g, '\\n'))
  console.log('  CMS :', b.slice(Math.max(0, i - 80), i + 120).replace(/\n/g, '\\n'))
}

compare('home', norm(readFileSync(fixed, 'utf8')), norm(readFileSync(fromCms, 'utf8')), ', ignorando o contador do slider')

// páginas interiores
const dirFixed = join(tmp, 'pages-fixed')
const dirCms = join(tmp, 'pages-cms')
mkdirSync(dirFixed)
mkdirSync(dirCms)
execFileSync(process.execPath, [buildPages, '--out', dirFixed], { stdio: 'pipe' })
execFileSync(process.execPath, [buildPages, '--cms', cms, '--out', dirCms], { stdio: 'pipe' })
const files = readdirSync(dirFixed).filter((f) => f.endsWith('.html')).sort()
const filesCms = readdirSync(dirCms).filter((f) => f.endsWith('.html')).sort()
if (files.join() !== filesCms.join()) {
  failed = true
  console.log('DIFERENTE: lista de páginas.\n  fixo:', files.join(' '), '\n  CMS :', filesCms.join(' '))
}
for (const f of files) compare(f, readFileSync(join(dirFixed, f), 'utf8'), readFileSync(join(dirCms, f), 'utf8'))
process.exit(failed ? 1 : 0)
