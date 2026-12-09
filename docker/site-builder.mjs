/**
 * Site no Docker: gera as páginas estáticas a partir do CMS e volta a gerá-las quando o conteúdo muda.
 *
 * - De CHECK_EVERY em CHECK_EVERY segundos pergunta ao CMS se algo mudou (data da última alteração de cada coleção).
 *   Se mudou, corre build.mjs + build-pages.mjs (os mesmos comandos de "npm run site" / "npm run pages").
 * - Pequeno servidor HTTP (porta 8081, só dentro do stack; o nginx encaminha /__build/):
 *     /__build/status   -> estado e o registo da última geração
 *     /__build/rebuild  -> gera já, mesmo sem alterações
 *     qualquer outro    -> endereços sem página (o nginx só pergunta quando não há ficheiro): 301 se houver
 *                          redirecionamento (_redirects.json, ver redirects.mjs), senão 404 (o nginx mostra a 404.html)
 *
 * Página "Em breve" (caixa "Mostrar a página Em breve" em Definições do site):
 *   - ligada: o nginx pergunta a /__auth (aqui) se cada visita pode ver o site. Pode se:
 *       · tiver sessão no admin do CMS (cookie payload-token, confirmado no CMS), ou
 *       · tiver aberto o link secreto /__preview?key=PREVIEW_KEY (cookie de 30 dias; /__preview?off apaga-o).
 *     Os outros veem manutencao.html (503).
 *   - as páginas do site NÃO são geradas de novo por isto: só muda o que o nginx mostra.
 *
 * Só usa módulos do Node (sem npm install).
 */
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { normalizePath, resolveRedirect } from '../redirects.mjs'

const REPO = process.env.REPO_DIR || '/app'
const OUT = process.env.OUT_DIR || '/site'
const CMS = (process.env.CMS_URL || 'http://cms:3000').replace(/\/+$/, '')
const CHECK_EVERY = Number(process.env.CHECK_EVERY || 15) * 1000
const TMP = '/tmp/site-build'

const COLLECTIONS = ['pages', 'products', 'categories', 'code-blocks', 'media', 'redirects']
const GLOBALS = ['footer', 'ui-strings', 'search-settings'] // site-settings é tratado à parte (ver settingsParts)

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

// ---- redirecionamentos (tabela gerada em cada build por build-redirects.mjs) ----
let redirects = { exact: {}, products: {} }
function loadRedirects() {
  try { redirects = JSON.parse(readFileSync(join(OUT, '_redirects.json'), 'utf8')) } catch {}
}
loadRedirects()

/** Há uma página publicada neste caminho? (/ → index.html; /x → x.html ou x/index.html) */
function pageExists(path) {
  if (path === '/') return true
  const f = join(OUT, path)
  return [f + '.html', join(f, 'index.html')].some((x) => { try { return statSync(x).isFile() } catch { return false } })
}

/** Resposta a um endereço sem ficheiro: 301 para o destino, ou 404. Mantém a ?query do pedido (ex.: utm_). */
function redirectFor(url) {
  const [rawPath, query = ''] = url.split('?')
  const hit = resolveRedirect(redirects, rawPath)
  let to = hit ? hit.to : null
  // /contactos/ (barra no fim) → /contactos, quando a página existe
  if (!to) { const p = normalizePath(rawPath); if (p !== rawPath && pageExists(p)) to = p }
  if (!to) return null
  if (query && !to.includes('?') && !/^https?:/i.test(to)) to += '?' + query
  if (to.startsWith('/')) { try { to = encodeURI(decodeURI(to)) } catch {} }
  return { to, code: hit ? hit.code : 301 }
}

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

/** Guarda o estado do interruptor (o nginx pergunta-o a /__auth em cada página). */
function applyMaintenance(on) {
  maintenanceOn = on
  log(on ? 'página "Em breve" LIGADA (o site verdadeiro só com sessão no admin ou o link secreto)' : 'página "Em breve" desligada — site normal')
}

// ---- quem pode ver o site com a página "Em breve" ligada ----
const sessionCache = new Map() // token -> { ok, until }

function readCookies(header = '') {
  const out = {}
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
  }
  return out
}

/** A sessão do admin é válida? Pergunta ao CMS e guarda a resposta 60 s (as páginas abrem sem esperar). */
async function hasCmsSession(token) {
  if (!token) return false
  const hit = sessionCache.get(token)
  if (hit && hit.until > Date.now()) return hit.ok
  let ok = false
  try {
    const r = await fetch(CMS + '/api/users/me', { headers: { Authorization: `JWT ${token}` } })
    ok = r.ok && Boolean((await r.json())?.user)
  } catch {}
  if (sessionCache.size > 500) sessionCache.clear()
  sessionCache.set(token, { ok, until: Date.now() + 60_000 })
  return ok
}

async function canSeeSite(cookieHeader) {
  if (!maintenanceOn) return true
  const c = readCookies(cookieHeader)
  if (c.certoma_preview && c.certoma_preview === PREVIEW_KEY) return true
  return hasCmsSession(c['payload-token'])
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
    // --clean-urls: ligações "/" e "/contactos" em vez de "index.html" e "contactos.html"
    // --indexable só no lançamento (INDEXABLE=1 no stack): sem ele, todas as páginas levam "noindex,nofollow"
    const IDX = process.env.INDEXABLE === '1' ? ['--indexable'] : []
    let out = await run(['build.mjs', '--cms', CMS, '--media-base', '/', '--out', join(TMP, 'index.html'), '--clean-urls', ...IDX])
    out += await run(['build-pages.mjs', '--cms', CMS, '--media-base', '/', '--out', TMP, '--clean-urls', ...IDX])
    out += await run(['build-maintenance.mjs', '--cms', CMS, '--media-base', '/', '--out', TMP])
    // páginas de categoria, índice da pesquisa e páginas provisórias de produto (endereços limpos: /categorias/x)
    out += await run(['build-categories.mjs', '--cms', CMS, '--media-base', '/', '--out', TMP, '--clean-urls', ...IDX])
    // sitemap.xml e robots.txt a partir das páginas acabadas de gerar (endereço de SITE_URL)
    out += await run(['build-seo-files.mjs', '--out', TMP, ...IDX])
    // tabela de redirecionamentos: CMS + redirects.json + produtos pelo ID antigo
    out += await run(['build-redirects.mjs', '--cms', CMS, '--out', TMP])
    // verificação SEO: se falhar, nada é publicado e o site anterior continua no ar
    out += await run(['check-seo.mjs', TMP])
    cpSync(join(REPO, 'assets'), join(TMP, 'assets'), { recursive: true })
    // troca o conteúdo publicado só no fim, para nunca servir um site a meio
    mkdirSync(OUT, { recursive: true })
    for (const f of readdirSync(OUT)) rmSync(join(OUT, f), { recursive: true, force: true })
    cpSync(TMP, OUT, { recursive: true })
    loadRedirects()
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
    if (fp.on !== maintenanceOn) applyMaintenance(fp.on) // primeiro o interruptor, depois as páginas
    if (fp.site !== state.lastFingerprint) {
      await build(state.lastFingerprint ? 'conteúdo alterado no CMS' : 'arranque')
      if (state.status === 'ok') { state.lastFingerprint = fp.site; state.lastMaint = fp.maint }
    } else if (fp.maint !== state.lastMaint) {
      // só mudaram os textos da página "Em breve": refaz só essa página
      await run(['build-maintenance.mjs', '--cms', CMS, '--media-base', '/', '--out', OUT])
        .then(() => { state.lastMaint = fp.maint; log('página "Em breve" atualizada.') })
        .catch((err) => log('ERRO na página "Em breve": ' + err.message))
    }
  } catch (err) {
    state.status = state.lastBuild ? state.status : 'à espera do CMS'
    log(`CMS ainda não responde (${err.message}). Volto a tentar.`)
  }
  setTimeout(tick, CHECK_EVERY)
}

createServer(async (req, res) => {
  if (req.url.startsWith('/__auth')) {
    res.writeHead((await canSeeSite(req.headers.cookie)) ? 204 : 401).end()
    return
  }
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
  // endereço sem página: redirecionamento ou 404
  const r = redirectFor(req.url)
  if (r) { res.writeHead(r.code, { location: r.to, 'cache-control': 'no-store' }).end(); return }
  res.writeHead(404).end()
}).listen(8081, () => log(`à escuta em :8081, CMS em ${CMS}, verifica de ${CHECK_EVERY / 1000}s em ${CHECK_EVERY / 1000}s`))

tick()
