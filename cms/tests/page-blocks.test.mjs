import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanHtml, dataPage, loadFixedPages, renderPageBlock, supportsBlocks } from '../../page-blocks.mjs'
import { buildProductTree, productPicker } from '../../pages/_helpers.mjs'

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
  assert.deepEqual(pages.map((p) => p.slug).sort(), ['avaliacao-de-fornecedores', 'contactos', 'cookies', 'pedir-orcamento', 'politica-de-privacidade'])
  for (const p of pages) assert.ok(p.body(ctx).length > 200, p.slug)
})

// setores no formato do menu: [id, nome, [[idCat, nomeCat]], título, filtros, [[caminho, nome, frase, imagem, filtro, elétrico, idCat?]]]
const SECTORS = [
  [1, 'Industrial', [[10, 'Lavadoras'], [11, 'Aspiradores']], 'LAVADORAS', ['TUDO', 'APEADO', 'SENTADO'], [
    ['61/rcm-bit', 'RCM BIT', 'Lavadora', 'x.jpg', 'APEADO', 0],
    ['77/rcm-link', 'RCM LINK', 'Lavadora', 'x.jpg', 'SENTADO', 0],
    ['90/aspi-1', 'ASPI 1 <b>', '', 'x.jpg', '', 1, 11],
  ]],
  [2, 'Praias', [], 'BEACHTECH', ['TUDO'], [['40/bt-2000', 'BT 2000', '', 'x.jpg', '', 0]]],
]

test('buildProductTree: 1.ª categoria por omissão, idCat manda, filtros em grupos, setor sem categorias', () => {
  const t = buildProductTree(SECTORS)
  assert.equal(t.length, 2)
  assert.equal(t[0].count, 3)
  const [lav, asp] = t[0].categories
  assert.deepEqual(lav.groups.map((g) => [g.label, g.products.map((p) => p.name)]), [['APEADO', ['RCM BIT']], ['SENTADO', ['RCM LINK']]])
  assert.deepEqual(asp.groups.map((g) => g.products.map((p) => p.name)), [['ASPI 1 <b>']])
  assert.equal(asp.groups[0].products[0].electric, true)
  assert.equal(t[1].categories.length, 1)
  assert.equal(t[1].categories[0].virtual, true)
  assert.equal(t[1].categories[0].groups[0].products[0].name, 'BT 2000')
  assert.deepEqual(buildProductTree(), [])
})

test('productPicker: árvore acessível, valores escapados, pesquisa sem acentos e categoria sem produtos escolhível', () => {
  const html = productPicker({ id: 'f9-produto', label: 'Produto', sectors: [...SECTORS, [3, 'Águas', [[30, 'Inspeção vídeo']], 'X', ['TUDO'], []]] })
  assert.match(html, /role="combobox"[^>]*aria-controls="f9-produto-panel"/)
  assert.match(html, /<input id="f9-produto" type="hidden" name="f9-produto" value="">/)
  assert.match(html, /name="f9-produto-texto"/)
  assert.match(html, /data-value="61\/rcm-bit"[^>]*data-path="Industrial › Lavadoras › APEADO"/)
  assert.match(html, /data-kind="category" data-value="categoria:30"/)
  assert.match(html, /data-search="[^"]*inspecao video/)
  assert.match(html, /ASPI 1 &lt;b&gt;/)
  assert.match(html, /data-path="Praias"/) // setor sem categorias: sem o nível repetido
  assert.doesNotMatch(html, /<b>/)
  assert.doesNotMatch(html, /data-required/)
  assert.match(productPicker({ id: 'a', required: true, sectors: [] }), /data-required/)
  // todos os ids dos itens são únicos
  const ids = [...html.matchAll(/ id="(f9-produto-o\d+)"/g)].map((m) => m[1])
  assert.equal(new Set(ids).size, ids.length)
})

test('contactForm: campo de produto usa os setores do layout; variante estreita tem dois títulos', () => {
  const block = {
    blockType: 'contactForm', variant: 'narrow', formId: 4, formKind: 'quote', title: 'Pedido', subtitle: 'Preencha', submitLabel: 'Enviar',
    fields: [{ name: 'nome', label: 'NOME*', type: 'text', required: true }, { name: 'produto', label: 'PRODUTO', type: 'productSelect', required: false, hint: 'Escreva à vontade' }],
  }
  const html = renderPageBlock(block, { layout: { sectors: SECTORS } })
  assert.match(html, /col-md-10 col-lg-8 col-xxl-3/)
  assert.match(html, /Pedido<\/div>[\s\S]*Preencha<\/div>/)
  assert.match(html, /id="f4-produto-q"/)
  assert.match(html, /RCM BIT/)
  assert.match(html, /Escreva à vontade/)
  assert.doesNotMatch(html, /id="f4-produto-q"[^>]*data-required/)
  // sem setores no layout, o campo existe na mesma (texto livre)
  assert.match(renderPageBlock(block, { layout: {} }), /id="f4-produto-q"/)
})

test('cta: título, texto em linhas e botão com ligação do site; sem botão não há <a>', () => {
  const html = renderPageBlock({ blockType: 'cta', title: 'Fale <connosco>', text: 'a\nb', buttonLabel: 'Contactos', buttonLink: '/contactos' }, ctx)
  assert.match(html, /Fale &lt;connosco&gt;/)
  assert.match(html, /a<br>b/)
  assert.match(html, /href="[^"]*\/contactos"/)
  assert.doesNotMatch(renderPageBlock({ blockType: 'cta', title: 'x' }, ctx), /<a /)
})

test('textImage: imagem do CMS com mediaBase, lado esquerdo/direito, texto rico limpo', () => {
  const text = { root: { children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Olá', format: 1 }] }] } }
  const img = { url: '/api/media/file/x.jpg', alt: 'Máquina', width: 800, height: 600 }
  const right = renderPageBlock({ blockType: 'textImage', heading: 'T', text, image: img, side: 'right' }, { ...ctx, mediaBase: '/' })
  assert.match(right, /src="\/api\/media\/file\/x.jpg"/)
  assert.match(right, /alt="Máquina"/)
  assert.match(right, /order-lg-2/)
  assert.match(right, /<strong>Olá<\/strong>/)
  const left = renderPageBlock({ blockType: 'textImage', text, image: img, side: 'left' }, ctx)
  assert.doesNotMatch(left, /order-lg-2/)
  assert.doesNotMatch(renderPageBlock({ blockType: 'textImage', text }, ctx), /<img/)
})

test('faqList: só online pela ordem dada, filtro por categoria, grupos e dados FAQPage', () => {
  const ans = (t) => ({ root: { children: [{ type: 'paragraph', children: [{ type: 'text', text: t }] }] } })
  const faqs = [
    { id: 1, question: 'P1?', answer: ans('R1 </script>'), category: 'geral' },
    { id: 2, question: 'P2?', answer: ans('R2'), category: 'aluguer', moreLink: '/aluguer-operacional', alsoOn: [7] },
  ]
  const all = renderPageBlock({ blockType: 'faqList', title: 'FAQ' }, { ...ctx, faqs })
  assert.ok(all.indexOf('P1?') < all.indexOf('P2?'))
  assert.match(all, /Aluguer \(Renting\)/)
  assert.match(all, /"@type":"FAQPage"/)
  assert.doesNotMatch(all, /<\/script>","/) // texto da resposta não fecha o script dos dados
  const one = renderPageBlock({ blockType: 'faqList', categories: ['aluguer'] }, { ...ctx, faqs })
  assert.doesNotMatch(one, /P1\?/)
  assert.match(one, /Saber mais/)
  assert.match(renderPageBlock({ blockType: 'faqList' }, { ...ctx, faqs: [] }), /nenhuma online/)
})

test('dataPage junta no fim as perguntas com "Mostrar também em" esta página', () => {
  const faqs = [{ id: 2, question: 'P2?', answer: null, category: 'aluguer', alsoOn: [{ id: 7 }] }]
  const p = dataPage({ id: 7, slug: 'x', title: 'X', blocks: [{ blockType: 'pageText', title: 'T', html: '' }] })
  assert.match(p.body({ ...ctx, faqs }), /P2\?/)
  const other = dataPage({ id: 8, slug: 'y', title: 'Y', blocks: [{ blockType: 'pageText', title: 'T', html: '' }] })
  assert.doesNotMatch(other.body({ ...ctx, faqs }), /P2\?/)
})
