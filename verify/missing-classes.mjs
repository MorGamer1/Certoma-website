// Lista as classes usadas nas páginas geradas que não têm nenhuma regra nos CSS (home.css + pages.css).
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const root = process.argv[2] || '/tmp/pg'
const css = ['home.css', 'grid.css', 'pages.css'].map((f) => readFileSync(join(root, 'assets/css', f), 'utf8')).join('\n')
const used = new Map()
for (const f of readdirSync(root).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(join(root, f), 'utf8')
  const body = html.slice(html.indexOf('<div class="fakeHeaderSpace">'))
  for (const m of body.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(/\s+/)) if (c) (used.get(c) ?? used.set(c, new Set()).get(c)).add(f)
}
const miss = [...used.keys()].filter((c) => !new RegExp('\\.' + c.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '(?![\\w-])').test(css)).sort()
console.log(miss.join(' '))
