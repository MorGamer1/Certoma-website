// Testes do doc leve das leads (src/lib/lead-doc.mjs): npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import yaml from 'js-yaml'
import { buildLeadDoc, isLeadType, SCHEMA } from '../src/lib/lead-doc.mjs'

/** Lê o doc como o CRM o fará: 1.º bloco entre "---" é YAML, o resto é Markdown. */
function parse(doc) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(doc)
  assert.ok(m, 'tem front-matter')
  return { fm: yaml.load(m[1]), body: m[2] }
}

const base = {
  id: 42, type: 'quote', status: 'new', language: 'pt', createdAt: '2026-12-16T15:58:00.000Z',
  name: 'Ana Silva', email: 'ana@exemplo.pt', phone: '+351912345678', company: 'Silva, Lda',
  product: { slug: 'cabine-pressurizada', name: 'Cabine pressurizada' },
  category: { slug: 'cabines', name: 'Cabines' },
  sourceUrl: 'https://certoma.pt/produtos/cabine', consent: true, message: 'Preciso de preço para 2 unidades.',
}

test('doc completo: valores estáveis, tags e mensagem no corpo', () => {
  const { fm, body } = parse(buildLeadDoc(base))
  assert.equal(fm.schema, SCHEMA)
  assert.equal(fm.id, 42)
  assert.equal(fm.type, 'quote')
  assert.equal(fm.created_at, '2026-12-16T15:58:00.000Z')
  assert.equal(fm.product_slug, 'cabine-pressurizada')
  assert.equal(fm.consent, true)
  assert.deepEqual(fm.tags, ['lead', 'type/quote', 'lang/pt', 'product/cabine-pressurizada', 'category/cabines'])
  assert.ok(!('message' in fm), 'a mensagem não vai no front-matter')
  assert.match(body, /## Mensagem\n\nPreciso de preço para 2 unidades\./)
})

test('telefones nunca são lidos como números', () => {
  for (const phone of ['+351912345678', '0912345678', '912 345 678', '00351912345678', '1e5']) {
    const { fm } = parse(buildLeadDoc({ ...base, phone }))
    assert.equal(typeof fm.phone, 'string')
    assert.equal(fm.phone, phone)
  }
})

test('nomes e valores difíceis não partem o YAML', () => {
  const hard = ['Silva: Lda', 'A --- B', '"aspas" e \'plicas\'', '# não é comentário', 'yes', 'null', '~', '[x]', '{a: b}', 'João & Maria — Çedilha ✓', 'a\\b']
  for (const name of hard) {
    const { fm } = parse(buildLeadDoc({ ...base, name, company: name }))
    assert.equal(fm.name, name)
    assert.equal(fm.company, name)
    assert.equal(Object.keys(fm).length, 19, 'continua com todas as chaves')
  }
})

test('quebras de linha em campos curtos ficam numa só linha; texto vazio vira null', () => {
  const { fm } = parse(buildLeadDoc({ ...base, name: 'Ana\nSilva\r\n---\nx', company: '   ', email: undefined, phone: null }))
  assert.equal(fm.name, 'Ana Silva --- x')
  assert.equal(fm.company, null)
  assert.equal(fm.email, null)
  assert.equal(fm.phone, null)
})

test('todas as chaves estão sempre presentes, mesmo com o mínimo', () => {
  const { fm, body } = parse(buildLeadDoc({ id: 7, type: 'callback', name: 'Rui', phone: '910000000', createdAt: '2026-01-02T03:04:05Z' }))
  assert.equal(Object.keys(fm).length, 19)
  assert.equal(fm.product_slug, null)
  assert.equal(fm.category_name, null)
  assert.equal(fm.consent, false)
  assert.equal(fm.language, 'pt')
  assert.deepEqual(fm.tags, ['lead', 'type/callback', 'lang/pt'])
  assert.match(body, /\(sem mensagem\)/)
})

test('produto/categoria só como id (sem depth) não rebenta', () => {
  const { fm } = parse(buildLeadDoc({ ...base, product: 12, category: 3 }))
  assert.equal(fm.product_slug, null)
  assert.deepEqual(fm.tags, ['lead', 'type/quote', 'lang/pt'])
})

test('mensagem com "---" não fecha nem abre blocos de front-matter', () => {
  const doc = buildLeadDoc({ ...base, message: 'Linha 1\n---\ntype: "hack"\n---\nFim' })
  const { fm, body } = parse(doc)
  assert.equal(fm.type, 'quote')
  assert.ok(!/^---$/m.test(body), 'nenhuma linha "---" no corpo')
  assert.match(body, /type: "hack"/)
  assert.equal(doc.split('\n').filter((l) => l === '---').length, 2)
})

test('idioma inglês e id não numérico', () => {
  const { fm } = parse(buildLeadDoc({ ...base, id: 'abc-1', language: 'en' }))
  assert.equal(fm.id, 'abc-1')
  assert.equal(fm.language, 'en')
  assert.ok(fm.tags.includes('lang/en'))
})

test('só pedidos de venda são leads (recrutamento fica de fora)', () => {
  for (const t of ['quote', 'contact', 'callback', 'catalogue']) assert.equal(isLeadType(t), true, t)
  for (const t of ['recruitment', '', undefined, 'x']) assert.equal(isLeadType(t), false, String(t))
})
