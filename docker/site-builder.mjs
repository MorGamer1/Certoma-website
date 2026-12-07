/**
 * Site no Docker: gera as páginas estáticas a partir do CMS e volta a gerá-las quando o conteúdo muda.
 *
 * - De CHECK_EVERY em CHECK_EVERY segundos pergunta ao CMS se algo mudou (data da última alteração de cada coleção).
 *   Se mudou, corre build.mjs + build-pages.mjs (os mesmos comandos de "npm run site" / "npm run pages").
 * - Pequeno servidor HTTP (porta 8081, só dentro do stack; o nginx encaminha /__build/):
 *     /__build/status   -> estado e o registo da última geração
 *     /__build/rebuild  -> gera já, mesmo sem alterações
 *
 * Página "Em breve" (caixa "Mostrar a página Em breve" em Definições do site):
 *   - ligada: o nginx responde a tudo com manutencao.html (503), exceto a quem abriu o link secreto
 *     /__preview?key=PREVIEW_KEY (fica um cookie de 30 dias; /__preview?off apaga-o).
 *   - as páginas do site NÃO são geradas de novo por isto: só muda o que o nginx mostra.
 *
 * Só usa módulos do Node (sem npm install).
 */
import { spawn, execFile } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { cpSync, mkdirSync, rmSync, readdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'

const REPO = process.env.REPO_DIR || '/app'
const OUT = process.env.OUT_DIR || '/site'
const CMS = (process.env.CMS_URL || 'http://cms:3000').replace(/\/+$/, '')
const CHECK_EVERY = Number(process.env.CHECK_EVERY || 15) * 1000
const TMP = '/tmp/site-build'

const COLLECTIONS = ['pages', 'products', 'categories', 'code-blocks', 'media']
const GLOBALS = ['footer', 'ui-strings'] // site-settings é tratado à parte (ver settingsParts)
const NGINX_MAINT = process.env.NGINX_MAINT_CONF || '/etc/nginx/certoma-maintenance.conf'

// chave do link secreto: do Portainer (PREVIEW_KEY) ou gerada a cada arranque (aparece nos logs)
let PREVIEW_KEY = process.env.PREVIEW_KEY || ''
if (!/^[A-Za-z0-9_-]{12,}$/.test(PREVIEW_KEY)) {
  if (PREVIEW_KEY) console.log('[site] PREVIEW_KEY ignorada: usa 12+ letras, números, - ou _.')
  PREVIEW_KEY = randomBytes(18).toString('base64url')
  console.log(`[site] Link secreto desta sessão: /__preview?key=${PREVIEW_KEY}  (define PREVIEW_KEY no stack para ser fixo)`)
}
let maintenanceOn = null // ainda não aplicado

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
  const settings = await settingsParts()
  return { site: parts.join('|') + '|settings:' + settings.site, maint: settings.maint, on: settings.on }
}

const hash = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex')

/** Definições do site, separadas: o que muda as páginas vs. o que só muda a página "Em breve". */
async function settingsParts() {
  const d = await getJson('/api/globals/site-settings?depth=0&locale=all')
  const site = {}, maint = {}
  for (const [k, v] of Object.entries(d)) {
    if (k === 'updatedAt' || k === 'createdAt' || k === 'maintenanceMode') continue
    ;(k.startsWith('maintenance') ? maint : site)[k] = v
  }
  maint.logos = d.logos // o logótipo também aparece na página "Em breve"
  maint.social = d.social
  return { site: hash(site), maint: hash(maint), on: Boolean(d.maintenanceMode) }
}

/** Escreve as regras do nginx (vazias = site normal) e recarrega-o. */
async function applyMaintenance(on) {
  const rules = on
    ? `# gerado por site-builder.mjs — página "Em breve" LIGADA
set $certoma_maint 1;
if ($cookie_certoma_preview = "${PREVIEW_KEY}") { set $certoma_maint 0; }
if ($uri ~ ^/(assets/|api/media/|__build/|__preview|manutencao\\.html$)) { set $certoma_maint 0; }
if ($certoma_maint) { return 503; }
`
    : '# gerado por site-builder.mjs — página "Em breve" desligada\n'
  writeFileSync(NGINX_MAINT, rules)
  await new Promise((res) => execFile('nginx', ['-s', 'reload'], (err) => {
    if (err) log('AVISO: não consegui recarregar o nginx: ' + err.message)
    res()
  }))
  maintenanceOn = on
  log(on ? 'página "Em breve" LIGADA (o site verdadeiro só pelo link secreto)' : 'página "Em breve" desligada — site normal')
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
    out += await run(['build-maintenance.mjs', '--cms', CMS, '--media-base', '/', '--out', TMP])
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
    if (fp.site !== state.lastFingerprint) {
      await build(state.lastFingerprint ? 'conteúdo alterado no CMS' : 'arranque')
      if (state.status === 'ok') { state.lastFingerprint = fp.site; state.lastMaint = fp.maint }
    } else if (fp.maint !== state.lastMaint) {
      // só mudaram os textos da página "Em breve": refaz só essa página
      await run(['build-maintenance.mjs', '--cms', CMS, '--media-base', '/', '--out', OUT])
        .then(() => { state.lastMaint = fp.maint; log('página "Em breve" atualizada.') })
        .catch((err) => log('ERRO na página "Em breve": ' + err.message))
    }
    if (fp.on !== maintenanceOn && state.lastBuild) await applyMaintenance(fp.on)
  } catch (err) {
    state.status = state.lastBuild ? state.status : 'à espera do CMS'
    log(`CMS ainda não responde (${err.message}). Volto a tentar.`)
  }
  setTimeout(tick, CHECK_EVERY)
}

createServer(async (req, res) => {
  if (req.url.startsWith('/__preview')) {
    const q = new URL(req.url, 'http://x').searchParams
    const cookie = (v, age) => `certoma_preview=${v}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax`
    if (q.has('off')) {
      res.writeHead(302, { 'set-cookie': cookie('', 0), location: '/' }).end()
    } else if (q.get('key') === PREVIEW_KEY) {
      res.writeHead(302, { 'set-cookie': cookie(PREVIEW_KEY, 60 * 60 * 24 * 30), location: '/' }).end()
    } else {
      res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' }).end('Link inválido.')
    }
    return
  }
  if (req.url.startsWith('/__build/rebuild')) {
    await build('pedido manual')
    if (state.status === 'ok') {
      const fp = await fingerprint().catch(() => null)
      if (fp) { state.lastFingerprint = fp.site; state.lastMaint = fp.maint }
    }
  }
  if (req.url.startsWith('/__build/')) {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
    res.end(`Estado: ${state.status}\nÚltima geração: ${state.lastBuild ?? '—'}\nPágina "Em breve": ${maintenanceOn ? 'LIGADA' : 'desligada'}\nCMS: ${CMS}\n\n${state.log}`)
    return
  }
  res.writeHead(404).end()
}).listen(8081, () => log(`à escuta em :8081, CMS em ${CMS}, verifica de ${CHECK_EVERY / 1000}s em ${CHECK_EVERY / 1000}s`))

tick()
