/**
 * Editor de código do admin (campos HTML/CSS/JS) servido pelo próprio CMS, sem pedidos a cdn.jsdelivr.net.
 *
 * Porquê: o Payload usa o @monaco-editor/react, que por omissão descarrega o editor (Monaco) de
 * https://cdn.jsdelivr.net/npm/monaco-editor@<versão>/min/vs cada vez que um campo de código abre. O Payload traz
 * esse carregador já embutido (não há opção para mudar o endereço), por isso aqui:
 *   1. copia o monaco-editor instalado (package.json, versão fixa igual à do Payload) para
 *      public/admin-static/monaco/vs — fica em https://<site>/admin-static/monaco/vs (o nginx já manda /admin* ao CMS);
 *   2. troca, nos ficheiros instalados do Payload e do carregador, o endereço do CDN por /admin-static/monaco/vs.
 * Corre antes de "dev" e de "build" (e por isso também no Docker). Se não encontrar o endereço do CDN em lado
 * nenhum (versão nova do Payload que mudou o código), FALHA: melhor parar o build do que voltar ao CDN sem aviso.
 */
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const nm = join(root, 'node_modules')
const LOCAL = '/admin-static/monaco/vs'
const CDN = /https:\/\/cdn\.jsdelivr\.net\/npm\/monaco-editor@[\d.]+\/min\/vs/g

// 1. copiar o editor
const from = join(nm, 'monaco-editor', 'min', 'vs')
const to = join(root, 'public', 'admin-static', 'monaco', 'vs')
if (!existsSync(join(from, 'loader.js'))) {
  console.error('copy-monaco: monaco-editor não está instalado (npm ci); os campos de código do admin não abririam.')
  process.exit(1)
}
rmSync(to, { recursive: true, force: true })
cpSync(from, to, { recursive: true })

// 2. trocar o endereço do CDN nos ficheiros instalados
const dirs = [join(nm, '@payloadcms', 'ui', 'dist'), join(nm, '@monaco-editor', 'loader', 'lib'), join(nm, '@monaco-editor', 'react', 'dist')]
let changed = 0
let local = 0
const walk = (d) => {
  if (!existsSync(d)) return
  for (const f of readdirSync(d)) {
    const p = join(d, f)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(c|m)?js$/.test(f)) {
      const s = readFileSync(p, 'utf8')
      if (s.includes(LOCAL)) local++
      if (!CDN.test(s)) continue
      CDN.lastIndex = 0
      writeFileSync(p, s.replace(CDN, LOCAL))
      CDN.lastIndex = 0
      changed++
    }
  }
}
dirs.forEach(walk)
if (!changed && !local) {
  console.error('copy-monaco: não encontrei o endereço do Monaco no Payload — a versão mudou? Ver scripts/copy-monaco.mjs.')
  process.exit(1)
}
console.log(`copy-monaco: editor em public/admin-static/monaco/vs; ${changed} ficheiro(s) passaram do CDN para ${LOCAL}`)
