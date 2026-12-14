import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hasBlockCode, withBlockCode } from '../src/lib/block-code.mjs'

test('sem código: o HTML do bloco fica igual', () => {
  assert.equal(withBlockCode({ id: 'a1', customHtml: '  ', customCss: null }, '<section>x</section>'), '<section>x</section>')
  assert.equal(hasBlockCode(null), false)
})

test('HTML próprio substitui o bloco; CSS e JS ficam só para este bloco', () => {
  const out = withBlockCode({ id: '65ab/c', customHtml: '<p>novo</p>', customCss: 'h2 { color: red; }', customJs: 'root.dataset.ok = 1' }, '<section>velho</section>')
  assert.match(out, /^<div class="cb cb-blk-65abc" data-cb="blk-65abc"><p>novo<\/p><\/div>/)
  assert.doesNotMatch(out, /velho/)
  assert.match(out, /\.cb-blk-65abc \{\nh2 \{ color: red; \}\n\}/)
  assert.match(out, /querySelectorAll\('\[data-cb="blk-65abc"\]'\)/)
})

test('só CSS: mantém o desenho do bloco e não deixa fechar o <style>', () => {
  const out = withBlockCode({ id: 'b2', customCss: 'p{}</style><script>x</script>' }, '<section>velho</section>')
  assert.match(out, /<section>velho<\/section>/)
  assert.equal((out.match(/<\/style>/g) || []).length, 1)
})
