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
import { cpSync, existsSync, mkdirSync, readFileSync, readlinkSync, renameSync, rmSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { normalizePath, resolveRedirect } from '../redirects.mjs'

const REPO = process.env.REPO_DIR || '/app'
// Publicação por versões (volume site-data): cada build bem-sucedido fica em /site/releases/AAAA-MM-DDTHH-MM-SS,
// e /site/current é uma ligação para a versão no ar (o nginx serve /site/current). Trocar de versão é mudar a ligação,
// de uma só vez: nunca há um site a meio nem vazio. Um build falhado não toca em nada; o site anterior continua no ar,
// também depois de um redeploy (o volume guarda as versões). Ficam as últimas KEEP_RELEASES versões.
const ROOT = process.env.OUT_DIR || '/site'
const RELEASES = join(ROOT, 'releases')
const OUT = join(ROOT, 'current')
const KEEP_RELEASES = Math.max(2, Number(process.env.KEEP_RELEASES || 5))
const CMS = (process.env.CMS_URL || 'http://cms:3000').replace(/\/+$/, '')
const CHECK_EVERY = Number(process.env.CHECK_EVERY || 15) * 1000
const TMP = '/tmp/site-build'

const COLLECTIONS = ['pages', 'products', 'categories', 'news', 'catalogs', 'jobs', 'code-blocks', 'media', 'redirects', 'faqs']
const GLOBALS = ['footer', 'ui-strings', 'search-settings', 'analytics'] // site-settings é tratado à parte (ver settingsParts)

// chave do link secreto: do Portainer (PREVIEW_KEY) ou gerada a cada arranque (aparece nos logs)
let PREVIEW_KEY = process.env.PREVIEW_KEY || ''
if (!/^[A-Za-z0-9_-]{12,}$/.test(PREVIEW_KEY)) {
  if (PREVIEW_KEY) console.log('[site] PREVIEW_KEY ignorada: usa 12+ letras, números, - ou _.')
  PREVIEW_KEY = randomBytes(18).toString('base64url')
  console.log(`[site] Link secreto desta sessão: /__preview?key=${PREVIEW_KEY}  (define PREVIEW_KEY no stack para ser fixo)`)
}
let maintenanceOn = null // ainda não aplicado

let state = { status: 'a iniciar', lastBuild: null, lastFingerprint: null, log: '' }
// depois de um redeploy, a última versão publicada continua no ar até haver uma nova
if (currentRelease()) state.status = `a iniciar (no ar: versão ${currentRelease()})`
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

function run(args, env) {
  return new Promise((resolve, reject) => {
    const p = spawn('node', args, { cwd: REPO, env: env ? { ...process.env, ...env } : process.env })
    let out = ''
    p.stdout.on('data', (b) => (out += b))
    p.stderr.on('data', (b) => (out += b))
    p.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(out || `saiu com código ${code}`))))
  })
}

/** Número de páginas .html de uma pasta (com subpastas). */
function countPages(dir) {
  let n = 0
  try {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      if (f.isDirectory()) { if (f.name !== 'assets') n += countPages(join(dir, f.name)) }
      else if (f.name.endsWith('.html')) n++
    }
  } catch {}
  return n
}

/** Copia TMP para uma versão nova e aponta /site/current para ela (troca atómica); apaga versões antigas. */
function publish() {
  mkdirSync(RELEASES, { recursive: true })
  const name = new Date().toISOString().replace(/\.\d+Z$/, '').replace(/:/g, '-')
  const dir = join(RELEASES, name)
  rmSync(dir, { recursive: true, force: true })
  cpSync(TMP, dir, { recursive: true })
  const tmpLink = join(ROOT, 'current.new')
  rmSync(tmpLink, { force: true })
  symlinkSync(join('releases', name), tmpLink)
  renameSync(tmpLink, OUT) // rename substitui a ligação antiga de uma vez
  const live = currentRelease()
  const old = readdirSync(RELEASES).sort().reverse().slice(KEEP_RELEASES).filter((x) => x !== live)
  for (const x of old) rmSync(join(RELEASES, x), { recursive: true, force: true })
  return `publicado: versão ${name} (${countPages(dir)} páginas; versões guardadas: ${Math.min(KEEP_RELEASES, readdirSync(RELEASES).length)})`
}

/** Nome da versão no ar (pasta para onde /site/current aponta), ou null. */
function currentRelease() {
  try { return readlinkSync(OUT).split('/').pop() } catch { return null }
}

const HOME_BLOCKS = new Set(['videoBanner', 'categorySlider', 'featuredProducts', 'discover', 'codeBlock'])
/** Páginas publicadas (exceto a inicial e a proposta) que usam algum bloco da página inicial. */
async function homeStylePages() {
  const q = new URLSearchParams({ limit: '1000', depth: '0', 'where[slug][not_in]': 'inicio,inicio-new' })
  const r = await fetch(`${CMS}/api/pages?${q}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error(`não consegui ler as páginas do CMS (${r.status})`)
  const docs = (await r.json()).docs || []
  return docs.filter((d) => /^[a-z0-9][a-z0-9/-]*$/.test(d.slug || '') && (d.blocks || []).some((b) => HOME_BLOCKS.has(b.blockType))).map((d) => d.slug)
}

async function build(reason, force = false) {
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
    // proposta de nova página inicial (/inicio-new), se estiver publicada no CMS; sempre noindex e fora do sitemap
    // (página em teste: se falhar, regista o erro e o resto do site publica-se na mesma)
    out += await run(['build.mjs', '--cms', CMS, '--media-base', '/', '--slug', 'inicio-new', '--optional', '--out', join(TMP, 'inicio-new.html'), '--clean-urls'])
      .catch((ex) => `AVISO: /inicio-new não foi gerada: ${ex.message}\n`)
    out += await run(['build-pages.mjs', '--cms', CMS, '--media-base', '/', '--out', TMP, '--clean-urls', ...IDX])
    // páginas com blocos da página inicial (banner com vídeo, setores, destaques, blocos de código), ex.: feitas com o
    // modelo "Serviço": desenhadas pelo gerador da página inicial, uma a uma
    for (const slug of await homeStylePages()) {
      out += await run(['build.mjs', '--cms', CMS, '--media-base', '/', '--slug', slug, '--page', '--optional', '--out', join(TMP, slug.replace(/\//g, '-') + '.html'), '--clean-urls', ...IDX])
    }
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
    // proteção extra: se o site novo tiver muito menos páginas do que o que está no ar (ex.: o CMS respondeu
    // vazio a meio), não publica. Para publicar mesmo assim (ex.: apagaram-se muitos produtos): /__build/rebuild?force
    const before = countPages(OUT), after = countPages(TMP)
    if (before && after < before * 0.7 && !force) {
      throw new Error(`o site novo tem ${after} páginas e o que está no ar tem ${before}: não publicado (para publicar mesmo assim: /__build/rebuild?force)`)
    }
    out += `\n${publish()}`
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

async function checkOnce() {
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
}

// Verificação do CMS: logo que o CMS avisa que algo foi guardado (/__build/notify, ver cms/src/lib/notify-site.ts)
// e, por segurança, de CHECK_EVERY em CHECK_EVERY (se um aviso se perder, a alteração aparece na mesma).
// Vários avisos seguidos (ex.: guardar 5 produtos) juntam-se numa só verificação.
let tickTimer = null, ticking = false, again = false
function scheduleTick(ms) { clearTimeout(tickTimer); tickTimer = setTimeout(tick, ms) }
async function tick() {
  if (ticking) { again = true; return }
  ticking = true
  try { await checkOnce() } finally {
    ticking = false
    if (again) { again = false; scheduleTick(300) } else scheduleTick(CHECK_EVERY)
  }
}

// ---- pré-visualização no admin (Páginas › editar › olho "Pré-visualizar", ao lado do formulário) ----
// GET  /__build/preview?slug=contactos&locale=pt        -> "moldura": recebe do admin o que se está a escrever e mostra a
//                                                          página gerada lá dentro (sem piscar: troca de iframe já carregado)
// GET  /__build/preview?slug=…&locale=…&raw=1          -> a página gerada com o RASCUNHO guardado (cms-preview.mjs)
// POST /__build/preview?slug=…&locale=…&raw=1 {data}   -> a página gerada com o que está no formulário (ainda por guardar)
// Só para quem tem sessão no admin (cookie payload-token). Nada é publicado: gera numa pasta temporária.
const PREVIEW_SHELL = `<!DOCTYPE html><html lang="pt-PT"><head><meta charset="utf-8"><title>Pré-visualização</title>
<style>html,body{margin:0;height:100%;background:#fff}iframe{position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff}
iframe.next{visibility:hidden}#st{position:fixed;right:12px;bottom:12px;z-index:9;font:12px/1 system-ui,sans-serif;background:rgba(10,10,13,.78);color:#fff;padding:7px 11px;border-radius:12px;display:none}
#st.err{background:#b3261e}</style></head><body><iframe id="f" title="Página"></iframe><div id="st" role="status">A atualizar…</div>
<script>(function(){
  var q = location.search, url = '/__build/preview' + q + (q ? '&' : '?') + 'raw=1'
  var cur = document.getElementById('f'), st = document.getElementById('st'), seq = 0, t = null
  function swap(html){
    var y = 0; try { y = cur.contentWindow.scrollY } catch (e) {}
    var n = document.createElement('iframe'); n.className = 'next'; n.title = 'Página'
    n.onload = function(){ try { n.contentWindow.scrollTo(0, y) } catch (e) {} n.className = ''; if (cur && cur !== n) cur.remove(); cur = n }
    document.body.insertBefore(n, st); n.srcdoc = html
  }
  function load(body){
    var my = ++seq; st.className = ''; st.textContent = 'A atualizar…'; st.style.display = 'block'
    fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin', cache: 'no-store' })
      .then(function(r){ return r.text().then(function(h){ return { ok: r.ok, status: r.status, h: h } }) })
      .then(function(r){ if (my !== seq || r.status === 409) return; swap(r.h); st.style.display = 'none' })
      .catch(function(){ if (my === seq) { st.className = 'err'; st.textContent = 'Sem ligação ao gerador do site' } })
  }
  load()
  // o admin manda o formulário a cada alteração (payload-live-preview) e avisa quando se guarda (payload-document-event)
  window.addEventListener('message', function(e){
    if (e.source !== window.parent) return // só o admin onde a pré-visualização está aberta
    var d = e.data; if (!d || typeof d !== 'object') return
    if (d.type === 'payload-live-preview' && d.data) { clearTimeout(t); t = setTimeout(function(){ load({ data: d.data, locale: d.locale }) }, 900) }
    else if (d.type === 'payload-document-event') { clearTimeout(t); t = setTimeout(function(){ load() }, 600) }
  })
  try { window.parent.postMessage({ type: 'payload-live-preview', ready: true }, '*') } catch (e) {}
})()</script></body></html>`

/**
 * O formulário traz as relações como números (ex.: imagem = 12); o gerador precisa dos documentos (url da imagem…).
 * Vai buscá-los ao rascunho guardado, lido com depth=1, pela mesma posição/id. Relações novas ainda por guardar ficam
 * como número (a imagem aparece depois de "Guardar rascunho").
 */
function hydrate(live, saved) {
  if (Array.isArray(live)) {
    const list = Array.isArray(saved) ? saved : []
    const byId = new Map(list.filter((x) => x && typeof x === 'object' && x.id != null).map((x) => [String(x.id), x]))
    return live.map((v, i) => {
      if (v && typeof v === 'object') return hydrate(v, v.id != null && byId.has(String(v.id)) ? byId.get(String(v.id)) : list[i])
      if ((typeof v === 'number' || typeof v === 'string') && byId.has(String(v))) return byId.get(String(v))
      return v
    })
  }
  if (live && typeof live === 'object') {
    if (live.root && typeof live.root === 'object') return live // texto rico: fica como está
    const out = {}
    for (const [k, v] of Object.entries(live)) out[k] = hydrate(v, saved && typeof saved === 'object' && !Array.isArray(saved) ? saved[k] : undefined)
    return out
  }
  if ((typeof live === 'number' || typeof live === 'string') && saved && typeof saved === 'object' && !Array.isArray(saved) && String(saved.id) === String(live)) return saved
  return live
}

function readBody(req, max = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > max) { reject(new Error('demasiado grande')); req.destroy() } else chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

let previewBusy = Promise.resolve()
const previewLatest = new Map() // por sessão: só a pré-visualização mais recente é gerada (as anteriores respondem 409)
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,120}$/
async function preview(req, res) {
  const q = new URL(req.url, 'http://x').searchParams
  let slug = (q.get('slug') || 'inicio').trim()
  const locale = q.get('locale') === 'en' ? 'en' : 'pt'
  const token = readCookies(req.headers.cookie)['payload-token']
  // só pode abrir dentro do próprio site (o admin está no mesmo endereço); PREVIEW_FRAME_ANCESTORS junta outros (testes locais)
  const ancestors = ["'self'", ...String(process.env.PREVIEW_FRAME_ANCESTORS || '').split(/\s+/).filter((a) => /^https?:\/\/[\w.:-]+$/.test(a))].join(' ')
  const html = (code, body) => res.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': `frame-ancestors ${ancestors}` }).end(body)
  const note = (code, msg) => html(code, `<p style="font-family:system-ui,sans-serif;padding:24px;color:#333">${msg}</p>`)
  if (!(await hasCmsSession(token))) return note(401, 'Entre no backoffice para pré-visualizar.')
  if (!q.has('raw') && req.method === 'GET') return html(200, PREVIEW_SHELL)
  if (!SLUG_RE.test(slug)) return note(400, 'Página sem endereço (slug) válido.')

  let live = null
  if (req.method === 'POST') {
    try {
      live = JSON.parse(await readBody(req))?.data
    } catch {
      return note(400, 'Pedido inválido.')
    }
    if (!live || typeof live !== 'object') return note(400, 'Pedido inválido.')
    if (typeof live.slug === 'string' && SLUG_RE.test(live.slug)) slug = live.slug
  }
  const key = token.slice(-24)
  const n = (previewLatest.get(key) || 0) + 1
  previewLatest.set(key, n)
  if (previewLatest.size > 200) previewLatest.clear()

  // uma pré-visualização de cada vez (o servidor é pequeno)
  const job = previewBusy.then(async () => {
    if (previewLatest.get(key) !== n) return html(409, '') // entretanto chegou outra mais recente
    const dir = join('/tmp', 'site-preview-' + randomBytes(6).toString('hex'))
    mkdirSync(dir, { recursive: true })
    try {
      const env = { CMS_PREVIEW_TOKEN: token }
      let doc
      if (live) {
        // documento guardado (para as relações) + o que está no formulário por cima
        let saved = {}
        if (live.id != null && /^[\w-]+$/.test(String(live.id))) {
          const r = await fetch(`${CMS}/api/pages/${live.id}?draft=true&depth=1&locale=${locale}`, { headers: { Authorization: `JWT ${token}` } })
          if (r.ok) saved = await r.json()
        }
        doc = { ...hydrate(live, saved), slug }
        const file = join(dir, 'preview-doc.json')
        writeFileSync(file, JSON.stringify(doc))
        env.CMS_PREVIEW_DOC = file
      } else {
        const q2 = new URLSearchParams({ 'where[slug][equals]': slug, draft: 'true', depth: '0', limit: '1', locale })
        const pr = await fetch(`${CMS}/api/pages?${q2}`, { headers: { Authorization: `JWT ${token}` } })
        doc = pr.ok ? (await pr.json()).docs?.[0] : null
        if (!doc) return note(404, 'Guarde a página (rascunho) para ver a pré-visualização.')
      }
      const types = (doc.blocks || []).map((b) => b.blockType)
      if (!types.length) return note(200, 'A página ainda não tem blocos.')
      // páginas só com blocos das páginas interiores: gerador das páginas interiores; com banner, setores, destaques
      // ou blocos de código: gerador da página inicial com --slug (como no site publicado)
      const inner = slug !== 'inicio' && slug !== 'inicio-new' && !types.some((t) => HOME_BLOCKS.has(t))
      const out = join(dir, 'out')
      mkdirSync(out)
      let file
      if (!inner) {
        file = join(out, 'index.html')
        const extra = slug === 'inicio' ? [] : slug === 'inicio-new' ? ['--slug', slug] : ['--slug', slug, '--page']
        await run(['build.mjs', '--cms', CMS, '--media-base', '/', '--locale', locale, ...extra, '--out', file, '--clean-urls'], env)
      } else {
        await run(['build-pages.mjs', '--cms', CMS, '--media-base', '/', '--locale', locale, '--only', slug, '--out', out, '--clean-urls'], env)
        const found = readdirSync(out).filter((f) => f.endsWith('.html'))
        file = join(out, found.find((f) => f === `${slug}.html`) || found[0] || 'x')
      }
      if (!existsSync(file)) return note(404, 'Esta página ainda não tem blocos que o site saiba mostrar.')
      // a página vai para um iframe sem endereço próprio: <base href="/"> para os assets/… irem à raiz do site,
      // e as ligações abrem noutro separador (a pré-visualização fica)
      const page = readFileSync(file, 'utf8').replace(/<head>/i, '<head><base href="/" target="_blank">')
      return html(200, page)
    } catch (ex) {
      return html(500, `<pre style="white-space:pre-wrap;font:12px monospace;padding:16px">Não foi possível gerar a pré-visualização.\n\n${String(ex.message).replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;')).slice(0, 4000)}</pre>`)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
  previewBusy = job.catch(() => {})
  await job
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
  if (req.url.startsWith('/__build/preview')) {
    await preview(req, res)
    return
  }
  if (req.url.startsWith('/__build/notify')) {
    // aviso do CMS ("guardei/publiquei algo"): verifica daqui a 1 s, sem fazer esperar o CMS
    if (ticking) again = true; else scheduleTick(1000)
    res.writeHead(202, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end('ok')
    return
  }
  if (req.url.startsWith('/__build/rebuild')) {
    await build('pedido manual', /[?&]force\b/.test(req.url))
    if (state.status === 'ok') {
      const fp = await fingerprint().catch(() => null)
      if (fp) { state.lastFingerprint = fp.site; state.lastMaint = fp.maint }
    }
  }
  if (req.url.startsWith('/__build/')) {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
    res.end(`Estado: ${state.status}\nÚltima geração: ${state.lastBuild ?? '—'}\nVersão no ar: ${currentRelease() ?? '— (ainda nenhuma)'}\nPágina "Em breve": ${maintenanceOn ? 'LIGADA' : 'desligada'}\nCMS: ${CMS}\n\n${state.log}`)
    return
  }
  // endereço sem página: redirecionamento ou 404
  const r = redirectFor(req.url)
  if (r) { res.writeHead(r.code, { location: r.to, 'cache-control': 'no-store' }).end(); return }
  res.writeHead(404).end()
}).listen(8081, () => log(`à escuta em :8081, CMS em ${CMS}, verifica de ${CHECK_EVERY / 1000}s em ${CHECK_EVERY / 1000}s`))

tick()
