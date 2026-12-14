import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lexicalToInline } from '../src/lib/rich-text.mjs'

const p = (...kids) => ({ type: 'paragraph', children: kids })
const t = (text, format = 0) => ({ type: 'text', text, format })

test('título do banner: cada parágrafo é uma linha; negrito e itálico no próprio texto', () => {
  const r = lexicalToInline({ root: { children: [p(t('LAVADORA ')), p(t('AUTÓNOMA', 2)), p(t('RILEY ROBOT', 1)), p()] } })
  assert.equal(r.html, 'LAVADORA <br> <em>AUTÓNOMA</em><br> <strong style="font-weight:900">RILEY ROBOT</strong>')
  assert.equal(r.bold, true)
})

test('título do banner: texto escapado, sem negrito o resto não fica fino, vazio dá ""', () => {
  const r = lexicalToInline({ root: { children: [p(t('A & <B>'))] } })
  assert.deepEqual(r, { html: 'A &amp; &lt;B&gt;', bold: false })
  assert.deepEqual(lexicalToInline(null), { html: '', bold: false })
  assert.deepEqual(lexicalToInline({ root: { children: [p()] } }), { html: '', bold: false })
})
