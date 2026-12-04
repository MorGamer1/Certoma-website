import { FILES, ico, aos, sp } from './_helpers.mjs'

const SETORES = [
  ['LimpezaUrbana_649aae485406c.svg', 'LIMPEZA URBANA'], ['AguasSaneamento_649aae2fd0bfb.svg', 'ÁGUAS E SANEAMENTO'],
  ['Espaçosverdes_649aae47d3e6b.svg', 'ESPAÇOS VERDES'], ['PraiasMarinas_649aae48c4973.svg', 'PRAIAS E MARINAS'],
  ['LimpezaIndustrial_649aae3b3462f.svg', 'LIMPEZA INDUSTRIAL'], ['Eletricos_649aae474f45a.svg', 'ELÉTRICOS']]

const VANTAGENS = [
  ['Imagemhighlights_65b3ccb52874f.jpg', 'Controlo de Custos', 'No valor da renda estão incluídos todos os custos ligados à manutenção de veículos e equipamentos'],
  ['RCM_GIGA_VELÓDROMO8_65b3cd4bc365f.jpg', 'Flexível', 'Duração do renting e tipo de equipamento consoante as necessidades do cliente'],
  ['PROLINE_3_65b00049b99a9.jpg', 'Aconselhamento', 'A nossa equipa experiente e qualificada apresentará o equipamento mais adequado'],
  ['cd7552eb58c7_DSC4008_65b3cd8a6a788.jpg', 'Proximidade', 'Respondemos em tempo útil às suas exigências, temos o equipamento para si.']]

const vantagem = ([img, titulo, texto]) =>
  `<div><div class="vantagensImg"><img${aos('right')} src="${FILES}${img}" alt=""></div><div class="m-3 m-lg-5"><div class="t25 poppins light"${aos()}>${titulo}</div><div class="t18 customList"${aos('up', 200)}><ul><li>${texto}</li></ul></div></div></div>`

export default {
  slug: 'aluguer-operacional',
  title: 'Aluguer Operacional',
  body: () => `<section>
<div class="position-relative">
<img class="bannerProductImg w-100" src="${FILES}RAVO5_2_65b3cf249b35c.jpg" alt="">
<div class="bannerProductContent"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
<div class="md-spacer30"></div>
<div class="poppins extralight t80 c-white"${aos()}>Aluguer Operacional</div>
${sp('60 xs-spacer30')}
<a class="btnBlue px-80 d-none d-lg-inline"${aos('up', 100)} href="#description">SAIBA MAIS</a>
<a class="btnTransparentWhite ms-3 d-none d-lg-inline"${aos('up', 200)} href="https://www.certoma.pt/pedir-orcamento">PEÇA UM ORÇAMENTO ${ico('arrow-right', 't20 fixLongArrow')}</a>
<a class="btnBlue w-100 d-block d-lg-none text-center"${aos('up', 300)} href="https://www.certoma.pt/pedir-orcamento">PEÇA UM ORÇAMENTO ${ico('arrow-right', 't20 fixLongArrow tight')}</a>
</div></div></div>
${sp('90 md-spacer30 xs-spacer15')}
</div>
</div>
</section>
<section class="d-none d-lg-block" id="productNav">
<div class="productNavFake"></div>
<div class="container-fluid productNavFix"><div class="row justify-content-center"><div class="col-12 col-xl-10">
${sp('30')}
<div class="d-flex justify-content-between">
<div class="d-flex align-items-center"><span>Aluguer Operacional</span><span class="line180 mx-5"></span><a class="productNavItem text-uppercase" href="#description">Certoma Renting</a><a class="productNavItem text-uppercase" href="#benefits">VANTAGENS</a></div>
</div>
${sp('30')}
</div></div></div>
</section>
<section id="description">
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-8">
${sp('90 md-spacer30')}
<div class="t50 poppins light text-uppercase text-center"${aos()}>Certoma Renting</div>
${sp('30')}
<div class="t18 text-center"${aos()}><p>O programa Certoma Renting é um sistema de utilização dos nossos produtos em regime de aluguer de longa duração, em que todos os custos estão incluídos na renda fixa mensal. Este serviço adequa-se a qualquer necessidade do cliente, revelando-se uma alternativa à aquisição dos equipamentos.</p>
<p>Qualquer um dos equipamentos em regime de renting contará com um serviço de excelência, fruto da nossa experiência consolidada nos setores da Limpeza Urbana, Limpeza Industrial, Praias e Marinas, Águas e Saneamento e Espaços Verdes.</p></div>
${sp('90 md-spacer30')}
<div class="row justify-content-center">
${SETORES.map(([f, t]) => `<div class="col-12 col-md-3 mb-5"${aos()}><img class="d-block mx-auto" src="${FILES}${f}" alt="" height="50" style="height: 50px;"><div class="semibold text-center mt-3">${t}</div></div>`).join('\n')}
</div>
</div></div></div>
</section>
<section id="benefits">
${sp('90 md-spacer30')}
<div class="t50 poppins light text-uppercase text-center"${aos()}>VANTAGENS</div>
${sp('30 md-spacer15')}
<div class="slideVantagensAluguer">
${VANTAGENS.map(vantagem).join('\n')}
</div>
<div class="arrowsMobile">
<div class="leftMobile leftVantages">${ico('arrow-left')}</div>
<div class="countMobile"><span class="c-blue vantagensCount">1</span><span class="c-gray">/${VANTAGENS.length}</span></div>
<div class="rightMobile rightVantages">${ico('arrow-right')}</div>
</div>
${sp('60')}
</section>`,
}
