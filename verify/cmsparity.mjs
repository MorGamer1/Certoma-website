/**
 * Confirma que a home gerada a partir do CMS é igual à gerada com os dados fixos.
 *
 * Precisa do CMS a correr (cd cms && npm run dev) e do seed feito (npm run seed).
 * A única diferença aceite é o contador do slider de destaques em ecrãs pequenos ("/4" no original, copiado
 * nos dados fixos; com o CMS é o número real de destaques).
 *
 *   node verify/cmsparity.mjs [http://127.0.0.1:3000]
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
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

const norm = (t) => t.replace(/(<span class="c-gray">)\/\d+(<\/span>)/g, '$1/N$2')
const a = norm(readFileSync(fixed, 'utf8'))
const b = norm(readFileSync(fromCms, 'utf8'))
if (a === b) {
  console.log(`OK: igual (${a.length} caracteres, ignorando o contador do slider)`)
} else {
  let i = 0
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++
  console.log('DIFERENTE a partir do caractere', i)
  console.log('  fixo:', a.slice(Math.max(0, i - 80), i + 120).replace(/\n/g, '\\n'))
  console.log('  CMS :', b.slice(Math.max(0, i - 80), i + 120).replace(/\n/g, '\\n'))
  process.exit(1)
}
