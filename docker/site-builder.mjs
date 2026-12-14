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
import { cpSync, existsSync, mkdirSync, readFileSync, readlinkSync, renameSync, rmSync, readdirSync, statSync, symlinkSync } from 'node:fs'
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

const COLLECTIONS = ['pages', 'products', 'categories', 'news', 'catalogs', 'jobs', 'code-blocks', 'media', 'redirects']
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

// ---- pré-visualização no admin (Páginas › editar › "Pré-visualizar" ao lado) ----
// GET /__build/preview?slug=contactos&locale=pt  -> a página gerada com os RASCUNHOS do CMS (cms-preview.mjs).
// Só para quem tem sessão no admin (cookie payload-token). Nada é publicado: gera numa pasta temporária.
const PREVIEW_SCRIPT = `<script>(function(){
  // o admin avisa depois de cada gravação (rascunho automático incluído): volta a gerar a página
  var t;window.addEventListener('message',function(e){var d=e.data;if(d&&d.type==='payload-document-event'){clearTimeout(t);t=setTimeout(function(){location.reload()},1500)}});
  try{window.parent.postMessage({type:'payload-live-preview',ready:true},'*')}catch(e){}
})()</script>`
let previewBusy = Promise.resolve()
const INNER_BLOCKS = new Set(['pageText', 'contactsOverview', 'contactForm'])
async function preview(req, res) {
  const q = new URL(req.url, 'http://x').searchParams
  const slug = (q.get('slug') || 'inicio').trim()
  const locale = q.get('locale') === 'en' ? 'en' : 'pt'
  const token = readCookies(req.headers.cookie)['payload-token']
  const html = (code, body) => res.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(body)
  if (!(await hasCmsSession(token))) return html(401, '<p style="font-family:sans-serif">Entre no backoffice para pré-visualizar.</p>')
  if (!/^[a-z0-9][a-z0-9-]{0,120}$/.test(slug)) return html(400, '<p style="font-family:sans-serif">Página sem endereço (slug) válido.</p>')
  // uma pré-visualização de cada vez (o servidor é pequeno)
  const job = previewBusy.then(async () => {
    const dir = join('/tmp', 'site-preview-' + randomBytes(6).toString('hex'))
    mkdirSync(dir, { recursive: true })
    try {
      const env = { CMS_PREVIEW_TOKEN: token }
      // páginas só com blocos de texto/contactos/formulário: gerador das páginas interiores; o resto (banners, setores,
      // destaques, blocos de código): gerador da página inicial com --slug (mesmo cabeçalho transparente)
      const q2 = new URLSearchParams({ 'where[slug][equals]': slug, draft: 'true', depth: '0', limit: '1', locale })
      const pr = await fetch(`${CMS}/api/pages?${q2}`, { headers: { Authorization: `JWT ${token}` } })
      const doc = pr.ok ? (await pr.json()).docs?.[0] : null
      if (!doc) return html(404, '<p style="font-family:sans-serif">Guarde a página (rascunho) para ver a pré-visualização.</p>')
      const types = (doc.blocks || []).map((b) => b.blockType)
      if (!types.length) return html(200, '<p style="font-family:sans-serif;padding:24px">A página ainda não tem blocos.</p>')
      const inner = slug !== 'inicio' && slug !== 'inicio-new' && types.every((t) => INNER_BLOCKS.has(t))
      let file
      if (!inner) {
        file = join(dir, 'index.html')
        const extra = slug === 'inicio' ? [] : ['--slug', slug]
        await run(['build.mjs', '--cms', CMS, '--media-base', '/', '--locale', locale, ...extra, '--out', file, '--clean-urls'], env)
      } else {
        await run(['build-pages.mjs', '--cms', CMS, '--media-base', '/', '--locale', locale, '--only', slug, '--out', dir, '--clean-urls'], env)
        const found = []
        const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) { const p = join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.html')) found.push(p) } }
        walk(dir)
        file = found.find((p) => p.endsWith(`/${slug}.html`)) || found[0]
      }
      if (!file || !existsSync(file)) return html(404, '<p style="font-family:sans-serif">Esta página ainda não tem blocos que o site saiba mostrar.</p>')
      // a página vive em /__build/preview: <base href="/"> para os assets/… relativos irem à raiz do site
      const page = readFileSync(file, 'utf8').replace(/<head>/i, '<head><base href="/">').replace('</body>', PREVIEW_SCRIPT + '</body>')
      return html(200, page)
    } catch (ex) {
      return html(500, `<pre style="white-space:pre-wrap;font:12px monospace">Não foi possível gerar a pré-visualização.\n\n${String(ex.message).replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;')).slice(0, 4000)}</pre>`)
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
