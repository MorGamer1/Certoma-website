import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanHtml, dataPage, loadFixedPages, renderPageBlock, supportsBlocks } from '../../page-blocks.mjs'

const layout = { header: () => '', footer: () => '' }
const ctx = { layout }

test('cleanHtml tira scripts, atributos on…= e javascript:', () => {
  assert.equal(cleanHtml('<p>a</p><script>alert(1)</script><p>b</p>'), '<p>a</p><p>b</p>')
  assert.equal(cleanHtml('<script src="x.js">'), '')
  assert.equal(cleanHtml('<a href="/x" onclick="roubar()">ok</a>'), '<a href="/x">ok</a>')
  assert.equal(cleanHtml('<img src=x onerror=alert(1)>'), '<img src=x>')
  assert.match(cleanHtml('<a href="javascript:alert(1)">x</a>'), /href="#blocked:alert/)
  assert.equal(cleanHtml('<p>texto normal, com "aspas" e &amp;</p>'), '<p>texto normal, com "aspas" e &amp;</p>')
  assert.equal(cleanHtml(null), '')
})

test('pageText: título escapado, HTML limpo e revelação ao fazer scroll', () => {
  const html = renderPageBlock({ blockType: 'pageText', title: 'A & <B>', html: '<p>x</p><script>alert(1)</script>' }, ctx)
  assert.match(html, />A &amp; &lt;B&gt;<\/div>/)
  assert.match(html, /<div data-aos="fade-left"><p>x<\/p><\/div>/)
  assert.doesNotMatch(html, /script/)
})

const office = { name: 'SEDE <x>', address: 'Rua A\nPorto', gps: "40' N", lat: 40.1, lng: -8.2, hours: '2ª a 6ª\n9h', phone: '231 947 620', fax: '231 947 621' }

test('contactsOverview: moradas, telefone sem espaços no link e valores escapados', () => {
  const html = renderPageBlock({ blockType: 'contactsOverview', title: 'Contactos', offices: [office, { ...office, name: 'FILIAL' }], departments: [{ name: 'Comercial', email: 'a@b.pt', icon: 'hand-shake' }] }, ctx)
  assert.match(html, /Rua A<br>Porto/)
  assert.match(html, /href="tel:\+351231947620"/)
  assert.match(html, /SEDE &lt;x&gt;/)
  assert.match(html, /q=40\.1,-8\.2&z=15&output=embed/)
  assert.match(html, /data-aos="fade-right"/)
  assert.match(html, /data-aos="fade-left"/)
  assert.match(html, /href="mailto:a@b\.pt"/)
  // só a última morada não leva o espaçador final
  assert.equal(html.split('<div class="md-spacer30"></div></div></div></div>').length - 1, 1)
})

test('contactForm: tipo desconhecido vira texto, obrigatório opcional e ligação do consentimento', () => {
  const html = renderPageBlock({
    blockType: 'contactForm', formId: 7, title: 'T', submitLabel: 'Enviar', consentText: 'Aceito', consentLinkLabel: 'regras', consentLinkUrl: '/regras', consentEnd: '.',
    fields: [{ name: 'a', label: 'A', type: 'estranho', required: true }, { name: 'b', label: 'B', type: 'email', required: false }],
  }, ctx)
  assert.match(html, /<form class="formBuild" id="formBuild-7"/)
  assert.match(html, /<input id="f7-a" type="text" name="f7-a" data-required>/)
  assert.match(html, /<input id="f7-b" type="email" name="f7-b">/)
  assert.match(html, /Aceito <a [^>]*href="https:\/\/www\.certoma\.pt\/regras">regras<\/a>\./)
  assert.match(html, /id="submitForm-7"/)
  assert.doesNotMatch(html, /action=/)
})

test('supportsBlocks só aceita blocos conhecidos', () => {
  assert.equal(supportsBlocks([{ blockType: 'pageText' }, { blockType: 'contactForm' }]), true)
  assert.equal(supportsBlocks([{ blockType: 'pageText' }, { blockType: 'videoBanner' }]), false)
  assert.equal(supportsBlocks([]), false)
})

test('dataPage dá o nome do ficheiro local e as páginas fixas estão completas', () => {
  assert.equal(dataPage({ slug: 'a/b', title: 'x', blocks: [] }).file, 'a-b.html')
  const pages = loadFixedPages()
  assert.deepEqual(pages.map((p) => p.slug).sort(), ['avaliacao-de-fornecedores', 'contactos', 'cookies', 'politica-de-privacidade'])
  for (const p of pages) assert.ok(p.body(ctx).length > 200, p.slug)
})
