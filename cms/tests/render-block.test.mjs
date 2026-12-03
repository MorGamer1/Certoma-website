import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultsFromFields, parseFields, prepareData, renderBlockHtml, renderTemplate, scopedCss, scopedJs } from '../src/lib/render-block.mjs'

test('variáveis: escapadas por omissão, cruas com {{{ }}} ou {{& }}', () => {
  assert.equal(renderTemplate('<p>{{t}}</p>', { t: '<b>"a" & \'b\'</b>' }), '<p>&lt;b&gt;&quot;a&quot; &amp; &#x27;b&#x27;&lt;/b&gt;</p>')
  assert.equal(renderTemplate('{{{t}}}|{{&t}}', { t: '<i>x</i>' }), '<i>x</i>|<i>x</i>')
  assert.equal(renderTemplate('[{{falta}}][{{n}}][{{f}}][{{v}}]', { n: 0, f: false, v: true }), '[][0][][true]')
})

test('secções: valor, vazio, objeto, lista, invertida, item simples', () => {
  assert.equal(renderTemplate('{{#a}}sim{{/a}}{{^a}}não{{/a}}', { a: 'x' }), 'sim')
  assert.equal(renderTemplate('{{#a}}sim{{/a}}{{^a}}não{{/a}}', { a: '' }), 'não')
  assert.equal(renderTemplate('{{#a}}sim{{/a}}{{^a}}não{{/a}}', { a: [] }), 'não')
  assert.equal(renderTemplate('{{#o}}{{x}}-{{y}}{{/o}}', { o: { x: 1, y: 2 } }), '1-2')
  assert.equal(renderTemplate('{{#l}}<li>{{t}}</li>{{/l}}', { l: [{ t: 'a' }, { t: 'b' }] }), '<li>a</li><li>b</li>')
  assert.equal(renderTemplate('{{#l}}[{{.}}]{{/l}}', { l: ['a', 'b'] }), '[a][b]')
  // dentro da lista ainda se vê o campo de fora
  assert.equal(renderTemplate('{{#l}}{{p}}:{{t}} {{/l}}', { p: 'P', l: [{ t: 'a' }, { t: 'b' }] }), 'P:a P:b ')
  assert.equal(renderTemplate('{{a.b.c}}', { a: { b: { c: 'fundo' } } }), 'fundo')
  assert.equal(renderTemplate('a{{! nada }}b', {}), 'ab')
})

test('erros de template têm linha e frase em português', () => {
  assert.throws(() => renderTemplate('a\n{{#x}}b', {}), /Linha 2: o \{\{#x\}\} nunca é fechado/)
  assert.throws(() => renderTemplate('{{/x}}', {}), /não fecha nenhum/)
  assert.throws(() => renderTemplate('{{#a}}{{/b}}', {}), /não fecha nenhum/)
})

test('o template não executa código', () => {
  assert.equal(renderTemplate('{{constructor.constructor("return 1")()}}', {}), '')
  assert.equal(renderTemplate('{{__proto__}}', {}), '')
  assert.equal(renderTemplate('<script>{{t}}</script>', { t: '</script><script>alert(1)' }), '<script>&lt;/script&gt;&lt;script&gt;alert(1)</script>')
})

test('parseFields valida e explica os erros', () => {
  assert.deepEqual(parseFields('').errors, [])
  assert.match(parseFields('{').errors[0], /não é válido/)
  assert.match(parseFields('{"a":1}').errors[0], /lista/)
  assert.match(parseFields('[{"name":"1a","type":"text"}]').errors[0], /letras, números/)
  assert.match(parseFields('[{"name":"a","type":"text"},{"name":"a","type":"text"}]').errors[0], /repetido/)
  assert.match(parseFields('[{"name":"a","type":"foto"}]').errors[0], /"type" tem de ser/)
  assert.match(parseFields('[{"name":"a","type":"select"}]').errors[0], /options/)
  assert.match(parseFields('[{"name":"l","type":"list","fields":[{"name":"m","type":"list","fields":[{"name":"x","type":"text"}]}]}]').errors[0], /outra lista/)
  const ok = parseFields('[{"name":"t","type":"text"},{"name":"s","type":"select","options":["a",{"value":"b","label":"Bê"}]}]')
  assert.deepEqual(ok.errors, [])
  assert.equal(ok.fields[0].label, 't')
  assert.deepEqual(ok.fields[1].options, [{ value: 'a', label: 'a' }, { value: 'b', label: 'Bê' }])
})

test('prepareData: omissões, links, imagens, textarea, listas', () => {
  const { fields } = parseFields(JSON.stringify([
    { name: 'titulo', type: 'text', default: 'Olá' }, { name: 'link', type: 'link' }, { name: 'img', type: 'image' },
    { name: 'txt', type: 'textarea' }, { name: 'n', type: 'number' }, { name: 'on', type: 'checkbox' },
    { name: 'tom', type: 'select', options: ['claro', 'escuro'] },
    { name: 'itens', type: 'list', fields: [{ name: 'nome', type: 'text' }, { name: 'ln', type: 'link' }] },
  ]))
  const ctx = { siteBase: 'https://www.certoma.pt/', mediaBase: 'http://127.0.0.1:3000' }
  const d = prepareData(fields, { link: '/noticias', img: '/api/media/file/a.png', txt: 'a\nb <x>', n: '3', on: 'true', tom: 'roxo', itens: [{ nome: 'A', ln: '/x' }] }, ctx)
  assert.equal(d.titulo, 'Olá')
  assert.equal(d.link, 'https://www.certoma.pt/noticias')
  assert.equal(d.img, 'http://127.0.0.1:3000/api/media/file/a.png')
  assert.equal(d.txt_html, 'a<br>b &lt;x&gt;')
  assert.equal(d.n, 3)
  assert.equal(d.on, true)
  assert.equal(d.tom, 'claro') // valor inválido volta ao primeiro
  assert.deepEqual(d.itens, [{ nome: 'A', ln: 'https://www.certoma.pt/x' }])
  assert.equal(prepareData(fields, { img: 'https://x.pt/a.jpg' }, ctx).img, 'https://x.pt/a.jpg')
  assert.equal(prepareData(fields, { img: '/storage/a.jpg' }, ctx).img, 'https://www.certoma.pt/storage/a.jpg')
  assert.deepEqual(defaultsFromFields(fields).itens, [])
})

test('renderBlockHtml: caixa do bloco, erro sem rebentar', () => {
  const block = { slug: 'aviso', fields: '[{"name":"t","type":"text"}]', html: '<p>{{t}}</p>' }
  assert.equal(renderBlockHtml(block, { t: 'Oi' }).html, '<div class="cb cb-aviso" data-cb="aviso"><p>Oi</p></div>')
  const bad = renderBlockHtml({ ...block, html: '{{#t}}' }, {})
  assert.equal(bad.html, '')
  assert.match(bad.error, /nunca é fechado/)
  assert.match(renderBlockHtml({ ...block, fields: '[' }, {}).error, /não é válido/)
})

test('CSS e JS ficam com escopo', () => {
  assert.equal(scopedCss('aviso', 'h2 { color: red }'), '.cb-aviso {\nh2 { color: red }\n}')
  assert.equal(scopedCss('aviso', '  '), '')
  assert.match(scopedJs('aviso', 'root.classList.add("x")'), /querySelectorAll\('\[data-cb="aviso"\]'\)[\s\S]*root\.classList\.add\("x"\)/)
  assert.equal(scopedJs('aviso', ''), '')
})
