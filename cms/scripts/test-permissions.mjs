/**
 * Teste de ponta a ponta das permissões, das chaves de acesso (REST) e do MCP, contra um CMS A CORRER.
 * Cria contas e chaves de teste (prefixo "zz-teste"), verifica o que cada uma pode e não pode, e apaga tudo no fim.
 *
 *   cd cms && npm run dev            # noutra janela (com `npm run seed` feito)
 *   node scripts/test-permissions.mjs [http://127.0.0.1:3000]
 *
 * Variáveis: SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (a conta de Proprietário; por defeito a do seed local).
 */
const BASE = (process.argv[2] || 'http://127.0.0.1:3000').replace(/\/+$/, '')
const OWNER_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@certoma.local'
const OWNER_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'certoma-local'
const RUN = Date.now().toString(36)
const PASS = 'zz-teste-Palavra-Passe-9'

let passed = 0
const failures = []
function check(name, ok, detail = '') {
  if (ok) { passed++; console.log(`  ok   ${name}`) } else { failures.push(name); console.log(`  FAIL ${name}${detail ? '  → ' + detail : ''}`) }
}

async function call(method, path, { token, key, bearer, body, headers = {} } = {}) {
  const h = { ...headers }
  if (token) h.Authorization = `JWT ${token}`
  if (key) h.Authorization = `access-keys API-Key ${key}`
  if (bearer) h.Authorization = `Bearer ${bearer}`
  if (body !== undefined) h['Content-Type'] = 'application/json'
  const res = await fetch(BASE + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch {}
  return { status: res.status, json, text }
}

async function login(email, password) {
  const r = await call('POST', '/api/users/login', { body: { email, password } })
  if (r.status !== 200) throw new Error(`login ${email}: ${r.status} ${r.text.slice(0, 200)}`)
  return { token: r.json.token, user: r.json.user }
}

const created = { users: [], keys: [], pages: [], news: [] }

// -------------------------------------------------------------------------------------------------------------
console.log(`CMS: ${BASE}`)
const owner = await login(OWNER_EMAIL, OWNER_PASSWORD)
const O = { token: owner.token }
check('o primeiro utilizador (seed) é Proprietário', owner.user.role === 'owner', `role=${owner.user.role}`)

async function makeUser(name, role, permissions) {
  const r = await call('POST', '/api/users', { ...O, body: { name: `zz-teste ${name}`, email: `zz-teste-${name}-${RUN}@exemplo.pt`, password: PASS, role, ...(permissions ? { permissions } : {}) } })
  if (r.status !== 201) throw new Error(`criar ${name}: ${r.status} ${r.text.slice(0, 300)}`)
  created.users.push(r.json.doc.id)
  const l = await login(r.json.doc.email, PASS)
  return { id: r.json.doc.id, email: r.json.doc.email, token: l.token }
}

const none = Object.fromEntries(['pages', 'products', 'categories', 'news', 'catalogs', 'jobs', 'brands', 'media', 'redirects', 'requests', 'newsletter-subscribers', 'cvs', 'site-settings', 'footer', 'search-settings', 'ui-strings'].map((s) => [s, {}]))
const draftEditor = { ...none, pages: { read: true, create: true, update: true, delete: true }, products: { read: true, create: true, update: true }, news: { read: true } }

const semNada = await makeUser('sem-nada', 'editor', none)
const rascunhos = await makeUser('rascunhos', 'editor', draftEditor)
const admin = await makeUser('admin', 'admin')
const legado = await makeUser('legado', 'editor')
// conta antiga: sem tabela guardada
{
  const r = await call('PATCH', `/api/users/${legado.id}`, { ...O, body: { permissions: null } })
  check('conta de editor sem tabela (antiga) aceita permissions=null', r.status === 200 && r.json.doc.permissions == null, `status=${r.status}`)
}

// páginas de teste
const pagesList = await call('GET', '/api/pages?limit=1&depth=0', O)
const publishedPageId = pagesList.json.docs[0].id
console.log('\n[Anónimo]')
{
  const r = await call('GET', '/api/requests')
  check('anónimo não vê pedidos', r.status === 403)
  const p = await call('GET', '/api/pages?limit=1&depth=0')
  check('anónimo vê páginas publicadas (o site continua a ler)', p.status === 200 && p.json.docs.length === 1)
  const u = await call('GET', '/api/users')
  check('anónimo não vê utilizadores', u.status === 403 || (u.json?.docs ?? []).length === 0)
  const g = await call('GET', '/api/globals/site-settings')
  check('anónimo lê as definições públicas', g.status === 200)
  const w = await call('POST', '/api/globals/ui-strings', { body: { strings: [] } })
  check('anónimo não altera textos', w.status === 403)
}

console.log('\n[Editor sem permissões]')
{
  const t = { token: semNada.token }
  check('não vê pedidos', (await call('GET', '/api/requests', t)).status === 403)
  check('não vê newsletter', (await call('GET', '/api/newsletter-subscribers', t)).status === 403)
  check('não cria notícias', (await call('POST', '/api/news', { ...t, body: { title: 'x', date: new Date().toISOString() } })).status === 403)
  check('não edita páginas', (await call('PATCH', `/api/pages/${publishedPageId}?draft=true`, { ...t, body: { title: 'Hack' } })).status === 403)
  const me = await call('GET', '/api/users', t)
  check('só vê a própria conta', me.status === 200 && me.json.docs.length === 1 && me.json.docs[0].id === semNada.id, `docs=${me.json?.docs?.length}`)
  check('não vê as chaves de acesso', (await call('GET', '/api/access-keys', t)).status === 403)
  const pg = await call('GET', '/api/pages?limit=100&depth=0', t)
  check('páginas: só publicadas (como o público)', pg.status === 200 && pg.json.docs.every((d) => d._status === 'published'))
  // não pode subir o próprio papel nem as próprias permissões
  const up = await call('PATCH', `/api/users/${semNada.id}`, { ...t, body: { role: 'admin', permissions: draftEditor, name: 'zz-teste sem-nada 2' } })
  const after = await call('GET', `/api/users/${semNada.id}`, O)
  check('não consegue subir o próprio papel', after.json.role === 'editor', `role=${after.json.role}`)
  check('não consegue mudar as próprias permissões', JSON.stringify(after.json.permissions?.pages ?? {}) === '{"read":false,"create":false,"update":false,"delete":false,"publish":false}', JSON.stringify(after.json.permissions?.pages))
  check('mas pode mudar o próprio nome', after.json.name === 'zz-teste sem-nada 2', `status=${up.status}`)
  const key = await call('PATCH', `/api/users/${semNada.id}`, { ...t, body: { enableAPIKey: true, apiKey: 'zz-chave-pessoal-' + RUN } })
  check('não ativa chave pessoal', key.status >= 400, `status=${key.status}`)
  check('não cria utilizadores', (await call('POST', '/api/users', { ...t, body: { name: 'x', email: `x-${RUN}@exemplo.pt`, password: PASS, role: 'editor' } })).status === 403)
}

console.log('\n[Editor com rascunhos (sem publicar)]')
let draftPageId
{
  const t = { token: rascunhos.token }
  const c = await call('POST', '/api/pages?draft=true', { ...t, body: { title: 'zz-teste rascunho ' + RUN } })
  check('cria página em rascunho', c.status === 201, `status=${c.status} ${c.text.slice(0, 200)}`)
  draftPageId = c.json?.doc?.id
  if (draftPageId) created.pages.push(draftPageId)
  const pub = await call('POST', '/api/pages', { ...t, body: { title: 'zz-teste publicar ' + RUN, _status: 'published' } })
  check('NÃO publica ao criar', pub.status === 403, `status=${pub.status}`)
  if (pub.json?.doc?.id) created.pages.push(pub.json.doc.id)
  const pub2 = await call('PATCH', `/api/pages/${draftPageId}`, { ...t, body: { title: 'zz-teste publicar 2 ' + RUN, _status: 'published' } })
  check('NÃO publica ao editar', pub2.status === 403, `status=${pub2.status}`)
  const pub3 = await call('PATCH', `/api/pages/${draftPageId}`, { ...t, body: { title: 'zz-teste sem draft ' + RUN } })
  check('editar sem ?draft=true não publica por acidente', pub3.status === 403 || pub3.json?.doc?._status !== 'published', `status=${pub3.status} _status=${pub3.json?.doc?._status}`)
  const d = await call('PATCH', `/api/pages/${draftPageId}?draft=true`, { ...t, body: { title: 'zz-teste editado ' + RUN } })
  check('grava rascunho', d.status === 200, `status=${d.status} ${d.text.slice(0, 200)}`)
  const over = await call('PATCH', `/api/pages/${publishedPageId}?draft=true`, { ...t, body: { title: 'Rascunho sobre página publicada' } })
  check('rascunho sobre uma página publicada é permitido', over.status === 200, `status=${over.status}`)
  const live = await call('GET', `/api/pages/${publishedPageId}`)
  check('…e a página publicada (pública) não mudou', live.status === 200 && live.json.title !== 'Rascunho sobre página publicada', live.json?.title)
  const unp = await call('PATCH', `/api/pages/${publishedPageId}`, { ...t, body: { _status: 'draft' } })
  check('NÃO despublica (tirar do site)', unp.status === 403, `status=${unp.status}`)
  check('vê rascunhos (tem "ver")', (await call('GET', `/api/pages/${draftPageId}`, t)).status === 200)
  check('o público não vê o rascunho', (await call('GET', `/api/pages/${draftPageId}`)).status !== 200)
  check('notícias: só ver', (await call('POST', '/api/news', { ...t, body: { title: 'x', date: new Date().toISOString() } })).status === 403)
  check('produtos: cria rascunho mas não apaga', (await call('DELETE', '/api/products/1', t)).status !== 200)
  check('definições do site: não altera', (await call('POST', '/api/globals/site-settings', { ...t, body: { whatsapp: '000' } })).status === 403)
}

console.log('\n[Editor antigo, sem tabela guardada (comportamento de sempre)]')
{
  const t = { token: legado.token }
  const n = await call('POST', '/api/news', { ...t, body: { title: 'zz-teste notícia ' + RUN, date: new Date().toISOString() } })
  check('cria notícias', n.status === 201, `status=${n.status} ${n.text.slice(0, 200)}`)
  if (n.json?.doc?.id) created.news.push(n.json.doc.id)
  check('vê pedidos', (await call('GET', '/api/requests', t)).status === 200)
  const ui = await call('GET', '/api/globals/ui-strings')
  check('altera textos da interface', (await call('POST', '/api/globals/ui-strings', { ...t, body: { strings: ui.json.strings ?? [] } })).status === 200)
  check('não altera as definições do site (só administradores)', (await call('POST', '/api/globals/site-settings', { ...t, body: { whatsapp: '000' } })).status === 403)
  check('não altera o rodapé', (await call('POST', '/api/globals/footer', { ...t, body: { linkGroups: [] } })).status === 403)
  check('não escreve blocos de código', (await call('POST', '/api/code-blocks', { ...t, body: { name: 'x' } })).status === 403)
}

console.log('\n[Administrador]')
{
  const t = { token: admin.token }
  check('vê pedidos', (await call('GET', '/api/requests', t)).status === 200)
  const c = await call('POST', '/api/users', { ...t, body: { name: 'zz-teste criado-por-admin', email: `zz-teste-ca-${RUN}@exemplo.pt`, password: PASS, role: 'editor' } })
  check('cria Editores', c.status === 201, `status=${c.status} ${c.text.slice(0, 200)}`)
  if (c.json?.doc?.id) created.users.push(c.json.doc.id)
  const ca = await call('POST', '/api/users', { ...t, body: { name: 'zz-teste admin-falso', email: `zz-teste-af-${RUN}@exemplo.pt`, password: PASS, role: 'admin' } })
  check('NÃO cria Administradores', ca.status === 403, `status=${ca.status}`)
  if (ca.json?.doc?.id) created.users.push(ca.json.doc.id)
  const co = await call('POST', '/api/users', { ...t, body: { name: 'zz-teste dono-falso', email: `zz-teste-df-${RUN}@exemplo.pt`, password: PASS, role: 'owner' } })
  check('NÃO cria Proprietários', co.status === 403, `status=${co.status}`)
  if (co.json?.doc?.id) created.users.push(co.json.doc.id)
  const up = await call('PATCH', `/api/users/${owner.user.id}`, { ...t, body: { name: 'Hackeado' } })
  check('NÃO altera o Proprietário', up.status >= 400, `status=${up.status}`)
  check('NÃO apaga o Proprietário', (await call('DELETE', `/api/users/${owner.user.id}`, t)).status >= 400)
  const prom = await call('PATCH', `/api/users/${rascunhos.id}`, { ...t, body: { role: 'admin' } })
  check('NÃO promove um Editor a Administrador', prom.status === 403, `status=${prom.status}`)
  check('altera as permissões de um Editor', (await call('PATCH', `/api/users/${rascunhos.id}`, { ...t, body: { permissions: draftEditor } })).status === 200)
  check('NÃO apaga a própria conta', (await call('DELETE', `/api/users/${admin.id}`, t)).status >= 400)
  const blk = await call('POST', '/api/code-blocks', { ...t, body: { name: 'zz-teste bloco ' + RUN } })
  check('escreve blocos de código', blk.status === 201 || blk.status === 400, `status=${blk.status}`)
  if (blk.json?.doc?.id) await call('DELETE', `/api/code-blocks/${blk.json.doc.id}`, O)
}

console.log('\n[Proprietário]')
{
  const me = await call('PATCH', `/api/users/${owner.user.id}`, { ...O, body: { role: 'admin' } })
  check('não se despromove sendo o único Proprietário', me.status >= 400, `status=${me.status}`)
  check('não apaga a própria conta', (await call('DELETE', `/api/users/${owner.user.id}`, O)).status >= 400)
  const a = await call('PATCH', `/api/users/${admin.id}`, { ...O, body: { role: 'editor' } })
  check('muda o papel de um Administrador', a.status === 200, `status=${a.status}`)
  await call('PATCH', `/api/users/${admin.id}`, { ...O, body: { role: 'admin' } })
}

// ---------------------------------------------------------------------------------------------------------------
console.log('\n[Chaves de acesso: REST]')
const keyStr = (n) => `zz-teste-chave-${n}-${RUN}`
async function makeKey(label, account, limits, extra = {}) {
  const k = keyStr(label)
  const r = await call('POST', '/api/access-keys', { ...O, body: { label: `zz-teste ${label}`, account, limits, enableAPIKey: true, apiKey: k, ...extra } })
  if (r.status !== 201) throw new Error(`criar chave ${label}: ${r.status} ${r.text.slice(0, 300)}`)
  created.keys.push(r.json.doc.id)
  return { id: r.json.doc.id, key: k }
}
const limitsPages = { pages: { read: true, create: true, update: true, delete: false, publish: true }, news: { read: true } }
const kEditor = await makeKey('editor-paginas', rascunhos.id, limitsPages)
{
  const k = { key: kEditor.key }
  const r = await call('GET', '/api/pages?limit=100&depth=0&draft=true', k)
  check('a chave lê páginas (incluindo rascunhos)', r.status === 200 && r.json.docs.some((d) => d.id === draftPageId), `status=${r.status}`)
  const w = await call('PATCH', `/api/pages/${draftPageId}?draft=true`, { ...k, body: { title: 'zz-teste via chave ' + RUN } })
  check('a chave edita um rascunho', w.status === 200, `status=${w.status} ${w.text.slice(0, 200)}`)
  const pub = await call('PATCH', `/api/pages/${draftPageId}`, { ...k, body: { _status: 'published' } })
  check('a chave NÃO publica (a conta não pode, mesmo que a chave peça)', pub.status === 403, `status=${pub.status}`)
  check('a chave NÃO apaga (os limites não deixam, mesmo que a conta pudesse)', (await call('DELETE', `/api/pages/${draftPageId}`, k)).status === 403)
  check('a chave NÃO edita produtos (limites sem produtos)', (await call('PATCH', '/api/products/1?draft=true', { ...k, body: { name: 'x' } })).status === 403)
  check('a chave NÃO cria notícias (só ver)', (await call('POST', '/api/news', { ...k, body: { title: 'x', date: new Date().toISOString() } })).status === 403)
  check('a chave NÃO vê pedidos', (await call('GET', '/api/requests', k)).status === 403)
  check('a chave NÃO vê utilizadores', (await call('GET', '/api/users', k)).status === 403)
  check('a chave NÃO vê chaves de acesso', (await call('GET', '/api/access-keys', k)).status === 403)
  check('a chave NÃO cria chaves', (await call('POST', '/api/access-keys', { ...k, body: { label: 'x', account: owner.user.id } })).status === 403)
}

// uma chave de um ADMINISTRADOR, mas só para notícias: a chave limita a conta
const kNews = await makeKey('admin-so-noticias', admin.id, { news: { read: true, create: true } })
{
  const k = { key: kNews.key }
  const n = await call('POST', '/api/news', { ...k, body: { title: 'zz-teste via chave ' + RUN, date: new Date().toISOString() } })
  check('chave de admin: cria notícias (permitido na chave)', n.status === 201, `status=${n.status} ${n.text.slice(0, 200)}`)
  if (n.json?.doc?.id) created.news.push(n.json.doc.id)
  check('chave de admin: NÃO vê pedidos (a conta vê, a chave não)', (await call('GET', '/api/requests', k)).status === 403)
  check('chave de admin: NÃO edita notícias (só criar)', (await call('PATCH', `/api/news/${n.json?.doc?.id}`, { ...k, body: { title: 'y' } })).status === 403)
  check('chave de admin: NÃO mexe nas definições do site', (await call('POST', '/api/globals/site-settings', { ...k, body: { whatsapp: '1' } })).status === 403)
}

// estados da chave
{
  const kOff = await makeKey('desligada', admin.id, { requests: { read: true } })
  check('chave ativa vê pedidos', (await call('GET', '/api/requests', { key: kOff.key })).status === 200)
  await call('PATCH', `/api/access-keys/${kOff.id}`, { ...O, body: { active: false } })
  check('chave desligada deixa de funcionar', (await call('GET', '/api/requests', { key: kOff.key })).status === 403)
  await call('PATCH', `/api/access-keys/${kOff.id}`, { ...O, body: { active: true, allowRest: false } })
  check('chave sem canal REST deixa de funcionar por REST', (await call('GET', '/api/requests', { key: kOff.key })).status === 403)
  await call('PATCH', `/api/access-keys/${kOff.id}`, { ...O, body: { allowRest: true, expiresAt: new Date(Date.now() - 60_000).toISOString() } })
  check('chave expirada deixa de funcionar', (await call('GET', '/api/requests', { key: kOff.key })).status === 403)
  check('chave inventada não entra', (await call('GET', '/api/requests', { key: 'nao-existe' })).status === 403)
}

// quem gere chaves
{
  const t = { token: admin.token }
  const forEditor = await call('POST', '/api/access-keys', { ...t, body: { label: 'zz-teste admin→editor', account: rascunhos.id, limits: {}, enableAPIKey: true, apiKey: keyStr('a-e') } })
  check('Administrador cria chaves de Editores', forEditor.status === 201, `status=${forEditor.status} ${forEditor.text.slice(0, 200)}`)
  if (forEditor.json?.doc?.id) created.keys.push(forEditor.json.doc.id)
  const forOwner = await call('POST', '/api/access-keys', { ...t, body: { label: 'zz-teste admin→dono', account: owner.user.id, limits: {}, enableAPIKey: true, apiKey: keyStr('a-o') } })
  check('Administrador NÃO cria chaves para o Proprietário', forOwner.status === 403, `status=${forOwner.status}`)
  if (forOwner.json?.doc?.id) created.keys.push(forOwner.json.doc.id)
  const forAdmin = await call('POST', '/api/access-keys', { ...t, body: { label: 'zz-teste admin→admin', account: admin.id, limits: {}, enableAPIKey: true, apiKey: keyStr('a-a') } })
  check('Administrador NÃO cria chaves para Administradores', forAdmin.status === 403, `status=${forAdmin.status}`)
  if (forAdmin.json?.doc?.id) created.keys.push(forAdmin.json.doc.id)
  const list = await call('GET', '/api/access-keys?limit=100&depth=0', t)
  check('Administrador só vê chaves de Editores', list.status === 200 && list.json.docs.every((d) => [rascunhos.id, semNada.id, legado.id].includes(typeof d.account === 'object' ? d.account.id : d.account)) && list.json.docs.length > 0, `n=${list.json?.docs?.length}`)
  const e = { token: rascunhos.token }
  check('Editor não vê chaves', (await call('GET', '/api/access-keys', e)).status === 403)
  const rebind = await call('PATCH', `/api/access-keys/${kEditor.id}`, { ...O, body: { account: owner.user.id } })
  const chk = await call('GET', `/api/access-keys/${kEditor.id}?depth=0`, O)
  check('a conta de uma chave não se muda depois de criada', chk.json?.account === rascunhos.id, `account=${chk.json?.account} status=${rebind.status}`)
}

// ---------------------------------------------------------------------------------------------------------------
console.log('\n[MCP]')
let rpcId = 0
async function mcp(bearer, method, params) {
  const res = await fetch(BASE + '/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
  })
  const text = await res.text()
  let json = null
  const m = text.match(/^data: (.*)$/m)
  try { json = JSON.parse(m ? m[1] : text) } catch {}
  return { status: res.status, json, text }
}
const toolNames = (r) => (r.json?.result?.tools ?? []).map((t) => t.name).sort()

check('sem chave: recusado', (await mcp(null, 'tools/list', {})).status === 401)
check('chave inventada: recusada', (await mcp('nao-existe', 'tools/list', {})).status === 401)
{
  const r = await mcp(kEditor.key, 'tools/list', {})
  const names = toolNames(r)
  console.log('     ferramentas da chave "editor-paginas":', names.join(', ') || '(nenhuma)', `[status ${r.status}]`)
  check('MCP: a chave autentica e lista ferramentas', r.status === 200 && names.length > 0, `status=${r.status} ${r.text.slice(0, 200)}`)
  const has = (re) => names.some((n) => re.test(n))
  check('MCP: tem ferramenta para ver páginas', has(/find.*pages/i))
  check('MCP: tem ferramenta para criar e editar páginas', has(/create.*pages/i) && has(/update.*pages/i))
  check('MCP: NÃO tem ferramenta para apagar páginas', !has(/delete.*pages/i))
  check('MCP: NÃO tem ferramentas de produtos', !has(/products/i))
  check('MCP: NÃO tem ferramentas de pedidos', !has(/requests/i))
  check('MCP: NÃO tem ferramentas de utilizadores nem de chaves', !has(/users|access.?keys|api.?keys/i))
  check('MCP: só ver notícias (sem criar)', has(/find.*news/i) && !has(/create.*news/i))
}
{
  const r = await mcp(kNews.key, 'tools/list', {})
  const names = toolNames(r)
  const has = (re) => names.some((n) => re.test(n))
  check('MCP: chave de admin só para notícias: criar e ver notícias', has(/create.*news/i) && has(/find.*news/i))
  check('MCP: …e nada mais (nem pedidos, nem páginas)', !has(/requests|pages|products/i), names.join(','))
}
{
  const off = await makeKey('mcp-off', admin.id, { news: { read: true } }, { allowMcp: false })
  check('MCP: chave sem canal MCP é recusada', (await mcp(off.key, 'tools/list', {})).status === 401)
  check('…mas continua a servir por REST', (await call('GET', '/api/news?limit=1', { key: off.key })).status === 200)
}
// chamadas reais por MCP
{
  const names = toolNames(await mcp(kEditor.key, 'tools/list', {}))
  const findPages = names.find((n) => /find.*pages/i.test(n))
  const updatePages = names.find((n) => /update.*pages/i.test(n))
  if (findPages) {
    const r = await mcp(kEditor.key, 'tools/call', { name: findPages, arguments: { limit: 2, draft: true } })
    check('MCP: lê páginas', r.status === 200 && !r.json?.result?.isError, r.text.slice(0, 200))
  }
  if (updatePages && draftPageId) {
    const draftSave = await mcp(kEditor.key, 'tools/call', { name: updatePages, arguments: { id: draftPageId, data: JSON.stringify({ title: 'zz-teste via MCP ' + RUN }), draft: true } })
    const t1 = draftSave.json?.result?.content?.[0]?.text ?? ''
    check('MCP: grava rascunho', !draftSave.json?.result?.isError && !/error|erro|forbidden|not allowed/i.test(t1), t1.slice(0, 200))
    const publish = await mcp(kEditor.key, 'tools/call', { name: updatePages, arguments: { id: draftPageId, data: JSON.stringify({ title: 'zz-teste publicar MCP ' + RUN, _status: 'published' }), draft: false } })
    const t2 = publish.json?.result?.content?.[0]?.text ?? ''
    const final = await call('GET', `/api/pages/${draftPageId}?draft=true`, O)
    check('MCP: NÃO publica (a conta não pode)', final.json?._status !== 'published', `_status=${final.json?._status} resposta=${t2.slice(0, 160)}`)
  }
}

// ---------------------------------------------------------------------------------------------------------------
console.log('\n[Limpeza]')
for (const id of created.keys) await call('DELETE', `/api/access-keys/${id}`, O)
for (const id of created.news) await call('DELETE', `/api/news/${id}`, O)
for (const id of created.pages) await call('DELETE', `/api/pages/${id}`, O)
for (const id of created.users) await call('DELETE', `/api/users/${id}`, O)
const left = await call('GET', '/api/users?where[email][like]=zz-teste&limit=50&depth=0', O)
check('contas de teste apagadas', (left.json?.docs ?? []).length === 0, `restam ${left.json?.docs?.length}`)
// a página que recebeu um rascunho por cima fica como estava: apaga as versões de rascunho de teste
await call('PATCH', `/api/pages/${publishedPageId}`, { ...O, body: { title: pagesList.json.docs[0].title, _status: 'published' } })

console.log(`\n${passed} verificações ok, ${failures.length} falhadas.`)
if (failures.length) { console.log('Falhadas:\n - ' + failures.join('\n - ')); process.exit(1) }
