/**
 * Site no Docker: gera as páginas estáticas a partir do CMS e volta a gerá-las quando o conteúdo muda.
 *
 * - De CHECK_EVERY em CHECK_EVERY segundos pergunta ao CMS se algo mudou (data da última alteração de cada coleção).
 *   Se mudou, corre build.mjs + build-pages.mjs (os mesmos comandos de "npm run site" / "npm run pages").
 * - Pequeno servidor HTTP (porta 8081, só dentro do stack; o nginx encaminha /__build/):
 *     /__build/status   -> estado e o registo da última geração
 *     /__build/rebuild  -> gera já, mesmo sem alterações
 *
 * Só usa módulos do Node (sem npm install).
 */
import { spawn } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'

const REPO = process.env.REPO_DIR || '/app'
const OUT = process.env.OUT_DIR || '/site'
const CMS = (process.env.CMS_URL || 'http://cms:3000').replace(/\/+$/, '')
const CHECK_EVERY = Number(process.env.CHECK_EVERY || 15) * 1000
const TMP = '/tmp/site-build'

const COLLECTIONS = ['pages', 'products', 'categories', 'code-blocks', 'media']
const GLOBALS = ['site-settings', 'footer', 'ui-strings']

let state = { status: 'a iniciar', lastBuild: null, lastFingerprint: null, log: '' }
let building = false

const log = (msg) => console.log(`[site] ${new Date().toISOString()} ${msg}`)

async function getJson(path) {
  const r = await fetch(CMS + path)
  if (!r.ok) throw new Error(`${path} -> HTTP ${r.status}`)
  return r.json()
}

/** "Impressão digital" do conteúdo: última alteração e número de itens de cada coleção. */
async function fingerprint() {
  const parts = []
  for (const c of COLLECTIONS) {
    const d = await getJson(`/api/${c}?sort=-updatedAt&limit=1&depth=0`)
    parts.push(`${c}:${d.totalDocs}:${d.docs?.[0]?.updatedAt ?? ''}`)
  }
  for (const g of GLOBALS) {
    const d = await getJson(`/api/globals/${g}?depth=0`).catch(() => ({}))
    parts.push(`${g}:${d.updatedAt ?? ''}`)
  }
  return parts.join('|')
}

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn('node', args, { cwd: REPO })
    let out = ''
    p.stdout.on('data', (b) => (out += b))
    p.stderr.on('data', (b) => (out += b))
    p.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(out || `saiu com código ${code}`))))
  })
}

async function build(reason) {
  if (building) return
  building = true
  state.status = 'a gerar'
  log(`a gerar o site (${reason})…`)
  try {
    rmSync(TMP, { recursive: true, force: true })
    mkdirSync(TMP, { recursive: true })
    // --media-base / -> imagens enviadas no CMS ficam como /api/media/…, servidas pelo nginx a partir do CMS
    let out = await run(['build.mjs', '--cms', CMS, '--media-base', '/', '--out', join(TMP, 'index.html')])
    out += await run(['build-pages.mjs', '--cms', CMS, '--media-base', '/', '--out', TMP])
    cpSync(join(REPO, 'assets'), join(TMP, 'assets'), { recursive: true })
    // troca o conteúdo publicado só no fim, para nunca servir um site a meio
    mkdirSync(OUT, { recursive: true })
    for (const f of readdirSync(OUT)) rmSync(join(OUT, f), { recursive: true, force: true })
    cpSync(TMP, OUT, { recursive: true })
    state = { ...state, status: 'ok', lastBuild: new Date().toISOString(), log: out }
    log('site gerado.')
  } catch (err) {
    state = { ...state, status: 'erro', log: String(err.message || err) }
    log('ERRO ao gerar — o site anterior continua no ar:\n' + state.log)
  } finally {
    building = false
  }
}

async function tick() {
  try {
    const fp = await fingerprint()
    if (fp !== state.lastFingerprint) {
      await build(state.lastFingerprint ? 'conteúdo alterado no CMS' : 'arranque')
      if (state.status === 'ok') state.lastFingerprint = fp
    }
  } catch (err) {
    state.status = state.lastBuild ? state.status : 'à espera do CMS'
    log(`CMS ainda não responde (${err.message}). Volto a tentar.`)
  }
  setTimeout(tick, CHECK_EVERY)
}

createServer(async (req, res) => {
  if (req.url.startsWith('/__build/rebuild')) {
    await build('pedido manual')
    if (state.status === 'ok') state.lastFingerprint = await fingerprint().catch(() => null)
  }
  if (req.url.startsWith('/__build/')) {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
    res.end(`Estado: ${state.status}\nÚltima geração: ${state.lastBuild ?? '—'}\nCMS: ${CMS}\n\n${state.log}`)
    return
  }
  res.writeHead(404).end()
}).listen(8081, () => log(`à escuta em :8081, CMS em ${CMS}, verifica de ${CHECK_EVERY / 1000}s em ${CHECK_EVERY / 1000}s`))

tick()
