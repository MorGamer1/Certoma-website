import { FILES, aos, sp } from './_helpers.mjs'

const ITENS = [['Ativo_9_65b8e335062a7.jpg', 'TSHIRT VERMELHA', '10.00€'], ['Ativo_7_65b8e33459a4b.jpg', 'TSHIRT AZUL NAVY', '10.00€'],
  ['Ativo_8_65b8e334a990a.jpg', 'TSHIRT AZUL ROYAL', '10.00€'], ['Ativo_10_65b8e335612d3.jpg', 'BONÉ AZUL NAVY', '15.00€']]

const item = ([img, nome, preco]) => `<div class="col-12 col-md-6 col-lg-4"><div class="merchandisingItem">${sp('15')}<div class="squareImg"${aos('right')}><img src="${FILES}${img}" alt=""></div><div class="m-3 m-lg-4"><div class="bold"${aos()}>${nome}</div>${sp('15')}<div class="t25 poppins text-uppercase light"${aos('up', 100)}>${preco}</div></div><a class="merchandisingBtn btnTransparent text-center w-100" href="https://www.certoma.pt/contactos#contactForm">Fale Connosco</a>${sp('15')}</div></div>`

export default {
  slug: 'merchandising',
  title: 'Merchandising',
  body: () => `<section>
${sp('90 md-spacer30')}
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
<div class="row justify-content-center"><div class="col-12 col-xxl-8"><div class="t80 poppins extralight text-center text-uppercase"${aos()}>Merchandising</div></div></div>
${sp('60 md-spacer15')}
<div class="row">
${ITENS.map(item).join('\n')}
</div>
<div class="d-flex justify-content-center"></div>
</div></div></div>
${sp('90 md-spacer30')}
</section>`,
}
