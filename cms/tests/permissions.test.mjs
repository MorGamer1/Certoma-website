// Testes das regras de permissões (código puro de src/lib/permissions.ts): npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RESOURCES, LEGACY_EDITOR, grantFor, matrixFor, normalizeGrant, sanitizeMatrix, presetMatrix, intersect, effectiveForKey,
  keyUsable, keyLimitFor, canManageAccountRole, RESOURCE_BY_SLUG,
} from '../src/lib/permissions.ts'

const editor = (permissions) => ({ role: 'editor', permissions })

test('proprietário e administrador têm tudo (incluindo publicar onde há rascunhos)', () => {
  for (const role of ['owner', 'admin']) {
    for (const r of RESOURCES) {
      const g = grantFor({ role }, r.slug)
      for (const a of r.actions) assert.equal(g[a], true, `${role} ${r.slug} ${a}`)
    }
  }
  assert.equal(grantFor({ role: 'owner' }, 'pages').publish, true)
  assert.ok(!grantFor({ role: 'admin' }, 'news').publish, 'sem rascunhos não há "publicar"')
})

test('editor sem tabela guardada mantém o comportamento antigo', () => {
  const g = grantFor(editor(null), 'products')
  assert.deepEqual(g, { read: true, create: true, update: true, delete: true, publish: true })
  assert.equal(grantFor(editor(undefined), 'requests').delete, true)
  assert.equal(grantFor(editor(null), 'site-settings').update, false, 'definições do site continuam só para administradores')
  assert.equal(grantFor(editor(null), 'footer').update, false)
  assert.equal(grantFor(editor(null), 'ui-strings').update, true)
})

test('editor com tabela vazia não pode nada', () => {
  for (const r of RESOURCES) {
    const g = grantFor(editor({}), r.slug)
    assert.ok(Object.values(g).every((v) => v === false), r.slug)
  }
})

test('qualquer ação liga "ver"; "publicar" ignora-se onde não há rascunhos', () => {
  const g = normalizeGrant(RESOURCE_BY_SLUG.news, { update: true, publish: true })
  assert.equal(g.read, true)
  assert.equal(g.update, true)
  assert.equal(g.publish, undefined, '"publicar" não existe em Notícias')
  const p = normalizeGrant(RESOURCE_BY_SLUG.pages, { publish: true })
  assert.equal(p.read, true)
  assert.equal(p.publish, true)
})

test('valores que não são true são falso; tipos desconhecidos são ignorados', () => {
  const m = sanitizeMatrix({ pages: { read: 'sim', update: 1, create: true }, naoExiste: { read: true }, news: 'x' })
  assert.equal(m.pages.read, true, 'create liga ver')
  assert.equal(m.pages.update, false)
  assert.equal(m.pages.create, true)
  assert.equal('naoExiste' in m, false)
  assert.ok(Object.values(m.news).every((v) => v === false))
})

test('predefinições', () => {
  const ro = presetMatrix('readOnly')
  assert.ok(RESOURCES.every((r) => ro[r.slug].read === true && !ro[r.slug].update && !ro[r.slug].create))
  const draft = presetMatrix('draftEditor')
  assert.equal(draft.pages.update, true)
  assert.equal(draft.pages.publish, false)
  assert.equal(draft.products.publish, false)
  assert.equal(draft['site-settings'].update, false)
  const ed = presetMatrix('editor')
  assert.equal(ed.pages.publish, true)
  assert.deepEqual(ed, LEGACY_EDITOR)
  const none = presetMatrix('none')
  assert.ok(RESOURCES.every((r) => Object.values(none[r.slug]).every((v) => v === false)))
  const full = presetMatrix('full')
  assert.equal(full['site-settings'].update, true)
})

test('a chave nunca faz mais do que a conta (interseção)', () => {
  const account = editor({ pages: { read: true, update: true, publish: false }, news: { read: true } })
  // chave que "pede" mais do que a conta tem
  const limits = { pages: { read: true, update: true, publish: true, delete: true }, news: { read: true, update: true }, products: { read: true } }
  const pages = effectiveForKey(account, limits, 'pages')
  assert.equal(pages.read, true)
  assert.equal(pages.update, true)
  assert.equal(pages.publish, false, 'a conta não publica, a chave também não')
  assert.equal(pages.delete, false)
  assert.equal(effectiveForKey(account, limits, 'news').update, false)
  assert.equal(effectiveForKey(account, limits, 'products').read, false, 'a conta não vê produtos')
})

test('uma chave sem limites para um tipo de conteúdo não pode nada nele', () => {
  const g = effectiveForKey({ role: 'owner' }, { pages: { read: true } }, 'products')
  assert.ok(Object.values(g).every((v) => v === false))
  assert.equal(effectiveForKey({ role: 'owner' }, null, 'pages').read, false)
  assert.equal(effectiveForKey({ role: 'owner' }, 'lixo', 'pages').read, false)
})

test('chave de um administrador limitada só a rascunhos de notícias', () => {
  const limits = { news: { read: true, create: true } }
  const news = effectiveForKey({ role: 'admin' }, limits, 'news')
  assert.deepEqual({ r: news.read, c: news.create, u: news.update, d: news.delete }, { r: true, c: true, u: false, d: false })
  assert.equal(effectiveForKey({ role: 'admin' }, limits, 'requests').read, false)
})

test('chave utilizável: ativa, canal permitido e dentro da validade', () => {
  const now = Date.parse('2026-12-11T12:00:00Z')
  assert.equal(keyUsable({ active: true, allowRest: true, allowMcp: true }, 'rest', now), true)
  assert.equal(keyUsable({ active: false }, 'rest', now), false)
  assert.equal(keyUsable({ allowRest: false }, 'rest', now), false)
  assert.equal(keyUsable({ allowRest: false }, 'mcp', now), true)
  assert.equal(keyUsable({ allowMcp: false }, 'mcp', now), false)
  assert.equal(keyUsable({ expiresAt: '2026-12-11T11:59:59Z' }, 'rest', now), false, 'expirada')
  assert.equal(keyUsable({ expiresAt: '2026-12-12T00:00:00Z' }, 'rest', now), true)
  assert.equal(keyUsable(null, 'rest', now), false)
})

test('quem gere quem: o administrador só gere editores', () => {
  assert.equal(canManageAccountRole('owner', 'admin'), true)
  assert.equal(canManageAccountRole('owner', 'owner'), true)
  assert.equal(canManageAccountRole('admin', 'editor'), true)
  assert.equal(canManageAccountRole('admin', 'admin'), false)
  assert.equal(canManageAccountRole('admin', 'owner'), false)
  assert.equal(canManageAccountRole('editor', 'editor'), false)
  assert.equal(canManageAccountRole(undefined, 'editor'), false)
})

test('papel desconhecido ou conta vazia não pode nada', () => {
  assert.deepEqual(grantFor({ role: 'visitante' }, 'pages'), {})
  assert.deepEqual(grantFor(null, 'pages'), {})
  assert.deepEqual(grantFor({ role: 'editor' }, 'tipoInexistente'), {})
  assert.deepEqual(intersect({ read: true }, undefined), { read: false, create: false, update: false, delete: false, publish: false })
  assert.equal(matrixFor({ role: 'admin' }).pages.read, true)
  assert.equal(keyLimitFor(undefined, 'pages').read, false)
})
